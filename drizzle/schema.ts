import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal, boolean } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * eSIM packages/plans available for purchase
 */
export const esimPackages = mysqlTable("esim_packages", {
  id: int("id").autoincrement().primaryKey(),
  packageCode: varchar("packageCode", { length: 128 }).notNull().unique(),
  slug: varchar("slug", { length: 128 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  country: varchar("country", { length: 100 }).notNull(),
  countryCode: varchar("countryCode", { length: 2 }).notNull(),
  region: varchar("region", { length: 100 }),
  dataAmount: int("dataAmount").notNull(), // in MB
  validityDays: int("validityDays").notNull(),
  price: int("price").notNull(), // in cents (USD)
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  speed: varchar("speed", { length: 50 }),
  network: text("network"),
  supportTopUp: boolean("supportTopUp").default(false),
  featured: boolean("featured").default(false),
  active: boolean("active").default(true),
  imageUrl: text("imageUrl"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type EsimPackage = typeof esimPackages.$inferSelect;
export type InsertEsimPackage = typeof esimPackages.$inferInsert;

/**
 * Customer orders
 */
export const orders = mysqlTable("orders", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  orderNumber: varchar("orderNumber", { length: 64 }).notNull().unique(),
  totalAmount: int("totalAmount").notNull(), // in cents
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  status: mysqlEnum("status", ["pending", "paid", "processing", "completed", "failed", "refunded"]).default("pending").notNull(),
  paymentMethod: varchar("paymentMethod", { length: 50 }),
  paymentId: varchar("paymentId", { length: 255 }),
  paymentStatus: varchar("paymentStatus", { length: 50 }),
  customerEmail: varchar("customerEmail", { length: 320 }),
  customerName: varchar("customerName", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  paidAt: timestamp("paidAt"),
});

export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;

/**
 * Order items (eSIM packages in each order)
 */
export const orderItems = mysqlTable("order_items", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  packageId: int("packageId").notNull(),
  packageCode: varchar("packageCode", { length: 128 }).notNull(),
  packageName: varchar("packageName", { length: 255 }).notNull(),
  quantity: int("quantity").default(1).notNull(),
  unitPrice: int("unitPrice").notNull(), // in cents
  totalPrice: int("totalPrice").notNull(), // in cents
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = typeof orderItems.$inferInsert;

/**
 * Purchased eSIM profiles delivered to customers
 */
export const esimProfiles = mysqlTable("esim_profiles", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  orderItemId: int("orderItemId").notNull(),
  userId: int("userId").notNull(),
  iccid: varchar("iccid", { length: 64 }).notNull().unique(),
  packageCode: varchar("packageCode", { length: 128 }).notNull(),
  qrCode: text("qrCode"),
  activationCode: text("activationCode"),
  status: mysqlEnum("status", ["active", "inactive", "expired", "cancelled", "suspended"]).default("inactive").notNull(),
  dataRemaining: int("dataRemaining"), // in MB
  expiryDate: timestamp("expiryDate"),
  activatedAt: timestamp("activatedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type EsimProfile = typeof esimProfiles.$inferSelect;
export type InsertEsimProfile = typeof esimProfiles.$inferInsert;

/**
 * Shopping cart items
 */
export const cartItems = mysqlTable("cart_items", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  packageId: int("packageId").notNull(),
  quantity: int("quantity").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CartItem = typeof cartItems.$inferSelect;
export type InsertCartItem = typeof cartItems.$inferInsert;

/**
 * API configuration and credentials
 */
export const apiConfig = mysqlTable("api_config", {
  id: int("id").autoincrement().primaryKey(),
  provider: varchar("provider", { length: 50 }).notNull().unique(),
  accessCode: text("accessCode"),
  apiKey: text("apiKey"),
  apiSecret: text("apiSecret"),
  webhookSecret: text("webhookSecret"),
  isActive: boolean("isActive").default(false),
  balance: int("balance").default(0), // in cents
  lastBalanceCheck: timestamp("lastBalanceCheck"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ApiConfig = typeof apiConfig.$inferSelect;
export type InsertApiConfig = typeof apiConfig.$inferInsert;

