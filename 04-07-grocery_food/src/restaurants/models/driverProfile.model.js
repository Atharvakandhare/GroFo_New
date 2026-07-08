import { DataTypes } from "sequelize";
import { sequelize } from "../../common/config/database.js";

const DriverProfile = sequelize.define(
  "DriverProfile",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
    },
    vehicleType: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    vehicleNumber: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    licenseNumber: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    isAvailable: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    currentLatitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
    },
    currentLongitude: {
      type: DataTypes.DECIMAL(10, 7),
      allowNull: true,
    },
    rating: {
      type: DataTypes.DECIMAL(3, 2),
      defaultValue: 0,
    },
    status: {
      type: DataTypes.ENUM("PENDING", "ACTIVE", "SUSPENDED", "OFFLINE"),
      defaultValue: "PENDING",
    },
  },
  {
    tableName: "driver_profiles",
  },
);

export default DriverProfile;
