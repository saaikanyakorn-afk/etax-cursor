/** แปลงหน้าแรกของ PDF เป็นไฟล์ PNG สำหรับใช้เป็นพื้นหลังฟอร์มพิมพ์ */
export async function pdfFirstPageToPngFile(
  file: File,
  scale = 2,
): Promise<File> {
  const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();
  }

  const data = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("ไม่สามารถสร้าง canvas ได้");

  await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("แปลง PDF เป็นรูปไม่สำเร็จ"))), "image/png");
  });

  const baseName = file.name.replace(/\.pdf$/i, "") || "form-bg";
  return new File([blob], `${baseName}.png`, { type: "image/png" });
}
