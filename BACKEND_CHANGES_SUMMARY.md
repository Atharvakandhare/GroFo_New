# GroFo Backend Evolution Summary (New-3-4)

This document summarizes the major architectural changes and recently added features in the `GroFo_Backend_New-3-4` folder compared to previous versions.

## 🏗️ 1. Architectural Architecture Shifts

### Master-Variant Product System
The backend has transitioned to a **Master-Variant** relationship.
- **Model**: `src/models/productVariant.model.js`
- **Logic**: `src/controllers/variant.controller.js`
- **Recursion**: Products now support a `parentId`, allowing for "Parent" products (Master) and "Child" variations (SKUs).

### Recursive Categories
Categories now support multi-level nesting.
- **Change**: Added `parentId` to `Category` model.
- **Use Case**: Enables hierarchies like `Grocery -> Staples -> Rice`.

### Logistics & Scheduling
A complete module for operational retail has been added:
- **`StoreSchedule`**: Handles 7-day operational hours/availability.
- **`DeliverySlot`**: Allows defining time-windows for customer orders.
- **`PickupPoint`**: Support for "Click & Collect" workflows.

---

## 🚜 2. FarmerDirect Specific Modules

Dedicated infrastructure for farm-to-door sales has been established to isolate raw-crop logic from standard retail.

### New Farmer Infrastructure
- **Routes**: `src/routes/farmer.routes.js` (Endpoints like `/api/farmers/products/mine`)
- **Controller**: `src/controllers/farmer.controller.js`
- **Verification Gatekeeping**: 
    - All products created by farmers are now explicitly set to `isVerified: false` by default.
    - **Verification System**: New `src/controllers/verification.controller.js` allows admins/employees to approve crops before they appear on the customer app.

### Model Updates for Farmers
- **`stockUnit`**: Added to `Product` model to support 'kg', 'quintal', or 'crate' for field harvests.
- **`verifiedBy`**: Tracks which admin/employee approved a specific harvest.

---

## ⚡ 3. Recent Updates (Last 48 Hours)

| File | Date | Recent Modification |
| :--- | :--- | :--- |
| `cart.controller.js` | Apr 9 | Added logic for single-store checkout enforcement and variant-level stock validation. |
| `product.controller.js` | Apr 8 | Updated search and fetching logic to include recursive variant children. |
| `index.model.js` | Apr 8 | Finalized logistics associations (Orders -> DeliverySlots) and switched to `{ alter: false }` for production safety. |

---

## 🛠️ 4. Order Calculation Engine
A new centralized utility has been added in `src/utils/orderCalculations.js`.
- **Purpose**: Centralizes MRP, Selling Price, GST, and delivery fee logic in one place to avoid calculation mismatches between the Cart and Order modules.

---
**Document Generated On**: 2026-04-10
