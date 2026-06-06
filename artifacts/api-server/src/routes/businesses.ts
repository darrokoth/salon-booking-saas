import { Router } from "express";
import { db } from "@workspace/db";
import {
  businessesTable,
  userProfilesTable,
  servicesTable,
  productsTable,
  reviewsTable,
  appointmentsTable,
  usersTable,
} from "@workspace/db";
import { eq, avg, count } from "drizzle-orm";
import { requireAuth } from "../middlewares/authMiddleware";

const router = Router();

function getSubscriptionStatus(biz: {
  subscriptionStatus: string;
  trialEndsAt: Date | null;
  activeUntil: Date | null;
}) {
  const now = new Date();
  if (biz.subscriptionStatus === "revoked") return "revoked";
  if (biz.subscriptionStatus === "active" && biz.activeUntil) {
    return biz.activeUntil > now ? "active" : "expired";
  }
  if (biz.subscriptionStatus === "trial" && biz.trialEndsAt) {
    return biz.trialEndsAt > now ? "trial" : "expired";
  }
  return biz.subscriptionStatus;
}

async function enrichBusiness(biz: typeof businessesTable.$inferSelect) {
  const reviewAgg = await db
    .select({
      avg: avg(reviewsTable.rating),
      cnt: count(reviewsTable.id),
    })
    .from(reviewsTable)
    .where(eq(reviewsTable.businessId, biz.id));

  return {
    ...biz,
    subscriptionStatus: getSubscriptionStatus(biz),
    averageRating: reviewAgg[0]?.avg ? Number(reviewAgg[0].avg) : null,
    totalReviews: Number(reviewAgg[0]?.cnt ?? 0),
  };
}

// List all businesses
router.get("/businesses", async (req, res) => {
  try {
    const { category } = req.query as { category?: string };
    const businesses = await db.select().from(businessesTable);

    const filtered = category
      ? businesses.filter(
          (b) => b.category.toLowerCase() === category.toLowerCase(),
        )
      : businesses;

    const enriched = await Promise.all(filtered.map(enrichBusiness));
    return res.json(enriched);
  } catch (err) {
    req.log.error({ err }, "Failed to list businesses");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Get my business (owner)
router.get("/businesses/me", requireAuth, async (req, res) => {
  try {
    const replitUserId = req.user!.id as string;
    const profiles = await db
      .select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.replitUserId, replitUserId));

    if (profiles.length === 0) {
      return res.status(404).json({ error: "Profile not found" });
    }

    const bizRows = await db
      .select()
      .from(businessesTable)
      .where(eq(businessesTable.ownerId, profiles[0].id));

    if (bizRows.length === 0) {
      return res.status(404).json({ error: "No business found" });
    }

    return res.json(await enrichBusiness(bizRows[0]));
  } catch (err) {
    req.log.error({ err }, "Failed to get my business");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Create my business
router.post("/businesses/me", requireAuth, async (req, res) => {
  try {
    const replitUserId = req.user!.id as string;
    const profiles = await db
      .select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.replitUserId, replitUserId));

    if (profiles.length === 0) {
      return res.status(404).json({ error: "Profile not found" });
    }

    const profile = profiles[0];
    const { name, category, description, phone, address, openTime, closeTime, imageUrl } =
      req.body;

    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + 7);

    const created = await db
      .insert(businessesTable)
      .values({
        ownerId: profile.id,
        name,
        category,
        description,
        phone,
        address,
        openTime: openTime ?? "09:00",
        closeTime: closeTime ?? "17:00",
        imageUrl,
        subscriptionStatus: "trial",
        trialEndsAt,
      })
      .returning();

    await db
      .update(userProfilesTable)
      .set({ role: "business_owner" })
      .where(eq(userProfilesTable.replitUserId, replitUserId));

    return res.status(201).json(await enrichBusiness(created[0]));
  } catch (err) {
    req.log.error({ err }, "Failed to create business");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Update my business
router.patch("/businesses/me", requireAuth, async (req, res) => {
  try {
    const replitUserId = req.user!.id as string;
    const profiles = await db
      .select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.replitUserId, replitUserId));

    if (profiles.length === 0) {
      return res.status(404).json({ error: "Profile not found" });
    }

    const { name, category, description, phone, address, openTime, closeTime, imageUrl } =
      req.body;

    const updates: Record<string, unknown> = {};
    if (name !== undefined) updates.name = name;
    if (category !== undefined) updates.category = category;
    if (description !== undefined) updates.description = description;
    if (phone !== undefined) updates.phone = phone;
    if (address !== undefined) updates.address = address;
    if (openTime !== undefined) updates.openTime = openTime;
    if (closeTime !== undefined) updates.closeTime = closeTime;
    if (imageUrl !== undefined) updates.imageUrl = imageUrl;

    const updated = await db
      .update(businessesTable)
      .set(updates)
      .where(eq(businessesTable.ownerId, profiles[0].id))
      .returning();

    if (updated.length === 0) {
      return res.status(404).json({ error: "Business not found" });
    }

    return res.json(await enrichBusiness(updated[0]));
  } catch (err) {
    req.log.error({ err }, "Failed to update business");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Get share link
router.get("/businesses/me/share-link", requireAuth, async (req, res) => {
  try {
    const replitUserId = req.user!.id as string;
    const profiles = await db
      .select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.replitUserId, replitUserId));

    if (profiles.length === 0) {
      return res.status(404).json({ error: "Profile not found" });
    }

    const bizRows = await db
      .select()
      .from(businessesTable)
      .where(eq(businessesTable.ownerId, profiles[0].id));

    if (bizRows.length === 0) {
      return res.status(404).json({ error: "No business found" });
    }

    const domains = (process.env.REPLIT_DOMAINS ?? "").split(",");
    const domain = domains[0] ?? "localhost";
    const url = `https://${domain}/book/${bizRows[0].id}`;

    return res.json({ url });
  } catch (err) {
    req.log.error({ err }, "Failed to get share link");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Get business by ID (public)
router.get("/businesses/:businessId", async (req, res) => {
  try {
    const businessId = parseInt(req.params.businessId as string, 10);
    const bizRows = await db
      .select()
      .from(businessesTable)
      .where(eq(businessesTable.id, businessId));

    if (bizRows.length === 0) {
      return res.status(404).json({ error: "Business not found" });
    }

    return res.json(await enrichBusiness(bizRows[0]));
  } catch (err) {
    req.log.error({ err }, "Failed to get business");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// List services for a business
router.get("/businesses/:businessId/services", async (req, res) => {
  try {
    const businessId = parseInt(req.params.businessId as string, 10);
    const services = await db
      .select()
      .from(servicesTable)
      .where(eq(servicesTable.businessId, businessId));
    return res.json(services.map((s) => ({ ...s, price: Number(s.price) })));
  } catch (err) {
    req.log.error({ err }, "Failed to list services");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// List products for a business
router.get("/businesses/:businessId/products", async (req, res) => {
  try {
    const businessId = parseInt(req.params.businessId as string, 10);
    const products = await db
      .select()
      .from(productsTable)
      .where(eq(productsTable.businessId, businessId));
    return res.json(products.map((p) => ({ ...p, price: Number(p.price) })));
  } catch (err) {
    req.log.error({ err }, "Failed to list products");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// List reviews for a business
router.get("/businesses/:businessId/reviews", async (req, res) => {
  try {
    const businessId = parseInt(req.params.businessId as string, 10);
    const reviews = await db
      .select()
      .from(reviewsTable)
      .where(eq(reviewsTable.businessId, businessId));

    return res.json(
      reviews.map((r) => ({
        ...r,
        clientName: null,
        clientImageUrl: null,
      })),
    );
  } catch (err) {
    req.log.error({ err }, "Failed to list reviews");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Post a review
router.post("/businesses/:businessId/reviews", requireAuth, async (req, res) => {
  try {
    const businessId = parseInt(req.params.businessId as string, 10);
    const replitUserId = req.user!.id as string;
    const profiles = await db
      .select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.replitUserId, replitUserId));

    if (profiles.length === 0) {
      return res.status(401).json({ error: "Profile not found" });
    }

    const { rating, comment, appointmentId } = req.body;

    const created = await db
      .insert(reviewsTable)
      .values({
        businessId,
        clientId: profiles[0].id,
        rating,
        comment,
        appointmentId,
      })
      .returning();

    return res.status(201).json({
      ...created[0],
      clientName:
        `${req.user!.firstName ?? ""} ${req.user!.lastName ?? ""}`.trim() || null,
      clientImageUrl: req.user!.profileImageUrl,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create review");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// List appointments for a business (owner view)
router.get("/businesses/:businessId/appointments", requireAuth, async (req, res) => {
  try {
    const businessId = parseInt(req.params.businessId as string, 10);

    const rows = await db
      .select({
        id: appointmentsTable.id,
        businessId: appointmentsTable.businessId,
        clientId: appointmentsTable.clientId,
        serviceId: appointmentsTable.serviceId,
        date: appointmentsTable.date,
        startTime: appointmentsTable.startTime,
        endTime: appointmentsTable.endTime,
        status: appointmentsTable.status,
        notes: appointmentsTable.notes,
        createdAt: appointmentsTable.createdAt,
        serviceName: servicesTable.name,
        servicePrice: servicesTable.price,
        clientReplitId: userProfilesTable.replitUserId,
      })
      .from(appointmentsTable)
      .leftJoin(servicesTable, eq(appointmentsTable.serviceId, servicesTable.id))
      .leftJoin(userProfilesTable, eq(appointmentsTable.clientId, userProfilesTable.id))
      .where(eq(appointmentsTable.businessId, businessId));

    const replitUserIds = [
      ...new Set(rows.map((r) => r.clientReplitId).filter((id): id is string => id != null)),
    ];

    const users =
      replitUserIds.length > 0
        ? await db.select().from(usersTable)
        : [];

    const userMap = new Map(users.map((u) => [u.id, u]));

    return res.json(
      rows.map((r) => {
        const user = r.clientReplitId ? userMap.get(r.clientReplitId) : null;
        return {
          ...r,
          servicePrice: r.servicePrice ? Number(r.servicePrice) : null,
          clientName: user
            ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || null
            : null,
          businessName: null,
        };
      }),
    );
  } catch (err) {
    req.log.error({ err }, "Failed to list business appointments");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
