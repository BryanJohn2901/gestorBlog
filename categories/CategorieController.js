const express = require("express");
const Category = require("./Category");
const Article = require("../articles/Article");
const adminAuth = require("../middlewares/adminAuth");
const adminOnly = require("../middlewares/adminOnly");
const uniqueSlug = require("../utils/slug");
const paginate = require("../utils/pagination");
const { excerpt } = require("../utils/html");

const router = express.Router();

// ---------- Área pública ----------

router.get("/categories", async (req, res) => {
    const categories = await Category.findAll({ order: [["title", "ASC"]] });
    res.render("categories", { categories });
});

router.get("/category/:slug", async (req, res, next) => {
    const category = await Category.findOne({ where: { slug: req.params.slug } });
    if (!category) return next();

    const result = await paginate(Article, req.query, {
        where: { categoryId: category.id, status: "public" },
        include: [Category],
        order: [["publishedAt", "DESC"], ["id", "DESC"]]
    });

    res.render("index", { heading: category.title, description: category.description, articles: result.rows, excerpt, ...result });
});

// ---------- Área administrativa ----------

router.use("/admin/categories", adminAuth, adminOnly);

function renderForm(res, category, error = null) {
    if (error) res.status(400);
    res.render("admin/categories/form", { category, error });
}

function readTitle(req) {
    return String(req.body.title || "").trim();
}

// Descrição é opcional: vazia vira NULL no banco
function readDescription(req) {
    return String(req.body.description || "").trim() || null;
}

function validate(title, description) {
    if (!title) return "Informe o título.";
    if (title.length > 200) return "Título muito longo (máximo 200 caracteres).";
    if (description && description.length > 1000) return "Descrição muito longa (máximo 1000 caracteres).";
    return null;
}

router.get("/admin/categories", async (req, res) => {
    const categories = await Category.findAll({ order: [["title", "ASC"]] });
    const error = req.query.error === "inuse"
        ? "Essa categoria tem artigos. Mova ou exclua os artigos antes."
        : null;
    res.render("admin/categories/index", { categories, error });
});

router.get("/admin/categories/new", (req, res) => {
    renderForm(res, { title: "", description: "" });
});

router.post("/admin/categories/save", async (req, res) => {
    const title = readTitle(req);
    const description = readDescription(req);
    const error = validate(title, description);
    if (error) return renderForm(res, { title, description }, error);

    await Category.create({ title, description, slug: await uniqueSlug(Category, title) });
    res.redirect("/admin/categories");
});

router.get("/admin/categories/edit/:id", async (req, res, next) => {
    const category = await Category.findByPk(req.params.id);
    if (!category) return next();
    renderForm(res, category);
});

router.post("/admin/categories/update/:id", async (req, res, next) => {
    const category = await Category.findByPk(req.params.id);
    if (!category) return next();

    const title = readTitle(req);
    const description = readDescription(req);
    const error = validate(title, description);
    if (error) return renderForm(res, { id: category.id, title, description }, error);

    await category.update({ title, description, slug: await uniqueSlug(Category, title, category.id) });
    res.redirect("/admin/categories");
});

router.post("/admin/categories/delete/:id", async (req, res, next) => {
    const category = await Category.findByPk(req.params.id);
    if (!category) return next();

    if (await Article.count({ where: { categoryId: category.id } })) {
        return res.redirect("/admin/categories?error=inuse");
    }

    await category.destroy();
    res.redirect("/admin/categories");
});

module.exports = router;
