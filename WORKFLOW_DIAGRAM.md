# 📊 Barcode Scanning Workflow

```
┌─────────────────────────────────────────────────────────────┐
│                    CREATE INVOICE PAGE                       │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │  Choose Method  │
                    └─────────────────┘
                    │                 │
        ┌───────────┘                 └───────────┐
        ▼                                         ▼
┌───────────────┐                         ┌───────────────┐
│ Upload Image  │                         │  Use Camera   │
└───────────────┘                         └───────────────┘
        │                                         │
        ▼                                         ▼
┌───────────────────────────────────────────────────────────┐
│              @zxing/library (Scanner)                      │
│  - Decodes barcode/QR code                                │
│  - Extracts product ID                                    │
└───────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │  Product ID     │
                    │  Extracted      │
                    └─────────────────┘
                              │
                              ▼
┌───────────────────────────────────────────────────────────┐
│         API: GET /api/products/scan/:code                 │
│  - Receives scanned code                                  │
│  - Extracts product ID from URL if needed                 │
│  - Queries database for product                           │
│  - Checks stock availability                              │
│  - Logs activity                                          │
└───────────────────────────────────────────────────────────┘
                              │
                  ┌───────────┴───────────┐
                  ▼                       ▼
         ┌────────────────┐      ┌────────────────┐
         │ Product Found  │      │ Not Found /    │
         │ & In Stock     │      │ Out of Stock   │
         └────────────────┘      └────────────────┘
                  │                       │
                  ▼                       ▼
         ┌────────────────┐      ┌────────────────┐
         │ Add to Invoice │      │ Show Error     │
         │ Items List     │      │ Message        │
         └────────────────┘      └────────────────┘
                  │
                  ▼
┌───────────────────────────────────────────────────────────┐
│                  INVOICE ITEMS TABLE                       │
│  ┌──────────┬──────┬───────┬────────┬────────┬────────┐  │
│  │ Product  │ Size │ Price │  Qty   │ Total  │ Remove │  │
│  ├──────────┼──────┼───────┼────────┼────────┼────────┤  │
│  │ Jeans    │  32  │ $45   │   2    │  $90   │   [X]  │  │
│  │ T-Shirt  │  M   │ $25   │   1    │  $25   │   [X]  │  │
│  └──────────┴──────┴───────┴────────┴────────┴────────┘  │
│                                                            │
│  Subtotal:  $115.00                                       │
│  Discount:  -$11.50 (10%)                                 │
│  Tax:       $8.80   (8.5%)                                │
│  ─────────────────                                        │
│  Total:     $112.30                                       │
└───────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │ Create Invoice  │
                    │     Button      │
                    └─────────────────┘
```

---

## 🔄 Data Flow

```
User Interaction → Scanner → Decode → API → Database → Response → UI Update

┌──────┐    ┌────────┐    ┌──────┐    ┌─────┐    ┌──────┐
│Scan/ │ -> │ZXing   │ -> │API   │ -> │Query│ -> │Add to│
│Upload│    │Decode  │    │Call  │    │ DB  │    │Cart  │
└──────┘    └────────┘    └──────┘    └─────┘    └──────┘
   │            │             │           │          │
   │            │             │           │          └─> Update UI
   │            │             │           └───────────> Check Stock
   │            │             └───────────────────────> Log Activity
   │            └─────────────────────────────────────> Extract ID
   └──────────────────────────────────────────────────> Get Image
```

---

## 🎯 Component Architecture

```
CreateInvoiceWithScanner.tsx
  │
  ├─> CustomerInfoCard
  │     └─> Input fields for customer data
  │
  ├─> ProductSelection (Tabs)
  │     │
  │     ├─> Tab 1: BarcodeScanner
  │     │     ├─> Camera scanning
  │     │     └─> Image upload
  │     │
  │     └─> Tab 2: Manual Search
  │           └─> Search input + product list
  │
  ├─> InvoiceItemsTable
  │     ├─> Display added products
  │     ├─> Quantity controls
  │     └─> Remove buttons
  │
  └─> TotalsCalculation
        ├─> Subtotal
        ├─> Discount input
        ├─> Tax calculation
        └─> Total amount
```

---

## 🔐 Security Flow

```
┌─────────────┐
│   Scanner   │
└─────────────┘
      │
      ▼
┌─────────────┐
│  Extract ID │
└─────────────┘
      │
      ▼
┌──────────────────────┐
│ API Authentication   │ ← isAuthenticated middleware
│ Check user session   │
└──────────────────────┘
      │
      ▼
┌──────────────────────┐
│ Validate Product ID  │ ← Database query
│ Format validation    │
└──────────────────────┘
      │
      ▼
┌──────────────────────┐
│ Check Stock Level    │ ← Business logic
│ Prevent overselling  │
└──────────────────────┘
      │
      ▼
┌──────────────────────┐
│  Log Activity        │ ← Audit trail
│  Track who scanned   │
└──────────────────────┘
      │
      ▼
┌──────────────────────┐
│  Return Product      │
└──────────────────────┘
```

---

## 📱 Mobile vs Desktop Flow

### Mobile (Preferred)
```
Open Invoice → Click "Use Camera" → Camera Opens
                     ↓
              Point at Barcode
                     ↓
              Auto-scan & Add
                     ↓
            Continue Scanning or
              Complete Invoice
```

### Desktop
```
Open Invoice → Click "Upload Image" → Select File
                     ↓
              Upload Barcode Photo
                     ↓
              Decode & Add Product
                     ↓
              Upload More or
              Complete Invoice
```

---

## 🎨 UI States

```
┌────────────────────────────────────────┐
│          Scanner Component             │
├────────────────────────────────────────┤
│                                        │
│  State 1: IDLE                         │
│  ┌────────────┐  ┌────────────┐      │
│  │  Upload    │  │Use Camera  │      │
│  │  Image     │  │            │      │
│  └────────────┘  └────────────┘      │
│                                        │
├────────────────────────────────────────┤
│                                        │
│  State 2: SCANNING                     │
│  ┌─────────────────────────────┐     │
│  │     [Camera Preview]         │     │
│  │                              │     │
│  │  ┌────────────────────┐     │     │
│  │  │  Scanning frame... │     │     │
│  │  └────────────────────┘     │     │
│  └─────────────────────────────┘     │
│  [Stop Scanning]                      │
│                                        │
├────────────────────────────────────────┤
│                                        │
│  State 3: SUCCESS                      │
│  ✅ Product added: Blue Jeans         │
│     Size: 32, Price: $45.00           │
│                                        │
├────────────────────────────────────────┤
│                                        │
│  State 4: ERROR                        │
│  ❌ No barcode found in image         │
│     Please try again with better      │
│     lighting                           │
│                                        │
└────────────────────────────────────────┘
```

---

## 🏗️ Implementation Layers

```
┌─────────────────────────────────────────┐
│         PRESENTATION LAYER              │
│  - React Components                     │
│  - UI State Management                  │
│  - User Interactions                    │
└─────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│         BUSINESS LOGIC LAYER            │
│  - Scanner Integration                  │
│  - Product ID Extraction                │
│  - Validation Rules                     │
└─────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│           API LAYER                     │
│  - REST Endpoints                       │
│  - Authentication                       │
│  - Error Handling                       │
└─────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│         DATA ACCESS LAYER               │
│  - Database Queries                     │
│  - Activity Logging                     │
│  - Stock Management                     │
└─────────────────────────────────────────┘
```

---

**Visual guide complete! Use with QUICK_START.md for implementation.**
