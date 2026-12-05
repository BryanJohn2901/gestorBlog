const express = require("express");
const Article = require("../articles/Article");
const Category = require("../categories/Category");
const adminAuth = require("../middlewares/adminAuth");
const { ownArticles } = require("../utils/permissions");

const router = express.Router();

// Painel inicial da área administrativa
router.get("/admin", adminAuth, async (req, res) => {
    const [articleCount, categoryCount, recent] = await Promise.all([
        Article.count({ where: ownArticles(req.session.user) }),
        Category.count(),
        Article.findAll({ where: ownArticles(req.session.user), order: [["id", "DESC"]], limit: 5 })
    ]);

    res.render("admin/dashboard", { articleCount, categoryCount, recent });
});

module.exports = router;
