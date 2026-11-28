# MediCare – Smart Online Medicine & Healthcare Store

**Project Category:** Innovative TA (Teacher Assessment)  
**Project Type:** Academic Web Development Project (Frontend Demonstration)  
**Tagline:** *Your Health, Our Priority.*

## Overview

MediCare is a responsive, interactive healthcare e-commerce demonstration application built with HTML5, CSS3, ES6+ JavaScript, jQuery-compatible AJAX (`$.ajax()` / `$.getJSON()`), JSON data storage, and browser `LocalStorage`.

### Academic & Safety Boundaries
- Does **not** dispense real medicines or sell prescription-only drugs.
- Does **not** perform real prescription verification or collect medical records.
- Does **not** provide medical advice, diagnosis, or dosage recommendations.
- Does **not** process real payments or collect banking/UPI/card credentials.

## Implemented Features & Pages

1. **Homepage (`index.html`)** – Sticky navigation, hero search, 8 category cards, AJAX-loaded featured products, promotional sample banner (`HEALTH10`), "Why Choose MediCare?", and "How It Works".
2. **Healthcare Product Store (`shop.html`)** – 34 sample products loaded dynamically from `data/products.json`, debounced live search without full-page reload, category filter, availability filter (In Stock / Out of Stock), price range brackets + max price slider, and 6 sort options.
3. **Product Details (`product.html`)** – Full specifications, manufacturer & storage details, stock-capped quantity selector, wishlist toggle, and related products.
4. **Shopping Cart (`cart.html`)** – Persistent `LocalStorage` cart, quantity controls, item subtotals, demo promo code (`HEALTH10`), empty cart state, and live header badge synchronization.
5. **Wishlist (`wishlist.html`)** – Save/remove products and move directly to cart.
6. **Prescription Upload Demo (`prescription.html`)** – Drag-and-drop & file picker supporting JPG/JPEG/PNG/PDF up to 5 MB in browser memory only (no `LocalStorage` or server upload).
7. **Checkout (`checkout.html`)** – Validated customer fields, Standard/Express demo delivery options, COD/UPI demo selection, stock re-validation, duplicate submission prevention, and unique Order ID (`MC-YYYYMMDD-XXX`) generation.
8. **Order Confirmation (`order-success.html`)** – Displays the actual saved order summary and quick tracking links.
9. **My Orders & Order Tracking (`my-orders.html`, `order-details.html`)** – Order history with status filtering and a simulated 5-stage tracking timeline.
10. **User Profile (`profile.html`)** – Customer stats dashboard, editable local demo profile, recent orders, and simulated demo logout.
11. **About & Contact (`about.html`, `contact.html`)** – Project scope, safety boundaries, and demo inquiry form.
12. **Admin Dashboard Demo (`admin.html`)** – Product management (add/edit/delete/reset), order status management, and analytics charts.

## How to Run Locally

> **Important:** Serve the project over a local HTTP server (not `file://`) so AJAX JSON requests load properly.

### Option 1: Python Built-in HTTP Server
```powershell
cd "d:\AntyGravity Code\MediCare"
python -m http.server 8080
```
Then open `http://localhost:8080/index.html` in Chrome or Edge.

### Option 2: VS Code Live Server
Open the `MediCare` folder in VS Code and click **Go Live** on `index.html`.
