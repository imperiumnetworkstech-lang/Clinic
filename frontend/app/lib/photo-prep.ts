/**
 * Prepares a photo in the browser before it is uploaded: crops, shrinks and, for patients,
 * blurs the face for good. The original never leaves the owner's device, and redrawing drops
 * hidden details such as the place where the photo was taken.
 */
export interface PhotoPlan {
  /** Width divided by height; null keeps the photo's own shape. */
  ratio: number | null;
  /** Which part to keep when cropping, 0 (top or left) to 1 (bottom or right). */
  position: number;
  /** Everything above this height (0 to 1) is blurred; 0 means no blur. */
  blurTo: number;
}

const context = (canvas: HTMLCanvasElement) => {
  const drawing = canvas.getContext('2d');
  if (!drawing) throw new Error('This browser cannot prepare photos');
  drawing.imageSmoothingQuality = 'high';
  return drawing;
};

function sized(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

/** The part of the photo to keep. */
export function cropArea(width: number, height: number, { ratio, position }: PhotoPlan) {
  if (!ratio) return { x: 0, y: 0, width, height };
  if (width / height > ratio) {
    const kept = height * ratio;
    return { x: (width - kept) * position, y: 0, width: kept, height };
  }
  const kept = width / ratio;
  return { x: 0, y: (height - kept) * position, width, height: kept };
}

/**
 * The photo as a grid 8 squares wide, each the plain average of its area. The detail is gone, so
 * the blur made from it can't be undone. (The browser's own resizing can let patterns through.)
 */
function averaged(photo: HTMLCanvasElement): HTMLCanvasElement {
  const { width, height } = photo;
  const small = sized(8, Math.max(2, (8 * height) / width));
  const [columns, rows] = [small.width, small.height];
  const pixels = context(photo).getImageData(0, 0, width, height).data;
  const sums = new Float64Array(columns * rows * 4);
  for (let y = 0; y < height; y += 1) {
    const row = Math.floor((y * rows) / height) * columns;
    for (let x = 0; x < width; x += 1) {
      const cell = (row + Math.floor((x * columns) / width)) * 4;
      const pixel = (y * width + x) * 4;
      for (let part = 0; part < 3; part += 1) {
        sums[cell + part] = (sums[cell + part] ?? 0) + (pixels[pixel + part] ?? 0);
      }
      sums[cell + 3] = (sums[cell + 3] ?? 0) + 1;
    }
  }
  const drawing = context(small);
  const result = drawing.createImageData(columns, rows);
  for (let cell = 0; cell < sums.length; cell += 4) {
    const count = sums[cell + 3] || 1;
    for (let part = 0; part < 3; part += 1) {
      result.data[cell + part] = (sums[cell + part] ?? 0) / count;
    }
    result.data[cell + 3] = 255;
  }
  drawing.putImageData(result, 0, 0);
  return small;
}

export function preparePhoto(
  photo: ImageBitmap,
  plan: PhotoPlan,
  longestSide: number,
): HTMLCanvasElement {
  const area = cropArea(photo.width, photo.height, plan);
  const scale = Math.min(1, longestSide / Math.max(area.width, area.height));
  const canvas = sized(area.width * scale, area.height * scale);
  const { width, height } = canvas;
  const drawing = context(canvas);
  drawing.drawImage(photo, area.x, area.y, area.width, area.height, 0, 0, width, height);
  if (plan.blurTo <= 0) return canvas;

  let soft = averaged(canvas);
  while (soft.width < width) {
    const next = sized(Math.min(width, soft.width * 2), Math.min(height, soft.height * 2));
    context(next).drawImage(soft, 0, 0, next.width, next.height);
    soft = next;
  }
  // Fully blurred down to the line, then a short fade into the sharp part below it.
  const veil = sized(width, height);
  const veilDrawing = context(veil);
  veilDrawing.drawImage(soft, 0, 0, width, height);
  veilDrawing.globalCompositeOperation = 'destination-in';
  const line = height * plan.blurTo;
  const fade = veilDrawing.createLinearGradient(0, line, 0, line + height * 0.05);
  fade.addColorStop(0, '#000');
  fade.addColorStop(1, 'transparent');
  veilDrawing.fillStyle = fade;
  veilDrawing.fillRect(0, 0, width, height);
  drawing.drawImage(veil, 0, 0);
  return canvas;
}

const encode = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/**
 * The photo as a small WebP file. Safari can't make WebP and quietly gives a PNG instead, so there
 * it becomes a compressed JPEG.
 */
export async function compress(canvas: HTMLCanvasElement): Promise<Blob> {
  const webp = await encode(canvas, 'image/webp', 0.8);
  if (webp?.type === 'image/webp') return webp;
  const jpeg = await encode(canvas, 'image/jpeg', 0.82);
  if (!jpeg) throw new Error('Could not save the photo');
  return jpeg;
}
