import type { Page } from "playwright";

/**
 * Send captcha image to the OCR server and return recognized characters
 * with their center coordinates relative to the image dimensions.
 *
 * @param imageBuffer - PNG-encoded image bytes of the captcha.
 * @param ocr_server  - URL of the OCR endpoint (defaults to local dev server).
 * @returns Array of {@code [char, [relX, relY]]} where each coordinate is in
 *          the 0–1 range, representing percentage of image width/height.
 */
export async function recognizeText(
  imageBuffer: Buffer,
  ocr_server: string = "http://localhost:8000/ocr",
): Promise<[string, [number, number]][]> {
  const blob = new Blob([imageBuffer], { type: "image/png" });
  const form = new FormData();
  form.append("file", blob, "captcha.png");

  const res = await fetch(ocr_server, { method: "POST", body: form });
  const data = await res.json();
  return data.chars as [string, [number, number]][];
}

type CharWithCenter = [string, [number, number]];
type BoundingBox = { x: number; y: number; width: number; height: number };

export function toAbsoluteCoords(
  chars: CharWithCenter[],
  box: BoundingBox,
): CharWithCenter[] {
  return chars.map(([char, [rx, ry]]) => [
    char,
    [box.x + rx * box.width, box.y + ry * box.height],
  ]);
}

export function parseInstruction(raw: string): string[] {
  const match = raw.match(/"instruction"\s*:\s*"([^"]+)"/);
  if (!match) return [];
  const instruction = match[1]; // e.g. "请依次点击：撑 惩 尺 "
  const chars = instruction!.split(/[：:]/)[1];
  return chars!.trim().split(/\s+/);
}

export async function clickInOrder(
  page: Page,
  order: string[],
  coords: CharWithCenter[],
) {
  const coordMap = new Map(coords);
  for (const ch of order) {
    const pos = coordMap.get(ch);
    if (!pos) {
      console.warn(`char "${ch}" not found in coords, skipping`);
      continue;
    }
    const [x, y] = pos;
    console.log(`clicking "${ch}" at (${x.toFixed(1)}, ${y.toFixed(1)})`);
    await page.mouse.click(x, y);
    await page.waitForTimeout(300);
  }
}
