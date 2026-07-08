import { Store, User } from "../models/index.js";

import { Op } from "sequelize";

// ─── Register Store ───────────────────────────────────────────────────────────
export const registerStore = async (req, res) => {
  try {
    const {
      name,
      description,
      phone,
      email,
      address,
      city,
      state,
      pincode,
      storeCategory,
      gstin,
      openTime,
      closeTime,
    } = req.body;

    if (!name || !phone || !address || !city || !state || !pincode) {
      return res.status(400).json({
        success: false,
        message: "Name, phone, address, city, state, and pincode are required.",
      });
    }

    // One store per owner
    const existing = await Store.findOne({ where: { ownerId: req.user.id } });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "You already have a registered store.",
        store: existing,
      });
    }

    const store = await Store.create({
      ownerId: req.user.id,
      name,
      description,
      phone,
      email,
      address,
      city,
      state,
      pincode,
      storeCategory,
      gstin,
      openTime,
      closeTime,
      isActive: true,
      isApproved: true, // Auto-activate and approve for now
    });

    return res.status(201).json({
      success: true,
      message: "Store registered successfully.",
      store,
    });
  } catch (err) {
    console.error("[registerStore]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to register store.",
      error: err.message,
    });
  }
};

// ─── Get My Store ─────────────────────────────────────────────────────────────
export const getMyStore = async (req, res) => {
  try {
    const store = await Store.findOne({
      where: { ownerId: req.user.id },
      include: [
        {
          model: User,
          as: "owner",
          attributes: ["id", "name", "email", "phone"],
        },
      ],
    });
    if (!store)
      return res.status(404).json({
        success: false,
        message: "No store found. Please register one.",
      });
    return res.status(200).json({ success: true, store });
  } catch (err) {
    console.error("[getMyStore]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch store.",
      error: err.message,
    });
  }
};

// ─── Update Store ─────────────────────────────────────────────────────────────
export const updateStore = async (req, res) => {
  try {
    const store = await Store.findOne({ where: { ownerId: req.user.id } });
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });

    const allowed = [
      "name",
      "description",
      "phone",
      "email",
      "address",
      "city",
      "state",
      "pincode",
      "storeCategory",
      "gstin",
      "openTime",
      "closeTime",
      "logo",
      "bannerImage",
      "isActive",
    ];
    const updates = {};
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    });

    await store.update(updates);
    return res
      .status(200)
      .json({ success: true, message: "Store updated.", store });
  } catch (err) {
    console.error("[updateStore]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to update store.",
      error: err.message,
    });
  }
};

// ─── Get All Stores (Public) ──────────────────────────────────────────────────
export const getAllStores = async (req, res) => {
  try {
    const { page = 1, limit = 20, search, city, storeCategory } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = { isApproved: true, isActive: true };
    if (city) where.city = { [Op.iLike]: `%${city}%` };
    if (storeCategory) where.storeCategory = storeCategory.toUpperCase();
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
        { city: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const { rows: stores, count } = await Store.findAndCountAll({
      where,
      include: [{ model: User, as: "owner", attributes: ["id", "name"] }],
      limit: parseInt(limit),
      offset,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      total: count,
      page: parseInt(page),
      totalPages: Math.ceil(count / parseInt(limit)),
      stores,
    });
  } catch (err) {
    console.error("[getAllStores]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch stores.",
      error: err.message,
    });
  }
};

// ─── Get Store By ID (Public) ─────────────────────────────────────────────────
export const getStoreById = async (req, res) => {
  try {
    const { id } = req.params;
    const store = await Store.findOne({
      where: { id, isApproved: true, isActive: true },
      include: [{ model: User, as: "owner", attributes: ["id", "name"] }],
    });
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });
    return res.status(200).json({ success: true, store });
  } catch (err) {
    console.error("[getStoreById]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch store.",
      error: err.message,
    });
  }
};

// ─── Admin: Toggle Store Approval ────────────────────────────────────────────
export const toggleStoreApproval = async (req, res) => {
  try {
    const store = await Store.findByPk(req.params.id);
    if (!store)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });
    await store.update({ isApproved: !store.isApproved });
    return res.status(200).json({
      success: true,
      message: `Store ${store.isApproved ? "approved" : "suspended"}.`,
      store,
    });
  } catch (err) {
    console.error("[toggleStoreApproval]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Admin: Get All Stores ────────────────────────────────────────────────────
export const getAllAdminStores = async (req, res) => {
  try {
    const { page = 1, limit = 50, search } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = {};
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { city: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const { rows: stores, count } = await Store.findAndCountAll({
      where,
      include: [
        {
          model: User,
          as: "owner",
          attributes: ["id", "name", "email", "phone"],
        },
      ],
      limit: parseInt(limit),
      offset,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      total: count,
      stores,
    });
  } catch (err) {
    console.error("[getAllAdminStores]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Upload Store Logo (Owner) ────────────────────────────────────────────────
export const uploadStoreLogo = async (req, res) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "No file uploaded." });
    }

    const publicUrl = `/public/uploads/stores/${req.file.filename}`;
    const fullUrl = `${req.protocol}://${req.get("host")}${publicUrl}`;

    return res.status(200).json({
      success: true,
      message: "Logo uploaded successfully.",
      imageUrl: fullUrl,
    });
  } catch (err) {
    console.error("[uploadStoreLogo]", err);
    return res.status(500).json({
      success: false,
      message: "Logo upload failed.",
      error: err.message,
    });
  }
};
