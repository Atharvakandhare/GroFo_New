import { Product, Store, Category, User } from "../../grocery/models/index.js";
import { Op } from "sequelize";

// ─── Get Pending Verification Products (Employee) ──────────────────────────────────
export const getPendingVerification = async (req, res) => {
  try {
    const { page = 1, limit = 50, search } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = { isVerified: false };
    if (search) where.name = { [Op.iLike]: `%${search}%` };

    const { rows: products, count } = await Product.findAndCountAll({
      where,
      include: [
        { model: Category, as: "category", attributes: ["id", "name"] },
        {
          model: Store,
          as: "store",
          attributes: ["id", "name", "logo", "storeCategory"],
        },
      ],
      limit: parseInt(limit),
      offset,
      order: [["createdAt", "ASC"]], // Oldest first to prioritize first-come
      distinct: true,
    });

    return res.status(200).json({
      success: true,
      total: count,
      page: parseInt(page),
      products,
    });
  } catch (err) {
    console.error("[getPendingVerification]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch unverified products.",
      error: err.message,
    });
  }
};

// ─── Verify Product (Employee) ─────────────────────────────────────────────────────
export const verifyProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    const { isVerified = true } = req.body;

    const product = await Product.findByPk(productId);
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });
    }

    await product.update({
      isVerified,
      verifiedBy: req.user.id,
    });

    return res.status(200).json({
      success: true,
      message: isVerified
        ? "Product 100% Verified."
        : "Product verification revoked.",
      product,
    });
  } catch (err) {
    console.error("[verifyProduct]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to verify product.",
      error: err.message,
    });
  }
};

// ─── Get Pending Farmer Verifications (Admin/Employee) ──────────────────────────────
export const getPendingFarmers = async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { rows: farmers, count } = await User.findAndCountAll({
      where: {
        role: "FARMER",
        isVerified: false,
      },
      attributes: ["id", "name", "email", "phone", "createdAt"],
      limit: parseInt(limit),
      offset,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      total: count,
      page: parseInt(page),
      farmers,
    });
  } catch (err) {
    console.error("[getPendingFarmers]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch unverified farmers.",
      error: err.message,
    });
  }
};

// ─── Verify Farmer (Admin/Employee) ──────────────────────────────────────────────────
export const verifyFarmer = async (req, res) => {
  try {
    const { farmerId } = req.params;
    const { isVerified = true } = req.body;

    const farmer = await User.findOne({
      where: { id: farmerId, role: "FARMER" },
    });

    if (!farmer) {
      return res
        .status(404)
        .json({ success: false, message: "Farmer not found." });
    }

    await farmer.update({ isVerified });

    return res.status(200).json({
      success: true,
      message: isVerified
        ? "Farmer account verified."
        : "Farmer verification revoked.",
      farmer: {
        id: farmer.id,
        name: farmer.name,
        isVerified: farmer.isVerified,
      },
    });
  } catch (err) {
    console.error("[verifyFarmer]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to verify farmer.",
      error: err.message,
    });
  }
};
