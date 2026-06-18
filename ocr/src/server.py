import sys
from io import BytesIO

from fastapi import FastAPI, File, UploadFile
from loguru import logger

from .engine import recognize_chars

app = FastAPI(title="OCR Server")


def image_bytes_to_ndarray(data: bytes):
    if "PIL" in sys.modules:
        from PIL import Image
    else:
        from PIL import Image

    img = Image.open(BytesIO(data))
    import numpy as np

    return np.array(img)


@app.post("/ocr")
async def recognize(file: UploadFile = File(...)):
    img_array = image_bytes_to_ndarray(await file.read())
    return {"chars": recognize_chars(img_array)}


@app.get("/health")
async def health():
    return {"status": "ok"}
