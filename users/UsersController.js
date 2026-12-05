const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("./User");
const Article = require("../articles/Article");
const adminAuth = require("../middlewares/adminAuth");
const adminOnly = require("../middlewares/adminOnly");
const { sessionUser } = require("../middlewares/currentUser");

const router = express.Router();

// Usado quando o e-mail não existe, para a resposta demorar o mesmo tempo
const DUMMY_HASH = bcrypt.hashSync("senha-inexistente", 10);

router.get("/login", (req, res) => {
    if (req.session.user) return res.redirect("/admin");
    res.render("login", { error: null });
});

router.post("/login", async (req, res, next) => {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const user = await User.findOne({ where: { email } });

    const matches = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

    if (!user || !matches) {
        // Registro para auditoria (sem e-mail nem senha)
        console.log(`Login recusado: ${new Date().toISOString()} ip=${req.ip}`);
        return res.status(401).render("login", { error: "E-mail ou senha incorretos." });
    }

    // Nova sessão após o login (evita fixação de sessão)
    req.session.regenerate((error) => {
        if (error) return next(error);
        req.session.user = sessionUser(user);
        res.redirect("/admin");
    });
});

router.post("/logout", (req, res, next) => {
    req.session.destroy((error) => {
        if (error) return next(error);
        res.redirect("/");
    });
});

// ---------- Gestão de usuários (somente administrador) ----------

router.use("/admin/users", adminAuth, adminOnly);

const ROLES = ["admin", "author"];

function readUser(req) {
    return {
        name: String(req.body.name || "").trim(),
        email: String(req.body.email || "").trim().toLowerCase(),
        role: ROLES.includes(req.body.role) ? req.body.role : "author"
    };
}

function checkPassword(password) {
    if (password.length < 8) return "A senha precisa de pelo menos 8 caracteres.";
    // O bcrypt ignora o que passa de 72 bytes
    if (Buffer.byteLength(password) > 72) return "Senha longa demais (máximo 72 caracteres).";
    return null;
}

async function validateUser(data, password, id = null) {
    if (!data.name || data.name.length > 100) return "Informe o nome (até 100 caracteres).";
    if (data.email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return "E-mail inválido.";
    const other = await User.findOne({ where: { email: data.email } });
    if (other && other.id !== id) return "Já existe um usuário com esse e-mail.";
    // Na edição, senha vazia mantém a atual
    return id && !password ? null : checkPassword(password);
}

function renderUserForm(res, account, error = null) {
    if (error) res.status(400);
    res.render("admin/users/form", { account, error });
}

router.get("/admin/users", async (req, res) => {
    const users = await User.findAll({
        attributes: ["id", "name", "email", "role"],
        order: [["id", "ASC"]]
    });
    const counts = await Promise.all(users.map((user) => Article.count({ where: { userId: user.id } })));
    res.render("admin/users/index", { users, counts });
});

router.get("/admin/users/new", (req, res) => {
    renderUserForm(res, { name: "", email: "", role: "author" });
});

router.post("/admin/users/save", async (req, res) => {
    const data = readUser(req);
    const password = String(req.body.password || "");
    const error = await validateUser(data, password);
    if (error) return renderUserForm(res, data, error);

    await User.create({ ...data, password: await bcrypt.hash(password, 10) });
    res.redirect("/admin/users");
});

router.get("/admin/users/edit/:id", async (req, res, next) => {
    const account = await User.findByPk(req.params.id);
    if (!account) return next();
    renderUserForm(res, account);
});

router.post("/admin/users/update/:id", async (req, res, next) => {
    const account = await User.findByPk(req.params.id);
    if (!account) return next();

    const data = readUser(req);
    const password = String(req.body.password || "");
    const self = account.id === req.session.user.id;
    // Ninguém tira o próprio acesso: sempre sobra um administrador
    if (self) data.role = "admin";

    const error = await validateUser(data, password, account.id);
    if (error) return renderUserForm(res, { ...data, id: account.id }, error);

    if (password) data.password = await bcrypt.hash(password, 10);
    await account.update(data);
    if (self) req.session.user = sessionUser(account);
    res.redirect("/admin/users");
});

router.post("/admin/users/delete/:id", async (req, res, next) => {
    const account = await User.findByPk(req.params.id);
    if (!account) return next();
    if (account.id === req.session.user.id) return res.redirect("/admin/users");

    // Os artigos não são apagados: passam para quem está excluindo
    await Article.update({ userId: req.session.user.id }, { where: { userId: account.id } });
    await account.destroy();
    res.redirect("/admin/users");
});

// ---------- Meu perfil (qualquer usuário logado) ----------

function renderProfile(res, name, error = null, success = null) {
    if (error) res.status(400);
    res.render("admin/profile", { name, error, success });
}

router.get("/admin/profile", adminAuth, (req, res) => {
    renderProfile(res, req.session.user.name || "", null, req.query.saved ? "Perfil atualizado." : null);
});

router.post("/admin/profile", adminAuth, async (req, res) => {
    const account = await User.findByPk(req.session.user.id);
    const name = String(req.body.name || "").trim();
    const current = String(req.body.currentPassword || "");
    const password = String(req.body.password || "");

    if (!name || name.length > 100) return renderProfile(res, name, "Informe o nome (até 100 caracteres).");

    const data = { name };
    if (password) {
        if (!(await bcrypt.compare(current, account.password))) {
            return renderProfile(res, name, "Senha atual incorreta.");
        }
        const error = checkPassword(password);
        if (error) return renderProfile(res, name, error);
        data.password = await bcrypt.hash(password, 10);
    }

    await account.update(data);
    req.session.user = sessionUser(account);
    res.redirect("/admin/profile?saved=1");
});

module.exports = router;
