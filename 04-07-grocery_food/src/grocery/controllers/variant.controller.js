import { ProductVariant, Product, Store } from "../models/index.js";

// ─── Helper ───────────────────────────────────────────────────────────────────
const getOwnerStore = (userId) =>
  Store.findOne({ where: { ownerId: userId, isActive: true } });

// ─── Add Variant ──────────────────────────────────────────────────────────────
/**
 * POST /api/variants/:productId
 * Body: { name, price, mrp?, sku?, barcode?, stock, stockUnit, lowStockThreshold?, images? }
 */
export const addVariant = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "No active store found." });

    const product = await Product.findOne({
      where: { id: req.params.productId, storeId: store.id },
    });
    if (!product)
      return res
        .status(404)
        .json({ success: false, message: "Product not found or not yours." });

    const {
      name,
      price,
      mrp,
      sku,
      barcode,
      stock = 0,
      stockUnit = "pieces",
      lowStockThreshold,
      images,
    } = req.body;
    if (!name || !price)
      return res
        .status(400)
        .json({ success: false, message: "`name` and `price` are required." });
    if (mrp && parseFloat(price) > parseFloat(mrp)) {
      return res
        .status(400)
        .json({ success: false, message: "price must be ≤ mrp." });
    }

    const variant = await ProductVariant.create({
      productId: product.id,
      name,
      price,
      mrp: mrp ?? null,
      sku: sku ?? null,
      barcode: barcode ?? null,
      stock: parseFloat(stock),
      stockUnit,
      lowStockThreshold:
        lowStockThreshold != null ? parseFloat(lowStockThreshold) : 5,
      images: images || [],
      isAvailable: parseFloat(stock) > 0,
    });

    return res
      .status(201)
      .json({ success: true, message: "Variant added.", variant });
  } catch (err) {
    console.error("[addVariant]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to add variant.",
      error: err.message,
    });
  }
};

// ─── Update Variant ───────────────────────────────────────────────────────────
/**
 * PATCH /api/variants/:productId/:variantId
 */
export const updateVariant = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const product = await Product.findOne({
      where: { id: req.params.productId, storeId: store.id },
    });
    if (!product)
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });

    const variant = await ProductVariant.findOne({
      where: { id: req.params.variantId, productId: product.id },
    });
    if (!variant)
      return res
        .status(404)
        .json({ success: false, message: "Variant not found." });

    const allowed = [
      "name",
      "price",
      "mrp",
      "sku",
      "barcode",
      "stock",
      "stockUnit",
      "lowStockThreshold",
      "images",
      "isAvailable",
    ];
    const updates = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });

    // Auto-disable / re-enable based on stock
    if (updates.stock !== undefined) {
      const newStock = parseFloat(updates.stock);
      updates.stock = newStock;
      if (newStock === 0) updates.isAvailable = false;
      else if (!variant.isAvailable && newStock > 0) updates.isAvailable = true;
    }

    await variant.update(updates);
    return res
      .status(200)
      .json({ success: true, message: "Variant updated.", variant });
  } catch (err) {
    console.error("[updateVariant]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to update variant.",
      error: err.message,
    });
  }
};

// ─── Delete Variant (soft) ────────────────────────────────────────────────────
/**
 * DELETE /api/variants/:productId/:variantId
 */
export const deleteVariant = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const product = await Product.findOne({
      where: { id: req.params.productId, storeId: store.id },
    });
    if (!product)
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });

    const variant = await ProductVariant.findOne({
      where: { id: req.params.variantId, productId: product.id },
    });
    if (!variant)
      return res
        .status(404)
        .json({ success: false, message: "Variant not found." });

    await variant.update({ isAvailable: false });
    return res
      .status(200)
      .json({ success: true, message: "Variant removed from listing." });
  } catch (err) {
    console.error("[deleteVariant]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to delete variant.",
      error: err.message,
    });
  }
};

// ─── Get Variants for a Product (Public) ──────────────────────────────────────
/**
 * GET /api/variants/:productId
 */
export const getProductVariants = async (req, res) => {
  try {
    const product = await Product.findOne({
      where: { id: req.params.productId },
    });
    if (!product)
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });

    const variants = await ProductVariant.findAll({
      where: { productId: product.id, isAvailable: true },
      order: [["price", "ASC"]],
    });

    return res
      .status(200)
      .json({ success: true, total: variants.length, variants });
  } catch (err) {
    console.error("[getProductVariants]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch variants.",
      error: err.message,
    });
  }
};

// ─── Update Variant Stock (Owner) ─────────────────────────────────────────────
/**
 * PATCH /api/variants/:productId/:variantId/stock
 * Body: { stock, operation: 'set' | 'add' | 'subtract' }
 */
export const updateVariantStock = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const product = await Product.findOne({
      where: { id: req.params.productId, storeId: store.id },
    });
    if (!product)
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });

    const variant = await ProductVariant.findOne({
      where: { id: req.params.variantId, productId: product.id },
    });
    if (!variant)
      return res
        .status(404)
        .json({ success: false, message: "Variant not found." });

    const { stock, operation = "set" } = req.body;
    if (stock === undefined || isNaN(parseFloat(stock))) {
      return res
        .status(400)
        .json({ success: false, message: "`stock` (number) is required." });
    }

    const qty = parseFloat(stock);
    let newStock;
    switch (operation) {
      case "add":
        newStock = parseFloat(variant.stock) + qty;
        break;
      case "subtract":
        newStock = Math.max(0, parseFloat(variant.stock) - qty);
        break;
      default:
        newStock = qty;
    }

    const updates = { stock: newStock };
    if (newStock === 0) updates.isAvailable = false;
    else if (!variant.isAvailable && newStock > 0) updates.isAvailable = true;

    await variant.update(updates);

    const low =
      newStock <= parseFloat(variant.lowStockThreshold) && newStock > 0;
    const alert =
      newStock === 0
        ? "🚫 Variant is out of stock and has been automatically disabled."
        : low
          ? `⚠️ Low stock: only ${newStock} ${variant.stockUnit} remaining.`
          : null;

    return res.status(200).json({
      success: true,
      message: `Variant stock updated (${operation}).`,
      previousStock: variant.stock,
      newStock,
      stockUnit: variant.stockUnit,
      alert,
      variant,
    });
  } catch (err) {
    console.error("[updateVariantStock]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to update variant stock.",
      error: err.message,
    });
  }
};
