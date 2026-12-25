const sharp = require('sharp');

(async () => {
  // 1. icon-background.png — solid white (matches logo white + light UI)
  await sharp({
    create: {
      width: 1024,
      height: 1024,
      channels: 3,
      background: { r: 255, g: 255, b: 255 }
    }
  }).png().toFile('assets/icon-background.png');
  console.log('✅ assets/icon-background.png (solid white 1024x1024)');

  // 2. icon-foreground.png — logo with transparent background
  const { data, info } = await sharp('assets/icon-only.png')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const out = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const isWhite = r > 240 && g > 240 && b > 240;
    out[i] = r;
    out[i + 1] = g;
    out[i + 2] = b;
    out[i + 3] = isWhite ? 0 : 255;
  }
  await sharp(out, { raw: { width, height, channels: 4 } })
    .png()
    .toFile('assets/icon-foreground.png');
  console.log(`✅ assets/icon-foreground.png (${width}x${height}, transparent bg)`);
})();
