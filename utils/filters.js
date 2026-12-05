const { Op } = require("sequelize");
const { ownArticles } = require("./permissions");

const STATUSES = ["public", "draft", "private"];

// Lê os filtros da URL da lista de artigos
function readFilters(query) {
    return {
        q: String(query.q || "").trim().slice(0, 200),
        category: Number(query.category) || null,
        status: STATUSES.includes(query.status) ? query.status : "",
        author: Number(query.author) || null
    };
}

function articleWhere(user, filters) {
    const where = {};
    // % e _ digitados são procurados como texto, não como curinga
    if (filters.q) where.title = { [Op.like]: `%${filters.q.replace(/[\\%_]/g, "\\$&")}%` };
    if (filters.category) where.categoryId = filters.category;
    if (filters.status) where.status = filters.status;
    if (filters.author) where.userId = filters.author;

    // Por último: o autor nunca enxerga além dos próprios artigos
    return { ...where, ...ownArticles(user) };
}

module.exports = { readFilters, articleWhere };
