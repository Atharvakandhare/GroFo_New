// --- Grocery Module Models ---
import Category from "./category.model.js";
import DeliverySlot from "./deliverySlot.model.js";
import PickupPoint from "./pickupPoint.model.js";
import Product from "./product.model.js";
import ProductVariant from "./productVariant.model.js";
import Store from "./store.model.js";
import StoreSchedule from "./storeSchedule.model.js";

import {
  User,
  Order,
  CartItem,
  OrderItem,
  Cart,
  sequelize,
} from "../../common/models/index.js";

//------------------------------common and grocery app associations--------------------------

// User ↔ Store (OWNER)
User.hasOne(Store, { foreignKey: "ownerId", as: "store" });
Store.belongsTo(User, { foreignKey: "ownerId", as: "owner" });

//----------------------------grocery app associations---------------------------------------

// Store ↔ Product
Store.hasMany(Product, { foreignKey: "storeId", as: "products" });
Product.belongsTo(Store, { foreignKey: "storeId", as: "store" });

// Category ↔ Product
Category.hasMany(Product, { foreignKey: "categoryId", as: "products" });
Product.belongsTo(Category, { foreignKey: "categoryId", as: "category" });

// Product ↔ ProductVariant
Product.hasMany(ProductVariant, { foreignKey: "productId", as: "variants" });
ProductVariant.belongsTo(Product, { foreignKey: "productId", as: "product" });
ProductVariant.hasMany(CartItem, { foreignKey: "variantId", as: "cartItems" });

OrderItem.belongsTo(Product, { foreignKey: "productId", as: "product" });
OrderItem.belongsTo(ProductVariant, { foreignKey: "variantId", as: "variant" });

CartItem.belongsTo(Product, { foreignKey: "productId", as: "product" });
CartItem.belongsTo(ProductVariant, { foreignKey: "variantId", as: "variant" });
Cart.belongsTo(Store, { foreignKey: "storeId", as: "store" });
Order.belongsTo(Store, { foreignKey: "storeId", as: "store" });
Store.hasMany(Order, { foreignKey: "storeId", as: "orders" });

export {
  sequelize,
  User,
  Order,
  Category,
  DeliverySlot,
  PickupPoint,
  Product,
  ProductVariant,
  Store,
  StoreSchedule,
  CartItem,
  OrderItem,
  Cart,
};
