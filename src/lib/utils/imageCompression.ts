export const MAX_UPLOAD_LOGO_BYTES = 5 * 1024 * 1024;
export const MAX_STORED_LOGO_BYTES = 450 * 1024;
export const MAX_LOGO_DIMENSION = 512;
export const ALLOWED_LOGO_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

/**
 * Computes aspect-ratio-preserving dimensions bounded by maxDimension.
 */
export function computeScaledDimensions(
  width: number,
  height: number,
  maxDimension = MAX_LOGO_DIMENSION
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    return { width: maxDimension, height: maxDimension };
  }
  if (width <= maxDimension && height <= maxDimension) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const scale = Math.min(maxDimension / width, maxDimension / height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * Estimates decoded byte length of a base64 data URL payload.
 */
export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIndex = dataUrl.indexOf(",");
  if (commaIndex === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIndex + 1);
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

/**
 * Reads an image File into an HTMLImageElement for canvas compression.
 */
function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not decode the selected image file."));
    };
    img.src = objectUrl;
  });
}

/**
 * Compresses and resizes an uploaded company logo to a compact WebP/PNG data URL
 * bounded by MAX_LOGO_DIMENSION and MAX_STORED_LOGO_BYTES.
 */
export async function compressLogoImage(file: File): Promise<string> {
  if (!ALLOWED_LOGO_MIME_TYPES.has(file.type)) {
    throw new Error("Logo must be a PNG, JPEG, or WebP image.");
  }
  if (file.size > MAX_UPLOAD_LOGO_BYTES) {
    throw new Error("Source logo file must be 5 MB or smaller.");
  }

  const img = await loadImageFromFile(file);
  const { width, height } = computeScaledDimensions(
    img.naturalWidth || img.width,
    img.naturalHeight || img.height,
    MAX_LOGO_DIMENSION
  );

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas image compression is unavailable in this browser.");
  }

  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const qualities = [0.85, 0.72, 0.6];
  for (const quality of qualities) {
    const webp = canvas.toDataURL("image/webp", quality);
    if (webp.startsWith("data:image/webp") && estimateDataUrlBytes(webp) <= MAX_STORED_LOGO_BYTES) {
      return webp;
    }
  }

  const png = canvas.toDataURL("image/png");
  if (estimateDataUrlBytes(png) <= MAX_STORED_LOGO_BYTES) {
    return png;
  }

  throw new Error("Compressed logo still exceeds 450 KB. Please choose a smaller image.");
}
