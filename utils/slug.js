const slugify = require("slugify");
const { Op } = require("sequelize");

// Gera um slug único para o model informado (ex.: "titulo", "titulo-2")
async function uniqueSlug(Model, title, ignoreId = null) {
    const base = slugify(title, { lower: true, strict: true, locale: "pt" }) || "item";
    let slug = base;

    for (let n = 2; ; n++) {
        const where = { slug };
        if (ignoreId) where.id = { [Op.ne]: ignoreId };
        if (!(await Model.findOne({ where }))) return slug;
        slug = `${base}-${n}`;
    }
}

module.exports = uniqueSlug;
