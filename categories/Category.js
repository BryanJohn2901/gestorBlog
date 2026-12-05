const Sequelize = require("sequelize");
const connection = require("../database/database");

const Category = connection.define("categories", {
    title: {
        type: Sequelize.STRING,
        allowNull: false
    },
    slug: {
        type: Sequelize.STRING,
        allowNull: false
    },
    // Campo opcional
    description: {
        type: Sequelize.TEXT,
        allowNull: true
    }
});

module.exports = Category;
