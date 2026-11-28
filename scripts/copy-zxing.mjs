// Barkod okuyucunun WebAssembly dosyasını public/ altına kopyalar.
// npm install sonrası otomatik çalışır (package.json → postinstall).
import { copyFile, mkdir } from "node:fs/promises";

await mkdir("public/zxing", { recursive: true });
await copyFile("node_modules/zxing-wasm/dist/reader/zxing_reader.wasm", "public/zxing/zxing_reader.wasm");
console.log("zxing_reader.wasm kopyalandı.");
