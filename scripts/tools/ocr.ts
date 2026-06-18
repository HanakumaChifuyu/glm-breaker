import { createWorker } from "tesseract.js";

export async function recognizeText(imagePath: string): Promise<void> {
  // 1. 创建并初始化 Worker
  const worker = await createWorker("chi_sim"); // 'chi_sim' 代表中文简体，'eng' 代表英文

  try {
    console.log("正在识别图片...");
    // 2. 执行 OCR 识别
    const {
      data: { text, confidence },
    } = await worker.recognize(imagePath);

    // 3. 输出结果
    console.log("\n--- 识别结果 ---");
    console.log(text);
    console.log(`置信度: ${confidence}%`);
  } catch (error) {
    console.error("OCR 识别出错:", error);
  } finally {
    // 4. 终止终止 Worker 释放内存
    await worker.terminate();
  }
}
