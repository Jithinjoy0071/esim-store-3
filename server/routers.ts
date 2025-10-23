import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import * as db from "./db";
import * as esimApi from "./esimAccessApi";

// Generate unique order number
function generateOrderNumber(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 7);
  return `ORD-${timestamp}-${random}`.toUpperCase();
}

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // ============ PACKAGE ROUTES ============
  packages: router({
    list: publicProcedure.query(async () => {
      return db.getAllPackages();
    }),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getPackageById(input.id);
      }),

    getByCountry: publicProcedure
      .input(z.object({ country: z.string() }))
      .query(async ({ input }) => {
        return db.getPackagesByCountry(input.country);
      }),

    // Admin: Sync packages from eSIM Access API
    syncFromApi: protectedProcedure.mutation(async ({ ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new Error("Unauthorized");
      }

      try {
        const apiPackages = await esimApi.queryPackages();
        
        for (const pkg of apiPackages) {
          await db.createPackage({
            packageCode: pkg.packageCode,
            slug: pkg.slug,
            name: pkg.name,
            description: `${pkg.dataAmount}MB data valid for ${pkg.validityDays} days`,
            country: pkg.country,
            countryCode: pkg.countryCode,
            region: pkg.region,
            dataAmount: pkg.dataAmount,
            validityDays: pkg.validityDays,
            price: Math.round(pkg.price * 100), // Convert to cents
            currency: "USD",
            speed: pkg.speed,
            network: pkg.network,
            supportTopUp: pkg.supportTopUpType || false,
            imageUrl: pkg.imageUrl,
            active: true,
          });
        }

        return { success: true, count: apiPackages.length };
      } catch (error: any) {
        throw new Error(`Failed to sync packages: ${error.message}`);
      }
    }),
  }),

  // ============ CART ROUTES ============
  cart: router({
    get: protectedProcedure.query(async ({ ctx }) => {
      return db.getCartItems(ctx.user.id);
    }),

    add: protectedProcedure
      .input(z.object({
        packageId: z.number(),
        quantity: z.number().min(1).default(1),
      }))
      .mutation(async ({ ctx, input }) => {
        await db.addToCart(ctx.user.id, input.packageId, input.quantity);
        return { success: true };
      }),

    remove: protectedProcedure
      .input(z.object({ cartItemId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await db.removeFromCart(ctx.user.id, input.cartItemId);
        return { success: true };
      }),

    clear: protectedProcedure.mutation(async ({ ctx }) => {
      await db.clearCart(ctx.user.id);
      return { success: true };
    }),
  }),

  // ============ ORDER ROUTES ============
  orders: router({
    create: protectedProcedure
      .input(z.object({
        items: z.array(z.object({
          packageId: z.number(),
          quantity: z.number(),
        })),
      }))
      .mutation(async ({ ctx, input }) => {
        // Calculate total
        let totalAmount = 0;
        const orderItemsData = [];

        for (const item of input.items) {
          const pkg = await db.getPackageById(item.packageId);
          if (!pkg) throw new Error(`Package ${item.packageId} not found`);

          const itemTotal = pkg.price * item.quantity;
          totalAmount += itemTotal;

          orderItemsData.push({
            packageId: pkg.id,
            packageCode: pkg.packageCode,
            packageName: pkg.name,
            quantity: item.quantity,
            unitPrice: pkg.price,
            totalPrice: itemTotal,
          });
        }

        // Create order
        const orderNumber = generateOrderNumber();
        const orderId = await db.createOrder({
          userId: ctx.user.id,
          orderNumber,
          totalAmount,
          currency: "USD",
          status: "pending",
          customerEmail: ctx.user.email || "",
          customerName: ctx.user.name || "",
        });

        if (!orderId) throw new Error("Failed to create order");

        // Create order items
        for (const itemData of orderItemsData) {
          await db.createOrderItem({
            orderId,
            ...itemData,
          });
        }

        // Clear cart
        await db.clearCart(ctx.user.id);

        return {
          orderId,
          orderNumber,
          totalAmount,
        };
      }),

    getById: protectedProcedure
      .input(z.object({ orderId: z.number() }))
      .query(async ({ ctx, input }) => {
        const order = await db.getOrderById(input.orderId);
        if (!order || order.userId !== ctx.user.id) {
          throw new Error("Order not found");
        }

        const items = await db.getOrderItems(input.orderId);
        return { order, items };
      }),

    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserOrders(ctx.user.id);
    }),

    // Process payment completion
    completePayment: protectedProcedure
      .input(z.object({
        orderId: z.number(),
        paymentId: z.string(),
        paymentMethod: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        const order = await db.getOrderById(input.orderId);
        if (!order || order.userId !== ctx.user.id) {
          throw new Error("Order not found");
        }

        // Update order status
        await db.updateOrderStatus(input.orderId, "paid", input.paymentId);

        // Get order items
        const items = await db.getOrderItems(input.orderId);

        // Order eSIM profiles from API
        for (const item of items) {
          try {
            const profiles = await esimApi.orderProfiles(item.packageCode, item.quantity);

            // Save profiles to database
            for (const profile of profiles) {
              await db.createEsimProfile({
                orderId: input.orderId,
                orderItemId: item.id,
                userId: ctx.user.id,
                iccid: profile.iccid,
                packageCode: profile.packageCode,
                qrCode: profile.qrCode,
                activationCode: profile.activationCode,
                status: "inactive",
              });
            }
          } catch (error: any) {
            console.error(`Failed to order profiles for item ${item.id}:`, error);
            // Mark order as failed
            await db.updateOrderStatus(input.orderId, "failed");
            throw new Error(`Failed to provision eSIM: ${error.message}`);
          }
        }

        // Mark order as completed
        await db.updateOrderStatus(input.orderId, "completed");

        return { success: true };
      }),
  }),

  // ============ ESIM PROFILE ROUTES ============
  esims: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserEsimProfiles(ctx.user.id);
    }),

    getByIccid: protectedProcedure
      .input(z.object({ iccid: z.string() }))
      .query(async ({ ctx, input }) => {
        const profile = await db.getEsimProfileByIccid(input.iccid);
        if (!profile || profile.userId !== ctx.user.id) {
          throw new Error("eSIM not found");
        }
        return profile;
      }),

    refreshStatus: protectedProcedure
      .input(z.object({ iccid: z.string() }))
      .mutation(async ({ ctx, input }) => {
        const profile = await db.getEsimProfileByIccid(input.iccid);
        if (!profile || profile.userId !== ctx.user.id) {
          throw new Error("eSIM not found");
        }

        try {
          const apiData = await esimApi.queryProfile(input.iccid);
          await db.updateEsimProfileStatus(
            input.iccid,
            apiData.status,
            apiData.dataRemaining
          );
          return { success: true, data: apiData };
        } catch (error: any) {
          throw new Error(`Failed to refresh status: ${error.message}`);
        }
      }),
  }),

  // ============ ADMIN ROUTES ============
  admin: router({
    // API Configuration
    getApiConfig: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new Error("Unauthorized");
      const config = await db.getApiConfig("esim_access");
      return config ? { ...config, accessCode: "***" } : null; // Hide sensitive data
    }),

    updateApiConfig: protectedProcedure
      .input(z.object({
        accessCode: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        if (ctx.user.role !== "admin") throw new Error("Unauthorized");

        await db.upsertApiConfig({
          provider: "esim_access",
          accessCode: input.accessCode,
          isActive: true,
        });

        return { success: true };
      }),

    // Check balance
    checkBalance: protectedProcedure.mutation(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new Error("Unauthorized");

      try {
        const balance = await esimApi.queryBalance();
        await db.updateApiBalance("esim_access", Math.round(balance.balance * 100));
        return balance;
      } catch (error: any) {
        throw new Error(`Failed to check balance: ${error.message}`);
      }
    }),

    // Get all orders (admin)
    getAllOrders: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new Error("Unauthorized");
      const dbInstance = await db.getDb();
      if (!dbInstance) return [];
      
      const { orders } = await import("../drizzle/schema");
      const { desc } = await import("drizzle-orm");
      return dbInstance.select().from(orders).orderBy(desc(orders.createdAt));
    }),
  }),
});

export type AppRouter = typeof appRouter;

