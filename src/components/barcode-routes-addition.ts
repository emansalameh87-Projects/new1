// Add this to your routes.ts file after the existing product routes

  // Get product by scanned barcode/QR code
  app.get("/api/products/scan/:code", isAuthenticated, async (req: any, res) => {
    try {
      const { code } = req.params;
      
      // Try to find product by:
      // 1. Product ID (UUID)
      // 2. Custom product ID
      // 3. Extract from URL if code contains full URL
      
      let productId = code;
      
      // If code is a URL, extract the product ID
      if (code.includes('/products/')) {
        const match = code.match(/\/products\/([^/?#]+)/);
        productId = match ? match[1] : code;
      }
      
      // Try to fetch by UUID first
      let product = await storage.getProduct(productId);
      
      // If not found, try to find by custom productId field
      if (!product) {
        const products = await storage.getProducts({ search: productId, limit: 1 });
        product = products.products[0] || null;
      }
      
      if (!product) {
        return res.status(404).json({ 
          message: "Product not found",
          scannedCode: code 
        });
      }
      
      // Check if product has sufficient stock
      if (product.quantity <= 0) {
        return res.status(400).json({ 
          message: "Product is out of stock",
          product 
        });
      }
      
      await logActivity(
        req, 
        `Scanned product ${product.productName}`, 
        'Products', 
        product.id, 
        product.productName
      );
      
      res.json(product);
    } catch (error) {
      console.error("Error fetching product by scan:", error);
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  // Batch scan multiple products (for rapid scanning)
  app.post("/api/products/scan-batch", isAuthenticated, async (req: any, res) => {
    try {
      const { codes } = req.body;
      
      if (!Array.isArray(codes) || codes.length === 0) {
        return res.status(400).json({ message: "Codes array is required" });
      }
      
      const results = await Promise.all(
        codes.map(async (code: string) => {
          try {
            let productId = code;
            
            if (code.includes('/products/')) {
              const match = code.match(/\/products\/([^/?#]+)/);
              productId = match ? match[1] : code;
            }
            
            let product = await storage.getProduct(productId);
            
            if (!product) {
              const products = await storage.getProducts({ search: productId, limit: 1 });
              product = products.products[0] || null;
            }
            
            return {
              code,
              success: !!product,
              product: product || null,
              error: product ? null : 'Product not found'
            };
          } catch (error) {
            return {
              code,
              success: false,
              product: null,
              error: 'Failed to scan product'
            };
          }
        })
      );
      
      const successCount = results.filter(r => r.success).length;
      
      await logActivity(
        req, 
        `Batch scanned ${successCount}/${codes.length} products`, 
        'Products'
      );
      
      res.json({
        total: codes.length,
        successful: successCount,
        failed: codes.length - successCount,
        results
      });
    } catch (error) {
      console.error("Error in batch scan:", error);
      res.status(500).json({ message: "Failed to process batch scan" });
    }
  });
