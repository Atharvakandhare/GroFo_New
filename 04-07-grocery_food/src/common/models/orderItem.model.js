import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

const OrderItem = sequelize.define(
  "OrderItem",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    orderId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "orders", key: "id" },
      onDelete: "CASCADE",
    },
    productId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "products", key: "id" },
      onDelete: "SET NULL",
    },
    dishId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "dishes", key: "id" },
      onDelete: "SET NULL",
    },
    variantId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "product_variants", key: "id" },
      onDelete: "SET NULL",
      comment: "Set when a specific product variant was ordered",
    },
    variantName: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Snapshot of variant name at order time (e.g. "500ml", "1kg")',
    },
    productName: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: "Snapshot of product name at order time",
    },
    productImage: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: "Snapshot of product image at order time",
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 1 },
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: "Unit price at order time",
    },
    total: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: "quantity * price",
    },
    customizations: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "List of customizations applied to this item",
    },
  },
  {
    tableName: "order_items",
    timestamps: true,
  },
);

export default OrderItem;
