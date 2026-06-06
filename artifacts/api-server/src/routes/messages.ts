import { Router } from "express";
import { db } from "@workspace/db";
import {
  messagesTable,
  businessesTable,
  userProfilesTable,
  usersTable,
} from "@workspace/db";
import { eq, and, desc, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/authMiddleware";

const router = Router();

async function getCurrentProfile(replitUserId: string) {
  const profiles = await db
    .select()
    .from(userProfilesTable)
    .where(eq(userProfilesTable.replitUserId, replitUserId));
  return profiles[0] ?? null;
}

router.get("/conversations", requireAuth, async (req, res) => {
  try {
    const replitUserId = req.user!.id as string;
    const profile = await getCurrentProfile(replitUserId);
    if (!profile) return res.json([]);

    if (profile.role === "business_owner") {
      const biz = await db
        .select({ id: businessesTable.id, name: businessesTable.name, imageUrl: businessesTable.imageUrl })
        .from(businessesTable)
        .where(eq(businessesTable.ownerId, profile.id));

      if (biz.length === 0) return res.json([]);

      const bizId = biz[0].id;

      const distinctClients = await db
        .select({
          clientId: messagesTable.clientId,
          lastMessage: sql<string>`(SELECT content FROM messages m2 WHERE m2.business_id = ${bizId} AND m2.client_id = messages.client_id ORDER BY m2.created_at DESC LIMIT 1)`,
          lastMessageAt: sql<Date>`MAX(messages.created_at)`,
        })
        .from(messagesTable)
        .where(eq(messagesTable.businessId, bizId))
        .groupBy(messagesTable.clientId)
        .orderBy(desc(sql`MAX(messages.created_at)`));

      const clientProfiles = await db.select().from(userProfilesTable);
      const users = await db.select().from(usersTable);

      const userMap = new Map(users.map((u) => [u.id, u]));
      const profileMap = new Map(clientProfiles.map((p) => [p.id, p]));

      return res.json(
        distinctClients.map((r) => {
          const clientProfile = profileMap.get(r.clientId);
          const user = clientProfile ? userMap.get(clientProfile.replitUserId) : null;
          return {
            businessId: bizId,
            businessName: biz[0].name,
            businessImageUrl: biz[0].imageUrl,
            clientId: r.clientId,
            clientName: user
              ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || null
              : null,
            lastMessage: r.lastMessage,
            lastMessageAt: r.lastMessageAt,
            unreadCount: 0,
          };
        }),
      );
    } else {
      const bizRows = await db
        .select({
          businessId: messagesTable.businessId,
          lastMessage: sql<string>`(SELECT content FROM messages m2 WHERE m2.business_id = messages.business_id AND m2.client_id = ${profile.id} ORDER BY m2.created_at DESC LIMIT 1)`,
          lastMessageAt: sql<Date>`MAX(messages.created_at)`,
        })
        .from(messagesTable)
        .where(eq(messagesTable.clientId, profile.id))
        .groupBy(messagesTable.businessId)
        .orderBy(desc(sql`MAX(messages.created_at)`));

      const businesses = await db.select().from(businessesTable);
      const bizMap = new Map(businesses.map((b) => [b.id, b]));

      return res.json(
        bizRows.map((r) => {
          const biz = bizMap.get(r.businessId);
          return {
            businessId: r.businessId,
            businessName: biz?.name ?? null,
            businessImageUrl: biz?.imageUrl ?? null,
            clientId: profile.id,
            clientName: null,
            lastMessage: r.lastMessage,
            lastMessageAt: r.lastMessageAt,
            unreadCount: 0,
          };
        }),
      );
    }
  } catch (err) {
    req.log.error({ err }, "Failed to list conversations");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/conversations/:businessId/messages", requireAuth, async (req, res) => {
  try {
    const businessId = parseInt(req.params.businessId as string, 10);
    const replitUserId = req.user!.id as string;
    const profile = await getCurrentProfile(replitUserId);
    if (!profile) return res.json([]);

    if (profile.role === "business_owner") {
      const msgs = await db
        .select()
        .from(messagesTable)
        .where(eq(messagesTable.businessId, businessId))
        .orderBy(messagesTable.createdAt);

      return res.json(
        msgs.map((m) => ({
          ...m,
          senderName: null,
          senderImageUrl: null,
        })),
      );
    }

    const msgs = await db
      .select()
      .from(messagesTable)
      .where(
        and(
          eq(messagesTable.businessId, businessId),
          eq(messagesTable.clientId, profile.id),
        ),
      )
      .orderBy(messagesTable.createdAt);

    return res.json(
      msgs.map((m) => ({
        ...m,
        senderName:
          m.senderId === profile.id
            ? `${req.user!.firstName ?? ""} ${req.user!.lastName ?? ""}`.trim() || null
            : null,
        senderImageUrl:
          m.senderId === profile.id ? req.user!.profileImageUrl : null,
      })),
    );
  } catch (err) {
    req.log.error({ err }, "Failed to get messages");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/conversations/:businessId/messages", requireAuth, async (req, res) => {
  try {
    const businessId = parseInt(req.params.businessId as string, 10);
    const replitUserId = req.user!.id as string;
    const profile = await getCurrentProfile(replitUserId);
    if (!profile) return res.status(401).json({ error: "Profile not found" });

    const { content } = req.body;

    let clientId = profile.id;
    if (profile.role === "business_owner") {
      const recentMsg = await db
        .select({ clientId: messagesTable.clientId })
        .from(messagesTable)
        .where(eq(messagesTable.businessId, businessId))
        .orderBy(desc(messagesTable.createdAt))
        .limit(1);

      if (recentMsg.length > 0) {
        clientId = recentMsg[0].clientId;
      }
    }

    const created = await db
      .insert(messagesTable)
      .values({
        businessId,
        senderId: profile.id,
        clientId,
        content,
      })
      .returning();

    return res.status(201).json({
      ...created[0],
      senderName:
        `${req.user!.firstName ?? ""} ${req.user!.lastName ?? ""}`.trim() || null,
      senderImageUrl: req.user!.profileImageUrl,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to send message");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
