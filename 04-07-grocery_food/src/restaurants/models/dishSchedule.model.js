import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

const DishSchedule = sequelize.define(
  "DishSchedule",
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
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: "e.g. Breakfast, Lunch, Dinner",
    },
    startTime: {
      type: DataTypes.STRING(5),
      allowNull: true,
      comment: "24h time e.g. 08:00",
    },
    endTime: {
      type: DataTypes.STRING(5),
      allowNull: true,
      comment: "24h time e.g. 12:00",
    },
    timeSlots: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: 'Array of time ranges: [{ start: "HH:MM", end: "HH:MM" }]',
    },
    dishIds: {
      type: DataTypes.JSON,
      defaultValue: [],
      comment: "Array of dish UUIDs active in this time slot",
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    color: {
      type: DataTypes.STRING(20),
      defaultValue: "#FF5722",
      comment: "Hex color for UI display",
    },
    activeDays: {
      type: DataTypes.JSON,
      defaultValue: [0, 1, 2, 3, 4, 5, 6],
      comment: "Days of week: 0(Sun) to 6(Sat)",
    },
    sortOrder: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
  },
  {
    tableName: "dish_schedules",
  },
);

export default DishSchedule;
