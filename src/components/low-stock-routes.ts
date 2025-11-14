// Add these to your server/routes.ts

// Low Stock Alert Settings Storage (in-memory for now, should be in DB)
let lowStockSettings: {
  threshold: number;
  emailEnabled: boolean;
  emailRecipients: string[];
  checkInterval: number;
} = {
  threshold: 10,
  emailEnabled: false,
  emailRecipients: [],
  checkInterval: 60,
};

// Get low stock alert settings
app.get("/api/settings/low-stock-alerts", isAuthenticated, async (req: any, res) => {
  try {
    res.json(lowStockSettings);
  } catch (error) {
    console.error("Error fetching low stock settings:", error);
    res.status(500).json({ message: "Failed to fetch settings" });
  }
});

// Update low stock alert settings
app.put("/api/settings/low-stock-alerts", isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.id;
    const currentUser = await storage.getUser(userId);
    
    if (currentUser?.role !== 'Admin' && currentUser?.role !== 'Manager') {
      return res.status(403).json({ message: "Admin or Manager access required" });
    }
    
    const { threshold, emailEnabled, emailRecipients, checkInterval } = req.body;
    
    lowStockSettings = {
      threshold: threshold || 10,
      emailEnabled: emailEnabled || false,
      emailRecipients: emailRecipients || [],
      checkInterval: checkInterval || 60,
    };
    
    await logActivity(req, 'Updated low stock alert settings', 'Settings');
    
    res.json(lowStockSettings);
  } catch (error) {
    console.error("Error updating low stock settings:", error);
    res.status(500).json({ message: "Failed to update settings" });
  }
});

// Send low stock alert email immediately
app.post("/api/alerts/low-stock/send", isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.id;
    const currentUser = await storage.getUser(userId);
    
    if (currentUser?.role !== 'Admin' && currentUser?.role !== 'Manager') {
      return res.status(403).json({ message: "Admin or Manager access required" });
    }
    
    const lowStockProducts = await storage.getLowStockProducts(lowStockSettings.threshold);
    
    if (lowStockProducts.length === 0) {
      return res.json({ message: "No low stock products to alert" });
    }
    
    // Send email
    await sendLowStockAlertEmail(lowStockProducts);
    
    await logActivity(
      req, 
      `Sent low stock alert for ${lowStockProducts.length} products`, 
      'Alerts'
    );
    
    res.json({ 
      message: "Alert sent successfully",
      productsCount: lowStockProducts.length 
    });
  } catch (error) {
    console.error("Error sending low stock alert:", error);
    res.status(500).json({ message: "Failed to send alert" });
  }
});

// Email function for low stock alerts
async function sendLowStockAlertEmail(products: any[]) {
  const transporter = createEmailTransporter();
  
  const criticalProducts = products.filter(p => p.quantity <= 5);
  const warningProducts = products.filter(p => p.quantity > 5);
  
  const emailHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #dc2626; color: white; padding: 20px; text-align: center; }
        .critical { background: #fee2e2; border-left: 4px solid #dc2626; padding: 15px; margin: 20px 0; }
        .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; }
        .product-list { margin: 15px 0; }
        .product-item { padding: 10px; border-bottom: 1px solid #e5e7eb; }
        .stock-critical { color: #dc2626; font-weight: bold; }
        .stock-warning { color: #f59e0b; font-weight: bold; }
        .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #6b7280; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>⚠️ Low Stock Alert</h1>
          <p>Inventory levels require immediate attention</p>
        </div>
        
        ${criticalProducts.length > 0 ? `
          <div class="critical">
            <h2>🚨 Critical Stock Level (≤ 5 units)</h2>
            <p><strong>${criticalProducts.length} products</strong> are critically low and need immediate restocking:</p>
            <div class="product-list">
              ${criticalProducts.map(p => `
                <div class="product-item">
                  <strong>${p.productName}</strong> (${p.productId})<br>
                  Size: ${p.size} | Color: ${p.color} | Category: ${p.category || 'N/A'}<br>
                  <span class="stock-critical">Stock: ${p.quantity} units</span> | Price: $${parseFloat(p.price).toFixed(2)}
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
        
        ${warningProducts.length > 0 ? `
          <div class="warning">
            <h2>⚠️ Low Stock Warning</h2>
            <p><strong>${warningProducts.length} products</strong> are running low:</p>
            <div class="product-list">
              ${warningProducts.slice(0, 10).map(p => `
                <div class="product-item">
                  <strong>${p.productName}</strong> (${p.productId})<br>
                  Size: ${p.size} | Color: ${p.color} | Category: ${p.category || 'N/A'}<br>
                  <span class="stock-warning">Stock: ${p.quantity} units</span> | Price: $${parseFloat(p.price).toFixed(2)}
                </div>
              `).join('')}
              ${warningProducts.length > 10 ? `<p><em>...and ${warningProducts.length - 10} more products</em></p>` : ''}
            </div>
          </div>
        ` : ''}
        
        <div class="footer">
          <p>This is an automated alert from your Inventory Management System.</p>
          <p>Please restock these items to avoid stockouts.</p>
          <p><small>Generated: ${new Date().toLocaleString()}</small></p>
        </div>
      </div>
    </body>
    </html>
  `;
  
  const recipients = lowStockSettings.emailRecipients.length > 0 
    ? lowStockSettings.emailRecipients 
    : [process.env.EMAIL_USER || 'admin@example.com'];
  
  await transporter.sendMail({
    from: process.env.EMAIL_USER || 'noreply@inventory.com',
    to: recipients.join(', '),
    subject: `⚠️ Low Stock Alert - ${products.length} Products Need Restocking`,
    html: emailHtml,
  });
}

// Scheduled job for checking low stock (run this with a cron job or setInterval)
async function checkLowStockScheduled() {
  try {
    if (!lowStockSettings.emailEnabled) {
      return;
    }
    
    const lowStockProducts = await storage.getLowStockProducts(lowStockSettings.threshold);
    
    if (lowStockProducts.length > 0) {
      await sendLowStockAlertEmail(lowStockProducts);
      console.log(`Low stock alert sent for ${lowStockProducts.length} products`);
    }
  } catch (error) {
    console.error('Error in scheduled low stock check:', error);
  }
}

// Start the scheduler (run every checkInterval minutes)
if (process.env.NODE_ENV === 'production') {
  setInterval(() => {
    checkLowStockScheduled();
  }, lowStockSettings.checkInterval * 60 * 1000);
  
  console.log(`Low stock alerts scheduler started (interval: ${lowStockSettings.checkInterval} minutes)`);
}
