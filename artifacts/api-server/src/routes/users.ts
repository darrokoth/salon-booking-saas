import { Router } from "express";
import { db } from "@workspace/db";
import {
  userProfilesTable,
  businessesTable,
} from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/authMiddleware";

const router = Router();

router.get("/users/me", requireAuth, async (req, res) => {
  try {
    const replitUserId = req.user!.id;

    const profiles = await db
      .select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.replitUserId, replitUserId));

    if (profiles.length === 0) {
      // Auto-create profile on first access
      const newProfile = await db
        .insert(userProfilesTable)
        .values({ replitUserId })
        .returning();

      return res.json({
        ...newProfile[0],
        firstName: req.user!.firstName,
        lastName: req.user!.lastName,
        email: req.user!.email,
        profileImageUrl: req.user!.profileImageUrl,
        businessId: null,
      });
    }

    const profile = profiles[0];

    let businessId: number | null = null;
    if (profile.role === "business_owner") {
      const biz = await db
        .select({ id: businessesTable.id })
        .from(businessesTable)
        .where(eq(businessesTable.ownerId, profile.id));
      businessId = biz.length > 0 ? biz[0].id : null;
    }

    return res.json({
      ...profile,
      firstName: req.user!.firstName,
      lastName: req.user!.lastName,
      email: req.user!.email,
      profileImageUrl: req.user!.profileImageUrl,
      businessId,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get user profile");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/users/me", requireAuth, async (req, res) => {
  try {
    const replitUserId = req.user!.id;
    const { firstName, lastName, email } = req.body;

    // Update the replit users table (firstName/lastName come from Replit, but we can store locally)
    const profiles = await db
      .select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.replitUserId, replitUserId));

    if (profiles.length === 0) {
      return res.status(404).json({ error: "Profile not found" });
    }

    return res.json({
      ...profiles[0],
      firstName: firstName ?? req.user!.firstName,
      lastName: lastName ?? req.user!.lastName,
      email: email ?? req.user!.email,
      profileImageUrl: req.user!.profileImageUrl,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to update user profile");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/users/me/role", requireAuth, async (req, res) => {
  try {
    const replitUserId = req.user!.id;
    const { role, businessId } = req.body;

    if (!["business_owner", "client"].includes(role)) {
      return res.status(400).json({ error: "Invalid role" });
    }

    // Upsert profile
    const existing = await db
      .select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.replitUserId, replitUserId));

    let profile;
    if (existing.length === 0) {
      const inserted = await db
        .insert(userProfilesTable)
        .values({ replitUserId, role })
        .returning();
      profile = inserted[0];
    } else {
      const updated = await db
        .update(userProfilesTable)
        .set({ role })
        .where(eq(userProfilesTable.replitUserId, replitUserId))
        .returning();
      profile = updated[0];
    }

    let bizId: number | null = null;
    if (role === "business_owner") {
      const biz = await db
        .select({ id: businessesTable.id })
        .from(businessesTable)
        .where(eq(businessesTable.ownerId, profile.id));
      bizId = biz.length > 0 ? biz[0].id : null;
    }

    return res.json({
      ...profile,
      firstName: req.user!.firstName,
      lastName: req.user!.lastName,
      email: req.user!.email,
      profileImageUrl: req.user!.profileImageUrl,
      businessId: bizId,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to set user role");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
