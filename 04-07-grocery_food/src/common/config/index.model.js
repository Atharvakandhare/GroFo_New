// import { sequelize } from "./database.js";

// // --- Shared Models ---
// import User from "../common/models/user.model.js";
// import Address from "../common/models/address.model.js";
// import Cart from "../common/models/cart.model.js";
// import CartItem from "../common/models/cartItem.model.js";
// import Order from "../common/models/order.model.js";
// import OrderItem from "../common/models/orderItem.model.js";
// import Review from "../common/models/review.model.js";
// import UserEvent from "../common/models/userEvent.model.js";
// import UserProfile from "../common/models/userProfile.model.js";

// // --- Grocery Module Models ---
// import Store from "../common/modules/grocery/models/store.model.js";
// import Category from "../common/modules/grocery/models/category.model.js";
// import Product from "../common/modules/grocery/models/product.model.js";
// import ProductVariant from "../common/modules/grocery/models/productVariant.model.js";
// import StoreSchedule from "../common/modules/grocery/models/storeSchedule.model.js";
// import DeliverySlot from "../common/modules/grocery/models/deliverySlot.model.js";
// import PickupPoint from "../common/modules/grocery/models/pickupPoint.model.js";

// // --- Restaurant Module Models ---
// import Restaurant from "../common/modules/restaurants/models/restaurant.model.js";
// import Dish from "../common/modules/restaurants/models/dish.model.js";
// import MenuCategory from "../common/modules/restaurants/models/menuCategory.model.js";
// import DishVariant from "../common/modules/restaurants/models/dishVariant.model.js";
// import DishSchedule from "../common/modules/restaurants/models/dishSchedule.model.js";
// import CustomizationGroup from "../common/modules/restaurants/models/customizationGroup.model.js";
// import CustomizationOption from "../common/modules/restaurants/models/customizationOption.model.js";
// import DriverProfile from "../common/modules/restaurants/models/driverProfile.model.js";
// import MenuAuditLog from "../common/modules/restaurants/models/menuAuditLog.model.js";
// import Coupon from "../common/modules/restaurants/models/coupon.model.js";
// import CouponUsage from "../common/modules/restaurants/models/couponUsage.model.js";
// import RestaurantAd from "../common/modules/restaurants/models/restaurantAd.model.js";
// import RestaurantStaff from "../common/modules/restaurants/models/restaurantStaff.model.js";
// import {
//   RestaurantWallet,
//   WalletTransaction,
// } from "../common/modules/restaurants/models/restaurantWallet.model.js";

// // ── Shared Associations ──────────────────────────────────────────────────────

// // User ↔ Address
// User.hasMany(Address, {
//   foreignKey: "userId",
//   as: "addresses",
//   onDelete: "CASCADE",
// });
// Address.belongsTo(User, { foreignKey: "userId", as: "user" });

// // User ↔ Cart
// User.hasOne(Cart, { foreignKey: "userId", as: "cart" });
// Cart.belongsTo(User, { foreignKey: "userId", as: "user" });

// // Cart ↔ CartItem
// Cart.hasMany(CartItem, {
//   foreignKey: "cartId",
//   as: "items",
//   onDelete: "CASCADE",
// });
// CartItem.belongsTo(Cart, { foreignKey: "cartId", as: "cart" });

// // CartItem ↔ Product / Dish
// CartItem.belongsTo(Product, { foreignKey: "productId", as: "product" });
// CartItem.belongsTo(Dish, { foreignKey: "dishId", as: "dish" });
// CartItem.belongsTo(ProductVariant, { foreignKey: "variantId", as: "variant" });

// // Cart ↔ Store / Restaurant
// Cart.belongsTo(Store, { foreignKey: "storeId", as: "store" });
// Cart.belongsTo(Restaurant, { foreignKey: "restaurantId", as: "restaurant" });

// // User ↔ Order
// User.hasMany(Order, { foreignKey: "customerId", as: "orders" });
// Order.belongsTo(User, { foreignKey: "customerId", as: "customer" });
// Order.belongsTo(User, { foreignKey: "customerId", as: "user" }); // Restaurant alias

// // Order ↔ OrderItem
// Order.hasMany(OrderItem, {
//   foreignKey: "orderId",
//   as: "items",
//   onDelete: "CASCADE",
// });
// Order.hasMany(OrderItem, {
//   foreignKey: "orderId",
//   as: "orderItems",
//   onDelete: "CASCADE",
// }); // Restaurant alias
// OrderItem.belongsTo(Order, { foreignKey: "orderId", as: "order" });

// // Order ↔ Store / Restaurant
// Order.belongsTo(Store, { foreignKey: "storeId", as: "store" });
// Order.belongsTo(Restaurant, { foreignKey: "restaurantId", as: "restaurant" });
// Store.hasMany(Order, { foreignKey: "storeId", as: "orders" });
// Restaurant.hasMany(Order, { foreignKey: "restaurantId", as: "orders" });

// // Order ↔ Address
// Order.belongsTo(Address, { foreignKey: "addressId", as: "deliveryAddress" });
// Address.hasMany(Order, { foreignKey: "addressId", as: "orders" });

// // Order ↔ Driver
// Order.belongsTo(User, { foreignKey: "driverId", as: "driver" });
// User.hasMany(Order, { foreignKey: "driverId", as: "deliveries" });

// // ── Grocery & Farmer Associations ─────────────────────────────────────────────

// // User ↔ Store (OWNER)
// User.hasOne(Store, { foreignKey: "ownerId", as: "store" });
// Store.belongsTo(User, { foreignKey: "ownerId", as: "owner" });

// // Store ↔ Product
// Store.hasMany(Product, { foreignKey: "storeId", as: "products" });
// Product.belongsTo(Store, { foreignKey: "storeId", as: "store" });

// // Category ↔ Product
// Category.hasMany(Product, { foreignKey: "categoryId", as: "products" });
// Product.belongsTo(Category, { foreignKey: "categoryId", as: "category" });

// // Product ↔ ProductVariant
// Product.hasMany(ProductVariant, { foreignKey: "productId", as: "variants" });
// ProductVariant.belongsTo(Product, { foreignKey: "productId", as: "product" });
// ProductVariant.hasMany(CartItem, { foreignKey: "variantId", as: "cartItems" });

// // ── Restaurant Associations ───────────────────────────────────────────────────

// // User ↔ Restaurant (Owner)
// User.hasMany(Restaurant, { foreignKey: "ownerId", as: "managedRestaurants" });
// Restaurant.belongsTo(User, { as: "owner", foreignKey: "ownerId" });

// // Restaurant ↔ MenuCategory
// Restaurant.hasMany(MenuCategory, {
//   foreignKey: "restaurantId",
//   onDelete: "CASCADE",
//   as: "menuCategories",
// });
// MenuCategory.belongsTo(Restaurant, { foreignKey: "restaurantId" });

// // Restaurant ↔ Dish
// Restaurant.hasMany(Dish, {
//   foreignKey: "restaurantId",
//   onDelete: "CASCADE",
//   as: "dishes",
// });
// Dish.belongsTo(Restaurant, { foreignKey: "restaurantId", as: "restaurant" });

// // MenuCategory ↔ Dish
// MenuCategory.hasMany(Dish, {
//   foreignKey: "categoryId",
//   onDelete: "CASCADE",
//   as: "dishes",
// });
// Dish.belongsTo(MenuCategory, { foreignKey: "categoryId", as: "category" });

// // Dish ↔ DishVariant
// Dish.hasMany(DishVariant, {
//   foreignKey: "dishId",
//   onDelete: "CASCADE",
//   as: "variants",
// });
// DishVariant.belongsTo(Dish, { foreignKey: "dishId" });

// // OrderItem ↔ Dish / Product
// OrderItem.belongsTo(Dish, { foreignKey: "dishId", as: "dish" });
// Dish.hasMany(OrderItem, { foreignKey: "dishId", as: "orderItems" });
// OrderItem.belongsTo(Product, { foreignKey: "productId", as: "product" });
// OrderItem.belongsTo(ProductVariant, { foreignKey: "variantId", as: "variant" });

// // Dish ↔ Customizations
// Dish.hasMany(CustomizationGroup, {
//   foreignKey: "dishId",
//   onDelete: "CASCADE",
//   as: "customizationGroups",
// });
// CustomizationGroup.belongsTo(Dish, { foreignKey: "dishId" });

// CustomizationGroup.hasMany(CustomizationOption, {
//   foreignKey: "groupId",
//   onDelete: "CASCADE",
//   as: "options",
// });
// CustomizationOption.belongsTo(CustomizationGroup, {
//   foreignKey: "groupId",
//   as: "group",
// });

// Restaurant.hasMany(Review, {
//   foreignKey: "restaurantId",
//   as: "reviews",
//   onDelete: "CASCADE",
// });
// Review.belongsTo(Restaurant, { foreignKey: "restaurantId", as: "restaurant" });
// Review.belongsTo(User, { foreignKey: "userId", as: "reviewer" });
// Review.belongsTo(User, { foreignKey: "userId", as: "user" });
// Review.belongsTo(Order, { foreignKey: "orderId", as: "order" });

// // Restaurant ↔ DishSchedule
// Restaurant.hasMany(DishSchedule, {
//   foreignKey: "restaurantId",
//   onDelete: "CASCADE",
//   as: "schedules",
// });
// DishSchedule.belongsTo(Restaurant, { foreignKey: "restaurantId" });

// // User ↔ DriverProfile
// User.hasOne(DriverProfile, { foreignKey: "userId", as: "driverProfile" });
// DriverProfile.belongsTo(User, { foreignKey: "userId" });

// // Restaurant ↔ Coupon
// Restaurant.hasMany(Coupon, {
//   foreignKey: "restaurantId",
//   as: "coupons",
//   onDelete: "CASCADE",
// });
// Coupon.belongsTo(Restaurant, { foreignKey: "restaurantId", as: "restaurant" });

// // Restaurant ↔ RestaurantAd
// Restaurant.hasMany(RestaurantAd, {
//   foreignKey: "restaurantId",
//   as: "ads",
//   onDelete: "CASCADE",
// });
// RestaurantAd.belongsTo(Restaurant, {
//   foreignKey: "restaurantId",
//   as: "restaurant",
// });

// // Restaurant ↔ RestaurantStaff
// Restaurant.hasMany(RestaurantStaff, {
//   foreignKey: "restaurantId",
//   as: "staffMembers",
//   onDelete: "CASCADE",
// });
// RestaurantStaff.belongsTo(Restaurant, {
//   foreignKey: "restaurantId",
//   as: "restaurant",
// });
// RestaurantStaff.belongsTo(User, { foreignKey: "userId", as: "user" });

// // Restaurant ↔ RestaurantWallet
// Restaurant.hasOne(RestaurantWallet, {
//   foreignKey: "restaurantId",
//   as: "wallet",
//   onDelete: "CASCADE",
// });
// RestaurantWallet.belongsTo(Restaurant, {
//   foreignKey: "restaurantId",
//   as: "restaurant",
// });

// // RestaurantWallet ↔ WalletTransaction
// RestaurantWallet.hasMany(WalletTransaction, {
//   foreignKey: "walletId",
//   as: "transactions",
//   onDelete: "CASCADE",
// });
// WalletTransaction.belongsTo(RestaurantWallet, {
//   foreignKey: "walletId",
//   as: "wallet",
// });

// // ── Common Logic ─────────────────────────────────────────────────────────────

// const syncDatabase = async () => {
//   try {
//     await sequelize.authenticate();
//     console.log("✅ Connection has been established successfully.");
//     try {
//       await sequelize.query("CREATE EXTENSION IF NOT EXISTS vector;");
//     } catch (e) {
//       console.warn(
//         "⚠️ pgvector extension not available. Semantic search features will be disabled.",
//       );
//     }

//     // Ensure all required ENUM values exist in enum_restaurant_ads_status
//     // try {
//     //   const newStatuses = ['CANCELLED', 'PAUSED', 'OUT_OF_BUDGET'];
//     //   const [existingVals] = await sequelize.query(`
//     //     SELECT enumlabel FROM pg_enum
//     //     JOIN pg_type ON pg_enum.enumtypid = pg_type.oid
//     //     WHERE typname = 'enum_restaurant_ads_status';
//     //   `);
//     //   const existing = existingVals.map(r => r.enumlabel);
//     //   for (const val of newStatuses) {
//     //     if (!existing.includes(val)) {
//     //       console.log(`Adding '${val}' to enum_restaurant_ads_status...`);
//     //       await sequelize.query(`ALTER TYPE enum_restaurant_ads_status ADD VALUE '${val}';`);
//     //     }
//     //   }
//     // } catch (err) {
//     //   console.warn('Could not check/alter status enum:', err.message);
//     // }

//     // // Ensure CPC campaign_type ENUM exists
//     // try {
//     //   const newTypes = ['CPC', 'FLAT_FEE'];
//     //   const [existingVals] = await sequelize.query(`
//     //     SELECT enumlabel FROM pg_enum
//     //     JOIN pg_type ON pg_enum.enumtypid = pg_type.oid
//     //     WHERE typname = 'enum_restaurant_ads_campaign_type';
//     //   `);
//     //   const existing = existingVals.map(r => r.enumlabel);
//     //   for (const val of newTypes) {
//     //     if (!existing.includes(val)) {
//     //       await sequelize.query(`ALTER TYPE "enum_restaurant_ads_campaign_type" ADD VALUE '${val}';`);
//     //     }
//     //   }
//     // } catch (err) {
//     //   // Enum doesn't exist yet — will be created by alter sync
//     //   console.warn('campaignType enum check:', err.message);
//     // }

//     // // Sync new columns on restaurant_ads
//     // try {
//     //   await sequelize.query(`
//     //     ALTER TABLE restaurant_ads
//     //       ADD COLUMN IF NOT EXISTS "impressions" INTEGER NOT NULL DEFAULT 0,
//     //       ADD COLUMN IF NOT EXISTS "clicks" INTEGER NOT NULL DEFAULT 0,
//     //       ADD COLUMN IF NOT EXISTS "ordersGenerated" INTEGER NOT NULL DEFAULT 0,
//     //       ADD COLUMN IF NOT EXISTS "revenueGenerated" DECIMAL(12,2) NOT NULL DEFAULT 0,
//     //       ADD COLUMN IF NOT EXISTS "totalSpend" DECIMAL(12,2) NOT NULL DEFAULT 0,
//     //       ADD COLUMN IF NOT EXISTS "dailyBudget" DECIMAL(10,2),
//     //       ADD COLUMN IF NOT EXISTS "cpcBid" DECIMAL(8,2) NOT NULL DEFAULT 5.00;
//     //   `);
//     //   console.log('✅ restaurant_ads analytics columns synced.');
//     // } catch (err) {
//     //   console.warn('restaurant_ads column sync:', err.message);
//     // }

//     // // Sync campaignType column (ENUM might need creating first)
//     // try {
//     //   const [[{ exists }]] = await sequelize.query(`
//     //     SELECT EXISTS (
//     //       SELECT 1 FROM pg_type WHERE typname = 'enum_restaurant_ads_campaign_type'
//     //     ) AS exists;
//     //   `);
//     //   if (!exists) {
//     //     await sequelize.query(`CREATE TYPE "enum_restaurant_ads_campaign_type" AS ENUM ('CPC', 'FLAT_FEE');`);
//     //   }
//     //   await sequelize.query(`
//     //     ALTER TABLE restaurant_ads
//     //       ADD COLUMN IF NOT EXISTS "campaignType" "enum_restaurant_ads_campaign_type" NOT NULL DEFAULT 'CPC';
//     //   `);
//     //   console.log('✅ campaignType column synced.');
//     // } catch (err) {
//     //   console.warn('campaignType column sync:', err.message);
//     // }

//     // // Create wallet tables
//     // try {
//     //   await RestaurantWallet.sync({ alter: false });
//     //   await WalletTransaction.sync({ alter: false });
//     //   console.log('✅ Wallet tables synced.');
//     // } catch (err) {
//     //   console.warn('⚠️ Wallet table sync warning:', err.message);
//     // }

//     // // Auto-create restaurant_staff table if it doesn't exist
//     // try {
//     //   await RestaurantStaff.sync({ alter: false });
//     //   console.log('✅ restaurant_staff table synced.');
//     // } catch (err) {
//     //   console.warn('⚠️ restaurant_staff table sync warning:', err.message);
//     // }

//     // // Ensure 'STAFF' is in enum_users_role ENUM
//     // try {
//     //   const [staffEnumCheck] = await sequelize.query(`
//     //     SELECT enumlabel
//     //     FROM pg_enum
//     //     JOIN pg_type ON pg_enum.enumtypid = pg_type.oid
//     //     WHERE typname = 'enum_users_role' AND enumlabel = 'STAFF';
//     //   `);
//     //   if (staffEnumCheck.length === 0) {
//     //     console.log("Adding 'STAFF' to enum_users_role ENUM...");
//     //     await sequelize.query(`ALTER TYPE enum_users_role ADD VALUE 'STAFF';`);
//     //     console.log("Successfully added 'STAFF' to enum_users_role.");
//     //   }
//     // } catch (err) {
//     //   console.warn("Could not check/alter enum_users_role enum:", err.message);
//     // }

//     await sequelize.sync({ alter: true });
//     console.log("✅ Database synced successfully.");
//   } catch (error) {
//     console.error("❌ Unable to connect to the database:", error);
//     throw error;
//   }
// };

// export {
//   sequelize,
//   syncDatabase,
//   User,
//   Store,
//   Category,
//   Product,
//   ProductVariant,
//   Address,
//   Cart,
//   CartItem,
//   Order,
//   OrderItem,
//   Review,
//   StoreSchedule,
//   DeliverySlot,
//   PickupPoint,
//   UserEvent,
//   UserProfile,
//   Restaurant,
//   Dish,
//   MenuCategory,
//   DishVariant,
//   DishSchedule,
//   CustomizationGroup,
//   CustomizationOption,
//   DriverProfile,
//   MenuAuditLog,
//   Coupon,
//   CouponUsage,
//   RestaurantAd,
//   RestaurantStaff,
//   RestaurantWallet,
//   WalletTransaction,
// };
