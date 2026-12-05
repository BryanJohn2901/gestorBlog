// Cria (ou troca a senha de) um administrador: npm run criar-admin
const readline = require("readline");
const { Writable } = require("stream");
const bcrypt = require("bcryptjs");
const connection = require("../database/database");
const User = require("./User");

async function main() {
    // Saída "muda" para a senha não aparecer na tela
    const muted = new Writable({ write: (chunk, encoding, done) => done() });
    const rl = readline.createInterface({
        input: process.stdin,
        output: muted,
        terminal: Boolean(process.stdin.isTTY)
    });
    const lines = rl[Symbol.asyncIterator]();

    const ask = async (question) => {
        process.stdout.write(question);
        const { value = "" } = await lines.next();
        process.stdout.write("\n");
        return value;
    };

    const email = (await ask("E-mail (não aparece ao digitar): ")).trim().toLowerCase();
    const password = await ask("Senha (mínimo 8 caracteres, não aparece): ");
    rl.close();

    if (!email.includes("@") || password.length < 8) {
        throw new Error("E-mail inválido ou senha com menos de 8 caracteres.");
    }

    await User.sync();
    const hash = await bcrypt.hash(password, 10);
    const user = await User.findOne({ where: { email } });

    if (user) await user.update({ password: hash, role: "admin" });
    else await User.create({ email, password: hash, role: "admin" });

    console.log(user ? "Senha atualizada." : "Administrador criado.");
}

main()
    .catch((error) => {
        console.log("Erro:", error.message);
        process.exitCode = 1;
    })
    .finally(() => connection.close());
