tinymce.init({
    selector: "#body",
    license_key: "gpl",
    language: "pt-BR",
    language_url: "/tinymce-langs/pt-BR.js",
    height: 500,
    menubar: false,
    branding: false,
    plugins: "lists link image table code",
    toolbar: "undo redo | blocks | bold italic underline strikethrough | bullist numlist blockquote | alignleft aligncenter alignright | link image table | code",
    paste_data_images: false,
    convert_urls: false,
    setup: (editor) => editor.on("init input change undo redo", () => document.dispatchEvent(new Event("body-changed")))
});
