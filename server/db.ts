import { eq, desc, and, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, users, 
  esimPackages, InsertEsimPackage, EsimPackage,
  orders, InsertOrder, Order,
  orderItems, InsertOrderItem, OrderItem,
  esimProfiles, InsertEsimProfile, EsimProfile,
  cartItems, InsertCartItem, CartItem,
  apiConfig, InsertApiConfig, ApiConfig
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============ USER FUNCTIONS ============

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUser(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============ ESIM PACKAGE FUNCTIONS ============

export async function getAllPackages() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(esimPackages).where(eq(esimPackages.active, true)).orderBy(desc(esimPackages.featured));
}

export async function getPackageById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(esimPackages).where(eq(esimPackages.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getPackageByCode(packageCode: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(esimPackages).where(eq(esimPackages.packageCode, packageCode)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getPackagesByCountry(country: string) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(esimPackages).where(
    and(eq(esimPackages.country, country), eq(esimPackages.active, true))
  );
}

export async function createPackage(pkg: InsertEsimPackage) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(esimPackages).values(pkg);
  return result;
}

// ============ CART FUNCTIONS ============

export async function getCartItems(userId: number) {
  const db = await getDb();
  if (!db) return [];
  
  const items = await db
    .select({
      id: cartItems.id,
      quantity: cartItems.quantity,
      createdAt: cartItems.createdAt,
      package: esimPackages,
    })
    .from(cartItems)
    .leftJoin(esimPackages, eq(cartItems.packageId, esimPackages.id))
    .where(eq(cartItems.userId, userId));
  
  return items;
}

export async function addToCart(userId: number, packageId: number, quantity: number = 1) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Check if item already exists
  const existing = await db
    .select()
    .from(cartItems)
    .where(and(eq(cartItems.userId, userId), eq(cartItems.packageId, packageId)))
    .limit(1);
  
  if (existing.length > 0) {
    // Update quantity
    await db
      .update(cartItems)
      .set({ quantity: existing[0].quantity + quantity })
      .where(eq(cartItems.id, existing[0].id));
  } else {
    // Insert new item
    await db.insert(cartItems).values({ userId, packageId, quantity });
  }
}

export async function removeFromCart(userId: number, cartItemId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(cartItems).where(
    and(eq(cartItems.id, cartItemId), eq(cartItems.userId, userId))
  );
}

export async function clearCart(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(cartItems).where(eq(cartItems.userId, userId));
}

// ============ ORDER FUNCTIONS ============

export async function createOrder(order: InsertOrder) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(orders).values(order);
  const result = await db.select().from(orders).where(eq(orders.orderNumber, order.orderNumber)).limit(1);
  return result[0]?.id;
}

export async function getOrderById(orderId: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getOrderByNumber(orderNumber: string) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserOrders(userId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
}

export async function updateOrderStatus(orderId: number, status: string, paymentId?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const updateData: any = { status };
  if (paymentId) updateData.paymentId = paymentId;
  if (status === 'paid') updateData.paidAt = new Date();
  
  await db.update(orders).set(updateData).where(eq(orders.id, orderId));
}

// ============ ORDER ITEM FUNCTIONS ============

export async function createOrderItem(item: InsertOrderItem) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(orderItems).values(item);
}

export async function getOrderItems(orderId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
}

// ============ ESIM PROFILE FUNCTIONS ============

export async function createEsimProfile(profile: InsertEsimProfile) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(esimProfiles).values(profile);
}

export async function getUserEsimProfiles(userId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(esimProfiles).where(eq(esimProfiles.userId, userId)).orderBy(desc(esimProfiles.createdAt));
}

export async function getEsimProfileByIccid(iccid: string) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(esimProfiles).where(eq(esimProfiles.iccid, iccid)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateEsimProfileStatus(iccid: string, status: string, dataRemaining?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const updateData: any = { status };
  if (dataRemaining !== undefined) updateData.dataRemaining = dataRemaining;
  
  await db.update(esimProfiles).set(updateData).where(eq(esimProfiles.iccid, iccid));
}

// ============ API CONFIG FUNCTIONS ============

export async function getApiConfig(provider: string) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(apiConfig).where(eq(apiConfig.provider, provider)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function upsertApiConfig(config: InsertApiConfig) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(apiConfig).values(config).onDuplicateKeyUpdate({
    set: {
      accessCode: config.accessCode,
      apiKey: config.apiKey,
      apiSecret: config.apiSecret,
      webhookSecret: config.webhookSecret,
      isActive: config.isActive,
      updatedAt: new Date(),
    },
  });
}

export async function updateApiBalance(provider: string, balance: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(apiConfig).set({
    balance,
    lastBalanceCheck: new Date(),
  }).where(eq(apiConfig.provider, provider));
}

