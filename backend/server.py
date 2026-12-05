"""
TravelWise Unified Cloud Backend API
====================================
Combines the Parcel Dimensional CV Engine (tools/parcel_cv_service.py) and
Private Hire Document Verification Engine (tools/doc_verify_service.py)
into a single CORS-enabled HTTP service ready for Render.com / cloud hosting.

Routes:
  GET  /                   -> Health & service discovery JSON
  GET  /health             -> Combined engine health & capability status
  POST /v1/estimate-parcel -> Parcel L x W x H & volumetric rating estimation
  POST /v1/verify-document -> Document quality, OCR/PDF extraction & cross-match

Run locally:
    python backend/server.py
"""

import base64
import binascii
import json
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

# Ensure workspace root is on sys.path so tools.* imports work from any CWD
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from tools.parcel_cv_service import (  # noqa: E402
    HAS_DEPTH_PRO,
    HAS_OPENCV,
    estimate_from_opencv_contours,
)
from tools.doc_verify_service import (  # noqa: E402
    HAS_PADDLEOCR,
    HAS_PIL,
    HAS_PYMUPDF,
    HAS_PYPDF,
    SUPPORTED_DOC_KEYS,
    verify_document_payload,
)

MAX_BODY_BYTES = 15 * 1024 * 1024


class UnifiedTravelWiseHandler(BaseHTTPRequestHandler):
    def _send_cors_json(self, status: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.end_headers()
        self.wfile.write(body)

    def _read_request_body(self) -> bytes:
        raw_len = self.headers.get("Content-Length", "0") or "0"
        try:
            content_length = int(raw_len)
        except ValueError:
            content_length = 0
        if content_length <= 0:
            return b""
        if content_length > MAX_BODY_BYTES:
            return self.rfile.read(MAX_BODY_BYTES)
        return self.rfile.read(content_length)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path in ("/", "/health"):
            pdf_parser = (
                "pymupdf"
                if HAS_PYMUPDF
                else ("pypdf" if HAS_PYPDF else "builtin-stream")
            )
            self._send_cors_json(
                200,
                {
                    "status": "ok",
                    "service": "travelwise-unified-api",
                    "opencv_available": HAS_OPENCV,
                    "depth_pro_available": HAS_DEPTH_PRO,
                    "paddleocr_available": HAS_PADDLEOCR,
                    "pillow_available": HAS_PIL,
                    "pdf_parser": pdf_parser,
                    "supported_docs": list(SUPPORTED_DOC_KEYS),
                    "weight_estimation_excluded": True,
                    "endpoints": [
                        "/health",
                        "/v1/estimate-parcel",
                        "/v1/verify-document",
                    ],
                },
            )
        else:
            self._send_cors_json(404, {"error": "Not found"})

    def do_POST(self):
        path = self.path.split("?", 1)[0]
        content_type = (self.headers.get("Content-Type") or "").lower()

        if path == "/v1/estimate-parcel":
            raw_len = int(self.headers.get("Content-Length", "0") or 0)
            if raw_len > MAX_BODY_BYTES:
                self._send_cors_json(413, {"error": "Payload exceeds 15 MB limit"})
                return

            body = self._read_request_body()
            ref_type = "a4_paper"
            is_irregular = True
            image_bytes = body

            if "application/json" in content_type and body:
                try:
                    data = json.loads(body.decode("utf-8"))
                except (UnicodeDecodeError, json.JSONDecodeError):
                    self._send_cors_json(400, {"error": "Invalid JSON body"})
                    return
                if not isinstance(data, dict):
                    self._send_cors_json(400, {"error": "JSON body must be an object"})
                    return
                ref_type = str(data.get("refType") or "a4_paper")
                is_irregular = bool(
                    data.get("isIrregular") if "isIrregular" in data else True
                )
                b64_str = str(data.get("imageBase64") or "")
                if "," in b64_str:
                    b64_str = b64_str.split(",", 1)[1]
                try:
                    image_bytes = base64.b64decode(b64_str) if b64_str else b""
                except (ValueError, binascii.Error):
                    image_bytes = b""

            result = estimate_from_opencv_contours(
                image_bytes, ref_type=ref_type, is_irregular=is_irregular
            )
            self._send_cors_json(200, result)
            return

        if path == "/v1/verify-document":
            raw_len = int(self.headers.get("Content-Length", "0") or 0)
            if raw_len > MAX_BODY_BYTES:
                self._send_cors_json(413, {"error": "Payload exceeds 15 MB limit"})
                return

            body = self._read_request_body()
            if not body:
                body = b"{}"
            try:
                payload = json.loads(body.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError):
                self._send_cors_json(400, {"error": "Invalid JSON body"})
                return

            if not isinstance(payload, dict):
                self._send_cors_json(400, {"error": "JSON body must be an object"})
                return

            result = verify_document_payload(payload)
            self._send_cors_json(200, result)
            return

        self._send_cors_json(404, {"error": "Endpoint not found"})


def main():
    host = "0.0.0.0"
    port = int(os.environ.get("PORT", "8080"))
    server = ThreadingHTTPServer((host, port), UnifiedTravelWiseHandler)
    print(f"[TravelWise Unified API] Listening on http://{host}:{port}")
    print(f"  - OpenCV CV Sizing: {HAS_OPENCV} | DepthPro: {HAS_DEPTH_PRO}")
    print(f"  - Pillow Image Forensics: {HAS_PIL} | PaddleOCR: {HAS_PADDLEOCR}")
    server.serve_forever()


if __name__ == "__main__":
    main()
