# OCR Microservice

PaddleOCR-based character recognition service with coordinate extraction.

## Quick Start

```bash
uv sync
uv run uvicorn server:app --reload --port 8000
```

## API

### `POST /ocr`

Upload an image, returns recognized characters with their center coordinates.

```bash
curl curl -F "file=@../scripts/tools/current_captcha.png" http://localhost:8000/ocr
```

Response:

```json
{
  "chars": [
    ["岸", [171.0, 74.0]],
    ["程", [121.75, 172.5]],
    ["辨", [173.25, 172.5]]
  ]
}
```

- Low-confidence results (< 0.8) are discarded.
- Multi-character text regions are split per character with proportionally divided coordinates.
- Returns at most 3 characters.

### `GET /health`

```bash
curl http://localhost:8000/health
# {"status": "ok"}
```

## Dependencies

- Python 3.12
- PaddleOCR + PaddlePaddle GPU (CUDA 13.0)
- FastAPI + Uvicorn
