const Sequelize = require("sequelize");
const connection = require("../database/database");

const User = connection.define("users", {
    // Nome exibido nos artigos
    name: { type: Sequelize.STRING, allowNull: true },
    // admin: tudo | author: só escreve e gerencia os próprios artigos
    role: {
        type: Sequelize.ENUM("admin", "author"),
        allowNull: false,
        defaultValue: "author"
    },
    email: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true
    },
    password: {
        type: Sequelize.STRING,
        allowNull: false
    }
});

module.exports = User;
