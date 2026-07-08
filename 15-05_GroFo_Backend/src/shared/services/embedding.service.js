/**
 * embedding.service.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Thin HTTP client wrapping the Python embedding sidecar (embedding_server.py).
 * The sidecar runs locally on EMBEDDING_SIDECAR_URL (default: http://localhost:5001)
 * and uses all-MiniLM-L6-v2 to produce 384-dimensional float vectors.
 *
 * If the sidecar is unreachable, functions return null so the caller can
 * gracefully fall back to text-based search — search never goes down.
 */

import dotenv from 'dotenv';
dotenv.config();

const SIDECAR_URL = process.env.EMBEDDING_SIDECAR_URL || 'http://localhost:5001';
const TIMEOUT_MS  = 5000; // 5 s timeout — embedding is fast locally

// ─── Helper: fetch with timeout ──────────────────────────────────────────────
async function fetchWithTimeout(url, options, timeoutMs = TIMEOUT_MS) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(id);
  }
}

// ─── getEmbedding ────────────────────────────────────────────────────────────
/**
 * Converts a text string into a 384-dim float vector.
 *
 * @param {string} text  - Any language text (Hindi, Marathi, English, etc.)
 * @returns {Promise<number[]|null>}  Array of 384 floats, or null on failure.
 */
export async function getEmbedding(text) {
  if (!text || typeof text !== 'string' || !text.trim()) return null;

  try {
    const res = await fetchWithTimeout(
      `${SIDECAR_URL}/embed`,
      {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ text: text.trim() }),
      },
    );

    if (!res.ok) {
      console.warn(`[embedding.service] Sidecar returned ${res.status}`);
      return null;
    }

    const { embedding } = await res.json();
    return Array.isArray(embedding) ? embedding : null;
  } catch (err) {
    if (err.name === 'AbortError') {
      console.warn('[embedding.service] Request timed out');
    } else {
      console.warn('[embedding.service] Sidecar unreachable:', err.message);
    }
    return null;
  }
}

// ─── getBatchEmbeddings ──────────────────────────────────────────────────────
/**
 * Batch convert an array of texts into vectors.
 * Used by the backfill script for efficient throughput.
 *
 * @param {string[]} texts
 * @returns {Promise<(number[]|null)[]>}  Parallel array of embeddings (null on failure).
 */
export async function getBatchEmbeddings(texts) {
  if (!Array.isArray(texts) || texts.length === 0) return [];

  try {
    const res = await fetchWithTimeout(
      `${SIDECAR_URL}/embed-batch`,
      {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ texts }),
      },
      15000, // 15 s for batch
    );

    if (!res.ok) {
      console.warn(`[embedding.service] Batch sidecar returned ${res.status}`);
      return texts.map(() => null);
    }

    const { embeddings } = await res.json();
    return Array.isArray(embeddings) ? embeddings : texts.map(() => null);
  } catch (err) {
    console.warn('[embedding.service] Batch request failed:', err.message);
    return texts.map(() => null);
  }
}

// ─── isSidecarHealthy ────────────────────────────────────────────────────────
/**
 * Quick health check — useful for startup diagnostics.
 * @returns {Promise<boolean>}
 */
export async function isSidecarHealthy() {
  try {
    const res = await fetchWithTimeout(`${SIDECAR_URL}/health`, { method: 'GET' }, 2000);
    return res.ok;
  } catch {
    return false;
  }
}
