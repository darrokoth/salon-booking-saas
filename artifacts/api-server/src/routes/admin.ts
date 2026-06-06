import { Router, type Request, type Response, type NextFunction } from "express";
import { db } from "@workspace/db";
import {
  businessesTable,
  userProfilesTable,
  appointmentsTable,
  revenueRecordsTable,
  usersTable,
} from "@workspace/db";
import { eq, count, sum } from "drizzle-orm";
import { requireAuth } from "../middlewares/authMiddleware";

const router = Router();

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  const replitUserId = req.user.id as string;
  const profiles = await db
    .select()
    .from(userProfilesTable)
    .where(eq(userProfilesTable.replitUserId, replitUserId));

  if (profiles.length === 0 || profiles[0].role !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  return next();
}

router.get("/admin/businesses", requireAuth, requireAdmin, async (req, res) => {
  try {
    const businesses = await db.select().from(businessesTable);

    const enriched = await Promise.all(
      businesses.map(async (biz) => {
        const ownerProfile = await db
          .select()
          .from(userProfilesTable)
          .where(eq(userProfilesTable.id, biz.ownerId));

        let ownerName: string | null = null;
        let ownerEmail: string | null = null;

        if (ownerProfile.length > 0) {
          const user = await db
            .select()
            .from(usersTable)
            .where(eq(usersTable.id, ownerProfile[0].replitUserId));

          if (user.length > 0) {
            ownerName =
              `${user[0].firstName ?? ""} ${user[0].lastName ?? ""}`.trim() || null;
            ownerEmail = user[0].email;
          }
        }

        const apptCount = await db
          .select({ cnt: count(appointmentsTable.id) })
          .from(appointmentsTable)
          .where(eq(appointmentsTable.businessId, biz.id));

        const revenue = await db
          .select({ total: sum(revenueRecordsTable.amount) })
          .from(revenueRecordsTable)
          .where(eq(revenueRecordsTable.businessId, biz.id));

        return {
          ...biz,
          ownerName,
          ownerEmail,
          appointmentCount: Number(apptCount[0]?.cnt ?? 0),
          totalRevenue: Number(revenue[0]?.total ?? 0),
        };
      }),
    );

    return res.json(enriched);
  } catch (err) {
    req.log.error({ err }, "Failed to list admin businesses");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch(
  "/admin/businesses/:businessId/subscription",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const businessId = parseInt(req.params.businessId as string, 10);
      const { status } = req.body;

      const updated = await db
        .update(businessesTable)
        .set({ subscriptionStatus: status })
        .where(eq(businessesTable.id, businessId))
        .returning();

      if (updated.length === 0) {
        return res.status(404).json({ error: "Business not found" });
      }

      return res.json({
        ...updated[0],
        ownerName: null,
        ownerEmail: null,
        appointmentCount: 0,
        totalRevenue: 0,
      });
    } catch (err) {
      req.log.error({ err }, "Failed to toggle subscription");
      return res.status(500).json({ error: "Internal server error" });
    }
  },
);

router.delete(
  "/admin/businesses/:businessId",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const businessId = parseInt(req.params.businessId as string, 10);
      await db.delete(businessesTable).where(eq(businessesTable.id, businessId));
      return res.json({ success: true });
    } catch (err) {
      req.log.error({ err }, "Failed to delete business");
      return res.status(500).json({ error: "Internal server error" });
    }
  },
);

router.get("/admin/stats", requireAuth, requireAdmin, async (req, res) => {
  try {
    const businesses = await db.select().from(businessesTable);
    const totalBusinesses = businesses.length;
    const activeSubscriptions = businesses.filter(
      (b) => b.subscriptionStatus === "active",
    ).length;
    const trialBusinesses = businesses.filter(
      (b) => b.subscriptionStatus === "trial",
    ).length;
    const expiredSubscriptions = businesses.filter(
      (b) => b.subscriptionStatus === "expired" || b.subscriptionStatus === "revoked",
    ).length;

    const clientProfiles = await db
      .select({ cnt: count(userProfilesTable.id) })
      .from(userProfilesTable)
      .where(eq(userProfilesTable.role, "client"));

    const totalAppointments = await db
      .select({ cnt: count(appointmentsTable.id) })
      .from(appointmentsTable);

    const platformRevenue = await db
      .select({ total: sum(revenueRecordsTable.amount) })
      .from(revenueRecordsTable);

    return res.json({
      totalBusinesses,
      activeSubscriptions,
      trialBusinesses,
      expiredSubscriptions,
      totalClients: Number(clientProfiles[0]?.cnt ?? 0),
      totalAppointments: Number(totalAppointments[0]?.cnt ?? 0),
      platformRevenue: Number(platformRevenue[0]?.total ?? 0),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get admin stats");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
