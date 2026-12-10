import { createCanvas } from "canvas";
import fs from "fs";
import path from "path";

function generateFavicon(size) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");

  // Calculate block size and gap
  const gap = Math.max(1, Math.floor(size * 0.04));
  const blockSize = Math.floor((size - gap) / 2);

  // Top-left: Dark gray #525252
  ctx.fillStyle = "#525252";
  ctx.fillRect(0, 0, blockSize, blockSize);

  // Top-right: White #ffffff
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(blockSize + gap, 0, blockSize, blockSize);

  // Bottom-left: White #ffffff
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, blockSize + gap, blockSize, blockSize);

  // Bottom-right: Orange #ff6b35
  ctx.fillStyle = "#ff6b35";
  ctx.fillRect(blockSize + gap, blockSize + gap, blockSize, blockSize);

  return canvas;
}

// Generate all sizes
const sizes = [
  { size: 16, name: "favicon-16x16.png" },
  { size: 32, name: "favicon-32x32.png" },
  { size: 180, name: "apple-touch-icon.png" },
  { size: 192, name: "android-chrome-192x192.png" },
  { size: 512, name: "android-chrome-512x512.png" },
];

const publicDir = path.join(process.cwd(), "public");

sizes.forEach(({ size, name }) => {
  const canvas = generateFavicon(size);
  const buffer = canvas.toBuffer("image/png");
  const outputPath = path.join(publicDir, name);
  fs.writeFileSync(outputPath, buffer);
  console.log(`Generated ${name}`);
});

console.log("All favicons generated successfully!");
