const OCR_SERVER = "http://localhost:8000/ocr";

export async function recognizeText(imageBuffer: Buffer) {
  const blob = new Blob([imageBuffer], { type: "image/png" });
  const form = new FormData();
  form.append("file", blob, "captcha.png");

  const res = await fetch(OCR_SERVER, { method: "POST", body: form });
  const data = await res.json();
  return data.chars as [string, [number, number]][];
}
