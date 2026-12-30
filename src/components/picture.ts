"use client";
/** Redraws a photo smaller. This also drops its location and camera details. */
export async function shrink(file: File, longest: number, type: "image/jpeg" | "image/webp", quality = 0.82): Promise<string | null> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, longest / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
    const url = c.toDataURL(type, quality);
    // Some browsers can't write WebP and quietly give a PNG instead.
    return url.startsWith(`data:${type}`) ? url : null;
  } catch { return null; }
}
