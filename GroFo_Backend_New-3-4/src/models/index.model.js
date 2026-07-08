import { sequelize } from '../config/database.js';
import User from './user.model.js';
import Store from './store.model.js';
import Category from './category.model.js';
import Product from './product.model.js';
import ProductVariant from './productVariant.model.js';
import Address from './address.model.js';
import Cart from './cart.model.js';
import CartItem from './cartItem.model.js';
import Order from './order.model.js';
import OrderItem from './orderItem.model.js';
import Review from './review.model.js';
import StoreSchedule from './storeSchedule.model.js';
import DeliverySlot from './deliverySlot.model.js';
import PickupPoint from './pickupPoint.model.js';

// ── Associations ──────────────────────────────────────────────────────────────

// User ↔ Store (OWNER)
User.hasOne(Store, { foreignKey: 'ownerId', as: 'store' });
Store.belongsTo(User, { foreignKey: 'ownerId', as: 'owner' });

// Store ↔ Product
Store.hasMany(Product, { foreignKey: 'storeId', as: 'products' });
Product.belongsTo(Store, { foreignKey: 'storeId', as: 'store' });

// Category ↔ Product
Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products' });
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });
Product.belongsTo(User, { foreignKey: 'verifiedBy', as: 'verifier' });
Product.hasMany(Product, { foreignKey: 'parentId', as: 'variantProducts' });
Product.belongsTo(Product, { foreignKey: 'parentId', as: 'parentProduct' });

// Category self-referencing (parent/child)
Category.hasMany(Category, { foreignKey: 'parentId', as: 'subCategories' });
Category.belongsTo(Category, { foreignKey: 'parentId', as: 'parent' });

// Product ↔ ProductVariant
Product.hasMany(ProductVariant, { foreignKey: 'productId', as: 'variants' });
ProductVariant.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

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

// CartItem ↔ ProductVariant (optional – when a specific variant is in cart)
ProductVariant.hasMany(CartItem, { foreignKey: 'variantId', as: 'cartItems' });
CartItem.belongsTo(ProductVariant, { foreignKey: 'variantId', as: 'variant' });

// User ↔ Order
User.hasMany(Order, { foreignKey: 'customerId', as: 'orders' });
Order.belongsTo(User, { foreignKey: 'customerId', as: 'customer' });

// Store ↔ Order
Store.hasMany(Order, { foreignKey: 'storeId', as: 'orders' });
Order.belongsTo(Store, { foreignKey: 'storeId', as: 'store' });

// Address ↔ Order
Address.hasMany(Order, { foreignKey: 'addressId', as: 'orders' });
Order.belongsTo(Address, { foreignKey: 'addressId', as: 'deliveryAddress' });

// Order ↔ DeliverySlot
DeliverySlot.hasMany(Order, { foreignKey: 'scheduledSlotId', as: 'orders' });
Order.belongsTo(DeliverySlot, { foreignKey: 'scheduledSlotId', as: 'deliverySlot' });

// Order ↔ PickupPoint
PickupPoint.hasMany(Order, { foreignKey: 'pickupPointId', as: 'orders' });
Order.belongsTo(PickupPoint, { foreignKey: 'pickupPointId', as: 'pickupPoint' });

// Order ↔ OrderItem
Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

// OrderItem ↔ Product
Product.hasMany(OrderItem, { foreignKey: 'productId', as: 'orderItems' });
OrderItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });

// OrderItem ↔ ProductVariant (snapshot which variant was ordered)
ProductVariant.hasMany(OrderItem, { foreignKey: 'variantId', as: 'orderItems' });
OrderItem.belongsTo(ProductVariant, { foreignKey: 'variantId', as: 'variant' });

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

// Store ↔ StoreSchedule (7 rows per store, one per day-of-week)
Store.hasMany(StoreSchedule, { foreignKey: 'storeId', as: 'schedule' });
StoreSchedule.belongsTo(Store, { foreignKey: 'storeId', as: 'store' });

// Store ↔ DeliverySlot
Store.hasMany(DeliverySlot, { foreignKey: 'storeId', as: 'deliverySlots' });
DeliverySlot.belongsTo(Store, { foreignKey: 'storeId', as: 'store' });

// Store ↔ PickupPoint
Store.hasMany(PickupPoint, { foreignKey: 'storeId', as: 'pickupPoints' });
PickupPoint.belongsTo(Store, { foreignKey: 'storeId', as: 'store' });

// ── Sync ──────────────────────────────────────────────────────────────────────

const syncDatabase = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Connection has been established successfully.');
    await sequelize.sync({ alter: false });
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
  ProductVariant,
  Address,
  Cart,
  CartItem,
  Order,
  OrderItem,
  Review,
  StoreSchedule,
  DeliverySlot,
  PickupPoint,
};
