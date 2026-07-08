// --- Grocery Module Models ---
import Store from "../common/modules/grocery/models/store.model.js";
import Category from "../common/modules/grocery/models/category.model.js";
import Product from "../common/modules/grocery/models/product.model.js";
import ProductVariant from "../common/modules/grocery/models/productVariant.model.js";
import StoreSchedule from "../common/modules/grocery/models/storeSchedule.model.js";
import DeliverySlot from "../common/modules/grocery/models/deliverySlot.model.js";
import PickupPoint from "../common/modules/grocery/models/pickupPoint.model.js";

// User ↔ Store (OWNER)
User.hasOne(Store, { foreignKey: "ownerId", as: "store" });
Store.belongsTo(User, { foreignKey: "ownerId", as: "owner" });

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
