// Administrador gerencia tudo; autor, apenas os próprios artigos
function canManage(user, article) {
    return Boolean(user) && (user.role === "admin" || article.userId === user.id);
}

// Filtro de listagem conforme o perfil
function ownArticles(user) {
    return user.role === "admin" ? {} : { userId: user.id };
}

module.exports = { canManage, ownArticles };
