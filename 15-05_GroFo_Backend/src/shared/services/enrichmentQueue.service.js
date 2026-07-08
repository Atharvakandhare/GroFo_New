/**
 * enrichmentQueue.service.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Background enrichment queue using p-queue.
 *
 * - Concurrency = 2  (won't overwhelm Gemini free tier rate limits)
 * - Fire-and-forget: HTTP responses are sent immediately; enrichment
 *   happens in the background.
 * - De-duplicates: if a product is already queued, its previous job is
 *   left to run — same product won't be queued twice within 10s.
 *
 * Usage:
 *   import { enqueueEnrichment } from '../services/enrichmentQueue.service.js';
 *   enqueueEnrichment(product.id);
 */

import PQueue from 'p-queue';
import { enrichProduct } from './synonymEnrichment.service.js';

// Concurrency = 2 keeps Gemini calls under free-tier rate limits.
// Interval = 500 ms between jobs to avoid hitting the 60 req/min cap.
const queue = new PQueue({
  concurrency: 2,
  interval:    500,
  intervalCap: 1,
});

// Track recently queued product IDs to avoid double-enqueue
const recentlyQueued = new Set();
const DEDUP_WINDOW_MS = 10_000; // 10 seconds

// ─── enqueueEnrichment ───────────────────────────────────────────────────────
/**
 * Enqueue a product for background synonym + embedding enrichment.
 * Safe to call from any controller — does not block the HTTP response.
 *
 * @param {string} productId  - UUID of the Product
 */
export function enqueueEnrichment(productId) {
  if (recentlyQueued.has(productId)) {
    console.log(`[enrichmentQueue] "${productId}" already queued, skipping duplicate.`);
    return;
  }

  recentlyQueued.add(productId);
  setTimeout(() => recentlyQueued.delete(productId), DEDUP_WINDOW_MS);

  queue.add(async () => {
    await enrichProduct(productId);
  });

  console.log(`[enrichmentQueue] Queued product ${productId} (queue size: ${queue.size + queue.pending})`);
}

// ─── enqueueMany ─────────────────────────────────────────────────────────────
/**
 * Enqueue multiple products at once (used after bulk upload).
 * @param {string[]} productIds
 */
export function enqueueMany(productIds) {
  productIds.forEach(id => enqueueEnrichment(id));
}

// ─── Queue stats (useful for health endpoint) ─────────────────────────────────
export function getQueueStats() {
  return {
    pending:    queue.pending,
    queued:     queue.size,
    isPaused:   queue.isPaused,
  };
}
