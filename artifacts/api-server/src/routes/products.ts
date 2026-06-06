import { Router } from "express";
import { db } from "@workspace/db";
import { productsTable, businessesTable, userProfilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/authMiddleware";

const router = Router();

router.post("/products", requireAuth, async (req, res) => {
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

    const { name, description, price, imageUrl } = req.body;
    const created = await db
      .insert(productsTable)
      .values({
        businessId: biz[0].id,
        name,
        description,
        price: String(price),
        imageUrl,
        inStock: true,
      })
      .returning();

    return res.status(201).json({ ...created[0], price: Number(created[0].price) });
  } catch (err) {
    req.log.error({ err }, "Failed to create product");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/products/:productId", requireAuth, async (req, res) => {
  try {
    const productId = parseInt(req.params.productId as string, 10);
    const { name, description, price, imageUrl } = req.body;

    const updates: Record<string, unknown> = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (price !== undefined) updates.price = String(price);
    if (imageUrl !== undefined) updates.imageUrl = imageUrl;

    const updated = await db
      .update(productsTable)
      .set(updates)
      .where(eq(productsTable.id, productId))
      .returning();

    if (updated.length === 0) {
      return res.status(404).json({ error: "Product not found" });
    }

    return res.json({ ...updated[0], price: Number(updated[0].price) });
  } catch (err) {
    req.log.error({ err }, "Failed to update product");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/products/:productId", requireAuth, async (req, res) => {
  try {
    const productId = parseInt(req.params.productId as string, 10);
    await db.delete(productsTable).where(eq(productsTable.id, productId));
    return res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to delete product");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/products/:productId/stock", requireAuth, async (req, res) => {
  try {
    const productId = parseInt(req.params.productId as string, 10);
    const { inStock } = req.body;

    const updated = await db
      .update(productsTable)
      .set({ inStock })
      .where(eq(productsTable.id, productId))
      .returning();

    if (updated.length === 0) {
      return res.status(404).json({ error: "Product not found" });
    }

    return res.json({ ...updated[0], price: Number(updated[0].price) });
  } catch (err) {
    req.log.error({ err }, "Failed to toggle stock");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
