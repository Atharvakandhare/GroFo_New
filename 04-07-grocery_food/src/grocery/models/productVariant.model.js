import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

/**
 * ProductVariant
 * ─────────────
 * Represents a distinct purchasable variant of a Product.
 * Examples: "500ml", "1 kg", "6-pack"
 *
 * Stock tracking supports both unit-based (pcs) and weight/volume-based
 * (kg, g, litre, ml) quantities via the `stockUnit` + `stock` combo.
 */
const ProductVariant = sequelize.define(
  "ProductVariant",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    productId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "products", key: "id" },
      onDelete: "CASCADE",
    },

    // ── Display ──────────────────────────────────────────────────────────────────
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Human-readable variant label, e.g. "500ml", "1 kg", "6-pack"',
    },
    images: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: [],
      comment:
        "Override images for this variant (falls back to parent product images)",
    },

    // ── Pricing ──────────────────────────────────────────────────────────────────
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: "Selling price for this variant",
    },
    mrp: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: "Maximum retail price (for showing discount)",
    },

    // ── Identification ───────────────────────────────────────────────────────────
    sku: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: "Stock Keeping Unit for this variant",
    },
    barcode: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: "EAN / UPC barcode for this variant",
    },

    // ── Stock ────────────────────────────────────────────────────────────────────
    stock: {
      type: DataTypes.DECIMAL(10, 3),
      defaultValue: 0,
    },
    stockUnit: {
      type: DataTypes.ENUM("pieces", "kg", "g", "litre", "ml"),
      defaultValue: "pieces",
    },
    lowStockThreshold: {
      type: DataTypes.DECIMAL(10, 3),
      defaultValue: 5,
    },

    // ── Status ───────────────────────────────────────────────────────────────────
    isAvailable: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      comment: "Soft-disable variant without deleting it",
    },
  },
  {
    tableName: "product_variants",
    timestamps: true,
  },
);

export default ProductVariant;
