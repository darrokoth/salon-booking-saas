import { Router } from "express";
import { db } from "@workspace/db";
import { businessesTable, userProfilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/authMiddleware";

const router = Router();

router.get("/subscription", requireAuth, async (req, res) => {
  try {
    const replitUserId = req.user!.id;
    const profiles = await db
      .select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.replitUserId, replitUserId));

    if (profiles.length === 0) {
      return res.status(404).json({ error: "Profile not found" });
    }

    const biz = await db
      .select()
      .from(businessesTable)
      .where(eq(businessesTable.ownerId, profiles[0].id));

    if (biz.length === 0) {
      return res.status(404).json({ error: "No business found" });
    }

    const business = biz[0];
    const now = new Date();

    let status = business.subscriptionStatus;
    let daysRemaining: number | null = null;

    if (status === "trial" && business.trialEndsAt) {
      if (business.trialEndsAt < now) {
        status = "expired";
      } else {
        daysRemaining = Math.ceil(
          (business.trialEndsAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
        );
      }
    } else if (status === "active" && business.activeUntil) {
      if (business.activeUntil < now) {
        status = "expired";
      } else {
        daysRemaining = Math.ceil(
          (business.activeUntil.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
        );
      }
    }

    return res.json({
      status,
      trialEndsAt: business.trialEndsAt?.toISOString() ?? null,
      activeUntil: business.activeUntil?.toISOString() ?? null,
      daysRemaining,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get subscription");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/subscription/activate", requireAuth, async (req, res) => {
  try {
    const replitUserId = req.user!.id;
    const profiles = await db
      .select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.replitUserId, replitUserId));

    if (profiles.length === 0) {
      return res.status(404).json({ error: "Profile not found" });
    }

    // Set subscription active for 30 days
    const activeUntil = new Date();
    activeUntil.setDate(activeUntil.getDate() + 30);

    const updated = await db
      .update(businessesTable)
      .set({ subscriptionStatus: "active", activeUntil })
      .where(eq(businessesTable.ownerId, profiles[0].id))
      .returning();

    if (updated.length === 0) {
      return res.status(404).json({ error: "No business found" });
    }

    const business = updated[0];
    const daysRemaining = Math.ceil(
      (activeUntil.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24),
    );

    return res.json({
      status: "active",
      trialEndsAt: business.trialEndsAt?.toISOString() ?? null,
      activeUntil: business.activeUntil?.toISOString() ?? null,
      daysRemaining,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to activate subscription");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
