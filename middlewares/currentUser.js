const User = require("../users/User");

// Dados guardados na sessão. O "stamp" muda quando a senha muda.
function sessionUser(user) {
    return { id: user.id, email: user.email, name: user.name, role: user.role, stamp: user.password.slice(-16) };
}

// Exclusão de usuário, troca de perfil ou de senha valem na hora
async function currentUser(req, res, next) {
    if (!req.session.user) return next();

    const user = await User.findByPk(req.session.user.id);
    if (!user || user.password.slice(-16) !== req.session.user.stamp) {
        delete req.session.user;
    } else {
        req.session.user = sessionUser(user);
    }
    next();
}

module.exports = currentUser;
module.exports.sessionUser = sessionUser;
