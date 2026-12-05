const PER_PAGE = 20;

// Busca uma página de registros e informa os totais
async function paginate(Model, query, options = {}) {
    const requested = Math.max(parseInt(query.page, 10) || 1, 1);
    const count = await Model.count({ where: options.where });
    const totalPages = Math.max(Math.ceil(count / PER_PAGE), 1);
    // Página além do fim (ex.: depois de excluir) mostra a última
    const page = Math.min(requested, totalPages);

    const rows = await Model.findAll({ ...options, limit: PER_PAGE, offset: (page - 1) * PER_PAGE });

    return { rows, count, page, totalPages };
}

module.exports = paginate;
