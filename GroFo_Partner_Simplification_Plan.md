# GroFo Partner: Simplification & Feature Enhancement Plan

This document outlines the strategic roadmap to simplify the onboarding and operational experience for Grocery Store Owners and Farmers, ensuring the GroFo Partner application is seamless and easy to use.

---

## 1. Simplified Onboarding Flow
Currently, users must register an account and then separately register a store. This can be consolidated.

### **Unified Onboarding API**
- **Existing:** `POST /auth/register` + `POST /api/stores/register`
- **Proposed:** `POST /api/partner/onboard-quick`
  - **Functionality:** A single endpoint that creates the User account (role: OWNER/FARMER) and the Store/Farm profile in one transaction.
  - **Benefit:** Reduces API calls and form steps. Partners only see one "Welcome" screen.

### **Tiered Verification (For Farmers)**
- **Existing:** Block login until Admin manually verifies the User.
- **Proposed:** "Restricted Active" State.
  - **Functionality:** Allow Farmers to log in and set up their farm immediately. Use a `verificationStatus` (PENDING, ACTIVE, REJECTED) instead of a hard boolean `isVerified`.
  - **Benefit:** Farmers feel immediate progress and can start adding products while the Admin review happens in the background.

---

## 2. AI-Powered Operations
Farmers and Store owners often find typing product descriptions and categories tedious.

### **Smart Cataloging (Image-to-Product)**
- **Functionality:** Partners upload a photo of the product. The backend uses the existing AI integration (or a Vision API) to:
  1. Auto-suggest a `Category`.
  2. Generate a `Name` and `Description`.
  3. Pre-fill standard `Unit` (e.g., 'kg' for Tomatoes).
- **Benefit:** "Zero-typing" product addition. Essential for busy farmers.

### **Voice-to-Task Commands**
- **Functionality:** An endpoint `POST /api/partner/voice-update` that processes audio/text commands like *"Update tomato stock to 50kg"* or *"Close store for 2 hours"*.
- **Benefit:** Hands-free management for partners working in stores or fields.

---

## 3. Specialized Pricing & Inventory
Grocery and Farm produce are often sold by variable weight, not just fixed units.

### **"Catch-Weight" Support**
- **Functionality:** Add a `priceType` field to `Product`.
  - `FIXED`: Regular e-commerce pricing.
  - `VARIABLE`: User pays for an estimate (e.g., 1kg), but the final price is adjusted in the `Order` after the partner weighs the actual item.
- **Benefit:** Accurate billing for produce like Watermelons or Pumpkins which vary in weight.

### **Low Stock "Nudge" Notifications**
- **Functionality:** Automated push notifications when stock hits a threshold.
- **Benefit:** Prevents lost sales without the partner having to check the dashboard manually.

---

## 4. Financial & Logistics Transparency
Farmers need to know exactly when and how much they get paid.

### **Live Payout Tracker**
- **Functionality:** A dashboard view showing:
  - `Total Sales`
  - `GroFo Commission`
  - `Estimated Payout Date`
- **Benefit:** Builds trust by removing ambiguity around earnings.

### **Direct-to-Consumer (D2C) Logistical Support**
- **Functionality:** Integration with the `Driver` module specifically for Farmers.
  - Allow Farmers to mark a "Harvest Time" so drivers arrive exactly when the produce is ready.
- **Benefit:** Ensures maximum freshness for farm-to-table products.

---

## 5. Community & Trust Features
Allow partners to tell their story to stand out.

### **Farm/Store Storytelling**
- **Functionality:** Add a `story` or `videoUrl` field to the `Store` model.
- **Benefit:** Farmers can upload a video of their farm, helping them command higher prices for "Organic" or "Authentic" produce.

---

## 6. Implementation Roadmap

| Phase | Feature | Complexity | Impact |
| :--- | :--- | :--- | :--- |
| **Phase 1** | Unified Onboarding API | Low | High (Retention) |
| **Phase 2** | Catch-Weight Pricing Logic | Medium | High (Accuracy) |
| **Phase 3** | AI Image-to-Product | High | Very High (Ease of Use) |
| **Phase 4** | Live Payout Dashboard | Medium | High (Trust) |

