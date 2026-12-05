// Carrega o arquivo .env (variáveis já definidas no ambiente têm prioridade)
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", ".env");
if (fs.existsSync(file)) process.loadEnvFile(file);

const isProduction = process.env.NODE_ENV === "production";

const required = ["DB_USER", "DB_PASSWORD"];
// Em produção, nada de valor sorteado ou deduzido da requisição
if (isProduction) required.push("SESSION_SECRET", "SITE_URL");

const missing = required.filter((name) => !process.env[name]);
if (missing.length) {
    throw new Error(`Defina no arquivo .env: ${missing.join(", ")} (veja .env.example)`);
}

module.exports = { isProduction };
