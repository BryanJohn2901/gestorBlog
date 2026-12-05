// Só permite o acesso de quem fez login
function adminAuth(req, res, next) {
    if (req.session.user) return next();
    res.redirect("/login");
}

module.exports = adminAuth;
