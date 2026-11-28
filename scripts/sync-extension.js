import fs from "fs";
import path from "path";

const extDir = path.resolve("extension");
const distDir = path.join(extDir, "dist");

if (!fs.existsSync(distDir)) {
  console.error("extension/dist does not exist. Please run 'npm --prefix extension run build' first.");
  process.exit(1);
}

// 1. Ensure dist/index.html has relative asset paths
const distIndex = path.join(distDir, "index.html");
if (fs.existsSync(distIndex)) {
  let html = fs.readFileSync(distIndex, "utf8");
  html = html.replace(/src="\/assets\//g, 'src="./assets/');
  html = html.replace(/href="\/assets\//g, 'href="./assets/');
  html = html.replace(/href="\/favicon\.svg"/g, 'href="./favicon.svg"');
  fs.writeFileSync(distIndex, html, "utf8");
  console.log("Adjusted extension/dist/index.html for relative asset paths");
}

// 2. Copy manifest.json, background.js, and icons to dist/
const filesToSync = ["manifest.json", "background.js", "favicon.svg", "icons.svg"];
filesToSync.forEach((file) => {
  const src = path.join(extDir, file);
  const dest = path.join(distDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
  }
});

const srcIcons = path.join(extDir, "icons");
const destIcons = path.join(distDir, "icons");
if (fs.existsSync(srcIcons)) {
  fs.cpSync(srcIcons, destIcons, { recursive: true });
}

console.log("BookEZ Extension synced successfully in extension/ and extension/dist/!");
