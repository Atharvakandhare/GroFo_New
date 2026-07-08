# GroFo Backend API Documentation - Routes

This document provides an overview of the API routes available in the `src/routes` directory.

## Table of Contents
- [Authentication](#authentication)
- [User Management](#user-management)
- [Loyalty & Rewards](#loyalty--rewards)
- [Notifications](#notifications)
- [Behavior & Recommendations](#behavior--recommendations)
- [Reviews](#reviews)
- [Owner Boost](#owner-boost)
- [Analytics](#analytics)
- [Group & Expenses (Shared Expenses Module)](#group--expenses)

---

## Authentication
**Base Path:** `/auth`
**File:** `auth.routes.js`

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| POST | `/register` | Register a new user | No |
| POST | `/register-new` | Alternative registration | No |
| POST | `/login` | User login | No |
| POST | `/driver-login` | Driver login | No |
| POST | `/send-otp` | Send OTP for verification | No |
| POST | `/verify-otp` | Verify OTP | No |
| POST | `/dev-token` | Generate development token | No |
| GET | `/me` | Get current user profile | Yes |
| PATCH | `/profile` | Update user profile | Yes |
| PATCH | `/password` | Change user password | Yes |

---

## User Management
**Base Path:** `/api/user`
**File:** `user.routes.js`

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| GET | `/stats` | Get user order stats and loyalty rank | Yes |

---

## Loyalty & Rewards
**Base Path:** `/api/loyalty`
**File:** `loyalty.routes.js`

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| GET | `/tiers` | Get loyalty tier definitions | No |
| GET | `/wallet` | Get user loyalty wallet balance | Yes |
| GET | `/history` | Get point transaction history | Yes |
| POST | `/redeem/preview` | Preview point redemption | Yes |
| GET | `/referral-code` | Get user referral code | Yes |
| GET | `/admin/config` | Get loyalty system config | Yes (Admin) |
| PATCH | `/admin/config` | Update loyalty system config | Yes (Admin) |
| POST | `/admin/expire` | Trigger point expiry check | Yes (Admin) |
| POST | `/admin/adjust` | Manually adjust user points | Yes (Admin) |

---

## Notifications
**Base Path:** `/notifications`
**File:** `notification.routes.js`

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| POST | `/token` | Register FCM push token | Yes |
| GET | `/preferences` | Get notification preferences | Yes |
| PATCH | `/preferences` | Update notification preferences | Yes |
| GET | `/history` | Get notification history (inbox) | Yes |
| PATCH | `/read-all` | Mark all notifications as read | Yes |
| PATCH | `/:id/read` | Mark specific notification as read | Yes |
| POST | `/offer` | Send marketing offer broadcast | Yes (Owner/Admin) |
| POST | `/price-change` | Send price change alert | Yes (Owner/Admin) |
| POST | `/stock-back` | Send back-in-stock alert | Yes (Owner/Admin) |
| POST | `/test/trigger` | Trigger a test notification | Yes |

---

## Behavior & Recommendations
**Base Path:** `/api/behavior`
**File:** `behavior.routes.js`

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| POST | `/track` | Log user behavior event | Yes |
| GET | `/recommendations` | Get personalized product recommendations | Yes |
| GET | `/dashboard-layout` | Get dynamic dashboard section order | Yes |
| GET | `/profile` | View raw behavior profile data | Yes |
| POST | `/admin/recompute` | Trigger full batch profile recompute | Yes (Admin) |
| POST | `/admin/recompute/:userId` | Recompute single user profile | Yes (Admin) |

---

## Reviews
**Base Path:** `/api/reviews`
**File:** `review.routes.js`

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| GET | `/product/:productId` | Get reviews for a product | No |
| GET | `/store/:storeId` | Get reviews for a store | No |
| GET | `/restaurant/:restaurantId` | Get reviews for a restaurant | No |
| POST | `/` | Add a new review | Yes |
| POST | `/submit` | Add a new review (alias) | Yes |
| PATCH | `/:id/reply` | Reply to a review | Yes |
| DELETE | `/:id` | Delete a review | Yes |

---

## Owner Boost
**Base Path:** `/api/owner-boost`
**File:** `ownerBoost.routes.js`

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| GET | `/plans` | Get available boost plans | No |
| GET | `/status` | Get current boost status for owner | Yes |
| POST | `/activate` | Activate a boost plan | Yes |
| POST | `/deactivate/:planId` | Deactivate a boost plan | Yes |
| GET | `/products` | Get list of boosted products | Yes |
| PATCH | `/products/:productId` | Update boost settings for a product | Yes |
| GET | `/analytics` | Get boost performance analytics | Yes |
| POST | `/admin/expire` | Trigger plan expiry check | Yes (Admin) |

---

## Analytics
**File:** `analytics.routes.js`
*(Note: Not currently mounted in main app.js)*

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| GET | `/summary` | Get financial summary | Yes |
| GET | `/monthly-trend` | Get monthly spending trends | Yes |
| GET | `/category-breakdown` | Spending by category | Yes |
| GET | `/member-contribution` | Group member contributions | Yes |
| GET | `/group-comparison` | Compare across groups | Yes |
| GET | `/settlement-efficiency` | Debt settlement stats | Yes |
| GET | `/spending-heatmap` | Spending heatmaps | Yes |

---

## Group & Expenses
**Files:** `group.routes.js`, `expense.routes.js`, `payment.routes.js`, `comment.routes.js`, `invite.routes.js`, `recurring.routes.js`
*(Note: Part of the Group Expense Sharing module. Not currently mounted in main app.js)*

### Groups
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| POST | `/` | Create a group |
| GET | `/my` | List my groups |
| POST | `/join` | Join via invite code |
| GET | `/:groupId` | Get group details |
| PATCH | `/:groupId` | Update group settings |
| DELETE | `/:groupId` | Delete group |

### Expenses
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/my-balances` | Summary of user's debt/credit |
| POST | `/` | Add an expense |
| GET | `/group/:groupId` | List group expenses |
| GET | `/group/:groupId/balances` | Get group debt summary |

### Payments & Invites
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| POST | `/payments` | Record a payment/settlement |
| POST | `/invites` | Send group invite |
| POST | `/invites/:id/accept` | Accept group invite |

---
