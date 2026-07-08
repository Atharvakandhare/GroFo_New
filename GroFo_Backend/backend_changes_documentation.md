# GroFo Backend: System Features & Recent Feature Documentation

Welcome to the GroFo Backend documentation. This guide details the core functionalities, recent innovations, and technical architecture of the GroFo ecosystem.

---

## 👥 Core User Roles & Their Powers

### 🛒 Grocery Store (Owner)
Owners are the primary operators of individual storefronts.
- **Digital Storefront**: Setting up identity, operational hours (`openTime`/`closeTime`), and locations.
- **[NEW] High-End Branding**: Custom **Logos** and **Wide Banner Images** for a professional look.
- **Catalog Control**: Managing products with retail fields (`sku`, `brand`, `hsnCode`).
- **[NEW] Proactive Inventory**: Safety thresholds for stock to avoid selling out.
- **Logistics Fulfillment**: Order processing from "Pending" to "Delivered" within the **SLA window**.

### 🛡️ Platform Administrator (Admin)
Admins provide governance of the platform:
- **Trust & Safety**: Reviewing and approving new store registrations (`isApproved`).
- **Global Catalog**: Defining the root categories (e.g., Dairy, Vegetables, Snacks).
- **[NEW] System Monitoring**: Tracking **SLA status** and breach compliance across all stores.

### 👤 Customer
- **[NEW] Address Management**: Save multiple delivery addresses (Home, Office, Other).
- **[NEW] Smart Order Routing**: Separate histories for **Food/Restaurant** and **Grocery** orders.
- **Discounts**: Supporting coupon codes and dynamic delivery fees.

---

## 🚀 Recent Innovations (Deep-Dive)

### 🚨 1. [NEW] The 30-Minute SLA System
A Service Level Agreement (SLA) system to guarantee customer satisfaction.
- **The Window**: 30-minute deadline to move an order to "Packed" status.
- **Tracking**: Real-time detection of breached orders.
- **Stock Protection**: Automatic stock restoration upon cancellation or rejection.

| **Technical Component** | **Location / Usage** |
| :--- | :--- |
| **Route** | `POST /api/orders/:id/accept`, `PATCH /api/orders/:id/status`, `GET /api/orders/store/sla-breached` |
| **Controller** | `order.controller.js` (Methods: `acceptOrder`, `updateOrderStatus`, `getSlaBreachedOrders`) |
| **Model** | `order.model.js` (Fields: `slaDeadline`, `acceptedAt`, `packedAt`, `slaBreached`) |

---

### 📦 2. [NEW] Retail-Grade Inventory & Stock Guard
Advanced product attributes and automated inventory protection.
- **Metadata**: Support for `sku`, `gstPercentage`, `barcode`, and `hsnCode`.
- **Dietary Filter**: `isVeg` field for quick Vegetarian/Non-Vegetarian tagging.
- **Auto-Hide**: Products are automatically marked as "Unavailable" if stock hits zero.

| **Technical Component** | **Location / Usage** |
| :--- | :--- |
| **Route** | `POST /api/products`, `PATCH /api/products/:id`, `GET /api/products/store/:storeId` |
| **Controller** | `product.controller.js` (Methods: `createProduct`, `updateProduct`, `getStoreProducts`) |
| **Model** | `product.model.js` (Fields: `sku`, `brand`, `isVeg`, `lowStockThreshold`, `gstPercentage`) |

---

### 🎨 3. [NEW] High-End Branding & Operational Hours
Customizable store identity and business hours for the customer app.
- **Visuals**: Specialized fields for Store Logos and Wide Banner images.
- **Timings**: `openTime` and `closeTime` fields for customer-facing availability.

| **Technical Component** | **Location / Usage** |
| :--- | :--- |
| **Route** | `POST /api/stores`, `PATCH /api/stores/profile` |
| **Controller** | `store.controller.js` (Methods: `createStore`, `updateStoreProfile`) |
| **Model** | `store.model.js` (Fields: `logo`, `bannerImage`, `openTime`, `closeTime`, `slug`) |

---

### 📍 4. [NEW] Address Management
Allowing customers to save and select multiple delivery locations.
- **Labeling**: Support for address types like "Home", "Office", or "Work".

| **Technical Component** | **Location / Usage** |
| :--- | :--- |
| **Route** | `POST /api/address`, `GET /api/address/my`, `DELETE /api/address/:id` |
| **Controller** | `address.controller.js` (Methods: `addAddress`, `getMyAddresses`, `deleteAddress`) |
| **Model** | `address.model.js` (Fields: `addressType`, `fullAddress`, `landmark`, `isDefault`) |

---

### 🔑 5. [NEW] Unified OTP Authentication
Secure phone-based registration and login system with role routing.
- **Verification**: OTP generation and bcrypt-hashed storage.
- **Test Credentials**: Bypass for testing (Number: `9307092776`, OTP: `123456`).

| **Technical Component** | **Location / Usage** |
| :--- | :--- |
| **Route** | `POST /api/auth/send-otp`, `POST /api/auth/verify-otp`, `POST /api/auth/login` |
| **Controller** | `auth.controller.js` (Methods: `sendOtp`, `verifyOtp`, `login`) |
| **Model** | `user.model.js` (Fields: `otp`, `otpExpiry`, `isVerified`, `role`) |

---

## 🛠️ Usage Examples (API Perspective)

### [NEW] Creating a Product with SKU
```json
// POST /api/products
{
  "name": "Organic Milk",
  "sku": "MLK-123",
  "brand": "RuralFresh",
  "price": 45.00,
  "gstPercentage": 5,
  "stock": 100,
  "lowStockThreshold": 15
}
```

### [NEW] Checking SLA Compliance
```json
// GET /api/orders/store/sla-breached
// Response shows orders where current_time > slaDeadline
{
  "success": true,
  "total": 3,
  "message": "⚠️ 3 order(s) have breached SLA.",
  "orders": [...]
}
```
