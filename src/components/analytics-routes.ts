// Add these routes to your server/routes.ts file

import { subDays, startOfDay, endOfDay, startOfMonth, endOfMonth, startOfWeek, endOfWeek } from 'date-fns';

// Helper function to get date range
const getDateRange = (range: string): { startDate: Date; endDate: Date } => {
  const now = new Date();
  let startDate: Date;
  let endDate: Date = endOfDay(now);

  switch (range) {
    case '7d':
      startDate = startOfDay(subDays(now, 7));
      break;
    case '30d':
      startDate = startOfDay(subDays(now, 30));
      break;
    case 'wtd':
      startDate = startOfWeek(now);
      break;
    case 'mtd':
      startDate = startOfMonth(now);
      break;
    default:
      startDate = startOfDay(subDays(now, 30));
  }

  return { startDate, endDate };
};

// Analytics: Overview metrics
app.get("/api/analytics/overview", isAuthenticated, async (req: any, res) => {
  try {
    const { range = '30d' } = req.query;
    const { startDate, endDate } = getDateRange(range);
    
    // Current period metrics
    const currentMetrics = await storage.getAnalyticsMetrics(startDate, endDate);
    
    // Previous period for comparison
    const periodLength = endDate.getTime() - startDate.getTime();
    const prevStartDate = new Date(startDate.getTime() - periodLength);
    const prevEndDate = new Date(endDate.getTime() - periodLength);
    const previousMetrics = await storage.getAnalyticsMetrics(prevStartDate, prevEndDate);
    
    // Calculate percentage changes
    const calculateChange = (current: number, previous: number) => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return Number((((current - previous) / previous) * 100).toFixed(1));
    };
    
    res.json({
      totalRevenue: currentMetrics.totalRevenue,
      revenueChange: calculateChange(currentMetrics.totalRevenue, previousMetrics.totalRevenue),
      totalOrders: currentMetrics.totalOrders,
      ordersChange: calculateChange(currentMetrics.totalOrders, previousMetrics.totalOrders),
      productsSold: currentMetrics.productsSold,
      productsSoldChange: calculateChange(currentMetrics.productsSold, previousMetrics.productsSold),
      avgOrderValue: currentMetrics.avgOrderValue,
      avgOrderChange: calculateChange(currentMetrics.avgOrderValue, previousMetrics.avgOrderValue),
    });
  } catch (error) {
    console.error("Error fetching analytics overview:", error);
    res.status(500).json({ message: "Failed to fetch analytics" });
  }
});

// Analytics: Sales trend
app.get("/api/analytics/sales-trend", isAuthenticated, async (req: any, res) => {
  try {
    const { range = '30d' } = req.query;
    const { startDate, endDate } = getDateRange(range);
    
    const salesTrend = await storage.getSalesTrend(startDate, endDate);
    res.json(salesTrend);
  } catch (error) {
    console.error("Error fetching sales trend:", error);
    res.status(500).json({ message: "Failed to fetch sales trend" });
  }
});

// Analytics: Top products
app.get("/api/analytics/top-products", isAuthenticated, async (req: any, res) => {
  try {
    const { range = '30d', limit = '10' } = req.query;
    const { startDate, endDate } = getDateRange(range);
    
    const topProducts = await storage.getTopProducts(startDate, endDate, parseInt(limit as string));
    res.json(topProducts);
  } catch (error) {
    console.error("Error fetching top products:", error);
    res.status(500).json({ message: "Failed to fetch top products" });
  }
});

// Analytics: Category breakdown
app.get("/api/analytics/category-breakdown", isAuthenticated, async (req: any, res) => {
  try {
    const { range = '30d' } = req.query;
    const { startDate, endDate } = getDateRange(range);
    
    const categoryBreakdown = await storage.getCategoryBreakdown(startDate, endDate);
    res.json(categoryBreakdown);
  } catch (error) {
    console.error("Error fetching category breakdown:", error);
    res.status(500).json({ message: "Failed to fetch category breakdown" });
  }
});

// Analytics: Revenue by day
app.get("/api/analytics/revenue-by-day", isAuthenticated, async (req: any, res) => {
  try {
    const { range = '30d' } = req.query;
    const { startDate, endDate } = getDateRange(range);
    
    const revenueByDay = await storage.getRevenueByDay(startDate, endDate);
    res.json(revenueByDay);
  } catch (error) {
    console.error("Error fetching revenue by day:", error);
    res.status(500).json({ message: "Failed to fetch revenue by day" });
  }
});

// Analytics: Low stock report
app.get("/api/analytics/low-stock", isAuthenticated, async (req: any, res) => {
  try {
    const { threshold = '10' } = req.query;
    const lowStockProducts = await storage.getLowStockProducts(parseInt(threshold as string));
    res.json(lowStockProducts);
  } catch (error) {
    console.error("Error fetching low stock products:", error);
    res.status(500).json({ message: "Failed to fetch low stock products" });
  }
});
