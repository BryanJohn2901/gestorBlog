// Usar depois do adminAuth: libera apenas administradores
function adminOnly(req, res, next) {
    if (req.session.user.role === "admin") return next();
    res.status(403).render("error", { message: "Você não tem permissão para acessar esta página." });
}

module.exports = adminOnly;
