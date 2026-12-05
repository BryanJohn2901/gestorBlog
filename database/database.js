require("../config/env");
const Sequelize = require("sequelize");

// Credenciais vêm do arquivo .env, nunca ficam no código
const connection = new Sequelize(
    process.env.DB_NAME || "guiapress",
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST || "localhost",
        dialect: "mysql",
        timezone: "-03:00",
        // Não escreve os comandos SQL (com dados) no terminal
        logging: false
    }
);

module.exports = connection;
