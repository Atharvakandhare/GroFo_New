import { sequelize } from '../config/database.js';

// --- Shared Models ---
import User from '../shared/models/user.model.js';
import Address from '../shared/models/address.model.js';
import Cart from '../shared/models/cart.model.js';
import CartItem from '../shared/models/cartItem.model.js';
import Order from '../shared/models/order.model.js';
import OrderItem from '../shared/models/orderItem.model.js';
import Review from '../shared/models/review.model.js';
import UserEvent from '../shared/models/userEvent.model.js';
import UserProfile from '../shared/models/userProfile.model.js';

// --- Grocery Module Models ---
import Store from '../modules/grocery/models/store.model.js';
import Category from '../modules/grocery/models/category.model.js';
import Product from '../modules/grocery/models/product.model.js';
import ProductVariant from '../modules/grocery/models/productVariant.model.js';
import StoreSchedule from '../modules/grocery/models/storeSchedule.model.js';
import DeliverySlot from '../modules/grocery/models/deliverySlot.model.js';
import PickupPoint from '../modules/grocery/models/pickupPoint.model.js';

// --- Restaurant Module Models ---
import Restaurant from '../modules/restaurants/models/restaurant.model.js';
import Dish from '../modules/restaurants/models/dish.model.js';
import MenuCategory from '../modules/restaurants/models/menuCategory.model.js';
import DishVariant from '../modules/restaurants/models/dishVariant.model.js';
import DishSchedule from '../modules/restaurants/models/dishSchedule.model.js';
import CustomizationGroup from '../modules/restaurants/models/customizationGroup.model.js';
import CustomizationOption from '../modules/restaurants/models/customizationOption.model.js';
import DriverProfile from '../modules/restaurants/models/driverProfile.model.js';
import MenuAuditLog from '../modules/restaurants/models/menuAuditLog.model.js';
import Coupon from '../modules/restaurants/models/coupon.model.js';
import CouponUsage from '../modules/restaurants/models/couponUsage.model.js';

//Notification Model
import NotificationHistory from '../shared/models/notificationHistory.model.js';
import PushToken from '../shared/models/pushToken.model.js';
import NotificationPreference from '../shared/models/notificationPreference.model.js';

// ── Shared Associations ──────────────────────────────────────────────────────

// User ↔ Address
User.hasMany(Address, { foreignKey: 'userId', as: 'addresses', onDelete: 'CASCADE' });
Address.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// User ↔ Cart
User.hasOne(Cart, { foreignKey: 'userId', as: 'cart' });
Cart.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Cart ↔ CartItem
Cart.hasMany(CartItem, { foreignKey: 'cartId', as: 'items', onDelete: 'CASCADE' });
CartItem.belongsTo(Cart, { foreignKey: 'cartId', as: 'cart' });

// CartItem ↔ Product / Dish
CartItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });
CartItem.belongsTo(Dish, { foreignKey: 'dishId', as: 'dish' });
CartItem.belongsTo(ProductVariant, { foreignKey: 'variantId', as: 'variant' });

// Cart ↔ Store / Restaurant
Cart.belongsTo(Store, { foreignKey: 'storeId', as: 'store' });
Cart.belongsTo(Restaurant, { foreignKey: 'restaurantId', as: 'restaurant' });

// User ↔ Order
User.hasMany(Order, { foreignKey: 'customerId', as: 'orders' });
Order.belongsTo(User, { foreignKey: 'customerId', as: 'customer' });
Order.belongsTo(User, { foreignKey: 'customerId', as: 'user' }); // Restaurant alias

// Order ↔ OrderItem
Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items', onDelete: 'CASCADE' });
Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'orderItems', onDelete: 'CASCADE' }); // Restaurant alias
OrderItem.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

// Order ↔ Store / Restaurant
Order.belongsTo(Store, { foreignKey: 'storeId', as: 'store' });
Order.belongsTo(Restaurant, { foreignKey: 'restaurantId', as: 'restaurant' });
Store.hasMany(Order, { foreignKey: 'storeId', as: 'orders' });
Restaurant.hasMany(Order, { foreignKey: 'restaurantId', as: 'orders' });

// Order ↔ Address
Order.belongsTo(Address, { foreignKey: 'addressId', as: 'deliveryAddress' });
Address.hasMany(Order, { foreignKey: 'addressId', as: 'orders' });

// Order ↔ Driver
Order.belongsTo(User, { foreignKey: 'driverId', as: 'driver' });
User.hasMany(Order, { foreignKey: 'driverId', as: 'deliveries' });

// ── Grocery & Farmer Associations ─────────────────────────────────────────────

// User ↔ Store (OWNER)
User.hasOne(Store, { foreignKey: 'ownerId', as: 'store' });
Store.belongsTo(User, { foreignKey: 'ownerId', as: 'owner' });

// Store ↔ Product
Store.hasMany(Product, { foreignKey: 'storeId', as: 'products' });
Product.belongsTo(Store, { foreignKey: 'storeId', as: 'store' });

// Category ↔ Product
Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products' });
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

// Product ↔ ProductVariant
Product.hasMany(ProductVariant, { foreignKey: 'productId', as: 'variants' });
ProductVariant.belongsTo(Product, { foreignKey: 'productId', as: 'product' });
ProductVariant.hasMany(CartItem, { foreignKey: 'variantId', as: 'cartItems' });

// ── Restaurant Associations ───────────────────────────────────────────────────

// User ↔ Restaurant (Owner)
User.hasMany(Restaurant, { foreignKey: 'ownerId', as: 'managedRestaurants' });
Restaurant.belongsTo(User, { as: 'owner', foreignKey: 'ownerId' });

// Restaurant ↔ MenuCategory
Restaurant.hasMany(MenuCategory, { foreignKey: 'restaurantId', onDelete: 'CASCADE', as: 'menuCategories' });
MenuCategory.belongsTo(Restaurant, { foreignKey: 'restaurantId' });

// Restaurant ↔ Dish
Restaurant.hasMany(Dish, { foreignKey: 'restaurantId', onDelete: 'CASCADE', as: 'dishes' });
Dish.belongsTo(Restaurant, { foreignKey: 'restaurantId', as: 'restaurant' });

// MenuCategory ↔ Dish
MenuCategory.hasMany(Dish, { foreignKey: 'categoryId', onDelete: 'CASCADE', as: 'dishes' });
Dish.belongsTo(MenuCategory, { foreignKey: 'categoryId', as: 'category' });

// Dish ↔ DishVariant
Dish.hasMany(DishVariant, { foreignKey: 'dishId', onDelete: 'CASCADE', as: 'variants' });
DishVariant.belongsTo(Dish, { foreignKey: 'dishId' });

// OrderItem ↔ Dish / Product
OrderItem.belongsTo(Dish, { foreignKey: 'dishId', as: 'dish' });
Dish.hasMany(OrderItem, { foreignKey: 'dishId', as: 'orderItems' });
OrderItem.belongsTo(Product, { foreignKey: 'productId', as: 'product' });
OrderItem.belongsTo(ProductVariant, { foreignKey: 'variantId', as: 'variant' });

// Dish ↔ Customizations
Dish.hasMany(CustomizationGroup, { foreignKey: 'dishId', onDelete: 'CASCADE', as: 'customizationGroups' });
CustomizationGroup.belongsTo(Dish, { foreignKey: 'dishId' });

CustomizationGroup.hasMany(CustomizationOption, { foreignKey: 'groupId', onDelete: 'CASCADE', as: 'options' });
CustomizationOption.belongsTo(CustomizationGroup, { foreignKey: 'groupId', as: 'group' });

Restaurant.hasMany(Review, { foreignKey: 'restaurantId', as: 'reviews', onDelete: 'CASCADE' });
Review.belongsTo(Restaurant, { foreignKey: 'restaurantId', as: 'restaurant' });
Review.belongsTo(User, { foreignKey: 'userId', as: 'reviewer' });
Review.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Review.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

// Restaurant ↔ DishSchedule
Restaurant.hasMany(DishSchedule, { foreignKey: 'restaurantId', onDelete: 'CASCADE', as: 'schedules' });
DishSchedule.belongsTo(Restaurant, { foreignKey: 'restaurantId' });

// User ↔ DriverProfile
User.hasOne(DriverProfile, { foreignKey: 'userId', as: 'driverProfile' });
DriverProfile.belongsTo(User, { foreignKey: 'userId' });

// Restaurant ↔ Coupon
Restaurant.hasMany(Coupon, { foreignKey: 'restaurantId', as: 'coupons', onDelete: 'CASCADE' });
Coupon.belongsTo(Restaurant, { foreignKey: 'restaurantId', as: 'restaurant' });

// ── Notifications ─────────────────────────────────────────────────────────────

// User ↔ PushToken (many devices per user)
User.hasMany(PushToken, { foreignKey: 'userId', as: 'pushTokens', onDelete: 'CASCADE' });
PushToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// User ↔ NotificationPreference (one row per user)
User.hasOne(NotificationPreference, { foreignKey: 'userId', as: 'notificationPreference', onDelete: 'CASCADE' });
NotificationPreference.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// User ↔ NotificationHistory (inbox)
User.hasMany(NotificationHistory, { foreignKey: 'userId', as: 'notificationHistory', onDelete: 'CASCADE' });
NotificationHistory.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// ── Common Logic ─────────────────────────────────────────────────────────────

const syncDatabase = async (options = {}) => {
  try {
    await sequelize.authenticate();
    console.log('✅ Connection has been established successfully.');
    try {
      await sequelize.query('CREATE EXTENSION IF NOT EXISTS vector;');
    } catch (e) {
      console.warn('⚠️ pgvector extension not available. Semantic search features will be disabled.');
    }
    await sequelize.sync({ alter: true });
    console.log('✅ Database synced successfully.');
  } catch (error) {
    console.error('❌ Unable to connect to the database:', error);
    throw error;
  }
};

export {
  sequelize,
  syncDatabase,
  User, Store, Category, Product, ProductVariant,
  Address, Cart, CartItem, Order, OrderItem, Review,
  StoreSchedule, DeliverySlot, PickupPoint,
  UserEvent, UserProfile,
  Restaurant, Dish, MenuCategory, DishVariant, DishSchedule,
  CustomizationGroup, CustomizationOption, DriverProfile,
  MenuAuditLog, Coupon, CouponUsage,
  PushToken, NotificationHistory, NotificationPreference
};
