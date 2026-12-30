const createImage = (url) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.setAttribute('crossOrigin', 'anonymous');
    image.src = url;
  });

const getRadianAngle = (degreeValue) => (degreeValue * Math.PI) / 180;

const rotateSize = (width, height, rotation) => {
  const rotRad = getRadianAngle(rotation);
  return {
    width: Math.abs(Math.cos(rotRad) * width) + Math.abs(Math.sin(rotRad) * height),
    height: Math.abs(Math.sin(rotRad) * width) + Math.abs(Math.cos(rotRad) * height),
  };
};

/**
 * Generates a cropped File and Blob preview URL from an image source and pixel crop coordinates.
 * Preserves transparency for PNG, WebP, and SVG sources.
 */
export async function getCroppedImg(
  imageSrc,
  pixelCrop,
  rotation = 0,
  originalFileName = 'cropped-image.png',
  originalMimeType = 'image/png',
  maxDimension = 1024
) {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Canvas 2D context is not available');
  }

  const rotRad = getRadianAngle(rotation);
  const { width: bBoxWidth, height: bBoxHeight } = rotateSize(image.width, image.height, rotation);

  canvas.width = bBoxWidth;
  canvas.height = bBoxHeight;

  ctx.translate(bBoxWidth / 2, bBoxHeight / 2);
  ctx.rotate(rotRad);
  ctx.translate(-image.width / 2, -image.height / 2);
  ctx.drawImage(image, 0, 0);

  const croppedCanvas = document.createElement('canvas');
  const croppedCtx = croppedCanvas.getContext('2d');

  // Scale down cleanly if larger than maxDimension while keeping exact aspect ratio
  let targetWidth = Math.max(1, Math.round(pixelCrop.width));
  let targetHeight = Math.max(1, Math.round(pixelCrop.height));
  if (targetWidth > maxDimension || targetHeight > maxDimension) {
    const scale = maxDimension / Math.max(targetWidth, targetHeight);
    targetWidth = Math.round(targetWidth * scale);
    targetHeight = Math.round(targetHeight * scale);
  }

  croppedCanvas.width = targetWidth;
  croppedCanvas.height = targetHeight;

  // Preserve transparency for PNG/WebP/SVG; use PNG for SVG sources
  let outputMime = 'image/png';
  let ext = 'png';
  if (originalMimeType === 'image/jpeg' || originalMimeType === 'image/jpg') {
    outputMime = 'image/jpeg';
    ext = 'jpg';
  } else if (originalMimeType === 'image/webp') {
    outputMime = 'image/webp';
    ext = 'webp';
  }

  croppedCtx.clearRect(0, 0, targetWidth, targetHeight);
  croppedCtx.drawImage(
    canvas,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    targetWidth,
    targetHeight
  );

  return new Promise((resolve, reject) => {
    croppedCanvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to generate cropped image'));
          return;
        }
        const baseName = originalFileName.replace(/\.[^/.]+$/, '');
        const file = new File([blob], `${baseName}-cropped.${ext}`, { type: outputMime });
        const previewUrl = URL.createObjectURL(blob);
        resolve({ file, previewUrl, width: targetWidth, height: targetHeight });
      },
      outputMime,
      0.92
    );
  });
}
