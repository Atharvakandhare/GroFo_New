import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

/**
 * RestaurantWallet
 * Each restaurant gets one wallet for ad spend.
 */
export const RestaurantWallet = sequelize.define(
  "RestaurantWallet",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    restaurantId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
    },
    balance: {
      type: DataTypes.DECIMAL(12, 2),
      defaultValue: 0.0,
      allowNull: false,
    },
  },
  {
    tableName: "restaurant_wallets",
    indexes: [{ fields: ["restaurantId"] }],
  },
);

/**
 * WalletTransaction
 * Every credit or debit against the restaurant wallet.
 */
export const WalletTransaction = sequelize.define(
  "WalletTransaction",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    restaurantId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    walletId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    type: {
      type: DataTypes.ENUM("CREDIT", "DEBIT"),
      allowNull: false,
    },
    description: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "",
    },
    referenceId: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: "adId for DEBIT, payment reference for CREDIT",
    },
    balanceAfter: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      comment: "Wallet balance after this transaction",
    },
  },
  {
    tableName: "wallet_transactions",
    indexes: [
      { fields: ["restaurantId"] },
      { fields: ["walletId"] },
      { fields: ["createdAt"] },
    ],
  },
);
