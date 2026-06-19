import time

import numpy as np
from loguru import logger
from paddleocr import PaddleOCR
from PIL import Image

ocr = PaddleOCR(
    use_doc_orientation_classify=False,
    use_doc_unwarping=False,
    use_textline_orientation=True,
    device="gpu",
    engine="paddle",
)


def _image_size(img) -> tuple[int, int]:
    """Return (width, height) of img, which may be an ndarray or file path."""
    if isinstance(img, np.ndarray):
        h, w = img.shape[:2]
        return w, h
    with Image.open(img) as im:
        return im.size


def recognize_chars(img) -> list[tuple[str, tuple[float, float]]]:
    t0 = time.perf_counter()
    result = ocr.predict(img)
    elapsed = (time.perf_counter() - t0) * 1000
    logger.info("ocr.predict took {:.1f} ms", elapsed)
    texts = result[0]["rec_texts"]
    boxes = result[0]["rec_boxes"]
    confs = result[0]["rec_scores"]

    img_w, img_h = _image_size(img)

    chars_with_centers: list[tuple[str, tuple[float, float]]] = []
    for text, box, conf in zip(texts, boxes, confs):
        if conf < 0.8:
            continue
        if "ai" in text:
            continue
        n = len(text)

        min_x, min_y, max_x, max_y = box
        min_x, max_x = min_x / img_w, max_x / img_w
        min_y, max_y = min_y / img_h, max_y / img_h
        center_y = (min_y + max_y) / 2
        char_w = (max_x - min_x) / n

        if n == 1:
            center_x = (min_x + max_x) / 2
            if len(chars_with_centers) < 3:
                chars_with_centers.append((text, (center_x, center_y)))
            continue

        for i, ch in enumerate(text):
            center_x = min_x + (i + 0.5) * char_w
            if len(chars_with_centers) < 3:
                chars_with_centers.append((ch, (center_x, center_y)))

    return chars_with_centers
