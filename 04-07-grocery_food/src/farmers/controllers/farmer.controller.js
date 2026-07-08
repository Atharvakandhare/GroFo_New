import { Product, Store, Category } from "../../grocery/models/index.js";
import { Order, OrderItem } from "../../common/models/index.js";
import { Op } from "sequelize";

// Helper: verify farmer store
const getFarmerStore = async (userId) => {
  return Store.findOne({
    where: {
      ownerId: userId,
      storeCategory: "FARM",
    },
  });
};

// ─── Add Farm Product ────────────────────────────────────────────────────────
export const addFarmProduct = async (req, res) => {
  try {
    const store = await getFarmerStore(req.user.id);
    if (!store) {
      return res.status(404).json({
        success: false,
        message: "No active farm found. Please register your farm first.",
      });
    }

    const {
      name,
      description,
      categoryId,
      price,
      mrp,
      unit,
      unitQuantity,
      stock,
      stockUnit,
      tags,
      images,
      sku,
      brand,
      isVeg,
      minOrderQty,
      maxOrderQty,
    } = req.body;

    if (!name || !price) {
      return res.status(400).json({
        success: false,
        message: "Product name and price are required.",
      });
    }

    const product = await Product.create({
      storeId: store.id,
      name,
      description,
      categoryId,
      price,
      mrp: mrp || null,
      unit: unit || "kg",
      unitQuantity: unitQuantity || "1",
      stock: stock || 0,
      stockUnit:
        stockUnit ||
        (["kg", "g", "litre", "ml"].includes(unit) ? unit : "pieces"),
      tags: tags || [],
      images: images || [],
      isAvailable: (stock || 0) > 0,
      sku: sku || null,
      brand: brand || null,
      isVeg: isVeg !== undefined ? isVeg : true,
      isVerified: false, // Always false on creation per requirement
      minOrderQty: minOrderQty || 1,
      maxOrderQty: maxOrderQty || 20,
    });

    return res.status(201).json({
      success: true,
      message: "Farm product added and pending verification.",
      product,
    });
  } catch (err) {
    console.error("[addFarmProduct]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to add product.",
      error: err.message,
    });
  }
};

// ─── Get My Farm Products ─────────────────────────────────────────────────────
export const getMyFarmProducts = async (req, res) => {
  try {
    const store = await getFarmerStore(req.user.id);
    if (!store) {
      return res.status(200).json({
        success: true,
        products: [],
        total: 0,
        hasStore: false,
      });
    }

    const { page = 1, limit = 50, search } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = { storeId: store.id };
    if (search) where.name = { [Op.iLike]: `%${search}%` };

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
      products,
    });
  } catch (err) {
    console.error("[getMyFarmProducts]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch products.",
      error: err.message,
    });
  }
};

// ─── Get My Farm Orders ──────────────────────────────────────────────────────
export const getMyFarmOrders = async (req, res) => {
  try {
    const store = await getFarmerStore(req.user.id);
    if (!store) {
      return res.status(200).json({
        success: true,
        orders: [],
        total: 0,
        hasStore: false,
      });
    }

    // Find all orders that contain items from this farmer's store
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { rows: orders, count } = await Order.findAndCountAll({
      where: { storeId: store.id },
      include: [
        {
          model: OrderItem,
          as: "items",
          include: [
            {
              model: Product,
              as: "product",
              attributes: ["id", "name", "images", "isVerified"],
            },
          ],
        },
      ],
      limit: parseInt(limit),
      offset,
      order: [["createdAt", "DESC"]],
      distinct: true,
    });

    return res.status(200).json({
      success: true,
      total: count,
      page: parseInt(page),
      orders,
    });
  } catch (err) {
    console.error("[getMyFarmOrders]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders.",
      error: err.message,
    });
  }
};
