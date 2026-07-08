import { Cart, CartItem } from "../models/index.js";
import { Product, ProductVariant, Store } from "../../grocery/models/index.js";
import { Restaurant, Dish } from "../../restaurants/models/index.js";
import { calculateOrderBreakdown } from "../utils/orderCalculations.js";
import { trackEvent, EVENTS } from "../services/behaviorTracking.service.js";

// ─── Helper: find or create cart ──────────────────────────────────────────────
const findOrCreateCart = async (userId) => {
  const [cart] = await Cart.findOrCreate({
    where: { userId },
    defaults: { userId },
  });
  return cart;
};

// ─── Get Cart ─────────────────────────────────────────────────────────────────
export const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({
      where: { userId: req.user.id },
      include: [
        {
          model: CartItem,
          as: "items",
          include: [
            {
              model: Product,
              as: "product",
              attributes: [
                "id",
                "name",
                "price",
                "mrp",
                "images",
                "unit",
                "stock",
                "isAvailable",
              ],
            },
            {
              model: ProductVariant,
              as: "variant",
              attributes: [
                "id",
                "name",
                "price",
                "mrp",
                "images",
                "stock",
                "isAvailable",
              ],
            },
            {
              model: Dish,
              as: "dish",
              attributes: [
                "id",
                "name",
                "price",
                "imageUrl",
                "isAvailable",
                "availableQuantity",
              ],
            },
          ],
        },
        {
          model: Store,
          as: "store",
          attributes: ["id", "name", "city", "logo"],
        },
        {
          model: Restaurant,
          as: "restaurant",
          attributes: ["id", "name", "city", "coverImageUrl"],
        },
      ],
    });

    if (!cart || !cart.items || cart.items.length === 0) {
      return res.status(200).json({
        success: true,
        cart: null,
        items: [],
        subtotal: 0,
        breakdown: null,
      });
    }

    const subtotal = cart.items.reduce((sum, item) => {
      return sum + parseFloat(item.priceSnapshot) * item.quantity;
    }, 0);

    const breakdown = calculateOrderBreakdown(subtotal);

    return res.status(200).json({
      success: true,
      cart,
      subtotal: breakdown.subtotal,
      breakdown,
    });
  } catch (err) {
    console.error("[getCart]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch cart.",
      error: err.message,
    });
  }
};

// ─── Add / Update Item in Cart ────────────────────────────────────────────────
export const addToCart = async (req, res) => {
  try {
    const { productId, variantId, dishId, quantity = 1 } = req.body;
    if (!productId && !dishId)
      return res
        .status(400)
        .json({ success: false, message: "productId or dishId is required." });
    if (quantity < 1)
      return res
        .status(400)
        .json({ success: false, message: "Quantity must be at least 1." });

    let itemRef = null;
    let availableStock = 999; // Default for dishes if not set
    let type = "product";

    if (productId) {
      const product = await Product.findOne({
        where: { id: productId, isAvailable: true },
      });
      if (!product)
        return res.status(404).json({
          success: false,
          message: "Product not found or unavailable.",
        });
      itemRef = product;
      availableStock = parseFloat(product.stock);
    } else if (dishId) {
      const dish = await Dish.findOne({
        where: { id: dishId, isAvailable: true },
      });
      if (!dish)
        return res
          .status(404)
          .json({ success: false, message: "Dish not found or unavailable." });
      itemRef = dish;
      availableStock =
        dish.availableQuantity !== null
          ? parseFloat(dish.availableQuantity)
          : 9999;
      type = "dish";
    }

    let variant = null;
    if (productId && variantId) {
      variant = await ProductVariant.findOne({
        where: { id: variantId, productId: itemRef.id, isAvailable: true },
      });
      if (!variant)
        return res.status(404).json({
          success: false,
          message: "Product variant not found or unavailable.",
        });
      availableStock = parseFloat(variant.stock);
    }

    if (availableStock < quantity) {
      return res.status(400).json({
        success: false,
        message: `Only ${availableStock} units available.`,
      });
    }

    let cart = await findOrCreateCart(req.user.id);

    // If cart has a different store/restaurant, clear and reset
    if (type === "product") {
      if (
        (cart.storeId && cart.storeId !== itemRef.storeId) ||
        cart.restaurantId
      ) {
        await CartItem.destroy({ where: { cartId: cart.id } });
        await cart.update({ storeId: itemRef.storeId, restaurantId: null });
      } else if (!cart.storeId) {
        await cart.update({ storeId: itemRef.storeId, restaurantId: null });
      }
    } else {
      // Dish
      if (
        (cart.restaurantId && cart.restaurantId !== itemRef.restaurantId) ||
        cart.storeId
      ) {
        await CartItem.destroy({ where: { cartId: cart.id } });
        await cart.update({
          restaurantId: itemRef.restaurantId,
          storeId: null,
        });
      } else if (!cart.restaurantId) {
        await cart.update({
          restaurantId: itemRef.restaurantId,
          storeId: null,
        });
      }
    }

    // Add or update item
    const existingItem = await CartItem.findOne({
      where: {
        cartId: cart.id,
        ...(productId ? { productId } : { dishId }),
        ...(variantId ? { variantId } : { variantId: null }),
      },
    });

    if (existingItem) {
      const newQty = existingItem.quantity + parseInt(quantity);
      // Max quantity check
      const maxQty = type === "product" ? itemRef.maxOrderQty || 10 : 50;
      if (newQty > maxQty) {
        return res.status(400).json({
          success: false,
          message: `Max allowed quantity is ${maxQty}.`,
        });
      }
      await existingItem.update({ quantity: newQty });
    } else {
      let insertPrice = itemRef.price;
      if (productId && variantId) insertPrice = variant.price;

      await CartItem.create({
        cartId: cart.id,
        productId: productId || null,
        dishId: dishId || null,
        variantId: variantId || null,
        quantity: parseInt(quantity),
        priceSnapshot: insertPrice,
      });
    }

    // ── Passive behavior tracking ────────────────────────────────────────────────────────────
    if (type === "product") {
      trackEvent(
        req.user.id,
        EVENTS.ADD_TO_CART,
        {
          productId: productId,
          category: itemRef.category?.name || null,
          price: parseFloat(variantId ? variant?.price : itemRef.price),
        },
        req,
      );
    }

    // Return updated cart
    return getCart(req, res);
  } catch (err) {
    console.error("[addToCart]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to add to cart.",
      error: err.message,
    });
  }
};

// ─── Update Item Quantity ─────────────────────────────────────────────────────
export const updateCartItem = async (req, res) => {
  try {
    const { quantity } = req.body;
    if (!quantity || quantity < 1)
      return res
        .status(400)
        .json({ success: false, message: "Quantity must be at least 1." });

    const cart = await Cart.findOne({ where: { userId: req.user.id } });
    if (!cart)
      return res
        .status(404)
        .json({ success: false, message: "Cart not found." });

    const item = await CartItem.findOne({
      where: { id: req.params.itemId, cartId: cart.id },
    });
    if (!item)
      return res
        .status(404)
        .json({ success: false, message: "Cart item not found." });

    const product = await Product.findByPk(item.productId);
    if (quantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} units in stock.`,
      });
    }

    await item.update({ quantity: parseInt(quantity) });
    return getCart(req, res);
  } catch (err) {
    console.error("[updateCartItem]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Remove Item from Cart ────────────────────────────────────────────────────
export const removeFromCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ where: { userId: req.user.id } });
    if (!cart)
      return res
        .status(404)
        .json({ success: false, message: "Cart not found." });

    const item = await CartItem.findOne({
      where: { id: req.params.itemId, cartId: cart.id },
    });
    if (!item)
      return res
        .status(404)
        .json({ success: false, message: "Cart item not found." });

    await item.destroy();

    // If cart is now empty, clear storeId
    const remaining = await CartItem.count({ where: { cartId: cart.id } });
    if (remaining === 0) await cart.update({ storeId: null });

    // ── Passive behavior tracking ────────────────────────────────────────────────────────────
    trackEvent(
      req.user.id,
      EVENTS.REMOVE_FROM_CART,
      {
        productId: String(item.productId),
      },
      req,
    );

    return getCart(req, res);
  } catch (err) {
    console.error("[removeFromCart]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Clear Cart ───────────────────────────────────────────────────────────────
export const clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ where: { userId: req.user.id } });
    if (!cart)
      return res
        .status(200)
        .json({ success: true, message: "Cart is already empty." });

    await CartItem.destroy({ where: { cartId: cart.id } });
    await cart.update({ storeId: null });

    return res.status(200).json({ success: true, message: "Cart cleared." });
  } catch (err) {
    console.error("[clearCart]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};
