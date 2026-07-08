import { sequelize } from '../config/database.js';
import User from './user.model.js';
import Store from './store.model.js';
import Category from './category.model.js';
import Product from './product.model.js';
import Address from './address.model.js';
import Cart from './cart.model.js';
import CartItem from './cartItem.model.js';
import Order from './order.model.js';
import OrderItem from './orderItem.model.js';
import Review from './review.model.js';

// ── Associations ──────────────────────────────────────────────────────────────

// User ↔ Store (OWNER)
User.hasOne(Store, { foreignKey: 'ownerId', as: 'store' });
Store.belongsTo(User, { foreignKey: 'ownerId', as: 'owner' });

// Store ↔ Product
Store.hasMany(Product, { foreignKey: 'storeId', as: 'products' });
Product.belongsTo(Store, { foreignKey: 'storeId', as: 'store' });

// Product self-referencing (parent/child)
Product.hasMany(Product, { foreignKey: 'parentId', as: 'variants', onDelete: 'CASCADE' });
Product.belongsTo(Product, { foreignKey: 'parentId', as: 'parent' });

// Category ↔ Product
Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products' });
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

// Category self-referencing (parent/child)
Category.hasMany(Category, { foreignKey: 'parentId', as: 'subCategories' });
Category.belongsTo(Category, { foreignKey: 'parentId', as: 'parent' });

// User ↔ Address
User.hasMany(Address, { foreignKey: 'userId', as: 'addresses' });
Address.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// User ↔ Cart
User.hasOne(Cart, { foreignKey: 'userId', as: 'cart' });
Cart.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Cart ↔ Store
Store.hasMany(Cart, { foreignKey: 'storeId', as: 'carts' });
Cart.belongsTo(Store, { foreignKey: 'storeId', as: 'store' });

// Cart ↔ CartItem
Cart.hasMany(CartItem, { foreignKey: 'cartId', as: 'items' });
CartItem.belongsTo(Cart, { foreignKey: 'cartId', as: 'cart' });

// CartItem ↔ Product
Product.hasMany(CartItem, { foreignKey: 'productId', as: 'cartItems' });
CartItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

// User ↔ Order
User.hasMany(Order, { foreignKey: 'customerId', as: 'orders' });
Order.belongsTo(User, { foreignKey: 'customerId', as: 'customer' });

// Store ↔ Order
Store.hasMany(Order, { foreignKey: 'storeId', as: 'orders' });
Order.belongsTo(Store, { foreignKey: 'storeId', as: 'store' });

// Address ↔ Order
Address.hasMany(Order, { foreignKey: 'addressId', as: 'orders' });
Order.belongsTo(Address, { foreignKey: 'addressId', as: 'deliveryAddress' });

// Order ↔ OrderItem
Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

// OrderItem ↔ Product
Product.hasMany(OrderItem, { foreignKey: 'productId', as: 'orderItems' });
OrderItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

// User ↔ Review
User.hasMany(Review, { foreignKey: 'userId', as: 'reviews' });
Review.belongsTo(User, { foreignKey: 'userId', as: 'reviewer' });

// Product ↔ Review
Product.hasMany(Review, { foreignKey: 'productId', as: 'reviews' });
Review.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

// Store ↔ Review
Store.hasMany(Review, { foreignKey: 'storeId', as: 'reviews' });
Review.belongsTo(Store, { foreignKey: 'storeId', as: 'store' });

// Order ↔ Review
Order.hasMany(Review, { foreignKey: 'orderId', as: 'reviews' });
Review.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

// ── Sync ──────────────────────────────────────────────────────────────────────

const syncDatabase = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Connection has been established successfully.');
    await sequelize.sync({ alter: true });
  } catch (error) {
    console.error('❌ Unable to connect to the database:', error);
    throw error;
  }
};

export {
  syncDatabase,
  User,
  Store,
  Category,
  Product,
  Address,
  Cart,
  CartItem,
  Order,
  OrderItem,
  Review,
};
