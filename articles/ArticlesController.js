const express = require("express");
const Article = require("./Article");
const Category = require("../categories/Category");
const User = require("../users/User");
const { canManage, ownArticles } = require("../utils/permissions");
const { readFilters, articleWhere } = require("../utils/filters");
const adminAuth = require("../middlewares/adminAuth");
const uniqueSlug = require("../utils/slug");
const paginate = require("../utils/pagination");
const { cleanHtml, excerpt } = require("../utils/html");
const { saveImage, removeImage, detectImage } = require("../utils/images");
const { articleSeo, siteUrl } = require("../utils/seo");

const router = express.Router();

// ---------- Área pública ----------

async function listArticles(req, res) {
    const result = await paginate(Article, req.query, {
        where: { status: "public" },
        include: [Category],
        order: [["publishedAt", "DESC"], ["id", "DESC"]]
    });
    res.render("index", { heading: "Últimos artigos", articles: result.rows, excerpt, ...result });
}

router.get("/", listArticles);
router.get("/articles", listArticles);

router.get("/articles/:slug", async (req, res, next) => {
    const article = await Article.findOne({
        where: { slug: req.params.slug },
        // Só o nome do autor: nunca carregar e-mail ou senha na área pública
        include: [Category, { model: User, attributes: ["name"] }]
    });
    // Rascunho e privado só aparecem para quem está logado
    if (!article || (article.status !== "public" && !canManage(req.session.user, article))) return next();
    res.render("article", { article, seo: articleSeo(req, article) });
});

router.get("/sitemap.xml", async (req, res) => {
    const articles = await Article.findAll({
        where: { status: "public", noindex: false },
        order: [["publishedAt", "DESC"]]
    });
    const base = siteUrl(req);
    const urls = [`<url><loc>${base}/</loc></url>`].concat(articles.map((article) =>
        `<url><loc>${base}/articles/${article.slug}</loc><lastmod>${article.updatedAt.toISOString()}</lastmod></url>`));

    res.type("application/xml").send(
        `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`);
});

router.get("/robots.txt", (req, res) => {
    res.type("text/plain").send(`User-agent: *\nDisallow: /admin\nSitemap: ${siteUrl(req)}/sitemap.xml\n`);
});

// ---------- Área administrativa ----------

router.use("/admin/articles", adminAuth);

async function renderForm(res, article, error = null) {
    const categories = await Category.findAll({ order: [["title", "ASC"]] });
    if (error) res.status(400);
    res.render("admin/articles/form", { article, categories, error });
}

const STATUSES = ["public", "draft", "private"];

function readForm(req) {
    const text = (name) => String(req.body?.[name] || "").trim();
    const optional = (name) => text(name) || null;

    return {
        title: text("title"),
        body: cleanHtml(text("body")).trim(),
        categoryId: Number(req.body.categoryId) || null,
        status: STATUSES.includes(req.body.status) ? req.body.status : "draft",
        slug: text("slug"),
        imageAlt: optional("imageAlt"),
        seoTitle: optional("seoTitle"),
        seoDescription: optional("seoDescription"),
        focusKeyword: optional("focusKeyword"),
        canonical: optional("canonical"),
        noindex: req.body.noindex === "1"
    };
}

async function validate(data, file) {
    if (!data.title) return "Informe o título.";
    if (data.title.length > 200) return "Título muito longo (máximo 200 caracteres).";
    // Rascunho pode ficar sem conteúdo
    if (!data.body && data.status !== "draft") return "Escreva o conteúdo do artigo.";
    if (!data.categoryId || !(await Category.findByPk(data.categoryId))) return "Escolha uma categoria.";
    if (data.slug.length > 200) return "Slug muito longo.";
    if ([data.imageAlt, data.seoTitle, data.focusKeyword].some((v) => v && v.length > 200)) {
        return "Texto alternativo, título SEO e palavra-chave aceitam até 200 caracteres.";
    }
    if (data.seoDescription && data.seoDescription.length > 320) return "Meta descrição muito longa (máximo 320).";
    if (data.canonical && (data.canonical.length > 500 || !/^https?:\/\/\S+$/i.test(data.canonical))) {
        return "A URL canônica precisa começar com http:// ou https://";
    }
    if (file && !detectImage(file.buffer)) return "A imagem precisa ser JPG, PNG, GIF ou WEBP.";
    return null;
}

// Data da primeira publicação (rascunho não tem)
function publicationDate(status, current = null) {
    return current || (status === "draft" ? null : new Date());
}

router.get("/admin/articles", async (req, res) => {
    const user = req.session.user;
    const filters = readFilters(req.query);

    const [result, total, categories, authors] = await Promise.all([
        paginate(Article, req.query, {
            where: articleWhere(user, filters),
            include: [Category, { model: User, attributes: ["name", "email"] }],
            order: [["id", "DESC"]]
        }),
        Article.count({ where: ownArticles(user) }),
        Category.findAll({ order: [["title", "ASC"]] }),
        // Só o administrador filtra por autor
        user.role === "admin"
            ? User.findAll({ attributes: ["id", "name", "email"], order: [["name", "ASC"]] })
            : []
    ]);

    res.render("admin/articles/index", { ...result, articles: result.rows, total, categories, authors, filters });
});

router.get("/admin/articles/new", async (req, res) => {
    await renderForm(res, { title: "", body: "", categoryId: null, status: "public", slug: "" });
});

router.post("/admin/articles/save", async (req, res) => {
    const data = readForm(req);
    const error = await validate(data, req.file);
    if (error) return renderForm(res, data, error);

    await Article.create({
        ...data,
        slug: await uniqueSlug(Article, data.slug || data.title),
        publishedAt: publicationDate(data.status),
        userId: req.session.user.id,
        image: req.file ? await saveImage(req.file) : null
    });
    res.redirect("/admin/articles");
});

router.get("/admin/articles/edit/:id", async (req, res, next) => {
    const article = await Article.findByPk(req.params.id);
    if (!article || !canManage(req.session.user, article)) return next();
    await renderForm(res, article);
});

router.post("/admin/articles/update/:id", async (req, res, next) => {
    const article = await Article.findByPk(req.params.id);
    if (!article || !canManage(req.session.user, article)) return next();

    const data = readForm(req);
    const error = await validate(data, req.file);
    if (error) return renderForm(res, { ...data, id: article.id, image: article.image }, error);

    const oldImage = article.image;
    let image = req.body.removeImage === "1" ? null : oldImage;
    if (req.file) image = await saveImage(req.file);

    await article.update({
        ...data,
        // O link só muda se o slug for alterado no formulário
        slug: data.slug && data.slug !== article.slug
            ? await uniqueSlug(Article, data.slug, article.id)
            : article.slug,
        publishedAt: publicationDate(data.status, article.publishedAt),
        image
    });
    if (oldImage && oldImage !== image) await removeImage(oldImage);
    res.redirect("/admin/articles");
});

router.post("/admin/articles/delete/:id", async (req, res, next) => {
    const article = await Article.findByPk(req.params.id);
    if (!article || !canManage(req.session.user, article)) return next();

    await article.destroy();
    if (article.image) await removeImage(article.image);
    res.redirect("/admin/articles");
});

module.exports = router;
