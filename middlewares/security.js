const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const { isProduction } = require("../config/env");

// Cabeçalhos de segurança, incluindo a política de conteúdo (CSP)
const headers = helmet({
    contentSecurityPolicy: {
        directives: {
            // Só roda JavaScript de arquivos do próprio site
            scriptSrc: ["'self'"],
            // O TinyMCE e a formatação dos artigos precisam de estilo inline
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "blob:", "http:", "https:"],
            fontSrc: ["'self'", "data:"],
            frameAncestors: ["'none'"],
            upgradeInsecureRequests: isProduction ? [] : null
        }
    },
    // HSTS só faz sentido com HTTPS
    strictTransportSecurity: isProduction
});

// Força bruta: 10 erros por IP a cada 15 minutos
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: "Muitas tentativas. Aguarde 15 minutos e tente novamente."
});

module.exports = { headers, loginLimiter };
