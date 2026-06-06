import { Router } from "express";
import { db } from "@workspace/db";
import { servicesTable, businessesTable, userProfilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/authMiddleware";

const router = Router();

router.post("/services", requireAuth, async (req, res) => {
  try {
    const replitUserId = req.user!.id as string;
    const profiles = await db
      .select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.replitUserId, replitUserId));

    if (profiles.length === 0) {
      return res.status(401).json({ error: "Profile not found" });
    }

    const biz = await db
      .select()
      .from(businessesTable)
      .where(eq(businessesTable.ownerId, profiles[0].id));

    if (biz.length === 0) {
      return res.status(404).json({ error: "No business found" });
    }

    const { name, description, price, durationMinutes } = req.body;
    const created = await db
      .insert(servicesTable)
      .values({
        businessId: biz[0].id,
        name,
        description,
        price: String(price),
        durationMinutes: durationMinutes ?? 60,
      })
      .returning();

    return res.status(201).json({ ...created[0], price: Number(created[0].price) });
  } catch (err) {
    req.log.error({ err }, "Failed to create service");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/services/:serviceId", requireAuth, async (req, res) => {
  try {
    const serviceId = parseInt(req.params.serviceId as string, 10);
    const { name, description, price, durationMinutes } = req.body;

    const updates: Record<string, unknown> = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (price !== undefined) updates.price = String(price);
    if (durationMinutes !== undefined) updates.durationMinutes = durationMinutes;

    const updated = await db
      .update(servicesTable)
      .set(updates)
      .where(eq(servicesTable.id, serviceId))
      .returning();

    if (updated.length === 0) {
      return res.status(404).json({ error: "Service not found" });
    }

    return res.json({ ...updated[0], price: Number(updated[0].price) });
  } catch (err) {
    req.log.error({ err }, "Failed to update service");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/services/:serviceId", requireAuth, async (req, res) => {
  try {
    const serviceId = parseInt(req.params.serviceId as string, 10);
    await db.delete(servicesTable).where(eq(servicesTable.id, serviceId));
    return res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to delete service");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
