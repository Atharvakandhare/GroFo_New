import { Sequelize, DataTypes } from 'sequelize';
import dotenv from 'dotenv';
dotenv.config();

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    dialect: 'postgres',
    logging: console.log,
  }
);

const Product = sequelize.define('Product', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  stock: { type: DataTypes.DECIMAL(10, 3), defaultValue: 0 },
  stockUnit: { type: DataTypes.ENUM('pieces', 'kg', 'g', 'litre', 'ml'), defaultValue: 'pieces' },
}, { timestamps: true });

async function test() {
  try {
    await sequelize.authenticate();
    console.log('Auth success');
    await Product.sync({ alter: true });
    console.log('Sync success');
  } catch (err) {
    console.error('SYNC ERROR:', err);
  } finally {
    await sequelize.close();
  }
}

test();
