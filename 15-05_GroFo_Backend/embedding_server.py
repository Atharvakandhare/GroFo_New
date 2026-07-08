"""
Embedding Sidecar — GroFo Semantic Search
==========================================
Loads 'all-MiniLM-L6-v2' once at startup, then serves a POST /embed endpoint.

Install:
    pip install flask sentence-transformers torch

Run:
    python embedding_server.py

Or via pm2 (keeps it alive on crash/reboot):
    pm2 start embedding_server.py --interpreter python --name embedding-sidecar
    pm2 save
    pm2 startup
"""

import os
import logging
from flask import Flask, request, jsonify
from sentence_transformers import SentenceTransformer

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [EmbeddingSidecar] %(levelname)s %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
log = logging.getLogger(__name__)

app = Flask(__name__)

# --------------------------------------------------------------------------- #
#  Load model once at startup                                                   #
# --------------------------------------------------------------------------- #
MODEL_NAME = "all-MiniLM-L6-v2"
log.info(f"Loading model '{MODEL_NAME}' … (first run may download ~90 MB)")
model = SentenceTransformer(MODEL_NAME)
log.info("Model ready ✓")


# --------------------------------------------------------------------------- #
#  Routes                                                                       #
# --------------------------------------------------------------------------- #
@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "model": MODEL_NAME})


@app.route("/embed", methods=["POST"])
def embed():
    """
    Request body : { "text": "cashew kaju काजू" }
    Response     : { "embedding": [0.023, -0.14, …] }  (384 dims)
    """
    body = request.get_json(force=True, silent=True)
    if not body or not body.get("text"):
        return jsonify({"error": "Field 'text' is required"}), 400

    text = str(body["text"]).strip()
    if not text:
        return jsonify({"error": "Field 'text' cannot be empty"}), 400

    try:
        vector = model.encode(text, normalize_embeddings=True).tolist()
        return jsonify({"embedding": vector})
    except Exception as exc:
        log.exception("Embedding failed")
        return jsonify({"error": str(exc)}), 500


@app.route("/embed-batch", methods=["POST"])
def embed_batch():
    """
    Request body : { "texts": ["text1", "text2", …] }
    Response     : { "embeddings": [[…], […]] }
    """
    body = request.get_json(force=True, silent=True)
    if not body or not isinstance(body.get("texts"), list):
        return jsonify({"error": "Field 'texts' (array) is required"}), 400

    texts = [str(t).strip() for t in body["texts"] if str(t).strip()]
    if not texts:
        return jsonify({"error": "No valid texts provided"}), 400

    try:
        vectors = model.encode(texts, normalize_embeddings=True).tolist()
        return jsonify({"embeddings": vectors})
    except Exception as exc:
        log.exception("Batch embedding failed")
        return jsonify({"error": str(exc)}), 500


# --------------------------------------------------------------------------- #
#  Entry point                                                                 #
# --------------------------------------------------------------------------- #
if __name__ == "__main__":
    port = int(os.environ.get("EMBEDDING_PORT", 5001))
    log.info(f"Starting embedding sidecar on port {port}")
    # Use threaded=True so concurrent requests don't block
    app.run(host="0.0.0.0", port=port, threaded=True)
