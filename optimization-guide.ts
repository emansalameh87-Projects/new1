// Database Optimization Guide
// Add these to your drizzle schema and migrations

import { index, sql } from 'drizzle-orm/pg-core';

/*
 * CRITICAL INDEXES FOR PERFORMANCE
 * Add these indexes to your schema.ts file for optimal query performance
 */

// ================================
// 1. PRODUCTS TABLE INDEXES
// ================================

export const products = pgTable("products", {
  // ... existing columns ...
}, (table) => [
  // Index for product searches by name
  index("idx_products_name").on(table.productName),
  
  // Index for filtering by category
  index("idx_products_category").on(table.category),
  
  // Index for active products (most common filter)
  index("idx_products_active").on(table.isActive),
  
  // Composite index for low stock queries
  index("idx_products_quantity_active").on(table.quantity, table.isActive),
  
  // Index for searching by product ID (SKU)
  index("idx_products_product_id").on(table.productId),
  
  // Index for sorting by creation date
  index("idx_products_created_at").on(table.createdAt),
  
  // Full-text search index (PostgreSQL specific)
  index("idx_products_search").using(
    'gin',
    sql`to_tsvector('english', ${table.productName} || ' ' || COALESCE(${table.description}, ''))`
  ),
]);

// ================================
// 2. INVOICES TABLE INDEXES
// ================================

export const invoices = pgTable("invoices", {
  // ... existing columns ...
}, (table) => [
  // Index for invoice number lookups (unique constraint already creates this)
  
  // Index for filtering by status
  index("idx_invoices_status").on(table.status),
  
  // Index for date range queries
  index("idx_invoices_created_at").on(table.createdAt),
  
  // Index for finding invoices by customer
  index("idx_invoices_customer_phone").on(table.customerPhone),
  index("idx_invoices_customer_email").on(table.customerEmail),
  
  // Composite index for analytics queries (status + date)
  index("idx_invoices_status_date").on(table.status, table.createdAt),
  
  // Index for user's invoices
  index("idx_invoices_created_by").on(table.createdBy),
  
  // Index for processed invoices
  index("idx_invoices_processed_by").on(table.processedBy),
]);

// ================================
// 3. INVOICE ITEMS TABLE INDEXES
// ================================

export const invoiceItems = pgTable("invoice_items", {
  // ... existing columns ...
}, (table) => [
  // Foreign key indexes (critical for joins)
  index("idx_invoice_items_invoice_id").on(table.invoiceId),
  index("idx_invoice_items_product_id").on(table.productId),
  
  // Composite index for analytics (product sales by date)
  index("idx_invoice_items_product_created").on(table.productId, table.createdAt),
]);

// ================================
// 4. ACTIVITY LOGS TABLE INDEXES
// ================================

export const activityLogs = pgTable("activity_logs", {
  // ... existing columns ...
}, (table) => [
  // Index for filtering by user
  index("idx_activity_logs_user_id").on(table.userId),
  
  // Index for filtering by module
  index("idx_activity_logs_module").on(table.module),
  
  // Index for date range queries
  index("idx_activity_logs_created_at").on(table.createdAt),
  
  // Composite index for user activity timeline
  index("idx_activity_logs_user_date").on(table.userId, table.createdAt),
  
  // Index for action type filtering
  index("idx_activity_logs_action").on(table.action),
]);

// ================================
// 5. USERS TABLE INDEXES
// ================================

export const users = pgTable("users", {
  // ... existing columns ...
}, (table) => [
  // username and email unique constraints already create indexes
  
  // Index for active user queries
  index("idx_users_active").on(table.isActive),
  
  // Index for role-based queries
  index("idx_users_role").on(table.role),
  
  // Index for last login sorting
  index("idx_users_last_login").on(table.lastLoginAt),
]);

/*
 * OPTIMIZED QUERY PATTERNS
 * Replace existing queries with these optimized versions
 */

// ================================
// OPTIMIZED ANALYTICS QUERIES
// ================================

// 1. Get dashboard metrics (optimized)
export async function getDashboardMetrics() {
  // Single query with subqueries instead of multiple round trips
  const result = await db.execute(sql`
    SELECT
      (SELECT COUNT(*) FROM ${products} WHERE ${products.isActive} = true) as total_products,
      (SELECT COUNT(*) FROM ${products} WHERE ${products.quantity} <= 10 AND ${products.isActive} = true) as low_stock_items,
      (SELECT COUNT(*) FROM ${invoices} WHERE ${invoices.status} = 'Pending') as pending_invoices,
      (SELECT COALESCE(SUM(CAST(${invoices.total} AS DECIMAL)), 0) 
       FROM ${invoices} 
       WHERE ${invoices.status} = 'Processed' 
       AND ${invoices.createdAt} >= DATE_TRUNC('month', CURRENT_DATE)
      ) as monthly_revenue
  `);
  
  return result.rows[0];
}

// 2. Get products with pagination and search (optimized)
export async function getProductsOptimized({
  search = '',
  category = '',
  page = 1,
  limit = 20,
  sortBy = 'createdAt',
  sortOrder = 'desc'
}) {
  const offset = (page - 1) * limit;
  
  // Use parameterized queries to prevent SQL injection
  const whereConditions = [];
  const params: any[] = [];
  
  whereConditions.push(sql`${products.isActive} = true`);
  
  if (search) {
    // Use full-text search for better performance
    whereConditions.push(
      sql`to_tsvector('english', ${products.productName} || ' ' || COALESCE(${products.description}, '')) 
          @@ plainto_tsquery('english', ${search})`
    );
  }
  
  if (category) {
    whereConditions.push(sql`${products.category} = ${category}`);
  }
  
  const whereClause = whereConditions.length > 0
    ? sql`WHERE ${sql.join(whereConditions, sql` AND `)}`
    : sql``;
  
  // Get total count and data in parallel
  const [countResult, dataResult] = await Promise.all([
    db.execute(sql`
      SELECT COUNT(*) as total
      FROM ${products}
      ${whereClause}
    `),
    db.execute(sql`
      SELECT *
      FROM ${products}
      ${whereClause}
      ORDER BY ${sql.identifier(sortBy)} ${sql.raw(sortOrder)}
      LIMIT ${limit}
      OFFSET ${offset}
    `)
  ]);
  
  return {
    products: dataResult.rows,
    total: parseInt(countResult.rows[0].total),
    page,
    totalPages: Math.ceil(parseInt(countResult.rows[0].total) / limit)
  };
}

// 3. Get top selling products (optimized with materialized CTE)
export async function getTopSellingProducts(limit = 10, startDate?: Date, endDate?: Date) {
  const dateFilter = startDate && endDate
    ? sql`AND ${invoices.createdAt} >= ${startDate} AND ${invoices.createdAt} <= ${endDate}`
    : sql``;
  
  const result = await db.execute(sql`
    WITH product_sales AS (
      SELECT 
        p.id,
        p."productName",
        p.category,
        SUM(ii.quantity) as total_quantity,
        SUM(CAST(ii."totalPrice" AS DECIMAL)) as total_revenue,
        COUNT(DISTINCT ii."invoiceId") as order_count
      FROM ${products} p
      INNER JOIN ${invoiceItems} ii ON p.id = ii."productId"
      INNER JOIN ${invoices} i ON ii."invoiceId" = i.id
      WHERE i.status = 'Processed'
      ${dateFilter}
      GROUP BY p.id, p."productName", p.category
    )
    SELECT *
    FROM product_sales
    ORDER BY total_revenue DESC
    LIMIT ${limit}
  `);
  
  return result.rows;
}

/*
 * CONNECTION POOLING CONFIGURATION
 * Add to your db.ts file
 */

import { Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Optimal pool settings
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: 10000, // Timeout after 10 seconds if connection cannot be established
  maxUses: 7500, // Close a connection after 7500 queries (prevents memory leaks)
  allowExitOnIdle: true, // Allow the pool to exit when no queries are pending
});

export const db = drizzle(pool);

/*
 * QUERY CACHING STRATEGY
 * Implement caching for frequently accessed data
 */

import NodeCache from 'node-cache';

const queryCache = new NodeCache({
  stdTTL: 300, // 5 minutes default TTL
  checkperiod: 60, // Check for expired keys every 60 seconds
  useClones: false, // Don't clone cached objects (faster but be careful with mutations)
});

export async function getCachedQuery<T>(
  key: string,
  queryFn: () => Promise<T>,
  ttl: number = 300
): Promise<T> {
  // Try to get from cache
  const cached = queryCache.get<T>(key);
  if (cached !== undefined) {
    return cached;
  }
  
  // Query database
  const result = await queryFn();
  
  // Store in cache
  queryCache.set(key, result, ttl);
  
  return result;
}

// Usage example:
export async function getDashboardMetricsCached() {
  return getCachedQuery(
    'dashboard:metrics',
    () => getDashboardMetrics(),
    60 // Cache for 1 minute
  );
}

/*
 * BATCH OPERATIONS
 * Use batch inserts/updates instead of individual queries
 */

export async function batchInsertProducts(products: any[]) {
  // Instead of multiple INSERT queries, use a single batch insert
  return db.insert(productsTable).values(products);
}

export async function batchUpdateStock(updates: Array<{ id: string; quantity: number }>) {
  // Use CASE statement for batch updates
  const cases = updates.map(u => 
    sql`WHEN id = ${u.id} THEN ${u.quantity}`
  ).join(' ');
  
  const ids = updates.map(u => u.id);
  
  return db.execute(sql`
    UPDATE ${products}
    SET quantity = CASE
      ${sql.raw(cases)}
    END
    WHERE id IN (${sql.join(ids, sql`, `)})
  `);
}

/*
 * MIGRATION FILE TO ADD ALL INDEXES
 * Create a new migration file with this SQL
 */

export const createOptimizationIndexes = sql`
-- Products indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_name ON products(product_name);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_active ON products(is_active);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_quantity_active ON products(quantity, is_active);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_product_id ON products(product_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_created_at ON products(created_at);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_search ON products 
  USING gin(to_tsvector('english', product_name || ' ' || COALESCE(description, '')));

-- Invoices indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_invoices_created_at ON invoices(created_at);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_invoices_customer_phone ON invoices(customer_phone);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_invoices_customer_email ON invoices(customer_email);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_invoices_status_date ON invoices(status, created_at);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_invoices_created_by ON invoices(created_by);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_invoices_processed_by ON invoices(processed_by);

-- Invoice items indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_invoice_items_invoice_id ON invoice_items(invoice_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_invoice_items_product_id ON invoice_items(product_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_invoice_items_product_created ON invoice_items(product_id, created_at);

-- Activity logs indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_activity_logs_module ON activity_logs(module);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_activity_logs_created_at ON activity_logs(created_at);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_activity_logs_user_date ON activity_logs(user_id, created_at);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_activity_logs_action ON activity_logs(action);

-- Users indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_active ON users(is_active);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_last_login ON users(last_login_at);
`;

/*
 * PERFORMANCE MONITORING
 * Add these queries to monitor database performance
 */

// Check slow queries
export async function getSlowQueries() {
  return db.execute(sql`
    SELECT
      query,
      calls,
      total_time,
      mean_time,
      max_time
    FROM pg_stat_statements
    WHERE mean_time > 100 -- queries taking more than 100ms on average
    ORDER BY mean_time DESC
    LIMIT 20
  `);
}

// Check missing indexes
export async function getMissingIndexes() {
  return db.execute(sql`
    SELECT
      schemaname,
      tablename,
      attname,
      n_distinct,
      correlation
    FROM pg_stats
    WHERE schemaname = 'public'
    AND n_distinct > 100
    AND correlation < 0.1
    ORDER BY n_distinct DESC
  `);
}

// Check table sizes
export async function getTableSizes() {
  return db.execute(sql`
    SELECT
      schemaname,
      tablename,
      pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size,
      pg_total_relation_size(schemaname||'.'||tablename) AS size_bytes
    FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
  `);
}
