import fs from "fs";
import path from "path";

const distDir = path.resolve("frontend", "dist");
const extDir = path.resolve("extension");

if (!fs.existsSync(distDir)) {
  console.error("frontend/dist does not exist. Please run 'npm --prefix frontend run build' first.");
  process.exit(1);
}

// 1. Copy assets directory
const srcAssets = path.join(distDir, "assets");
const destAssets = path.join(extDir, "assets");
if (fs.existsSync(srcAssets)) {
  fs.cpSync(srcAssets, destAssets, { recursive: true });
  console.log("Copied assets to extension/assets");
}

// 2. Copy SVGs
["favicon.svg", "icons.svg"].forEach((file) => {
  const src = path.join(distDir, file);
  const dest = path.join(extDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`Copied ${file} to extension/`);
  }
});

// 3. Copy and adjust index.html for relative paths
const srcIndex = path.join(distDir, "index.html");
const destIndex = path.join(extDir, "index.html");
if (fs.existsSync(srcIndex)) {
  let html = fs.readFileSync(srcIndex, "utf8");
  // Replace absolute leading slashes /assets with ./assets
  html = html.replace(/src="\/assets\//g, 'src="./assets/');
  html = html.replace(/href="\/assets\//g, 'href="./assets/');
  html = html.replace(/href="\/favicon\.svg"/g, 'href="./favicon.svg"');
  fs.writeFileSync(destIndex, html, "utf8");
  console.log("Created extension/index.html with relative asset paths");
}

console.log("TaxSoln Extension synced successfully!");
