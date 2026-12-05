const sanitizeHtml = require("sanitize-html");

// Em produção, defina SITE_URL (ex.: https://meublog.com.br)
function siteUrl(req) {
    return (process.env.SITE_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
}

function plainText(html) {
    return sanitizeHtml(html.replace(/</g, " <"), { allowedTags: [], allowedAttributes: {} })
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, "&")
        .replace(/\s+/g, " ")
        .trim();
}

// Dados das meta tags da página do artigo
function articleSeo(req, article) {
    const base = siteUrl(req);
    const title = article.seoTitle || `${article.title} ‹ GuiaPress`;
    const description = article.seoDescription || plainText(article.body).slice(0, 156);
    const canonical = article.canonical || `${base}/articles/${article.slug}`;
    const image = article.image ? `${base}/uploads/${article.image}` : null;
    const hidden = article.noindex || article.status !== "public";

    const jsonLd = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Article",
        headline: article.title,
        description,
        image: image || undefined,
        datePublished: article.publishedAt || undefined,
        dateModified: article.updatedAt,
        mainEntityOfPage: canonical
    }).replace(/</g, "\\u003c");

    return { title, description, canonical, image, jsonLd, robots: hidden ? "noindex, nofollow" : "index, follow" };
}

module.exports = { siteUrl, articleSeo };
