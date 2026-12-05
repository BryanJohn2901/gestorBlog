const sanitizeHtml = require("sanitize-html");

// Remove scripts e outros conteúdos perigosos do HTML vindo do editor
function cleanHtml(html) {
    return sanitizeHtml(html, {
        allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "h1", "h2", "s", "sup", "sub"]),
        allowedAttributes: {
            a: ["href", "title", "target", "rel"],
            img: ["src", "alt", "title", "width", "height"],
            td: ["colspan", "rowspan", "style"],
            th: ["colspan", "rowspan", "style"],
            "*": ["style"]
        },
        allowedStyles: {
            "*": {
                "text-align": [/^(left|right|center|justify)$/],
                "text-decoration": [/^(underline|line-through)$/],
                "padding-left": [/^\d+px$/]
            }
        },
        allowedSchemes: ["http", "https", "mailto"],
        // Link que abre em nova aba não ganha acesso à página de origem
        transformTags: {
            a: (tagName, attribs) => ({
                tagName,
                attribs: attribs.target ? { ...attribs, rel: "noopener noreferrer" } : attribs
            })
        }
    });
}

// Resumo em texto puro (já escapado) para as listagens
function excerpt(html, size = 200) {
    const text = sanitizeHtml(html.replace(/</g, " <"), { allowedTags: [], allowedAttributes: {} })
        .replace(/\s+/g, " ")
        .trim();

    // Evita cortar uma entidade HTML (ex.: &amp;) no meio
    return text.length > size ? text.slice(0, size).replace(/&[^;\s]*$/, "") + "..." : text;
}

module.exports = { cleanHtml, excerpt };
