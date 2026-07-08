import { DataTypes, Op } from "sequelize";
import { sequelize } from "../../common/config/database.js";
import { VECTOR } from "../../common/config/customVectorType.js";

const Product = sequelize.define(
  "Product",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    storeId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "stores", key: "id" },
      onDelete: "CASCADE",
    },
    categoryId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "categories", key: "id" },
      onDelete: "SET NULL",
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    images: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: [],
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    mrp: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
    },
    unit: {
      type: DataTypes.ENUM(
        "kg",
        "g",
        "litre",
        "ml",
        "pcs",
        "dozen",
        "pack",
        "box",
      ),
      defaultValue: "pcs",
    },
    unitQuantity: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: "1",
      comment: "e.g. 500 for 500g pack",
    },
    stock: {
      type: DataTypes.DECIMAL(10, 3),
      defaultValue: 0,
      comment:
        "Stock level in the unit defined by stockUnit (supports weight/volume)",
    },
    stockUnit: {
      type: DataTypes.STRING,
      validate: {
        isIn: [["pieces", "kg", "g", "litre", "ml"]],
      },
    },
    lowStockThreshold: {
      type: DataTypes.DECIMAL(10, 3),
      defaultValue: 5,
      comment:
        "Alert when stock falls at or below this value (same unit as stockUnit)",
    },
    minOrderQty: {
      type: DataTypes.DECIMAL(10, 3),
      defaultValue: 1,
      comment: "Minimum order quantity per cart item",
    },
    maxOrderQty: {
      type: DataTypes.DECIMAL(10, 3),
      defaultValue: 20,
      comment: "Maximum order quantity per cart item",
    },
    returnPolicy: {
      type: DataTypes.ENUM(
        "Returnable",
        "ExchangeOnly",
        "ReplacementOnly",
        "NoReturn",
        "NonRefundable",
      ),
      defaultValue: "NonRefundable",
      allowNull: false,
      comment: "Returnable=full return+refund | ExchangeOnly=swap only | ReplacementOnly=replacement only | NonRefundable=no cash refund | NoReturn=blocked completely",
    },

    // ── Return & Refund Policy ────────────────────────────────────────────────
    isReturnable: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
      comment: "Master flag: false = this product can NEVER be returned regardless of returnPolicy",
    },
    isRefundable: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
      comment: "false = no cash/gateway refund issued; exchange/wallet credit may still apply",
    },
    returnWindowDays: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      comment: "Number of days after delivery within which a return can be raised. 0 = non-returnable.",
    },

    // ── Expiry / Perishability ────────────────────────────────────────────────
    hasExpiry: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
      comment: "true for products with a manufacturing/best-before date (food, pharma, cosmetics)",
    },
    shelfLifeDays: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Typical shelf life in days from manufacture date (used for expiry validation)",
    },
    tags: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: [],
    },
    isAvailable: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    isFeatured: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    totalRating: {
      type: DataTypes.FLOAT,
      defaultValue: 0,
    },
    ratingCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    // ── New fields ──────────────────────────────────────────────────────────────
    sku: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: "Stock Keeping Unit – unique per store",
    },
    brand: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    barcode: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: "EAN / UPC barcode",
    },
    variantName: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: "e.g. 1L Pack, 500g",
    },
    gstPercentage: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      comment: "GST % e.g. 5, 12, 18",
    },
    hsnCode: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: "HSN / SAC code",
    },
    isVeg: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    // Add these two fields inside your sequelize.define, after the existing fields

    isVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment:
        "Whether this product/crop has been approved by an employee or admin",
    },
    verifiedBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "users", key: "id" },
      comment: "ID of the employee/admin who verified this product",
    },
    parentId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "products", key: "id" },
      onDelete: "SET NULL",
      comment:
        "Points to a master product — null means this is a master product",
    },

    nameNormalized: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Lowercased + transliterated version of name for fuzzy search",
    },

    synonymText: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment:
        "Auto-generated synonyms in multiple languages via LLM enrichment",
    },

    synonyms: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      defaultValue: [],
      comment: "Array of synonym strings across languages",
    },

    embedding: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
  },
  {
    tableName: "products",
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ["storeId", "sku"],
        name: "products_store_sku_unique",
        where: { sku: { [Op.ne]: null } },
      },
    ],
  },
);

export default Product;
