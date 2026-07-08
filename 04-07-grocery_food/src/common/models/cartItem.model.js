import { DataTypes } from "sequelize";
import { sequelize } from "../config/database.js";

const CartItem = sequelize.define(
  "CartItem",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    cartId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "carts", key: "id" },
      onDelete: "CASCADE",
    },
    productId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "products", key: "id" },
      onDelete: "CASCADE",
    },
    dishId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "dishes", key: "id" },
      onDelete: "CASCADE",
    },
    variantId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: "product_variants", key: "id" },
      onDelete: "SET NULL",
      comment: "Set when a specific product variant is added to cart",
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: { min: 1 },
    },
    priceSnapshot: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: "Price at the time the item was added to cart",
    },
    customizations: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: "List of customizations applied to this item",
    },
  },
  {
    tableName: "cart_items",
    timestamps: true,
  },
);

export default CartItem;
