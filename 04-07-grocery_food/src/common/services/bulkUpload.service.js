import xlsx from "xlsx";
import { Product } from "../../grocery/models/index.js";
import { enqueueMany } from "./enrichmentQueue.service.js";

/**
 * Valid unit values that map to the Product model ENUM.
 */
const VALID_UNITS = ["kg", "g", "litre", "ml", "pcs", "dozen", "pack", "box"];

/**
 * Parse an Excel/CSV buffer, validate each row, then bulk-upsert valid rows.
 *
 * @param {Buffer}   buffer       - Raw file buffer from multer memoryStorage
 * @param {string}   storeId      - UUID of the owner's store
 * @param {Array}    categories   - Array of { id, name } category objects from DB
 * @returns {Promise<{ inserted: number, updated: number, failed: Array }>}
 */
export const parseBulkUpload = async (buffer, storeId, categories) => {
  // ── 1. Parse workbook ──────────────────────────────────────────────────────
  const workbook = xlsx.read(buffer, { type: "buffer" });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  // header_row: true → array of objects keyed by header names
  const rows = xlsx.utils.sheet_to_json(sheet, { defval: "" });

  if (!rows.length) {
    return {
      inserted: 0,
      updated: 0,
      failed: [{ row: 0, errors: ["Sheet is empty"] }],
    };
  }

  // ── 2. Build a name→id map for categories (case-insensitive) ──────────────
  const categoryMap = {};
  categories.forEach((c) => {
    categoryMap[c.name.toLowerCase().trim()] = c.id;
  });

  // ── 3. Validate each row ───────────────────────────────────────────────────
  const validRows = [];
  const failedRows = [];

  rows.forEach((row, idx) => {
    const rowNum = idx + 2; // +2 because row 1 is header
    const errors = [];

    // Required fields
    const productName = String(row["product_name"] || "").trim();
    const skuRaw = String(row["sku"] || "").trim();
    const priceRaw = parseFloat(row["price"]);
    const stockRaw = parseInt(row["stock"], 10);

    if (!productName) errors.push("product_name is required");
    if (!skuRaw) errors.push("sku is required");
    if (isNaN(priceRaw)) errors.push("price must be a number");
    if (isNaN(stockRaw)) errors.push("stock must be an integer");
    if (stockRaw < 0) errors.push("stock cannot be negative");

    // price ≤ mrp
    const mrpRaw = row["mrp"] !== "" ? parseFloat(row["mrp"]) : null;
    if (mrpRaw !== null && !isNaN(mrpRaw) && priceRaw > mrpRaw) {
      errors.push("price must be less than or equal to mrp");
    }

    // Category validation (optional but if provided must exist)
    let categoryId = null;
    const categoryName = String(row["category"] || "")
      .trim()
      .toLowerCase();
    if (categoryName) {
      categoryId = categoryMap[categoryName] ?? null;
      if (!categoryId)
        errors.push(`Category "${row["category"]}" not found in database`);
    }

    // Unit validation
    const unitRaw = String(row["unit"] || "pcs")
      .trim()
      .toLowerCase();
    const unit = VALID_UNITS.includes(unitRaw) ? unitRaw : "pcs";

    // Tags: comma-separated string → array
    const tagsRaw = String(row["tags"] || "").trim();
    const tags = tagsRaw
      ? tagsRaw
          .split(",")
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean)
      : [];

    // Images: url columns image_url_1 … image_url_5
    const images = [];
    for (let i = 1; i <= 5; i++) {
      const url = String(row[`image_url_${i}`] || "").trim();
      if (url) images.push(url);
    }

    if (errors.length > 0) {
      failedRows.push({
        row: rowNum,
        product_name: productName,
        sku: skuRaw,
        errors,
      });
      return;
    }

    validRows.push({
      storeId,
      name: productName,
      sku: skuRaw,
      description: String(row["description"] || "").trim() || null,
      brand: String(row["brand"] || "").trim() || null,
      barcode: String(row["barcode"] || "").trim() || null,
      variantName: String(row["variant_name"] || "").trim() || null,
      categoryId,
      price: priceRaw,
      mrp: mrpRaw,
      unit,
      unitQuantity: String(row["quantity"] || "1").trim(),
      stock: stockRaw,
      minOrderQty: parseInt(row["min_order_qty"], 10) || 1,
      maxOrderQty: parseInt(row["max_order_qty"], 10) || 20,
      gstPercentage:
        row["gst_percentage"] !== "" ? parseFloat(row["gst_percentage"]) : null,
      hsnCode: String(row["hsn_code"] || "").trim() || null,
      isAvailable: String(row["isActive"] || "TRUE").toUpperCase() !== "FALSE",
      isFeatured:
        String(row["is_featured"] || "FALSE").toUpperCase() === "TRUE",
      images,
      tags,
    });
  });

  // ── 4. Bulk upsert valid rows ──────────────────────────────────────────────
  let inserted = 0;
  let updated = 0;

  if (validRows.length > 0) {
    const results = await Product.bulkCreate(validRows, {
      // Conflict target: composite unique index (storeId + sku)
      updateOnDuplicate: [
        "name",
        "description",
        "brand",
        "barcode",
        "variantName",
        "categoryId",
        "price",
        "mrp",
        "unit",
        "unitQuantity",
        "stock",
        "minOrderQty",
        "maxOrderQty",
        "gstPercentage",
        "hsnCode",
        "isAvailable",
        "isFeatured",
        "images",
        "tags",
      ],
      returning: true,
    });

    // Sequelize doesn't directly tell us insert vs update, so we check createdAt = updatedAt
    const productIds = [];
    results.forEach((p) => {
      productIds.push(p.id);
      const createdAt = new Date(p.createdAt).getTime();
      const updatedAt = new Date(p.updatedAt).getTime();
      // Allow 1-second tolerance
      if (Math.abs(updatedAt - createdAt) < 1000) {
        inserted++;
      } else {
        updated++;
      }
    });

    // Enqueue all upserted products for background synonym + embedding enrichment
    enqueueMany(productIds);
  }

  return { inserted, updated, failed: failedRows };
};
