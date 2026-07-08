// --- Restaurant Module Models ---
import Coupon from "./coupon.model.js";
import CouponUsage from "./couponUsage.model.js";
import CustomizationGroup from "./customizationGroup.model.js";

import CustomizationOption from "./customizationOption.model.js";
import Dish from "./dish.model.js";
import DishSchedule from "./dishSchedule.model.js";
import DishVariant from "./dishVariant.model.js";
import DriverProfile from "./driverProfile.model.js";

import MenuAuditLog from "./menuAuditLog.model.js";
import MenuCategory from "./menuCategory.model.js";
import Restaurant from "./restaurant.model.js";
import RestaurantAd from "./restaurantAd.model.js";
import RestaurantStaff from "./restaurantStaff.model.js";
import {
  RestaurantWallet,
  WalletTransaction,
} from "./restaurantWallet.model.js";

import {
  User,
  Review,
  Order,
  CartItem,
  OrderItem,
  Cart,
} from "../../common/models/index.js";
import { sequelize } from "../../common/config/database.js";

//--------------------------common and restaurant associations-------------------------------

// User ↔ Restaurant (Owner)
User.hasMany(Restaurant, { foreignKey: "ownerId", as: "managedRestaurants" });
Restaurant.belongsTo(User, { as: "owner", foreignKey: "ownerId" });

Review.belongsTo(Restaurant, { foreignKey: "restaurantId", as: "restaurant" });
Review.belongsTo(User, { foreignKey: "userId", as: "reviewer" });
Review.belongsTo(User, { foreignKey: "userId", as: "user" });
Review.belongsTo(Order, { foreignKey: "orderId", as: "order" });

// User ↔ DriverProfile
User.hasOne(DriverProfile, { foreignKey: "userId", as: "driverProfile" });
DriverProfile.belongsTo(User, { foreignKey: "userId" });

RestaurantStaff.belongsTo(User, { foreignKey: "userId", as: "user" });

//-------------------------restaurant app associations---------------------------------------

// Restaurant ↔ MenuCategory
Restaurant.hasMany(MenuCategory, {
  foreignKey: "restaurantId",
  onDelete: "CASCADE",
  as: "menuCategories",
});
MenuCategory.belongsTo(Restaurant, { foreignKey: "restaurantId" });

// Restaurant ↔ Dish
Restaurant.hasMany(Dish, {
  foreignKey: "restaurantId",
  onDelete: "CASCADE",
  as: "dishes",
});
Dish.belongsTo(Restaurant, { foreignKey: "restaurantId", as: "restaurant" });

// MenuCategory ↔ Dish
MenuCategory.hasMany(Dish, {
  foreignKey: "categoryId",
  onDelete: "CASCADE",
  as: "dishes",
});
Dish.belongsTo(MenuCategory, { foreignKey: "categoryId", as: "category" });

// Dish ↔ DishVariant
Dish.hasMany(DishVariant, {
  foreignKey: "dishId",
  onDelete: "CASCADE",
  as: "variants",
});
DishVariant.belongsTo(Dish, { foreignKey: "dishId" });

// OrderItem ↔ Dish / Product
OrderItem.belongsTo(Dish, { foreignKey: "dishId", as: "dish" });
Dish.hasMany(OrderItem, { foreignKey: "dishId", as: "orderItems" });

// Dish ↔ Customizations
Dish.hasMany(CustomizationGroup, {
  foreignKey: "dishId",
  onDelete: "CASCADE",
  as: "customizationGroups",
});
CustomizationGroup.belongsTo(Dish, { foreignKey: "dishId" });

CustomizationGroup.hasMany(CustomizationOption, {
  foreignKey: "groupId",
  onDelete: "CASCADE",
  as: "options",
});
CustomizationOption.belongsTo(CustomizationGroup, {
  foreignKey: "groupId",
  as: "group",
});

Restaurant.hasMany(Review, {
  foreignKey: "restaurantId",
  as: "reviews",
  onDelete: "CASCADE",
});

// Restaurant ↔ DishSchedule
Restaurant.hasMany(DishSchedule, {
  foreignKey: "restaurantId",
  onDelete: "CASCADE",
  as: "schedules",
});
DishSchedule.belongsTo(Restaurant, { foreignKey: "restaurantId" });

// Restaurant ↔ Coupon
Restaurant.hasMany(Coupon, {
  foreignKey: "restaurantId",
  as: "coupons",
  onDelete: "CASCADE",
});
Coupon.belongsTo(Restaurant, { foreignKey: "restaurantId", as: "restaurant" });

// Restaurant ↔ RestaurantAd
Restaurant.hasMany(RestaurantAd, {
  foreignKey: "restaurantId",
  as: "ads",
  onDelete: "CASCADE",
});
RestaurantAd.belongsTo(Restaurant, {
  foreignKey: "restaurantId",
  as: "restaurant",
});

// Restaurant ↔ RestaurantStaff
Restaurant.hasMany(RestaurantStaff, {
  foreignKey: "restaurantId",
  as: "staffMembers",
  onDelete: "CASCADE",
});
RestaurantStaff.belongsTo(Restaurant, {
  foreignKey: "restaurantId",
  as: "restaurant",
});

// Restaurant ↔ RestaurantWallet
Restaurant.hasOne(RestaurantWallet, {
  foreignKey: "restaurantId",
  as: "wallet",
  onDelete: "CASCADE",
});
RestaurantWallet.belongsTo(Restaurant, {
  foreignKey: "restaurantId",
  as: "restaurant",
});

// RestaurantWallet ↔ WalletTransaction
RestaurantWallet.hasMany(WalletTransaction, {
  foreignKey: "walletId",
  as: "transactions",
  onDelete: "CASCADE",
});
WalletTransaction.belongsTo(RestaurantWallet, {
  foreignKey: "walletId",
  as: "wallet",
});

CartItem.belongsTo(Dish, { foreignKey: "dishId", as: "dish" });
Cart.belongsTo(Restaurant, { foreignKey: "restaurantId", as: "restaurant" });
Order.belongsTo(Restaurant, { foreignKey: "restaurantId", as: "restaurant" });
Restaurant.hasMany(Order, { foreignKey: "restaurantId", as: "orders" });

export {
  sequelize,
  Coupon,
  CouponUsage,
  CustomizationGroup,
  CustomizationOption,
  Dish,
  DishSchedule,
  DishVariant,
  DriverProfile,
  MenuAuditLog,
  MenuCategory,
  Restaurant,
  RestaurantAd,
  RestaurantStaff,
  RestaurantWallet,
  WalletTransaction,
  User,
  Review,
  Order,
  CartItem,
  Cart,
};
