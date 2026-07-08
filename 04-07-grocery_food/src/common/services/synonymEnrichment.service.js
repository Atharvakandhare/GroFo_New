/**
 * synonymEnrichment.service.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Uses a LOCAL Ollama instance (llama3) to generate multilingual synonyms for
 * a product, then embeds the enriched text via the local sidecar and saves
 * everything back to the Product row.
 *
 * Requirements:
 *   • Ollama running locally  →  http://localhost:11434
 *   • llama3 model pulled     →  `ollama pull llama3`
 *
 * Optional env overrides:
 *   OLLAMA_BASE_URL  (default: http://localhost:11434)
 *   OLLAMA_MODEL     (default: llama3)
 */

import { Product } from "../../grocery/models/index.js";
import { getEmbedding } from "./embedding.service.js";
import dotenv from "dotenv";
dotenv.config();

const OLLAMA_BASE_URL = (
  process.env.OLLAMA_BASE_URL || "http://localhost:11434"
).replace(/\/$/, "");
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "llama3";

// ─── buildEnrichmentText ─────────────────────────────────────────────────────
/**
 * Combine product name + description + synonyms into a single
 * searchable blob that will be embedded.
 */
function buildEnrichmentText(name, description, synonyms) {
  const parts = [name];
  if (description) parts.push(description);
  if (synonyms && synonyms.length) parts.push(synonyms.join(", "));
  return parts.join(". ").trim();
}

// ─── generateSynonyms ────────────────────────────────────────────────────────
/**
 * Ask local Ollama (llama3) to generate multilingual synonyms for a product.
 *
 * @param {string} name          - Product name (e.g. "Kaju")
 * @param {string} [description] - Optional product description
 * @returns {Promise<string[]>}  - Array of synonym strings
 */
async function generateSynonyms(name, description = "") {
  const context = description ? `"${name}" — ${description}` : `"${name}"`;

  const prompt = `You are a multilingual grocery product naming expert for Indian markets.
For the grocery product ${context}, generate 20–30 alternate names, synonyms, and common spellings across these languages:
English, Hindi, Marathi, Gujarati, Punjabi, Bengali, Tamil, Telugu, Kannada, Malayalam, Urdu, Odia.

Rules:
- Include Roman transliterations of Indian words (e.g. "kaju" for काजू)
- Include common misspellings (e.g. "cashew" → "cashw", "cashu")
- Include regional brand names or popular local names
- Only return names relevant to the grocery/food product
- Do NOT include explanations or categories
- Return ONLY a valid JSON array of strings, nothing else

Example output format:
["cashew", "काजू", "kaju", "kaju nut", "kajoo", "cashew nut", "কাজু", "..."]`;

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt,
        stream: false, // get the full response in one shot
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(
        `Ollama HTTP ${response.status}: ${errText.slice(0, 200)}`,
      );
    }

    const data = await response.json();
    const raw = (data.response || "").trim();

    // Extract JSON array even if llama3 wraps it in markdown fences
    const match = raw.match(/\[[\s\S]*\]/);
    if (!match) {
      console.warn(
        "[synonymEnrichment] Ollama did not return a JSON array, raw:",
        raw.slice(0, 200),
      );
      return [];
    }

    const synonyms = JSON.parse(match[0]);
    return Array.isArray(synonyms)
      ? synonyms
          .filter((s) => typeof s === "string" && s.trim())
          .map((s) => s.trim())
      : [];
  } catch (err) {
    console.error("[synonymEnrichment] Ollama API error:", err.message);
    return [];
  }
}

// ─── enrichProduct ───────────────────────────────────────────────────────────
/**
 * Main enrichment function.
 * Generates synonyms via Ollama llama3 → embeds enriched text → saves to DB.
 *
 * @param {string} productId  - UUID of the Product to enrich
 * @returns {Promise<boolean>} - true if enrichment succeeded, false otherwise
 */
export async function enrichProduct(productId) {
  let product;
  try {
    product = await Product.findByPk(productId);
    if (!product) {
      console.warn(
        `[synonymEnrichment] Product ${productId} not found, skipping.`,
      );
      return false;
    }

    console.log(
      `[synonymEnrichment] Enriching "${product.name}" (${productId}) via Ollama ${OLLAMA_MODEL} …`,
    );

    // 1. Generate synonyms via local Ollama
    const synonyms = await generateSynonyms(product.name, product.description);
    console.log(
      `[synonymEnrichment] "${product.name}" → ${synonyms.length} synonyms`,
    );

    // 2. Build the enriched text blob (name + description + synonyms)
    const enrichedText = buildEnrichmentText(
      product.name,
      product.description,
      synonyms,
    );

    // 3. Normalize name (lowercase, strip diacritics for simple roman search)
    const nameNormalized = product.name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();

    // 4. Get embedding for the enriched text
    const embedding = await getEmbedding(enrichedText);

    if (!embedding) {
      // Save synonyms even if embedding fails — better than nothing
      console.warn(
        `[synonymEnrichment] Embedding failed for "${product.name}", saving synonyms only.`,
      );
      await product.update({
        synonyms,
        synonymText: enrichedText,
        nameNormalized,
      });
      return false;
    }

    // 5. Persist everything
    await product.update({
      synonyms,
      synonymText: enrichedText,
      nameNormalized,
      embedding,
    });

    console.log(
      `[synonymEnrichment] ✓ "${product.name}" enriched (${synonyms.length} synonyms, embedding saved).`,
    );
    return true;
  } catch (err) {
    console.error(
      `[synonymEnrichment] Failed for product ${productId}:`,
      err.message,
    );
    return false;
  }
}

// ─── shouldReEnrich ──────────────────────────────────────────────────────────
/**
 * Convenience wrapper: only triggers enrichment if the name or description changed.
 * Call this from updateProduct to avoid redundant Ollama calls.
 *
 * @param {object} previousValues  - { name, description } before the update
 * @param {object} newValues       - { name, description } after the update
 * @returns {boolean} true if enrichment should be re-triggered
 */
export function shouldReEnrich(previousValues, newValues) {
  return (
    (newValues.name !== undefined && newValues.name !== previousValues.name) ||
    (newValues.description !== undefined &&
      newValues.description !== previousValues.description)
  );
}
