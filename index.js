// Datas sempre no horário de Brasília (UTC-3), mesmo em servidor de outro fuso
process.env.TZ = "America/Sao_Paulo";

require("./config/env");
const path = require("path");
const express = require("express");
const session = require("./middlewares/session");
const { headers, loginLimiter } = require("./middlewares/security");
const bodyParser = require("body-parser");
const connection = require("./database/database");
const csrf = require("./middlewares/csrf");
const adminAuth = require("./middlewares/adminAuth");
const currentUser = require("./middlewares/currentUser");
const upload = require("./middlewares/upload");
const Category = require("./categories/Category");
const categoriesController = require("./categories/CategorieController");
const articlesController = require("./articles/ArticlesController");
const usersController = require("./users/UsersController");
const adminController = require("./admin/AdminController");

const app = express();
const PORT = process.env.PORT || 8080;

// Atrás de um proxy (Nginx, Render etc.), defina TRUST_PROXY=1
if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY));

// Cabeçalhos de segurança em todas as respostas
app.use(headers);

// View engine
app.set("view engine", "ejs");

// Arquivos estáticos
app.use(express.static(path.join(__dirname, "public")));
app.use("/bootstrap", express.static(path.join(__dirname, "node_modules/bootstrap/dist")));
app.use("/tinymce", express.static(path.join(__dirname, "node_modules/tinymce")));
app.use("/tinymce-langs", express.static(path.join(__dirname, "node_modules/tinymce-i18n/langs8")));
app.use("/icons", express.static(path.join(__dirname, "node_modules/bootstrap-icons/font")));

// Body parser: limite grande só na área de artigos
app.use("/admin/articles", bodyParser.urlencoded({ extended: false, limit: "2mb" }));
app.use(bodyParser.urlencoded({ extended: false, limit: "50kb" }));

// Sessão guardada no banco
app.use(session.middleware);

// Limite de tentativas de senha
app.post(["/login", "/admin/profile"], loginLimiter);

// Atualiza o usuário logado a cada requisição
app.use(currentUser);

// Variáveis disponíveis em todas as views
app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    res.locals.menuCategories = [];
    res.locals.csrfToken = "";
    next();
});

// Upload da imagem de destaque: só para usuário logado e antes da checagem CSRF
app.post(["/admin/articles/save", "/admin/articles/update/:id"], adminAuth, upload);

app.use(csrf);

app.use(async (req, res, next) => {
    res.locals.menuCategories = await Category.findAll({ order: [["title", "ASC"]] });
    next();
});

// Rotas
app.use("/", usersController);
app.use("/", adminController);
app.use("/", categoriesController);
app.use("/", articlesController);

// Página não encontrada
app.use((req, res) => {
    res.status(404).render("error", { message: "Página não encontrada." });
});

// Erros inesperados
app.use((error, req, res, next) => {
    console.log(error);
    if (res.headersSent) return next(error);
    res.locals.user ??= null;
    res.locals.menuCategories ??= [];
    res.locals.csrfToken ??= "";
    res.status(error.status || 500).render("error", { message: "Algo deu errado. Tente novamente." });
});

// Cria as tabelas que faltam e só então inicia o servidor
connection
    .sync()
    .then(() => session.store.sync())
    .then(() => {
        app.listen(PORT, (error) => {
            if (error) {
                console.log("Erro ao iniciar o servidor:", error.message);
                return;
            }
            console.log(`Servidor rodando em http://localhost:${PORT}`);
        });
    })
    .catch((error) => console.log("Erro ao conectar no banco:", error.message));
