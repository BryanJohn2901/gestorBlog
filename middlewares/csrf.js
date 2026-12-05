const crypto = require("crypto");

// Comparação em tempo constante
function sameToken(received, expected) {
    if (typeof received !== "string" || !expected) return false;
    const a = Buffer.from(received), b = Buffer.from(expected);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Proteção contra CSRF: todo formulário POST precisa enviar o token da sessão
function csrf(req, res, next) {
    if (req.method === "POST") {
        const token = req.body && req.body._csrf;
        if (!sameToken(token, req.session.csrfToken)) {
            return res.status(403).send("Sessão expirada. Volte, recarregue a página e tente novamente.");
        }
    }

    if (req.session.user || req.path === "/login") {
        req.session.csrfToken ??= crypto.randomBytes(32).toString("hex");
        res.locals.csrfToken = req.session.csrfToken;
    }

    next();
}

module.exports = csrf;
