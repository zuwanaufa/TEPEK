const { app, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

app.whenReady().then(() => {
  try {
    const iconPath = path.join(__dirname, 'icon.png');
    const image = nativeImage.createFromPath(iconPath);
    
    if (image.isEmpty()) {
      console.log('Failed to load image.');
      app.quit();
      return;
    }

    const size = image.getSize();
    console.log(`Original size: ${size.width}x${size.height}`);

    const maxDim = Math.max(size.width, size.height);
    // nativeImage doesn't have advanced padding, it just resizes.
    // If we want to pad, we can just let electron-builder handle the rectangle, or we just resize to square ignoring aspect ratio.
    // Actually, nativeImage resize with {width: maxDim, height: maxDim} might stretch.
    // Let's resize it to 256x256 directly for testing.
    const resized = image.resize({ width: 256, height: 256 });
    
    fs.writeFileSync('icon-resized.png', resized.toPNG());
    console.log('Successfully resized to 256x256.');
  } catch (e) {
    console.error(e);
  }
  app.quit();
});
