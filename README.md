# Ajit Electronics — Shop Management & Billing System

A retail shop management, billing, inventory, customer due, warranty, and repair tracking workspace built with React Native, Expo, and TypeScript.

## Key Modules
- **Dashboard:** Sales overview chart, key KPIs (`Today's Sales`, `Total Products`, `This Month Sales`, `Estimated Profit`), alerts, and quick actions.
- **Billing & Receipt:** Product search, category & brand filtering, negotiable pricing, optional GST, Cash/UPI modes, paid/due tracking, PDF/print receipt, and WhatsApp sharing.
- **Stock & Items:** Preloaded electrical catalog, stock valuation, low/out-of-stock status, and custom/catalog product photos.
- **Purchase & Expense:** Stock purchase recording, shop expenses, payment-out entries, and ledger tracking.
- **Customers & Dues:** Customer directory with purchase totals, pending due balances, and due payment collection.
- **Earnings, Warranty & Repairs:** Period-wise sales/profit breakdown, warranty active/completed status, and repair request queue.

## Run Locally
```bash
npm install
npx expo start --web

## npx expo export --platform web

### Step 3: GitHub Par Repo Banao & Push Karo
1. GitHub par jaakar ek **New Repository** banao (jaise `ajit-enterprises-billing` — **Initialize with README** mat tick karna agar local pehle se git init hai).
2. Terminal mein (agar deploy command chal rahi hai toh pehle use complete hone do ya `Ctrl + C` se naye prompt par aao), aur yeh commands chalao:

```bash
git status
git add .
git commit -m "feat: add SaaS primitives, dashboard overview, billing, inventory, customers and receipts"