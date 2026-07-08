# GroFo Backend: System Features & Developer Guide

Welcome to the GroFo Backend documentation. This guide is designed for developers and stakeholders to understand the core functionalities and recent innovations in the GroFo ecosystem.

---

## 🌟 Executive Summary: What is GroFo?
GroFo is a multi-vendor marketplace platform that supports both **Restaurants (Food)** and **Grocery Stores**. It provides a robust backend to manage stores, rich product catalogs, real-time inventory, and high-performance order fulfillment.

---

## 👥 Core User Roles & Their Powers

### 🛒 Grocery Store (Owner)
Owners are the primary operators of individual storefronts. Their capabilities include:
- **Digital Storefront**: Setting up identity, operational hours, and specialized locations.
- **Catalog Control**: Managing a rich product list with professional retail fields (SKU, Brand, HSN).
- **Proactive Inventory**: Setting safety thresholds for stock to avoid selling out unexpectedly.
- **Logistics Fulfillment**: Processing orders from "Pending" to "Delivered" within a strict quality window.

### 🛡️ Platform Administrator (Admin)
Admins provide the "birds-eye view" and governance of the platform:
- **Trust & Safety**: Reviewing and approving new store registrations to ensure quality.
- **Global Catalog**: Defining the root categories (e.g., Dairy, Vegetables, Snacks) that all owners use.
- **System Monitoring**: Tracking performance and compliance (SLA status) across all stores.

---

## 🚀 Recent Innovations (Post-Frontend Integration)
*The following features were recently added to enhance the "Premium" feel of the GroFo applications:*

### 1. High-End Branding [NEW]
Stores now support **Custom Logos** and **Wide Banner Images**. This change was implemented to ensure the frontend app looks like a professional, high-end marketplace rather than a generic list.

### 2. Retail-Grade Inventory [NEW]
We upgraded the product model to support modern retail standards:
- **Veg/Non-Veg Detection**: Integral for customer preference filtering.
- **Stock Guard**: Owners can set a "Low Stock Alert" level. If stock drops below this, they are alerted, and if it hits zero, the product is **automatically hidden** from customers to prevent bad orders.
- **Professional Metadata**: Support for `HSN Codes`, `GST Percentages`, and `Barcodes`.

### 3. The 30-Minute SLA System [NEW]
To guarantee customer satisfaction, we introduced a **Service Level Agreement (SLA)**:
- **The Window**: Every order has a 30-minute deadline to be "Packed" after acceptance.
- **Automatic Stock Protection**: If an order is cancelled or rejected, the backend **automatically restores** the stock items to the inventory instantly.
- **Breach Tracking**: Admins and Owners can see which orders are "SLA Breached" for urgent action.

### 4. Smart Order Routing [NEW]
The backend now separates **Food/Restaurant** orders from **Grocery** orders automatically. This allows the customer app to show separate histories for a cleaner user experience.

---

## 🛠️ Developer Technical Reference

### Authentication Flow
- **OTP Login**: Users log in via their phone number and a 6-digit OTP.
- **Roles**: Every request is verified via JWT (JSON Web Token) to ensure `CUSTOMER`, `OWNER`, or `ADMIN` permissions.

### Primary Life-Cycle: The "Order Step"
1. **PENDING**: Order placed by customer (Stock is reserved).
2. **CONFIRMED**: Owner accepts order (SLA timer starts).
3. **PACKED**: Items are bagged (SLA timer stops).
4. **READY / OUT FOR DELIVERY**: Sent to the customer.
5. **DELIVERED**: Completion.

### Key API Map
| Functional Area | Primary Controller | Focus |
| :--- | :--- | :--- |
| Store Branding | `store.controller.js` | Logo, Banners, Profile |
| Inventory | `product.controller.js` | Bulk Uploads, Veg Tags, Stock |
| Fulfillment | `order.controller.js` | SLA, Status Changes, Refunds |
| Categories | `category.controller.js` | Hierarchical Tree Management |

---

## 📂 Project Structure (Quick Tips)
- `/src/models`: Database structure (Sequelize).
- `/src/controllers`: Business logic (How features work).
- `/src/routes`: The "Doors" to the backend (API paths).
- `/src/middlewares`: Security and Image Upload processing.
- `/public/uploads`: Where logos and product images are stored.
