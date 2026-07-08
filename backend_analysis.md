# Backend Architecture Analysis

This document provides a comprehensive overview of the two backend repositories: `28-04_GroFo_Backend_merged` and `GroFo_Backend_New-3-4`. It details the structures, features, and functionalities, and explicitly outlines what is missing in the newer/used backend.

---

## 1. Merged Backend (`28-04_GroFo_Backend_merged`)

This backend features a highly modular architecture separated into distinct business domains: Shared/Core, Grocery/Farmers, and Restaurants.

### User Roles
Based on the database models and associations, the system supports multiple user roles:
- **Customer / End User**: Shops for groceries, orders food from restaurants, and manages a cart/orders.
- **Farmer / Grocery Store Owner**: Manages grocery stores, products, inventory variants, and delivery/pickup slots.
- **Restaurant Owner**: Manages restaurants, menus, dishes, customizations, and schedules.
- **Delivery Driver**: Handled through `DriverProfile` to deliver orders.
- **System Admin**: Manages overarching settings, coupons, and platforms through the Admin controllers.

### Features & Functionality
The application is split into specialized modules:

1. **Core & Shared Domain**
   - **Authentication & Users**: Login, registration, profile management (`User`, `UserProfile`).
   - **User Activity**: Tracking behaviors and events (`UserEvent`, `behavior.controller.js`).
   - **Finance & Group Expenses**: Group management, expense tracking, recurring payments, settlement analytics, and comments (Splitwise-like functionality).
   - **Media & Reviews**: Uploading media (`upload.controller.js`) and handling user reviews.

2. **Grocery & Farmer Module**
   - **Store Operations**: Creating and managing stores, setting store schedules.
   - **Catalog Management**: Creating categories, products, and product variants (e.g., sizes, weights).
   - **Fulfillment**: Setting up delivery slots and physical pickup points.
   - **Farmer Verification**: Dedicated endpoints for verifying farmers (`verification.controller.js`).
   - **Shopping**: Cart and checkout systems (`Cart`, `CartItem`, `Order`, `OrderItem`, `Address`).

3. **Restaurant Module**
   - **Restaurant Management**: Creating and configuring restaurants.
   - **Menu Operations**: Managing menu categories, dishes, dish schedules, and dish variants.
   - **Customizations**: Advanced dish customization (e.g., extra toppings) via `CustomizationGroup` and `CustomizationOption`.
   - **Delivery Drivers**: Driver tracking, profile management, and driver routing (`DriverProfile`, `driverController.js`).
   - **Promotions & Auditing**: Applying coupons (`Coupon`, `CouponUsage`) and tracking menu changes (`MenuAuditLog`).

---

## 2. Used Backend (`GroFo_Backend_New-3-4`)

This backend utilizes a "flat" architecture (all controllers, models, and routes are grouped by file type rather than business module) and serves as a stripped-down version of the merged backend.

### Features Currently Implemented
- **Authentication & User Profiles** (`auth`, `user.model.js`)
- **Grocery & Farmer Module Core Features**: 
  - Store management (`store`, `storeSchedule`)
  - Catalog (`category`, `product`, `variant`)
  - Shopping lifecycle (`cart`, `order`, `address`, `review`)
  - Farmer onboarding (`farmer`, `verification`)

---

## 3. What is Missing in the Used Backend (`GroFo_Backend_New-3-4`)

By analyzing the structure and files, here are the exact features and modules from the merged backend that are **NOT implemented** or missing in the `GroFo_Backend_New-3-4` folder:

### ❌ 1. The Entire Restaurant Module
The used backend is strictly focused on groceries and farmers. It completely lacks the food-delivery/restaurant system:
- **No Restaurant Management** (No `restaurantController.js`, `restaurant.model.js`)
- **No Menu/Dish Management** (No dishes, dish schedules, or dish variants)
- **No Dish Customizations** (No options or groups for food items)
- **No Driver Delivery System** (No `driverController.js` or `driverProfile.model.js`)
- **No Coupons or Promo Codes** (No coupon logic)

### ❌ 2. Broken or Unimplemented Finance & Expense Tracking
While the used backend still contains the *route files* for `analytics`, `expense`, `group`, `invite`, `payment`, and `recurring` (remnants of the merged backend), the actual **Controller files for these are missing** from the `src/controllers` directory. 
- Attempting to use group expenses or analytics will result in server crashes or errors because the logic (`analytics.controller.js`, `expense.controller.js`, etc.) does not exist in this backend.

### ❌ 3. Missing Shared & Tracking Features
- **User Behavior Tracking**: Missing `behavior.controller.js` and `behavior.routes.js`.
- **Media Uploading**: Missing `upload.controller.js`.
- **Advanced User Models**: Missing `UserEvent` and `UserProfile` database models.

---
### Summary Conclusion
The `28-04_GroFo_Backend_merged` is a comprehensive **Multi-Vendor platform** featuring Groceries, Restaurants, Drivers, and Group Expenses all inside a modular architecture. 

The `GroFo_Backend_New-3-4` is a **slimmed-down, Grocery-only platform**. It retains the Shopping, Cart, Product, and Farmer features but has entirely stripped out the Restaurant system, Driver system, and lacks the logic controllers for the Group Expense features.
