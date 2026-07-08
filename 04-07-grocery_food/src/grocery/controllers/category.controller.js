import { Category } from "../models/index.js";
import { Op } from "sequelize";

// ─── Create Category (ADMIN) ──────────────────────────────────────────────────
export const createCategory = async (req, res) => {
  try {
    const { name, slug, icon, image, parentId, sortOrder } = req.body;
    if (!name)
      return res
        .status(400)
        .json({ success: false, message: "Category name is required." });

    const category = await Category.create({
      name,
      slug,
      icon,
      image,
      parentId,
      sortOrder,
    });
    return res
      .status(201)
      .json({ success: true, message: "Category created.", category });
  } catch (err) {
    if (err.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({
        success: false,
        message: "Category name or slug already exists.",
      });
    }
    console.error("[createCategory]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to create category.",
      error: err.message,
    });
  }
};

// ─── Get All Categories (Public) ──────────────────────────────────────────────
export const getAllCategories = async (req, res) => {
  try {
    const categories = await Category.findAll({
      where: { isActive: true, parentId: null }, // top-level
      include: [
        {
          model: Category,
          as: "subCategories",
          where: { isActive: true },
          required: false,
        },
      ],
      order: [
        ["sortOrder", "ASC"],
        ["name", "ASC"],
      ],
    });
    return res.status(200).json({ success: true, categories });
  } catch (err) {
    console.error("[getAllCategories]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch categories.",
      error: err.message,
    });
  }
};

// ─── Get Category by ID ───────────────────────────────────────────────────────
export const getCategoryById = async (req, res) => {
  try {
    const category = await Category.findByPk(req.params.id, {
      include: [{ model: Category, as: "subCategories", required: false }],
    });
    if (!category)
      return res
        .status(404)
        .json({ success: false, message: "Category not found." });
    return res.status(200).json({ success: true, category });
  } catch (err) {
    console.error("[getCategoryById]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Update Category (ADMIN) ──────────────────────────────────────────────────
export const updateCategory = async (req, res) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category)
      return res
        .status(404)
        .json({ success: false, message: "Category not found." });

    const allowed = [
      "name",
      "slug",
      "icon",
      "image",
      "parentId",
      "sortOrder",
      "isActive",
    ];
    const updates = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });

    await category.update(updates);
    return res
      .status(200)
      .json({ success: true, message: "Category updated.", category });
  } catch (err) {
    console.error("[updateCategory]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Delete Category (ADMIN) ──────────────────────────────────────────────────
export const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category)
      return res
        .status(404)
        .json({ success: false, message: "Category not found." });
    await category.update({ isActive: false }); // soft delete
    return res
      .status(200)
      .json({ success: true, message: "Category deactivated." });
  } catch (err) {
    console.error("[deleteCategory]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};
