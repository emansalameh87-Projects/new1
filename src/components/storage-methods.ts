// Add these methods to your server/storage.ts file

import { sql } from 'drizzle-orm';
import { between, and, gte, lte, eq, desc } from 'drizzle-orm';

export async function getAnalyticsMetrics(startDate: Date, endDate: Date) {
  // Get total revenue and orders from invoices
  const invoiceMetrics = await db
    .select({
      totalRevenue: sql<number>`COALESCE(SUM(CAST(${invoices.total} AS DECIMAL)), 0)`,
      totalOrders: sql<number>`COUNT(*)`,
    })
    .from(invoices)
    .where(
      and(
        gte(invoices.createdAt, startDate),
        lte(invoices.createdAt, endDate),
        eq(invoices.status, 'Processed')
      )
    );

  // Get total products sold
  const productMetrics = await db
    .select({
      productsSold: sql<number>`COALESCE(SUM(${invoiceItems.quantity}), 0)`,
    })
    .from(invoiceItems)
    .innerJoin(invoices, eq(invoiceItems.invoiceId, invoices.id))
    .where(
      and(
        gte(invoices.createdAt, startDate),
        lte(invoices.createdAt, endDate),
        eq(invoices.status, 'Processed')
      )
    );

  const totalRevenue = Number(invoiceMetrics[0]?.totalRevenue || 0);
  const totalOrders = Number(invoiceMetrics[0]?.totalOrders || 0);
  const productsSold = Number(productMetrics[0]?.productsSold || 0);
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  return {
    totalRevenue,
    totalOrders,
    productsSold,
    avgOrderValue: Number(avgOrderValue.toFixed(2)),
  };
}

export async function getSalesTrend(startDate: Date, endDate: Date) {
  const trend = await db
    .select({
      date: sql<string>`DATE(${invoices.createdAt})`,
      revenue: sql<number>`COALESCE(SUM(CAST(${invoices.total} AS DECIMAL)), 0)`,
      orders: sql<number>`COUNT(*)`,
    })
    .from(invoices)
    .where(
      and(
        gte(invoices.createdAt, startDate),
        lte(invoices.createdAt, endDate),
        eq(invoices.status, 'Processed')
      )
    )
    .groupBy(sql`DATE(${invoices.createdAt})`)
    .orderBy(sql`DATE(${invoices.createdAt})`);

  return trend.map(row => ({
    date: row.date,
    revenue: Number(row.revenue),
    orders: Number(row.orders),
  }));
}

export async function getTopProducts(startDate: Date, endDate: Date, limit: number = 10) {
  const topProducts = await db
    .select({
      productId: products.id,
      productName: products.productName,
      category: products.category,
      revenue: sql<number>`COALESCE(SUM(CAST(${invoiceItems.totalPrice} AS DECIMAL)), 0)`,
      quantity: sql<number>`COALESCE(SUM(${invoiceItems.quantity}), 0)`,
    })
    .from(invoiceItems)
    .innerJoin(products, eq(invoiceItems.productId, products.id))
    .innerJoin(invoices, eq(invoiceItems.invoiceId, invoices.id))
    .where(
      and(
        gte(invoices.createdAt, startDate),
        lte(invoices.createdAt, endDate),
        eq(invoices.status, 'Processed')
      )
    )
    .groupBy(products.id, products.productName, products.category)
    .orderBy(desc(sql`SUM(CAST(${invoiceItems.totalPrice} AS DECIMAL))`))
    .limit(limit);

  return topProducts.map(row => ({
    productId: row.productId,
    productName: row.productName,
    category: row.category,
    revenue: Number(row.revenue),
    quantity: Number(row.quantity),
  }));
}

export async function getCategoryBreakdown(startDate: Date, endDate: Date) {
  const breakdown = await db
    .select({
      category: products.category,
      revenue: sql<number>`COALESCE(SUM(CAST(${invoiceItems.totalPrice} AS DECIMAL)), 0)`,
      quantity: sql<number>`COALESCE(SUM(${invoiceItems.quantity}), 0)`,
    })
    .from(invoiceItems)
    .innerJoin(products, eq(invoiceItems.productId, products.id))
    .innerJoin(invoices, eq(invoiceItems.invoiceId, invoices.id))
    .where(
      and(
        gte(invoices.createdAt, startDate),
        lte(invoices.createdAt, endDate),
        eq(invoices.status, 'Processed')
      )
    )
    .groupBy(products.category)
    .orderBy(desc(sql`SUM(CAST(${invoiceItems.totalPrice} AS DECIMAL))`));

  return breakdown.map(row => ({
    category: row.category || 'Uncategorized',
    revenue: Number(row.revenue),
    quantity: Number(row.quantity),
  }));
}

export async function getRevenueByDay(startDate: Date, endDate: Date) {
  const revenueByDay = await db
    .select({
      date: sql<string>`DATE(${invoices.createdAt})`,
      revenue: sql<number>`COALESCE(SUM(CAST(${invoices.total} AS DECIMAL)), 0)`,
      orders: sql<number>`COUNT(*)`,
    })
    .from(invoices)
    .where(
      and(
        gte(invoices.createdAt, startDate),
        lte(invoices.createdAt, endDate),
        eq(invoices.status, 'Processed')
      )
    )
    .groupBy(sql`DATE(${invoices.createdAt})`)
    .orderBy(sql`DATE(${invoices.createdAt})`);

  return revenueByDay.map(row => ({
    date: row.date,
    revenue: Number(row.revenue),
    orders: Number(row.orders),
  }));
}

export async function getLowStockProducts(threshold: number = 10) {
  const lowStock = await db
    .select()
    .from(products)
    .where(
      and(
        lte(products.quantity, threshold),
        eq(products.isActive, true)
      )
    )
    .orderBy(products.quantity);

  return lowStock;
}
