// Kinly ikon üretici.
// Çalıştırmak için: npm run icons
// Kavanoz logosundan favicon, apple-touch-icon, Android (192/512/maskable) ikonlarını üretir.
import { writeFile, mkdir } from "node:fs/promises";
import sharp from "sharp";

const EMERALD = "#1F4B3D";

// Kavanoz çizimi (100x100 koordinat sistemi, merkezi 50,50).
const JAR = `
  <rect x="32" y="16" width="36" height="10" rx="4" fill="#F47C9C"/>
  <rect x="24" y="30" width="52" height="54" rx="14" fill="none" stroke="#E9F2EE" stroke-width="6"/>
  <path d="M50 72 C37 63 35 54 41 50 C45 47 50 50 50 53 C50 50 55 47 59 50 C65 54 63 63 50 72 Z" fill="#F47C9C"/>`;

// Kavanozu ortada, verilen oranda küçülterek yerleştirir.
const jarAt = (scale) =>
  `<g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${JAR}</g>`;

// Yuvarlak köşeli zümrüt kare (favicon ve genel ikon).
const rounded = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="22" fill="${EMERALD}"/>${jarAt(0.82)}</svg>`;

// Tam kare zemin: iPhone köşeleri kendisi yuvarlar.
const square = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="${EMERALD}"/>${jarAt(0.78)}</svg>`;

// Android "maskable": telefon ikonu daire/damla şeklinde kesebilir, logo güvenli alanda kalsın.
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="${EMERALD}"/>${jarAt(0.62)}</svg>`;

const png = (svg, size) =>
  sharp(Buffer.from(svg), { density: 600 }).resize(size, size).png().toBuffer();

// PNG'leri tek bir .ico dosyasında birleştirir (ICO formatı PNG içerik kabul eder).
function toIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const dir = Buffer.alloc(16 * images.length);
  let offset = 6 + dir.length;
  images.forEach(({ size, data }, i) => {
    const o = i * 16;
    dir.writeUInt8(size >= 256 ? 0 : size, o);
    dir.writeUInt8(size >= 256 ? 0 : size, o + 1);
    dir.writeUInt8(0, o + 2);
    dir.writeUInt8(0, o + 3);
    dir.writeUInt16LE(1, o + 4);
    dir.writeUInt16LE(32, o + 6);
    dir.writeUInt32LE(data.length, o + 8);
    dir.writeUInt32LE(offset, o + 12);
    offset += data.length;
  });
  return Buffer.concat([header, dir, ...images.map((im) => im.data)]);
}

await mkdir("public/icons", { recursive: true });
await mkdir("assets", { recursive: true });

await writeFile("assets/logo-icon.svg", rounded);
await writeFile("app/icon.svg", rounded);
await writeFile("app/apple-icon.png", await png(square, 180));
await writeFile("public/icons/icon-192.png", await png(rounded, 192));
await writeFile("public/icons/icon-512.png", await png(rounded, 512));
await writeFile("public/icons/icon-maskable-512.png", await png(maskable, 512));

const icoSizes = [16, 32, 48];
const icoImages = await Promise.all(
  icoSizes.map(async (size) => ({ size, data: await png(rounded, size) })),
);
await writeFile("app/favicon.ico", toIco(icoImages));

console.log("İkonlar üretildi.");
