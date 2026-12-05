// Adiciona às tabelas existentes as colunas novas dos models: npm run atualizar-banco
// Não apaga nem altera colunas e dados que já existem.
const connection = require("./database");
require("../categories/Category");
require("../articles/Article");
require("../users/User");

async function main() {
    await connection.sync();
    const queryInterface = connection.getQueryInterface();
    // Quem já existia antes dos perfis era administrador
    const hadRoles = Boolean((await queryInterface.describeTable("users")).role);

    for (const model of Object.values(connection.models)) {
        const table = model.getTableName();
        const columns = await queryInterface.describeTable(table);

        for (const attribute of Object.values(model.getAttributes())) {
            if (columns[attribute.field]) continue;
            await queryInterface.addColumn(table, attribute.field, attribute);
            console.log(`Coluna criada: ${table}.${attribute.field}`);
        }
    }

    if (!hadRoles) await connection.query("UPDATE users SET role = 'admin'");
    // Artigos sem autor ficam com o primeiro administrador
    await connection.query("UPDATE articles SET userId = (SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1) WHERE userId IS NULL");

    // Artigos antigos passam a ter data de publicação
    await connection.query("UPDATE articles SET publishedAt = createdAt WHERE publishedAt IS NULL AND status <> 'draft'");
    console.log("Banco atualizado.");
}

main()
    .catch((error) => {
        console.log("Erro:", error.message);
        process.exitCode = 1;
    })
    .finally(() => connection.close());
