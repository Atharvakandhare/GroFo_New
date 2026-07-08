import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

const CustomizationGroup = sequelize.define(
  "CustomizationGroup",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    dishId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    type: {
      type: DataTypes.ENUM("SINGLE", "MULTIPLE"),
      defaultValue: "SINGLE",
    },
    minSelection: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    maxSelection: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
    },
    isRequired: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
  },
  {
    tableName: "customization_groups",
  },
);

export default CustomizationGroup;
