/**
 * Resize an image file client-side before upload.
 * Keeps aspect ratio, caps longest side, exports JPEG.
 * This prevents huge phone photos from filling server storage.
 */
export async function resizeImageFile(
  file: File,
  opts: { maxSize?: number; quality?: number } = {},
): Promise<File> {
  const maxSize = opts.maxSize ?? 1600;
  const quality = opts.quality ?? 0.82;

  // GIF/SVG: keep as-is (rare for clothing photos)
  if (file.type === "image/gif" || file.type === "image/svg+xml") return file;

  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;

  const { width, height } = bitmap;
  const scale = Math.min(1, maxSize / Math.max(width, height));
  const targetW = Math.round(width * scale);
  const targetH = Math.round(height * scale);

  // If already small enough and is jpeg, skip re-encode.
  if (scale === 1 && file.type === "image/jpeg" && file.size < 1_500_000) {
    bitmap.close();
    return file;
  }

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return file;
  }
  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", quality),
  );
  if (!blob) return file;

  const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
  return new File([blob], name, { type: "image/jpeg", lastModified: Date.now() });
}
