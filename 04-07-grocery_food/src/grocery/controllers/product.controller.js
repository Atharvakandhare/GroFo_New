import { Product, ProductVariant, Store, Category } from "../models/index.js";
import { Op } from "sequelize";
import { sequelize } from "../../common/config/database.js";
import { parseBulkUpload } from "../../common/services/bulkUpload.service.js";
import { enqueueEnrichment } from "../../common/services/enrichmentQueue.service.js";
import { shouldReEnrich } from "../../common/services/synonymEnrichment.service.js";
import { getEmbedding } from "../../common/services/embedding.service.js";
import {
  trackEvent,
  EVENTS,
} from "../../common/services/behaviorTracking.service.js";

// ─── Helper: verify ownership ───────────────────────────────────────────────
const getOwnerStore = async (userId) => {
  return Store.findOne({ where: { ownerId: userId, isActive: true } });
};

// ─── Helper: build stock status label ───────────────────────────────────────
const stockStatus = (product) => {
  if (product.stock === 0) return "OUT_OF_STOCK";
  if (product.stock <= product.lowStockThreshold) return "LOW_STOCK";
  return "IN_STOCK";
};

// ─── Add Product (Manual) ────────────────────────────────────────────────────
export const addProduct = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res.status(404).json({
        success: false,
        message: "No active store found. Please register your store first.",
      });

    const {
      name,
      description,
      categoryId,
      price,
      mrp,
      unit,
      unitQuantity,
      stock,
      stockUnit = "pieces",
      minOrderQty,
      maxOrderQty,
      tags,
      isFeatured,
      images,
      sku,
      brand,
      barcode,
      variantName,
      gstPercentage,
      hsnCode,
      lowStockThreshold,
      isVeg,
      parentId,
      returnPolicy,
    } = req.body;

    if (!name || !price)
      return res.status(400).json({
        success: false,
        message: "Product name and price are required.",
      });
    if (mrp && parseFloat(price) > parseFloat(mrp)) {
      return res.status(400).json({
        success: false,
        message: "price must be less than or equal to mrp.",
      });
    }

    const initialStock = parseFloat(stock || 0);
    const product = await Product.create({
      storeId: store.id,
      name,
      description,
      categoryId,
      price,
      mrp,
      unit,
      unitQuantity,
      stock: initialStock,
      stockUnit,
      minOrderQty,
      maxOrderQty,
      tags: tags || [],
      isFeatured: isFeatured || false,
      images: images || [],
      isAvailable: initialStock > 0,
      sku: sku || null,
      brand: brand || null,
      barcode: barcode || null,
      variantName: variantName || null,
      gstPercentage: gstPercentage ?? null,
      hsnCode: hsnCode || null,
      lowStockThreshold: lowStockThreshold ?? 5,
      isVeg: isVeg === undefined ? true : isVeg,
      parentId: parentId || null,
      returnPolicy,
    });

    // ── Background enrichment (non-blocking) ───────────────────────────────
    enqueueEnrichment(product.id);

    return res
      .status(201)
      .json({ success: true, message: "Product added.", product });
  } catch (err) {
    console.error("[addProduct]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to add product.",
      error: err.message,
    });
  }
};

// ─── Update Product ───────────────────────────────────────────────────────────
export const updateProduct = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const product = await Product.findOne({
      where: { id: req.params.id, storeId: store.id },
    });
    if (!product)
      return res
        .status(404)
        .json({ success: false, message: "Product not found or not yours." });

    const allowed = [
      "name",
      "description",
      "categoryId",
      "price",
      "mrp",
      "unit",
      "unitQuantity",
      "stock",
      "stockUnit",
      "minOrderQty",
      "maxOrderQty",
      "tags",
      "images",
      "isAvailable",
      "isFeatured",
      "sku",
      "brand",
      "barcode",
      "variantName",
      "gstPercentage",
      "hsnCode",
      "lowStockThreshold",
      "isVeg",
      "parentId",
    ];
    const updates = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });

    // Auto-disable if stock is being set to 0
    if (updates.stock !== undefined) {
      updates.stock = parseFloat(updates.stock);
      if (updates.stock === 0) updates.isAvailable = false;
    }

    // ── Re-enrich if name or description changed ────────────────────────────
    const prevValues = { name: product.name, description: product.description };
    await product.update(updates);

    if (shouldReEnrich(prevValues, updates)) {
      enqueueEnrichment(product.id);
    }

    return res
      .status(200)
      .json({ success: true, message: "Product updated.", product });
  } catch (err) {
    console.error("[updateProduct]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to update product.",
      error: err.message,
    });
  }
};

// ─── Update Stock (Owner) ─────────────────────────────────────────────────────
/**
 * PATCH /api/products/owner/stock/:id
 * Body: { stock: number, operation: 'set' | 'add' | 'subtract', lowStockThreshold?: number }
 *
 * Real-time stock updates:
 *   - Auto-disables the product if new stock reaches 0
 *   - Re-enables the product if stock goes above 0
 *   - Returns a low-stock alert when stock ≤ lowStockThreshold
 */
export const updateStock = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const product = await Product.findOne({
      where: { id: req.params.id, storeId: store.id },
    });
    if (!product)
      return res
        .status(404)
        .json({ success: false, message: "Product not found or not yours." });

    const { stock, operation = "set", lowStockThreshold, stockUnit } = req.body;
    if (stock === undefined || isNaN(parseFloat(stock))) {
      return res
        .status(400)
        .json({ success: false, message: "`stock` (number) is required." });
    }

    const qty = parseFloat(stock);
    let newStock;

    switch (operation) {
      case "add":
        newStock = parseFloat(product.stock) + qty;
        break;
      case "subtract":
        newStock = Math.max(0, parseFloat(product.stock) - qty);
        break;
      case "set":
      default:
        newStock = qty;
        break;
    }

    const updates = { stock: newStock };

    // Optionally update threshold and unit at the same time
    if (lowStockThreshold !== undefined)
      updates.lowStockThreshold = lowStockThreshold;
    if (stockUnit !== undefined) updates.stockUnit = stockUnit;

    // ── Auto-disable / re-enable ────────────────────────────────────────────
    if (newStock === 0) {
      updates.isAvailable = false;
    } else if (!product.isAvailable && newStock > 0) {
      // Re-enable product that was out-of-stock
      updates.isAvailable = true;
    }

    await product.update(updates);

    const threshold = updates.lowStockThreshold ?? product.lowStockThreshold;
    const status = stockStatus({
      stock: newStock,
      lowStockThreshold: threshold,
    });
    const alert =
      status === "LOW_STOCK"
        ? `⚠️  Low stock alert: only ${newStock} unit(s) remaining (threshold: ${threshold})`
        : null;
    const outAlert =
      status === "OUT_OF_STOCK"
        ? "🚫 Product is out of stock and has been automatically disabled."
        : null;

    return res.status(200).json({
      success: true,
      message: `Stock updated (${operation}).`,
      previousStock: product.stock,
      newStock,
      stockStatus: status,
      alert: alert || outAlert || null,
      isAvailable: updates.isAvailable ?? product.isAvailable,
      product,
    });
  } catch (err) {
    console.error("[updateStock]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to update stock.",
      error: err.message,
    });
  }
};

// ─── Inventory Overview (Owner) ───────────────────────────────────────────────
/**
 * GET /api/products/owner/inventory
 * Query: { page, limit, status: 'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK', search, categoryId }
 * Returns all products with enriched stock-status labels.
 */
export const getInventory = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const { page = 1, limit = 50, status, search, categoryId } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = { storeId: store.id };
    if (search) where.name = { [Op.iLike]: `%${search}%` };
    if (categoryId) where.categoryId = categoryId;

    // For OUT_OF_STOCK we can filter in DB directly
    if (status === "OUT_OF_STOCK") where.stock = 0;

    const { rows: products, count } = await Product.findAndCountAll({
      where,
      include: [
        { model: Category, as: "category", attributes: ["id", "name"] },
      ],
      limit: parseInt(limit),
      offset,
      order: [
        ["stock", "ASC"],
        ["name", "ASC"],
      ],
    });

    const enriched = products.map((p) => ({
      ...p.toJSON(),
      stockStatus: stockStatus(p),
    }));

    // Post-filter for IN_STOCK / LOW_STOCK (requires column comparison with lowStockThreshold)
    const filtered =
      status === "IN_STOCK" || status === "LOW_STOCK"
        ? enriched.filter((p) => p.stockStatus === status)
        : enriched;

    return res.status(200).json({
      success: true,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / parseInt(limit)),
      summary: {
        inStock: enriched.filter((p) => p.stockStatus === "IN_STOCK").length,
        lowStock: enriched.filter((p) => p.stockStatus === "LOW_STOCK").length,
        outOfStock: enriched.filter((p) => p.stockStatus === "OUT_OF_STOCK")
          .length,
      },
      products: filtered,
    });
  } catch (err) {
    console.error("[getInventory]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch inventory.",
      error: err.message,
    });
  }
};

// ─── Low Stock Alert List (Owner) ─────────────────────────────────────────────
/**
 * GET /api/products/owner/low-stock
 * Returns products whose stock is > 0 but ≤ lowStockThreshold, plus out-of-stock items.
 */
export const getLowStockProducts = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    // Fetch all products and JS-filter for low-stock / out-of-stock
    const products = await Product.findAll({
      where: { storeId: store.id },
      include: [
        { model: Category, as: "category", attributes: ["id", "name"] },
      ],
      order: [["stock", "ASC"]],
    });

    const alerts = products
      .map((p) => ({ ...p.toJSON(), stockStatus: stockStatus(p) }))
      .filter(
        (p) =>
          p.stockStatus === "LOW_STOCK" || p.stockStatus === "OUT_OF_STOCK",
      );

    return res.status(200).json({
      success: true,
      total: alerts.length,
      alerts,
    });
  } catch (err) {
    console.error("[getLowStockProducts]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch low-stock products.",
      error: err.message,
    });
  }
};

// ─── Bulk Upload Products (Owner) ─────────────────────────────────────────────
export const bulkUploadProducts = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "No active store found." });

    const categories = await Category.findAll({
      where: { isActive: true },
      attributes: ["id", "name"],
      raw: true,
    });

    const { inserted, updated, failed } = await parseBulkUpload(
      req.file.buffer,
      store.id,
      categories,
    );

    const totalProcessed = inserted + updated + failed.length;
    return res.status(200).json({
      success: true,
      message: `Processed ${totalProcessed} rows: ${inserted} inserted, ${updated} updated, ${failed.length} failed.`,
      inserted,
      updated,
      failed,
    });
  } catch (err) {
    console.error("[bulkUploadProducts]", err);
    return res.status(500).json({
      success: false,
      message: "Bulk upload failed.",
      error: err.message,
    });
  }
};

// ─── Upload Product Image (Owner) ─────────────────────────────────────────────
/**
 * POST /api/products/owner/upload-image
 * Expects 'image' file field.
 * Returns the public URL of the uploaded image.
 */
export const uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "No file uploaded." });
    }

    // req.file.filename is provided by multer diskStorage
    const publicUrl = `/public/uploads/products/${req.file.filename}`;
    const fullUrl = `${req.protocol}://${req.get("host")}${publicUrl}`;

    return res.status(200).json({
      success: true,
      message: "Image uploaded successfully.",
      imageUrl: fullUrl,
    });
  } catch (err) {
    console.error("[uploadImage]", err);
    return res.status(500).json({
      success: false,
      message: "Image upload failed.",
      error: err.message,
    });
  }
};

// ─── Delete Product (soft) ────────────────────────────────────────────────────
export const deleteProduct = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const product = await Product.findOne({
      where: { id: req.params.id, storeId: store.id },
    });
    if (!product)
      return res
        .status(404)
        .json({ success: false, message: "Product not found or not yours." });

    await product.update({ isAvailable: false });
    return res
      .status(200)
      .json({ success: true, message: "Product removed from listing." });
  } catch (err) {
    console.error("[deleteProduct]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Get My Products (OWNER) ──────────────────────────────────────────────────
export const getMyProducts = async (req, res) => {
  try {
    const store = await getOwnerStore(req.user.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const { page = 1, limit = 50, search, categoryId, isAvailable } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = { storeId: store.id };
    if (search) where.name = { [Op.iLike]: `%${search}%` };
    if (categoryId) where.categoryId = categoryId;
    if (isAvailable !== undefined) where.isAvailable = isAvailable === "true";

    const { rows: products, count } = await Product.findAndCountAll({
      where,
      include: [
        { model: Category, as: "category", attributes: ["id", "name"] },
      ],
      limit: parseInt(limit),
      offset,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / parseInt(limit)),
      products,
    });
  } catch (err) {
    console.error("[getMyProducts]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Get Store Products (Public) ──────────────────────────────────────────────
export const getStoreProducts = async (req, res) => {
  try {
    const { storeId } = req.params;
    const {
      page = 1,
      limit = 20,
      search,
      categoryId,
      minPrice,
      maxPrice,
      sortBy = "createdAt",
      sortOrder = "DESC",
    } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = { storeId, isAvailable: true, parentId: null };
    if (search) where.name = { [Op.iLike]: `%${search}%` };
    if (categoryId) where.categoryId = categoryId;
    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price[Op.gte] = parseFloat(minPrice);
      if (maxPrice) where.price[Op.lte] = parseFloat(maxPrice);
    }

    const validSort = ["createdAt", "price", "name", "ratingCount"];
    const orderField = validSort.includes(sortBy) ? sortBy : "createdAt";
    const orderDir = sortOrder.toUpperCase() === "ASC" ? "ASC" : "DESC";

    const { rows: products, count } = await Product.findAndCountAll({
      where,
      include: [
        { model: Category, as: "category", attributes: ["id", "name"] },
        { model: Product, as: "variantProducts" },
        { model: ProductVariant, as: "variants" },
      ],
      limit: parseInt(limit),
      offset,
      order: [[orderField, orderDir]],
    });

    return res.status(200).json({
      success: true,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / parseInt(limit)),
      products,
    });
  } catch (err) {
    console.error("[getStoreProducts]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch products.",
      error: err.message,
    });
  }
};

// ─── Get Product By ID (Public) ───────────────────────────────────────────────
export const getProductById = async (req, res) => {
  try {
    const product = await Product.findOne({
      where: { id: req.params.id, isAvailable: true },
      include: [
        { model: Category, as: "category", attributes: ["id", "name"] },
        {
          model: Store,
          as: "store",
          attributes: ["id", "name", "city", "logo"],
        },
        { model: Product, as: "variantProducts" },
        {
          model: Product,
          as: "parentProduct",
          include: [{ model: Product, as: "variantProducts" }],
        },
        { model: ProductVariant, as: "variants" },
      ],
    });
    if (!product)
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });

    // ── Passive behavior tracking (fire-and-forget) ─────────────────────────
    if (req.user?.id) {
      trackEvent(
        req.user.id,
        EVENTS.VIEW_PRODUCT,
        {
          productId: product.id,
          category: product.category?.name || null,
        },
        req,
      );
    }

    return res.status(200).json({ success: true, product });
  } catch (err) {
    console.error("[getProductById]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Search Products Across All Stores (Public) ───────────────────────────────
/**
 * GET /api/products/search?q=cashew&page=1&limit=20&categoryId=...&city=...
 *
 * Strategy:
 *  1. Try semantic (vector) search via pgvector — handles any language/typo.
 *  2. If embedding sidecar is down, fall back to ILIKE text search — never fails.
 *
 * Results include a `similarity` score (0–1) when semantic search is active.
 */
export const searchProducts = async (req, res) => {
  try {
    const { q, page = 1, limit = 20, categoryId, city } = req.query;
    if (!q)
      return res
        .status(400)
        .json({ success: false, message: "Search query (q) is required." });

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    // ── 1. Try semantic search ────────────────────────────────────────────────
    const queryEmbedding = await getEmbedding(q);

    if (queryEmbedding) {
      // Build a pgvector cosine distance query.
      // We JOIN Stores inline to filter by approved + city.
      // MIN_SIMILARITY: only return products with cosine similarity >= threshold
      // to avoid returning completely unrelated products.
      const MIN_SIMILARITY = 0.4;
      const vectorLiteral = `[${queryEmbedding.join(",")}]`;

      const cityFilter = city ? `AND s.city ILIKE :city` : "";
      const categoryFilter = categoryId
        ? `AND p."categoryId" = :categoryId`
        : "";

      const baseSQL = `
        FROM "Products" p
        INNER JOIN "Stores" s ON p."storeId" = s.id
          AND s."isApproved" = true
          AND s."isActive"   = true
          ${cityFilter}
        LEFT JOIN "Categories" c ON p."categoryId" = c.id
        WHERE p."isAvailable" = true
          AND p.embedding IS NOT NULL
          AND (1 - (p.embedding <=> :vector::vector)) >= :minSimilarity
          ${categoryFilter}
      `;

      const replacements = {
        vector: vectorLiteral,
        minSimilarity: MIN_SIMILARITY,
        limit: limitNum,
        offset,
        ...(city && { city: `%${city}%` }),
        ...(categoryId && { categoryId }),
      };

      const [countResult] = await sequelize.query(
        `SELECT COUNT(*) AS total ${baseSQL}`,
        { replacements, type: sequelize.QueryTypes.SELECT },
      );

      const products = await sequelize.query(
        `SELECT
            p.*,
            1 - (p.embedding <=> :vector::vector) AS similarity,
            json_build_object('id', s.id, 'name', s.name, 'city', s.city, 'logo', s.logo) AS store,
            json_build_object('id', c.id, 'name', c.name) AS category
          ${baseSQL}
          ORDER BY p.embedding <=> :vector::vector
          LIMIT :limit OFFSET :offset`,
        { replacements, type: sequelize.QueryTypes.SELECT },
      );

      const total = parseInt(countResult.total);

      // If semantic search found nothing, fall through to text fallback
      if (total === 0) {
        console.info(
          "[searchProducts] No semantic results above threshold — falling back to text search.",
        );
      } else {
        // ── Passive behavior tracking ───────────────────────────────────────────────
        if (req.user?.id) {
          trackEvent(
            req.user.id,
            EVENTS.SEARCH,
            { searchQuery: q, resultCount: total, mode: "semantic" },
            req,
          );
        }

        return res.status(200).json({
          success: true,
          mode: "semantic",
          total,
          page: pageNum,
          totalPages: Math.ceil(total / limitNum),
          products,
        });
      }
    }

    // ── 2. Text fallback (sidecar unavailable) ────────────────────────────────
    console.warn(
      "[searchProducts] Embedding unavailable — falling back to ILIKE search.",
    );

    const storeWhere = { isApproved: true, isActive: true };
    if (city) storeWhere.city = { [Op.iLike]: `%${city}%` };

    const where = {
      isAvailable: true,
      parentId: null, // Only base products
      [Op.or]: [
        { name: { [Op.iLike]: `%${q}%` } },
        { description: { [Op.iLike]: `%${q}%` } },
        { tags: { [Op.contains]: [q.toLowerCase()] } },
        { synonymText: { [Op.iLike]: `%${q}%` } },
      ],
    };
    if (categoryId) where.categoryId = categoryId;

    const { rows: products, count } = await Product.findAndCountAll({
      where,
      include: [
        {
          model: Store,
          as: "store",
          where: storeWhere,
          attributes: ["id", "name", "city", "logo"],
        },
        { model: Category, as: "category", attributes: ["id", "name"] },
        { model: Product, as: "variantProducts" },
        { model: ProductVariant, as: "variants" },
      ],
      limit: limitNum,
      offset,
      order: [["ratingCount", "DESC"]],
    });

    // ── Passive behavior tracking (text fallback path) ─────────────────────────────
    if (req.user?.id) {
      trackEvent(
        req.user.id,
        EVENTS.SEARCH,
        { searchQuery: q, resultCount: count, mode: "text_fallback" },
        req,
      );
    }

    return res.status(200).json({
      success: true,
      mode: "text_fallback",
      total: count,
      page: pageNum,
      totalPages: Math.ceil(count / limitNum),
      products,
    });
  } catch (err) {
    console.error("[searchProducts]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};
