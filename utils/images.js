const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");

const UPLOAD_DIR = path.join(__dirname, "..", "public", "uploads");

// Confere o conteúdo do arquivo (a extensão e o tipo informados podem mentir)
function detectImage(buffer) {
    const hex = buffer.subarray(0, 8).toString("hex");
    if (hex.startsWith("ffd8ff")) return "jpg";
    if (hex === "89504e470d0a1a0a") return "png";
    if (buffer.subarray(0, 4).toString() === "GIF8") return "gif";
    if (buffer.subarray(0, 4).toString() === "RIFF" && buffer.subarray(8, 12).toString() === "WEBP") return "webp";
    return null;
}

async function saveImage(file) {
    const name = `${crypto.randomUUID()}.${detectImage(file.buffer)}`;
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
    return name;
}

async function removeImage(name) {
    await fs.rm(path.join(UPLOAD_DIR, path.basename(name)), { force: true });
}

module.exports = { detectImage, saveImage, removeImage };
