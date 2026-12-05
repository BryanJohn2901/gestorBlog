const multer = require("multer");

// O arquivo fica na memória: só é gravado em disco depois de validado
const parser = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 3 * 1024 * 1024, files: 1, fields: 20, fieldSize: 2 * 1024 * 1024 }
}).single("image");

function upload(req, res, next) {
    parser(req, res, (error) => {
        if (!error) return next();
        res.status(400).send("Não foi possível enviar: a imagem passa de 3 MB ou o conteúdo é grande demais. Volte e tente novamente.");
    });
}

module.exports = upload;
