export type OutputImageFormat = "image/png" | "image/jpeg" | "image/webp";
export type ResizeMode = "fit" | "fill" | "stretch";

export const SUPPORTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_DIMENSION = 8192;
export const MAX_IMAGE_PIXELS = 48_000_000;
export const MAX_IMAGE_FILE_BYTES = 35 * 1024 * 1024; // 35 MB

export interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

export interface ProcessedImageResult {
  blob: Blob;
  url: string;
  width: number;
  height: number;
  size: number;
  mime: OutputImageFormat;
  extension: "png" | "jpg" | "webp";
}

export interface ResizeOptions {
  width: number;
  height: number;
  mode: ResizeMode;
  format: OutputImageFormat;
  quality: number; // 0.1 - 1.0
  backgroundColor: string;
}

export interface EnhanceOptions {
  brightness: number; // 50 - 150
  contrast: number; // 50 - 150
  saturation: number; // 0 - 200
  temperature: number; // -50 (cool) to +50 (warm)
  sharpness: number; // 0 - 100
  grayscale: boolean;
  format: OutputImageFormat;
  quality: number;
}

export function formatToExtension(format: OutputImageFormat): "png" | "jpg" | "webp" {
  if (format === "image/jpeg") return "jpg";
  if (format === "image/webp") return "webp";
  return "png";
}

export function validateImageFile(file: File): string | null {
  if (!file) return "No file provided.";
  const validMime = SUPPORTED_IMAGE_TYPES.includes(file.type as (typeof SUPPORTED_IMAGE_TYPES)[number]);
  const validExt = /\.(jpe?g|png|webp)$/i.test(file.name);
  if (!validMime && !validExt) {
    return `Unsupported file format "${file.type || file.name}". Please upload a JPG, PNG, or WebP image.`;
  }
  if (file.size === 0) {
    return "The selected file is empty (0 bytes).";
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    return "File exceeds the 35 MB browser safety limit. Please choose a smaller image.";
  }
  return null;
}

export function validateDimensions(width: number, height: number): string | null {
  if (!Number.isFinite(width) || !Number.isFinite(height)) {
    return "Width and height must be valid numbers.";
  }
  const w = Math.round(width);
  const h = Math.round(height);
  if (w < 1 || h < 1) {
    return "Width and height must be at least 1 pixel.";
  }
  if (w > MAX_IMAGE_DIMENSION || h > MAX_IMAGE_DIMENSION) {
    return `Dimensions cannot exceed ${MAX_IMAGE_DIMENSION}px per side to protect browser memory.`;
  }
  if (w * h > MAX_IMAGE_PIXELS) {
    return "Total pixel count exceeds safe browser memory limits (48 megapixels).";
  }
  return null;
}

export async function decodeImageFile(file: File): Promise<DecodedImage> {
  const err = validateImageFile(file);
  if (err) throw new Error(err);

  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  return new Promise<DecodedImage>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        cleanup: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not decode image. The file may be corrupted or unsupported."));
    };
    img.src = url;
  });
}

export function canvasToVerifiedBlob(
  canvas: HTMLCanvasElement,
  format: OutputImageFormat,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const q = Math.min(1, Math.max(0.1, quality));
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Browser failed to encode the processed image."));
          return;
        }
        resolve(blob);
      },
      format,
      format === "image/png" ? undefined : q
    );
  });
}

/**
 * Computes exact source/destination draw rectangles for Fit, Fill, and Stretch modes.
 * Exported for deterministic unit testing.
 */
export function computeResizeDrawRect(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  mode: ResizeMode
): { sx: number; sy: number; sw: number; sh: number; dx: number; dy: number; dw: number; dh: number } {
  if (mode === "stretch") {
    return { sx: 0, sy: 0, sw: srcW, sh: srcH, dx: 0, dy: 0, dw: dstW, dh: dstH };
  }

  const srcRatio = srcW / srcH;
  const dstRatio = dstW / dstH;

  if (mode === "fit") {
    let dw = dstW;
    let dh = dstH;
    if (srcRatio > dstRatio) {
      dh = Math.round(dstW / srcRatio);
    } else {
      dw = Math.round(dstH * srcRatio);
    }
    const dx = Math.round((dstW - dw) / 2);
    const dy = Math.round((dstH - dh) / 2);
    return { sx: 0, sy: 0, sw: srcW, sh: srcH, dx, dy, dw, dh };
  }

  // mode === "fill" (center-crop cover)
  let sw = srcW;
  let sh = srcH;
  if (srcRatio > dstRatio) {
    sw = Math.round(srcH * dstRatio);
  } else {
    sh = Math.round(srcW / dstRatio);
  }
  const sx = Math.round((srcW - sw) / 2);
  const sy = Math.round((srcH - sh) / 2);
  return { sx, sy, sw, sh, dx: 0, dy: 0, dw: dstW, dh: dstH };
}

export async function processImageResize(
  file: File,
  options: ResizeOptions
): Promise<ProcessedImageResult> {
  const targetW = Math.round(options.width);
  const targetH = Math.round(options.height);
  const dimErr = validateDimensions(targetW, targetH);
  if (dimErr) throw new Error(dimErr);

  const decoded = await decodeImageFile(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D Canvas context unavailable in this browser.");

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // Fill background for JPEG (no alpha channel) or fit-mode letterboxing if background is non-transparent
    if (options.format === "image/jpeg" || (options.mode === "fit" && options.backgroundColor !== "transparent")) {
      ctx.fillStyle = options.backgroundColor === "transparent" ? "#FFFFFF" : options.backgroundColor;
      ctx.fillRect(0, 0, targetW, targetH);
    }

    const r = computeResizeDrawRect(decoded.width, decoded.height, targetW, targetH, options.mode);
    ctx.drawImage(decoded.source, r.sx, r.sy, r.sw, r.sh, r.dx, r.dy, r.dw, r.dh);

    const blob = await canvasToVerifiedBlob(canvas, options.format, options.quality);
    const url = URL.createObjectURL(blob);

    return {
      blob,
      url,
      width: targetW,
      height: targetH,
      size: blob.size,
      mime: options.format,
      extension: formatToExtension(options.format),
    };
  } finally {
    decoded.cleanup();
  }
}

export async function processImageCrop(
  file: File,
  crop: { leftPct: number; topPct: number; widthPct: number; heightPct: number },
  format: OutputImageFormat,
  quality: number
): Promise<ProcessedImageResult> {
  const decoded = await decodeImageFile(file);
  try {
    const sx = Math.max(0, Math.round((crop.leftPct / 100) * decoded.width));
    const sy = Math.max(0, Math.round((crop.topPct / 100) * decoded.height));
    const sw = Math.max(1, Math.min(decoded.width - sx, Math.round((crop.widthPct / 100) * decoded.width)));
    const sh = Math.max(1, Math.min(decoded.height - sy, Math.round((crop.heightPct / 100) * decoded.height)));

    const canvas = document.createElement("canvas");
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext("2d")!;
    if (format === "image/jpeg") {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, sw, sh);
    }
    ctx.drawImage(decoded.source, sx, sy, sw, sh, 0, 0, sw, sh);

    const blob = await canvasToVerifiedBlob(canvas, format, quality);
    return {
      blob,
      url: URL.createObjectURL(blob),
      width: sw,
      height: sh,
      size: blob.size,
      mime: format,
      extension: formatToExtension(format),
    };
  } finally {
    decoded.cleanup();
  }
}

export async function processImageEnhance(
  file: File,
  opts: EnhanceOptions
): Promise<ProcessedImageResult> {
  const decoded = await decodeImageFile(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = decoded.width;
    canvas.height = decoded.height;
    const ctx = canvas.getContext("2d")!;
    if (opts.format === "image/jpeg") {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    const gray = opts.grayscale ? "grayscale(100%)" : "";
    ctx.filter = `brightness(${opts.brightness}%) contrast(${opts.contrast}%) saturate(${opts.saturation}%) ${gray}`.trim();
    ctx.drawImage(decoded.source, 0, 0);
    ctx.filter = "none";

    // Apply Temperature (warm/cool subtle tint) & Sharpness convolution on pixel data
    if (opts.temperature !== 0 || opts.sharpness > 0) {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;

      if (opts.temperature !== 0) {
        const shift = opts.temperature * 0.8;
        for (let i = 0; i < data.length; i += 4) {
          data[i] = Math.min(255, Math.max(0, data[i] + shift));
          data[i + 2] = Math.min(255, Math.max(0, data[i + 2] - shift));
        }
      }

      if (opts.sharpness > 0) {
        const amount = (opts.sharpness / 100) * 0.65;
        const src = new Uint8ClampedArray(data);
        const w = canvas.width;
        const h = canvas.height;
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = (y * w + x) * 4;
            for (let c = 0; c < 3; c++) {
              const center = src[idx + c];
              const avgNeighbors =
                (src[idx - 4 + c] +
                  src[idx + 4 + c] +
                  src[idx - w * 4 + c] +
                  src[idx + w * 4 + c]) *
                0.25;
              data[idx + c] = Math.min(255, Math.max(0, center + (center - avgNeighbors) * amount * 3));
            }
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
    }

    const blob = await canvasToVerifiedBlob(canvas, opts.format, opts.quality);
    return {
      blob,
      url: URL.createObjectURL(blob),
      width: canvas.width,
      height: canvas.height,
      size: blob.size,
      mime: opts.format,
      extension: formatToExtension(opts.format),
    };
  } finally {
    decoded.cleanup();
  }
}

/**
 * Browser-native color/edge background removal (produces genuine transparent PNG).
 */
export async function processColorBgRemoval(
  file: File,
  targetHex: string,
  tolerance: number
): Promise<ProcessedImageResult> {
  const decoded = await decodeImageFile(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = decoded.width;
    canvas.height = decoded.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(decoded.source, 0, 0);

    const tr = parseInt(targetHex.slice(1, 3), 16);
    const tg = parseInt(targetHex.slice(3, 5), 16);
    const tb = parseInt(targetHex.slice(5, 7), 16);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;
    const maxDist = (tolerance / 100) * 260;

    for (let i = 0; i < d.length; i += 4) {
      const dist = Math.sqrt((d[i] - tr) ** 2 + (d[i + 1] - tg) ** 2 + (d[i + 2] - tb) ** 2);
      if (dist < maxDist) {
        const edgeFade = dist > maxDist * 0.78 ? Math.round(((dist - maxDist * 0.78) / (maxDist * 0.22)) * 255) : 0;
        d[i + 3] = Math.min(d[i + 3], edgeFade);
      }
    }
    ctx.putImageData(imgData, 0, 0);

    const blob = await canvasToVerifiedBlob(canvas, "image/png", 1);
    return {
      blob,
      url: URL.createObjectURL(blob),
      width: canvas.width,
      height: canvas.height,
      size: blob.size,
      mime: "image/png",
      extension: "png",
    };
  } finally {
    decoded.cleanup();
  }
}
