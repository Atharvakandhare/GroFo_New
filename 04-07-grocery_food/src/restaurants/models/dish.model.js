import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

const Dish = sequelize.define(
  "Dish",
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
    categoryId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    discountedPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
    },
    imageUrl: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    isVeg: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    isAvailable: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    isRecommended: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    isFeatured: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    displayOrder: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    preparationTimeMins: {
      type: DataTypes.INTEGER,
      defaultValue: 15,
    },
    calories: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    serves: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: "e.g. Serves 1-2",
    },
    spiceLevel: {
      type: DataTypes.ENUM("MILD", "MEDIUM", "HOT", "EXTRA_HOT"),
      allowNull: true,
    },
    taxRate: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 0,
    },
    packagingCharge: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
    },
    availableQuantity: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: "Stock left, null means unlimited",
    },
    halfPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: "Optional price for a half portion",
    },
    deletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: "Soft delete",
    },
    availableAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: "When the dish will be available next if currently unavailable",
    },
    schedulingType: {
      type: DataTypes.ENUM("ALWAYS", "DAILY", "WEEKLY"),
      defaultValue: "ALWAYS",
    },
    schedulingConfig: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: "Stores timing config for DAILY/WEEKLY schedules",
    },
    availableUntil: {
      type: DataTypes.DATE,
      allowNull: true,
      comment:
        "When the dish will become unavailable if currently in a temporary available state",
    },
    isManualMode: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment:
        "If true, the dish ignores the Global Timeline schedule and uses manual toggles",
    },
    addons: {
      type: DataTypes.ARRAY(DataTypes.UUID),
      defaultValue: [],
      comment: "IDs of other dishes to recommend with this dish",
    },
  },
  {
    tableName: "dishes",
  },
);

export default Dish;
