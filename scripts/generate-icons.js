import fs from "fs";
import path from "path";
import zlib from "zlib";

function createPNG(width, height, drawFn) {
  // RGBA buffer: 4 bytes per pixel
  const rowSize = width * 4;
  const rawBuffer = Buffer.alloc((rowSize + 1) * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * (rowSize + 1);
    rawBuffer[rowOffset] = 0; // Filter type: 0 (None)
    for (let x = 0; x < width; x++) {
      const pixelOffset = rowOffset + 1 + x * 4;
      const [r, g, b, a] = drawFn(x, y, width, height);
      rawBuffer[pixelOffset] = r;
      rawBuffer[pixelOffset + 1] = g;
      rawBuffer[pixelOffset + 2] = b;
      rawBuffer[pixelOffset + 3] = a;
    }
  }

  const idatData = zlib.deflateSync(rawBuffer);

  function crc32(buf) {
    let crc = -1;
    for (let i = 0; i < buf.length; i++) {
      let byte = buf[i];
      for (let j = 0; j < 8; j++) {
        const bit = (crc ^ byte) & 1;
        crc = (crc >>> 1) ^ (bit ? 0xedb88320 : 0);
        byte >>>= 1;
      }
    }
    return (crc ^ -1) >>> 0;
  }

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, "ascii");
    const crcBuf = Buffer.alloc(4);
    const toCrc = Buffer.concat([typeBuf, data]);
    crcBuf.writeUInt32BE(crc32(toCrc), 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // Bit depth: 8
  ihdrData[9] = 6; // Color type: RGBA (6)
  ihdrData[10] = 0; // Compression
  ihdrData[11] = 0; // Filter
  ihdrData[12] = 0; // Interlace

  const ihdrChunk = makeChunk("IHDR", ihdrData);
  const idatChunk = makeChunk("IDAT", idatData);
  const iendChunk = makeChunk("IEND", Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// Draw BookEZ Icon: Indigo Rounded Square + White "T" + Emerald Status Dot
function drawBookEZ(x, y, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  const cornerRadius = w * 0.22;

  // Check if inside rounded rectangle
  const isInsideRoundedRect = () => {
    const minX = cornerRadius;
    const maxX = w - cornerRadius;
    const minY = cornerRadius;
    const maxY = h - cornerRadius;

    if (x >= minX && x <= maxX) return y >= 0 && y < h;
    if (y >= minY && y <= maxY) return x >= 0 && x < w;

    // Corners
    const distSq = (px, py) => (x - px) ** 2 + (y - py) ** 2;
    const rSq = cornerRadius ** 2;

    if (x < minX && y < minY) return distSq(minX, minY) <= rSq;
    if (x > maxX && y < minY) return distSq(maxX, minY) <= rSq;
    if (x < minX && y > maxY) return distSq(minX, maxY) <= rSq;
    if (x > maxX && y > maxY) return distSq(maxX, maxY) <= rSq;
    return false;
  };

  if (!isInsideRoundedRect()) {
    return [0, 0, 0, 0]; // Transparent outside
  }

  // Emerald status dot on top right
  const dotRadius = w * 0.12;
  const dotCenterX = w * 0.82;
  const dotCenterY = h * 0.18;
  const distToDot = Math.hypot(x - dotCenterX, y - dotCenterY);
  if (distToDot <= dotRadius && w >= 32) {
    if (distToDot >= dotRadius - 1.2) {
      return [79, 70, 229, 255]; // Indigo border
    }
    return [16, 185, 129, 255]; // Emerald #10b981
  }

  // Draw Letter 'B' (BookEZ)
  const stemX1 = w * 0.26;
  const stemX2 = w * 0.40;
  const topY1 = h * 0.22;
  const botY2 = h * 0.78;
  const midY1 = h * 0.46;
  const midY2 = h * 0.54;

  const isStem = x >= stemX1 && x <= stemX2 && y >= topY1 && y <= botY2;
  const isTopBar = x >= stemX1 && x <= w * 0.65 && y >= topY1 && y <= topY1 + h * 0.12;
  const isMidBar = x >= stemX1 && x <= w * 0.65 && y >= midY1 && y <= midY2;
  const isBotBar = x >= stemX1 && x <= w * 0.65 && y >= botY2 - h * 0.12 && y <= botY2;

  // Upper loop right curve
  const rTop = (midY1 - topY1) / 2;
  const cyTop = topY1 + rTop;
  const cxTop = w * 0.55;
  const dTop = Math.hypot(x - cxTop, y - cyTop);
  const isUpperLoop = dTop <= rTop + w * 0.08 && dTop >= rTop - w * 0.06 && x >= cxTop && y >= topY1 && y <= midY2;

  // Lower loop right curve
  const rBot = (botY2 - midY2) / 2;
  const cyBot = midY2 + rBot;
  const cxBot = w * 0.55;
  const dBot = Math.hypot(x - cxBot, y - cyBot);
  const isLowerLoop = dBot <= rBot + w * 0.08 && dBot >= rBot - w * 0.06 && x >= cxBot && y >= midY1 && y <= botY2;

  if (isStem || isTopBar || isMidBar || isBotBar || isUpperLoop || isLowerLoop) {
    return [255, 255, 255, 255]; // Crisp White
  }

  // Indigo 600 gradient background (#4f46e5 to #4338ca)
  const grad = y / h;
  const r = Math.round(79 - grad * 12);
  const g = Math.round(70 - grad * 14);
  const b = Math.round(229 - grad * 27);

  return [r, g, b, 255];
}

const iconsDir = path.resolve("extension", "icons");
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

[16, 32, 48, 128].forEach((size) => {
  const buf = createPNG(size, size, drawBookEZ);
  const outPath = path.join(iconsDir, `icon${size}.png`);
  fs.writeFileSync(outPath, buf);
  console.log(`Generated: ${outPath} (${buf.length} bytes)`);
});
