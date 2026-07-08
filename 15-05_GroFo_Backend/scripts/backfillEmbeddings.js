/**
 * backfillEmbeddings.js
 * ─────────────────────────────────────────────────────────────────────────────
 * One-time script to enrich all existing products that have no embedding yet.
 *
 * Run once after deploying the semantic search feature:
 *   node scripts/backfillEmbeddings.js
 *
 * Options (env vars):
 *   BACKFILL_BATCH_SIZE  Number of products to fetch per DB query (default: 20)
 *   BACKFILL_CONCURRENCY Parallel enrichment jobs                 (default: 2)
 */

import '../src/models/index.model.js';          // initialise Sequelize associations
import { sequelize } from '../src/config/database.js';
import { Product } from '../src/models/index.model.js';
import { enrichProduct } from '../src/services/synonymEnrichment.service.js';
import { isSidecarHealthy } from '../src/services/embedding.service.js';
import PQueue from 'p-queue';
import dotenv from 'dotenv';
dotenv.config();

const BATCH_SIZE = parseInt(process.env.BACKFILL_BATCH_SIZE || '20', 10);
const CONCURRENCY = parseInt(process.env.BACKFILL_CONCURRENCY || '2', 10);

const queue = new PQueue({ concurrency: CONCURRENCY, interval: 500, intervalCap: 1 });

// ─── Main ────────────────────────────────────────────────────────────────────
async function main() {
  console.log('='.repeat(60));
  console.log(' GroFo — Backfill Embeddings & Synonyms');
  console.log('='.repeat(60));

  // Pre-flight: verify DB + sidecar
  try {
    await sequelize.authenticate();
    console.log('✓ Database connected');
  } catch (err) {
    console.error('✗ Cannot connect to PostgreSQL:', err.message);
    process.exit(1);
  }

  const sidecarOk = await isSidecarHealthy();
  if (!sidecarOk) {
    console.error('✗ Embedding sidecar is not reachable at', process.env.EMBEDDING_SIDECAR_URL || 'http://localhost:5001');
    console.error('  Start it first: python embedding_server.py');
    process.exit(1);
  }
  console.log('✓ Embedding sidecar is healthy');

  // Count products without embeddings
  const totalPending = await Product.count({ where: { embedding: null } });
  console.log(`\nProducts without embeddings: ${totalPending}`);

  if (totalPending === 0) {
    console.log('✓ All products already have embeddings. Nothing to do.');
    await sequelize.close();
    return;
  }

  console.log(`Batch size: ${BATCH_SIZE}, Concurrency: ${CONCURRENCY}`);
  console.log('Starting enrichment…\n');

  let processed = 0;
  let succeeded = 0;
  let failed = 0;
  let offset = 0;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const batch = await Product.findAll({
      where: { embedding: null },
      attributes: ['id', 'name'],
      limit: BATCH_SIZE,
      offset,
      order: [['createdAt', 'ASC']],
    });

    if (!batch.length) break;

    const jobs = batch.map(p => queue.add(async () => {
      const ok = await enrichProduct(p.id);
      processed++;
      if (ok) succeeded++; else failed++;

      const pct = ((processed / totalPending) * 100).toFixed(1);
      process.stdout.write(
        `\r  Progress: ${processed}/${totalPending} (${pct}%) — ✓ ${succeeded}  ✗ ${failed}   `
      );
    }));

    await Promise.all(jobs);
    offset += BATCH_SIZE;

    // Re-count so we pick up any new null-embedding products added during the run
    const remaining = await Product.count({ where: { embedding: null } });
    if (remaining === 0) break;
  }

  console.log('\n\n' + '='.repeat(60));
  console.log(` Backfill complete: ${succeeded} enriched, ${failed} failed`);
  console.log('='.repeat(60));

  await sequelize.close();
  process.exit(0);
}

main().catch(err => {
  console.error('\n[backfill] Fatal error:', err);
  process.exit(1);
});
