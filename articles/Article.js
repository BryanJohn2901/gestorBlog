const Sequelize = require("sequelize");
const connection = require("../database/database");
const Category = require("../categories/Category");
const User = require("../users/User");

const Article = connection.define("articles", {
    title: {
        type: Sequelize.STRING,
        allowNull: false
    },
    slug: {
        type: Sequelize.STRING,
        allowNull: false
    },
    body: {
        type: Sequelize.TEXT("medium"),
        allowNull: false
    },
    status: {
        type: Sequelize.ENUM("public", "draft", "private"),
        allowNull: false,
        defaultValue: "public"
    },
    publishedAt: { type: Sequelize.DATE, allowNull: true },

    // Imagem de destaque (nome do arquivo em public/uploads)
    image: { type: Sequelize.STRING, allowNull: true },
    imageAlt: { type: Sequelize.STRING, allowNull: true },

    // SEO (todos opcionais)
    seoTitle: { type: Sequelize.STRING, allowNull: true },
    seoDescription: { type: Sequelize.STRING(320), allowNull: true },
    focusKeyword: { type: Sequelize.STRING, allowNull: true },
    canonical: { type: Sequelize.STRING(500), allowNull: true },
    noindex: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false }
});

// Uma categoria tem muitos artigos e cada artigo pertence a uma categoria.
// RESTRICT impede apagar uma categoria que ainda tem artigos.
const foreignKey = { name: "categoryId", allowNull: false };
Category.hasMany(Article, { foreignKey, onDelete: "RESTRICT" });
Article.belongsTo(Category, { foreignKey, onDelete: "RESTRICT" });

// Autor do artigo
const authorKey = { name: "userId", allowNull: true };
User.hasMany(Article, { foreignKey: authorKey, onDelete: "RESTRICT" });
Article.belongsTo(User, { foreignKey: authorKey, onDelete: "RESTRICT" });

module.exports = Article;
