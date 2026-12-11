/**
 * Compresses large image files (> 600 KB) in the browser to WebP/JPEG
 * so admin uploads fit safely under D1 row limits without losing clarity.
 */
export async function compressImageForUpload(file: File, maxBytes = 600 * 1024): Promise<File> {
  if (typeof window === 'undefined' || !file.type.startsWith('image/') || file.size <= maxBytes) {
    return file;
  }

  try {
    const imgUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = imgUrl;
    });
    URL.revokeObjectURL(imgUrl);

    const maxDim = 1200;
    let width = img.width;
    let height = img.height;
    if (width > maxDim || height > maxDim) {
      if (width >= height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of [0.82, 0.68, 0.52]) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/webp', quality)
      );
      if (blob && blob.size <= maxBytes) {
        const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
        return new File([blob], `${baseName}.webp`, { type: 'image/webp' });
      }
    }

    const fallbackBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.65)
    );
    if (fallbackBlob) {
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
      return new File([fallbackBlob], `${baseName}.jpg`, { type: 'image/jpeg' });
    }
  } catch (err) {
    console.warn('Client image compression failed, uploading original:', err);
  }

  return file;
}
