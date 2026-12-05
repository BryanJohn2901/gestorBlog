// Prévia do Google, contadores e análise de SEO (inspirado no Yoast)
(() => {
    const field = (id) => document.getElementById(id);
    const titleInput = document.querySelector('[name="title"]');

    // Compara textos sem diferenciar maiúsculas e acentos
    const normalize = (text) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
    const slugify = (text) => normalize(text).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    const shorten = (text, size) => (text.length > size ? text.slice(0, size) + "..." : text);

    function update() {
        const editor = window.tinymce && tinymce.get("body");
        const html = editor && editor.initialized ? editor.getContent() : field("body").value;
        const content = new DOMParser().parseFromString(html, "text/html").body;
        const text = (content.innerText || content.textContent).replace(/\s+/g, " ").trim();

        const title = field("seoTitle").value.trim() || titleInput.value.trim();
        const description = field("seoDescription").value.trim();
        const slug = slugify(field("slug").value || titleInput.value);
        const keyword = normalize(field("focusKeyword").value);
        const words = text ? text.split(" ").length : 0;
        const firstParagraph = content.querySelector("p")?.textContent || "";
        const hasImage = Boolean(field("image-preview").getAttribute("src"));

        field("preview-title").textContent = shorten(title || "Título do artigo", 60) + " ‹ GuiaPress";
        field("preview-slug").textContent = slug;
        field("preview-description").textContent = shorten(description || text, 156);
        field("title-count").textContent = title.length;
        field("description-count").textContent = description.length;

        const checks = [
            [Boolean(keyword), "Frase-chave de foco definida"],
            [title.length >= 30 && title.length <= 60, "Título SEO entre 30 e 60 caracteres"],
            [description.length >= 120 && description.length <= 156, "Meta descrição entre 120 e 156 caracteres"],
            [keyword && normalize(title).includes(keyword), "Frase-chave no título SEO"],
            [keyword && normalize(description).includes(keyword), "Frase-chave na meta descrição"],
            [keyword && slug.includes(slugify(keyword)), "Frase-chave no slug"],
            [keyword && normalize(firstParagraph).includes(keyword), "Frase-chave no primeiro parágrafo"],
            [words >= 300, `Conteúdo com pelo menos 300 palavras (atual: ${words})`],
            [content.querySelector("a[href]") !== null, "Conteúdo tem pelo menos um link"],
            [hasImage && field("imageAlt").value.trim() !== "", "Imagem de destaque com texto alternativo"]
        ];

        field("seo-checks").replaceChildren(...checks.map(([ok, label]) => {
            const item = document.createElement("li");
            item.className = ok ? "ok" : "bad";
            item.textContent = label;
            return item;
        }));
    }

    field("image").addEventListener("change", (event) => {
        const file = event.target.files[0];
        if (!file) return;
        if (file.size > 3 * 1024 * 1024) {
            event.target.setCustomValidity("A imagem passa de 3 MB.");
            event.target.reportValidity();
            return;
        }
        event.target.setCustomValidity("");
        field("image-preview").src = URL.createObjectURL(file);
        field("image-preview").hidden = false;
        update();
    });

    field("article-form").addEventListener("input", update);
    document.addEventListener("body-changed", update);
    update();
})();
