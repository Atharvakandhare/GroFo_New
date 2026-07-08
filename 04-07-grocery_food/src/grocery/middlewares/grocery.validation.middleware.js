import { body, param, query, validationResult } from 'express-validator';

// =============================================================================
// Shared helper - collect express-validator errors and return 422
// =============================================================================
export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: 'Validation failed. Please check your input.',
      errors: errors.array().map((e) => ({
        field: e.path,
        message: e.msg,
        value: e.value,
      })),
    });
  }
  next();
};

// =============================================================================
// Reusable micro-validators
// =============================================================================
const isOptionalUUID = (field, location = body) =>
  location(field)
    .optional({ nullable: true, checkFalsy: true })
    .isUUID(4)
    .withMessage(field + ' must be a valid UUID');

const isHHMM = (field) =>
  body(field)
    .optional({ nullable: true })
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage(field + ' must be in HH:MM format (24-hour)');

const isOptionalPositiveDecimal = (field) =>
  body(field)
    .optional({ nullable: true })
    .isFloat({ min: 0 })
    .withMessage(field + ' must be a positive number');
// =============================================================================
// PRODUCTS
// =============================================================================
const PRODUCT_UNITS   = ['kg', 'g', 'litre', 'ml', 'pcs', 'dozen', 'pack', 'box'];
const STOCK_UNITS     = ['pieces', 'kg', 'g', 'litre', 'ml'];
const RETURN_POLICIES = ['ExchangeOnly', 'ReplacementOnly', 'NoReturn', 'NonRefundable'];

export const validateAddProduct = [
  body('name').trim().notEmpty().withMessage('Product name is required').isLength({ max: 200 }).withMessage('Product name must not exceed 200 characters'),
  isOptionalUUID('categoryId'),
  body('price').notEmpty().withMessage('price is required').isFloat({ min: 0 }).withMessage('price must be a non-negative number'),
  isOptionalPositiveDecimal('mrp'),
  body('unit').optional().isIn(PRODUCT_UNITS).withMessage('unit must be one of: ' + PRODUCT_UNITS.join(', ')),
  body('unitQuantity').optional({ nullable: true }).isString().isLength({ max: 50 }).withMessage('unitQuantity too long'),
  body('stock').optional().isFloat({ min: 0 }).withMessage('stock must be a non-negative number'),
  body('stockUnit').optional().isIn(STOCK_UNITS).withMessage('stockUnit must be one of: ' + STOCK_UNITS.join(', ')),
  body('lowStockThreshold').optional().isFloat({ min: 0 }).withMessage('lowStockThreshold must be a non-negative number'),
  body('minOrderQty').optional().isFloat({ min: 0.001 }).withMessage('minOrderQty must be greater than 0'),
  body('maxOrderQty').optional().isFloat({ min: 0.001 }).withMessage('maxOrderQty must be greater than 0').custom((val, { req }) => { const min = parseFloat(req.body.minOrderQty); if (!isNaN(min) && parseFloat(val) < min) throw new Error('maxOrderQty must be >= minOrderQty'); return true; }),
  body('returnPolicy').optional().isIn(RETURN_POLICIES).withMessage('returnPolicy must be one of: ' + RETURN_POLICIES.join(', ')),
  body('tags').optional().isArray().withMessage('tags must be an array'),
  body('tags.*').optional().isString().withMessage('Each tag must be a string'),
  body('images').optional().isArray().withMessage('images must be an array'),
  body('images.*').optional().isURL().withMessage('Each image must be a valid URL'),
  body('isAvailable').optional().isBoolean().withMessage('isAvailable must be a boolean'),
  body('isFeatured').optional().isBoolean().withMessage('isFeatured must be a boolean'),
  body('isVeg').optional().isBoolean().withMessage('isVeg must be a boolean'),
  body('sku').optional({ nullable: true }).isString().trim().isLength({ max: 100 }).withMessage('sku must not exceed 100 characters'),
  body('brand').optional({ nullable: true }).isString().trim().isLength({ max: 100 }).withMessage('brand must not exceed 100 characters'),
  body('barcode').optional({ nullable: true }).isString().trim().isLength({ max: 50 }).withMessage('barcode must not exceed 50 characters'),
  body('variantName').optional({ nullable: true }).isString().trim().isLength({ max: 100 }).withMessage('variantName too long'),
  body('gstPercentage').optional({ nullable: true }).isFloat({ min: 0, max: 100 }).withMessage('gstPercentage must be between 0 and 100'),
  body('hsnCode').optional({ nullable: true }).isString().trim().isLength({ max: 20 }).withMessage('hsnCode too long'),
  body('description').optional({ nullable: true }).isString().withMessage('description must be a string'),
  handleValidationErrors,
];

export const validateUpdateProduct = [
  param('id').isUUID(4).withMessage('Product id must be a valid UUID'),
  body('name').optional().trim().notEmpty().withMessage('name cannot be blank').isLength({ max: 200 }),
  isOptionalUUID('categoryId'),
  isOptionalPositiveDecimal('price'),
  isOptionalPositiveDecimal('mrp'),
  body('unit').optional().isIn(PRODUCT_UNITS).withMessage('unit must be one of: ' + PRODUCT_UNITS.join(', ')),
  body('unitQuantity').optional({ nullable: true }).isString().isLength({ max: 50 }),
  body('stock').optional().isFloat({ min: 0 }).withMessage('stock must be a non-negative number'),
  body('stockUnit').optional().isIn(STOCK_UNITS).withMessage('stockUnit must be one of: ' + STOCK_UNITS.join(', ')),
  body('lowStockThreshold').optional().isFloat({ min: 0 }),
  body('minOrderQty').optional().isFloat({ min: 0.001 }),
  body('maxOrderQty').optional().isFloat({ min: 0.001 }),
  body('returnPolicy').optional().isIn(RETURN_POLICIES).withMessage('returnPolicy must be one of: ' + RETURN_POLICIES.join(', ')),
  body('tags').optional().isArray().withMessage('tags must be an array'),
  body('images').optional().isArray().withMessage('images must be an array'),
  body('images.*').optional().isURL().withMessage('Each image must be a valid URL'),
  body('isAvailable').optional().isBoolean().withMessage('isAvailable must be a boolean'),
  body('isFeatured').optional().isBoolean().withMessage('isFeatured must be a boolean'),
  body('isVeg').optional().isBoolean().withMessage('isVeg must be a boolean'),
  body('sku').optional({ nullable: true }).isString().trim().isLength({ max: 100 }),
  body('brand').optional({ nullable: true }).isString().trim().isLength({ max: 100 }),
  body('barcode').optional({ nullable: true }).isString().trim().isLength({ max: 50 }),
  body('gstPercentage').optional({ nullable: true }).isFloat({ min: 0, max: 100 }),
  body('hsnCode').optional({ nullable: true }).isString().trim().isLength({ max: 20 }),
  body('description').optional({ nullable: true }).isString(),
  handleValidationErrors,
];

export const validateProductId = [
  param('id').isUUID(4).withMessage('Product id must be a valid UUID'),
  handleValidationErrors,
];

export const validateUpdateStock = [
  param('id').isUUID(4).withMessage('Product id must be a valid UUID'),
  body('quantity').notEmpty().withMessage('quantity is required').isFloat({ min: 0 }).withMessage('quantity must be a non-negative number'),
  body('operation').optional().isIn(['set', 'increment', 'decrement']).withMessage("operation must be 'set', 'increment', or 'decrement'"),
  handleValidationErrors,
];

export const validateSearchProducts = [
  body('q').optional().isString().isLength({ max: 200 }).withMessage('Search query too long'),
  body('categoryId').optional({ nullable: true }).isUUID(4).withMessage('categoryId must be a valid UUID'),
  body('storeId').optional({ nullable: true }).isUUID(4).withMessage('storeId must be a valid UUID'),
  body('minPrice').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('minPrice must be positive'),
  body('maxPrice').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('maxPrice must be positive'),
  body('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  body('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100'),
  handleValidationErrors,
];

export const validateStoreIdParam = [
  param('storeId').isUUID(4).withMessage('storeId must be a valid UUID'),
  handleValidationErrors,
];

// =============================================================================
// VARIANTS
// =============================================================================
export const validateAddVariant = [
  param('productId').isUUID(4).withMessage('productId must be a valid UUID'),
  body('name').trim().notEmpty().withMessage('Variant name is required').isLength({ max: 100 }).withMessage('Variant name must not exceed 100 characters'),
  body('price').notEmpty().withMessage('price is required').isFloat({ min: 0 }).withMessage('price must be a non-negative number'),
  body('mrp').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('mrp must be non-negative'),
  body('sku').optional({ nullable: true }).isString().trim().isLength({ max: 100 }),
  body('barcode').optional({ nullable: true }).isString().trim().isLength({ max: 50 }),
  body('stock').optional().isFloat({ min: 0 }).withMessage('stock must be a non-negative number'),
  body('stockUnit').optional().isIn(STOCK_UNITS).withMessage('stockUnit must be one of: ' + STOCK_UNITS.join(', ')),
  body('lowStockThreshold').optional().isFloat({ min: 0 }),
  body('images').optional().isArray().withMessage('images must be an array'),
  body('images.*').optional().isURL().withMessage('Each image must be a valid URL'),
  body('isAvailable').optional().isBoolean().withMessage('isAvailable must be a boolean'),
  handleValidationErrors,
];

export const validateUpdateVariant = [
  param('productId').isUUID(4).withMessage('productId must be a valid UUID'),
  param('variantId').isUUID(4).withMessage('variantId must be a valid UUID'),
  body('name').optional().trim().notEmpty().withMessage('name cannot be blank').isLength({ max: 100 }),
  body('price').optional().isFloat({ min: 0 }).withMessage('price must be non-negative'),
  body('mrp').optional({ nullable: true }).isFloat({ min: 0 }),
  body('sku').optional({ nullable: true }).isString().trim().isLength({ max: 100 }),
  body('barcode').optional({ nullable: true }).isString().trim().isLength({ max: 50 }),
  body('stock').optional().isFloat({ min: 0 }),
  body('stockUnit').optional().isIn(STOCK_UNITS),
  body('lowStockThreshold').optional().isFloat({ min: 0 }),
  body('isAvailable').optional().isBoolean().withMessage('isAvailable must be a boolean'),
  handleValidationErrors,
];

export const validateVariantIds = [
  param('productId').isUUID(4).withMessage('productId must be a valid UUID'),
  param('variantId').isUUID(4).withMessage('variantId must be a valid UUID'),
  handleValidationErrors,
];

export const validateUpdateVariantStock = [
  param('productId').isUUID(4).withMessage('productId must be a valid UUID'),
  param('variantId').isUUID(4).withMessage('variantId must be a valid UUID'),
  body('quantity').notEmpty().withMessage('quantity is required').isFloat({ min: 0 }).withMessage('quantity must be a non-negative number'),
  body('operation').optional().isIn(['set', 'increment', 'decrement']).withMessage("operation must be 'set', 'increment', or 'decrement'"),
  handleValidationErrors,
];

// =============================================================================
// CATEGORIES
// =============================================================================
export const validateCreateCategory = [
  body('name').trim().notEmpty().withMessage('Category name is required').isLength({ max: 100 }).withMessage('Category name must not exceed 100 characters'),
  body('slug').optional().trim().matches(/^[a-z0-9-]+$/).withMessage('slug may only contain lowercase letters, numbers, and hyphens'),
  body('icon').optional({ nullable: true }).isString(),
  body('image').optional({ nullable: true }).isURL().withMessage('image must be a valid URL'),
  isOptionalUUID('parentId'),
  body('sortOrder').optional().isInt({ min: 0 }).withMessage('sortOrder must be a non-negative integer'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
  handleValidationErrors,
];

export const validateUpdateCategory = [
  param('id').isUUID(4).withMessage('Category id must be a valid UUID'),
  body('name').optional().trim().notEmpty().withMessage('name cannot be blank').isLength({ max: 100 }),
  body('slug').optional().trim().matches(/^[a-z0-9-]+$/).withMessage('slug may only contain lowercase letters, numbers, and hyphens'),
  body('icon').optional({ nullable: true }).isString(),
  body('image').optional({ nullable: true }).isURL().withMessage('image must be a valid URL'),
  isOptionalUUID('parentId'),
  body('sortOrder').optional().isInt({ min: 0 }),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
  handleValidationErrors,
];

export const validateCategoryId = [
  param('id').isUUID(4).withMessage('Category id must be a valid UUID'),
  handleValidationErrors,
];

// =============================================================================
// STORES
// =============================================================================
const STORE_CATEGORIES = ['GROCERY', 'PHARMA', 'BAKERY', 'DAIRY', 'MEAT', 'RESTAURANT', 'FARM', 'OTHER'];
const DELIVERY_METHODS = ['HOME_DELIVERY', 'STORE_PICKUP', 'BOTH'];

export const validateRegisterStore = [
  body('name').trim().notEmpty().withMessage('Store name is required').isLength({ max: 150 }).withMessage('Store name must not exceed 150 characters'),
  body('phone').notEmpty().withMessage('phone is required').isMobilePhone('any').withMessage('phone must be a valid phone number'),
  body('email').optional({ nullable: true }).isEmail().withMessage('email must be a valid email address').normalizeEmail(),
  body('address').trim().notEmpty().withMessage('address is required').isLength({ max: 300 }).withMessage('address too long'),
  body('city').trim().notEmpty().withMessage('city is required').isLength({ max: 100 }),
  body('state').trim().notEmpty().withMessage('state is required').isLength({ max: 100 }),
  body('pincode').notEmpty().withMessage('pincode is required').matches(/^\d{6}$/).withMessage('pincode must be a 6-digit number'),
  body('storeCategory').optional().isIn(STORE_CATEGORIES).withMessage('storeCategory must be one of: ' + STORE_CATEGORIES.join(', ')),
  body('gstin').optional({ nullable: true }).matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/).withMessage('gstin must be a valid 15-character GSTIN'),
  isHHMM('openTime'),
  isHHMM('closeTime'),
  body('description').optional({ nullable: true }).isString().isLength({ max: 1000 }),
  body('deliveryMethods').optional().isArray().withMessage('deliveryMethods must be an array'),
  body('deliveryMethods.*').optional().isIn(DELIVERY_METHODS).withMessage('Each delivery method must be one of: ' + DELIVERY_METHODS.join(', ')),
  body('deliveryRadius').optional({ nullable: true }).isInt({ min: 1, max: 200 }).withMessage('deliveryRadius must be between 1 and 200 km'),
  body('minOrderForFreeDelivery').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('minOrderForFreeDelivery must be a positive number'),
  body('latitude').optional({ nullable: true }).isFloat({ min: -90, max: 90 }).withMessage('latitude must be between -90 and 90'),
  body('longitude').optional({ nullable: true }).isFloat({ min: -180, max: 180 }).withMessage('longitude must be between -180 and 180'),
  handleValidationErrors,
];

export const validateUpdateStore = [
  body('name').optional().trim().notEmpty().withMessage('name cannot be blank').isLength({ max: 150 }),
  body('phone').optional().isMobilePhone('any').withMessage('phone must be a valid phone number'),
  body('email').optional({ nullable: true }).isEmail().withMessage('email must be valid').normalizeEmail(),
  body('address').optional().trim().notEmpty().withMessage('address cannot be blank').isLength({ max: 300 }),
  body('city').optional().trim().notEmpty().withMessage('city cannot be blank').isLength({ max: 100 }),
  body('state').optional().trim().notEmpty().withMessage('state cannot be blank').isLength({ max: 100 }),
  body('pincode').optional().matches(/^\d{6}$/).withMessage('pincode must be a 6-digit number'),
  body('storeCategory').optional().isIn(STORE_CATEGORIES).withMessage('storeCategory must be one of: ' + STORE_CATEGORIES.join(', ')),
  body('gstin').optional({ nullable: true }).matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/).withMessage('gstin must be a valid 15-character GSTIN'),
  isHHMM('openTime'),
  isHHMM('closeTime'),
  body('description').optional({ nullable: true }).isString().isLength({ max: 1000 }),
  body('deliveryMethods').optional().isArray().withMessage('deliveryMethods must be an array'),
  body('deliveryRadius').optional({ nullable: true }).isInt({ min: 1, max: 200 }),
  body('minOrderForFreeDelivery').optional({ nullable: true }).isFloat({ min: 0 }),
  body('latitude').optional({ nullable: true }).isFloat({ min: -90, max: 90 }),
  body('longitude').optional({ nullable: true }).isFloat({ min: -180, max: 180 }),
  body('isTemporarilyClosed').optional().isBoolean().withMessage('isTemporarilyClosed must be a boolean'),
  body('temporaryCloseNote').optional({ nullable: true }).isString().isLength({ max: 300 }),
  handleValidationErrors,
];

export const validateStoreId = [
  param('id').isUUID(4).withMessage('Store id must be a valid UUID'),
  handleValidationErrors,
];

export const validateToggleApproval = [
  param('id').isUUID(4).withMessage('Store id must be a valid UUID'),
  body('isApproved').notEmpty().withMessage('isApproved is required').isBoolean().withMessage('isApproved must be a boolean'),
  handleValidationErrors,
];

// =============================================================================
// ORDERS
// =============================================================================
const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'];

export const validatePlaceOrder = [
  body('storeId').notEmpty().withMessage('storeId is required').isUUID(4).withMessage('storeId must be a valid UUID'),
  body('items').isArray({ min: 1 }).withMessage('items must be a non-empty array'),
  body('items.*.productId').notEmpty().withMessage('Each item must have a productId').isUUID(4).withMessage('productId must be a valid UUID'),
  body('items.*.variantId').optional({ nullable: true }).isUUID(4).withMessage('variantId must be a valid UUID'),
  body('items.*.quantity').notEmpty().withMessage('Each item must have a quantity').isFloat({ min: 0.001 }).withMessage('quantity must be greater than 0'),
  body('addressId').optional({ nullable: true }).isUUID(4).withMessage('addressId must be a valid UUID'),
  body('deliveryType').optional().isIn(['HOME_DELIVERY', 'STORE_PICKUP']).withMessage("deliveryType must be 'HOME_DELIVERY' or 'STORE_PICKUP'"),
  body('slotId').optional({ nullable: true }).isUUID(4).withMessage('slotId must be a valid UUID'),
  body('pickupPointId').optional({ nullable: true }).isUUID(4).withMessage('pickupPointId must be a valid UUID'),
  body('couponCode').optional({ nullable: true }).isString().trim().isLength({ max: 50 }),
  body('note').optional({ nullable: true }).isString().isLength({ max: 500 }),
  handleValidationErrors,
];

export const validateUpdateOrderStatus = [
  param('id').isUUID(4).withMessage('Order id must be a valid UUID'),
  body('status').notEmpty().withMessage('status is required').isIn(ORDER_STATUSES).withMessage('status must be one of: ' + ORDER_STATUSES.join(', ')),
  body('note').optional({ nullable: true }).isString().isLength({ max: 500 }),
  handleValidationErrors,
];

export const validateOrderId = [
  param('id').isUUID(4).withMessage('Order id must be a valid UUID'),
  handleValidationErrors,
];

export const validateRestaurantOrderStatus = [
  body('orderId').notEmpty().withMessage('orderId is required').isUUID(4).withMessage('orderId must be a valid UUID'),
  body('status').notEmpty().withMessage('status is required').isIn(ORDER_STATUSES).withMessage('status must be one of: ' + ORDER_STATUSES.join(', ')),
  body('restaurantId').notEmpty().withMessage('restaurantId is required').isUUID(4).withMessage('restaurantId must be a valid UUID'),
  handleValidationErrors,
];

export const validateGetOrderDetails = [
  body('orderId').notEmpty().withMessage('orderId is required').isUUID(4).withMessage('orderId must be a valid UUID'),
  handleValidationErrors,
];

// =============================================================================
// CART
// =============================================================================
export const validateAddToCart = [
  body('productId').notEmpty().withMessage('productId is required').isUUID(4).withMessage('productId must be a valid UUID'),
  body('variantId').optional({ nullable: true }).isUUID(4).withMessage('variantId must be a valid UUID'),
  body('storeId').notEmpty().withMessage('storeId is required').isUUID(4).withMessage('storeId must be a valid UUID'),
  body('quantity').notEmpty().withMessage('quantity is required').isFloat({ min: 0.001 }).withMessage('quantity must be greater than 0'),
  handleValidationErrors,
];

export const validateUpdateCartItem = [
  param('itemId').isUUID(4).withMessage('itemId must be a valid UUID'),
  body('quantity').notEmpty().withMessage('quantity is required').isFloat({ min: 0.001 }).withMessage('quantity must be greater than 0'),
  handleValidationErrors,
];

export const validateCartItemId = [
  param('itemId').isUUID(4).withMessage('itemId must be a valid UUID'),
  handleValidationErrors,
];

// =============================================================================
// ADDRESS
// =============================================================================
export const validateAddAddress = [
  body('label').optional({ nullable: true }).isString().trim().isLength({ max: 50 }),
  body('addressLine1').trim().notEmpty().withMessage('addressLine1 is required').isLength({ max: 300 }).withMessage('addressLine1 too long'),
  body('addressLine2').optional({ nullable: true }).isString().isLength({ max: 300 }),
  body('city').trim().notEmpty().withMessage('city is required').isLength({ max: 100 }),
  body('state').trim().notEmpty().withMessage('state is required').isLength({ max: 100 }),
  body('pincode').notEmpty().withMessage('pincode is required').matches(/^\d{6}$/).withMessage('pincode must be a 6-digit number'),
  body('country').optional().isString().isLength({ max: 100 }),
  body('latitude').optional({ nullable: true }).isFloat({ min: -90, max: 90 }).withMessage('latitude must be between -90 and 90'),
  body('longitude').optional({ nullable: true }).isFloat({ min: -180, max: 180 }).withMessage('longitude must be between -180 and 180'),
  body('isDefault').optional().isBoolean().withMessage('isDefault must be a boolean'),
  handleValidationErrors,
];

export const validateUpdateAddress = [
  param('id').isUUID(4).withMessage('Address id must be a valid UUID'),
  body('label').optional({ nullable: true }).isString().trim().isLength({ max: 50 }),
  body('addressLine1').optional().trim().notEmpty().withMessage('addressLine1 cannot be blank').isLength({ max: 300 }),
  body('addressLine2').optional({ nullable: true }).isString().isLength({ max: 300 }),
  body('city').optional().trim().notEmpty().withMessage('city cannot be blank').isLength({ max: 100 }),
  body('state').optional().trim().notEmpty().withMessage('state cannot be blank').isLength({ max: 100 }),
  body('pincode').optional().matches(/^\d{6}$/).withMessage('pincode must be a 6-digit number'),
  body('latitude').optional({ nullable: true }).isFloat({ min: -90, max: 90 }),
  body('longitude').optional({ nullable: true }).isFloat({ min: -180, max: 180 }),
  body('isDefault').optional().isBoolean().withMessage('isDefault must be a boolean'),
  handleValidationErrors,
];

export const validateAddressId = [
  param('id').isUUID(4).withMessage('Address id must be a valid UUID'),
  handleValidationErrors,
];

// =============================================================================
// STORE SCHEDULE
// =============================================================================
export const validateUpsertSchedule = [
  body('schedule').isArray({ min: 1 }).withMessage('schedule must be a non-empty array'),
  body('schedule.*.dayOfWeek').notEmpty().withMessage('dayOfWeek is required for each schedule entry').isInt({ min: 0, max: 6 }).withMessage('dayOfWeek must be 0 (Sun) to 6 (Sat)'),
  body('schedule.*.isOpen').optional().isBoolean().withMessage('isOpen must be a boolean'),
  body('schedule.*.openTime').optional({ nullable: true }).matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('openTime must be in HH:MM format'),
  body('schedule.*.closeTime').optional({ nullable: true }).matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('closeTime must be in HH:MM format'),
  body('schedule.*.breakStart').optional({ nullable: true }).matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('breakStart must be in HH:MM format'),
  body('schedule.*.breakEnd').optional({ nullable: true }).matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('breakEnd must be in HH:MM format'),
  body('schedule.*.isHoliday').optional().isBoolean().withMessage('isHoliday must be a boolean'),
  body('schedule.*.holidayNote').optional({ nullable: true }).isString().isLength({ max: 200 }).withMessage('holidayNote too long'),
  handleValidationErrors,
];

export const validateScheduleStoreId = [
  param('storeId').isUUID(4).withMessage('storeId must be a valid UUID'),
  handleValidationErrors,
];

export const validateTemporaryClose = [
  body('isClosed').notEmpty().withMessage('isClosed is required').isBoolean().withMessage('isClosed must be a boolean'),
  body('note').optional({ nullable: true }).isString().isLength({ max: 200 }),
  handleValidationErrors,
];

export const validateEarlyClose = [
  body('earlyCloseTime').notEmpty().withMessage('earlyCloseTime is required').matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('earlyCloseTime must be in HH:MM format (24-hour)'),
  handleValidationErrors,
];

export const validateSetHoliday = [
  body('dayOfWeek').notEmpty().withMessage('dayOfWeek is required').isInt({ min: 0, max: 6 }).withMessage('dayOfWeek must be 0 (Sun) to 6 (Sat)'),
  body('isHoliday').notEmpty().withMessage('isHoliday is required').isBoolean().withMessage('isHoliday must be a boolean'),
  body('holidayNote').optional({ nullable: true }).isString().isLength({ max: 200 }),
  handleValidationErrors,
];

export const validateCreateDeliverySlot = [
  body('label').trim().notEmpty().withMessage('label is required').isLength({ max: 100 }).withMessage('label too long'),
  body('startTime').notEmpty().withMessage('startTime is required').matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('startTime must be in HH:MM format'),
  body('endTime').notEmpty().withMessage('endTime is required').matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('endTime must be in HH:MM format').custom((endTime, { req }) => { if (req.body.startTime && endTime <= req.body.startTime) throw new Error('endTime must be after startTime'); return true; }),
  body('dayOfWeek').optional({ nullable: true }).isInt({ min: 0, max: 6 }).withMessage('dayOfWeek must be 0 (Sun) to 6 (Sat)'),
  body('maxOrders').optional().isInt({ min: 1 }).withMessage('maxOrders must be a positive integer'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
  handleValidationErrors,
];

export const validateUpdateDeliverySlot = [
  param('slotId').isUUID(4).withMessage('slotId must be a valid UUID'),
  body('label').optional().trim().notEmpty().withMessage('label cannot be blank').isLength({ max: 100 }),
  body('startTime').optional().matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('startTime must be in HH:MM format'),
  body('endTime').optional().matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('endTime must be in HH:MM format'),
  body('dayOfWeek').optional({ nullable: true }).isInt({ min: 0, max: 6 }),
  body('maxOrders').optional().isInt({ min: 1 }).withMessage('maxOrders must be a positive integer'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
  handleValidationErrors,
];

export const validateSlotId = [
  param('slotId').isUUID(4).withMessage('slotId must be a valid UUID'),
  handleValidationErrors,
];

export const validateAddPickupPoint = [
  body('name').trim().notEmpty().withMessage('Pickup point name is required').isLength({ max: 100 }).withMessage('name too long'),
  body('address').optional({ nullable: true }).isString().isLength({ max: 500 }),
  body('latitude').optional({ nullable: true }).isFloat({ min: -90, max: 90 }).withMessage('latitude must be between -90 and 90'),
  body('longitude').optional({ nullable: true }).isFloat({ min: -180, max: 180 }).withMessage('longitude must be between -180 and 180'),
  isHHMM('openTime'),
  isHHMM('closeTime'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
  handleValidationErrors,
];

export const validateUpdatePickupPoint = [
  param('pointId').isUUID(4).withMessage('pointId must be a valid UUID'),
  body('name').optional().trim().notEmpty().withMessage('name cannot be blank').isLength({ max: 100 }),
  body('address').optional({ nullable: true }).isString().isLength({ max: 500 }),
  body('latitude').optional({ nullable: true }).isFloat({ min: -90, max: 90 }),
  body('longitude').optional({ nullable: true }).isFloat({ min: -180, max: 180 }),
  isHHMM('openTime'),
  isHHMM('closeTime'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
  handleValidationErrors,
];

export const validatePickupPointId = [
  param('pointId').isUUID(4).withMessage('pointId must be a valid UUID'),
  handleValidationErrors,
];
