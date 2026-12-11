// Client-side only: shrink a photo chosen in the editor to a small WebP data URL. It is stored in the
// draft (base64) and only becomes a real file in the site's folder when the site is published.

export const UPLOAD_MAX_BYTES = 200_000;
const MAX_SIDE = 1600;

export async function imageToDataUrl(file: File): Promise<string> {
  if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) throw new Error("اختار صورة PNG أو JPG أو WebP.");
  if (file.size > 15_000_000) throw new Error("الصورة كبيرة قوي (أكتر من 15MB).");
  const bitmap = await createImageBitmap(file);
  let scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  for (let attempt = 0; attempt < 7; attempt++) {
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("المتصفح مش قادر يعالج الصورة.");
    ctx.drawImage(bitmap, 0, 0, w, h);
    const quality = Math.max(0.45, 0.85 - attempt * 0.07);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/webp", quality));
    if (blob && blob.type === "image/webp" && blob.size <= UPLOAD_MAX_BYTES) {
      return await new Promise<string>((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result));
        r.onerror = () => rej(new Error("مقدرتش أقرا الصورة."));
        r.readAsDataURL(blob);
      });
    }
    scale *= 0.8;
  }
  throw new Error("الصورة لسه كبيرة بعد الضغط. جرّب صورة أصغر.");
}
