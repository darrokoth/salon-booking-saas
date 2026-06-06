import { Router } from "express";
import { db } from "@workspace/db";
import {
  appointmentsTable,
  businessesTable,
  servicesTable,
  userProfilesTable,
  usersTable,
  revenueRecordsTable,
} from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/authMiddleware";

const router = Router();

async function enrichAppointments(rows: (typeof appointmentsTable.$inferSelect)[]) {
  if (rows.length === 0) return [];

  const businesses = await db
    .select({ id: businessesTable.id, name: businessesTable.name })
    .from(businessesTable);

  const services = await db
    .select({ id: servicesTable.id, name: servicesTable.name, price: servicesTable.price })
    .from(servicesTable);

  const clientProfiles = await db.select().from(userProfilesTable);
  const users = await db.select().from(usersTable);

  const bizMap = new Map(businesses.map((b) => [b.id, b]));
  const svcMap = new Map(services.map((s) => [s.id, s]));
  const profileMap = new Map(clientProfiles.map((p) => [p.id, p]));
  const userMap = new Map(users.map((u) => [u.id, u]));

  return rows.map((row) => {
    const biz = bizMap.get(row.businessId);
    const svc = svcMap.get(row.serviceId);
    const profile = profileMap.get(row.clientId);
    const user = profile ? userMap.get(profile.replitUserId) : null;

    return {
      ...row,
      serviceName: svc?.name ?? null,
      servicePrice: svc ? Number(svc.price) : null,
      clientName: user
        ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || null
        : null,
      businessName: biz?.name ?? null,
    };
  });
}

router.get("/appointments", requireAuth, async (req, res) => {
  try {
    const replitUserId = req.user!.id as string;
    const profiles = await db
      .select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.replitUserId, replitUserId));

    if (profiles.length === 0) {
      return res.json([]);
    }

    const profile = profiles[0];
    const { status } = req.query as { status?: string };

    let rows: (typeof appointmentsTable.$inferSelect)[];

    if (profile.role === "business_owner") {
      const biz = await db
        .select({ id: businessesTable.id })
        .from(businessesTable)
        .where(eq(businessesTable.ownerId, profile.id));

      if (biz.length === 0) return res.json([]);

      rows = status
        ? await db
            .select()
            .from(appointmentsTable)
            .where(
              and(
                eq(appointmentsTable.businessId, biz[0].id),
                eq(
                  appointmentsTable.status,
                  status as "pending" | "confirmed" | "completed" | "cancelled",
                ),
              ),
            )
        : await db
            .select()
            .from(appointmentsTable)
            .where(eq(appointmentsTable.businessId, biz[0].id));
    } else {
      rows = status
        ? await db
            .select()
            .from(appointmentsTable)
            .where(
              and(
                eq(appointmentsTable.clientId, profile.id),
                eq(
                  appointmentsTable.status,
                  status as "pending" | "confirmed" | "completed" | "cancelled",
                ),
              ),
            )
        : await db
            .select()
            .from(appointmentsTable)
            .where(eq(appointmentsTable.clientId, profile.id));
    }

    return res.json(await enrichAppointments(rows));
  } catch (err) {
    req.log.error({ err }, "Failed to list appointments");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/appointments", requireAuth, async (req, res) => {
  try {
    const replitUserId = req.user!.id as string;
    const profiles = await db
      .select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.replitUserId, replitUserId));

    if (profiles.length === 0) {
      return res.status(401).json({ error: "Profile not found" });
    }

    const { businessId, serviceId, date, startTime, notes } = req.body;

    const services = await db
      .select()
      .from(servicesTable)
      .where(eq(servicesTable.id, serviceId));

    let endTime: string | null = null;
    if (services.length > 0) {
      const [h, m] = startTime.split(":").map(Number);
      const endMinutes = h * 60 + m + services[0].durationMinutes;
      endTime = `${String(Math.floor(endMinutes / 60)).padStart(2, "0")}:${String(endMinutes % 60).padStart(2, "0")}`;
    }

    const created = await db
      .insert(appointmentsTable)
      .values({
        businessId,
        clientId: profiles[0].id,
        serviceId,
        date,
        startTime,
        endTime,
        notes,
        status: "pending",
      })
      .returning();

    const enriched = await enrichAppointments(created);
    return res.status(201).json(enriched[0]);
  } catch (err) {
    req.log.error({ err }, "Failed to book appointment");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/appointments/:appointmentId", requireAuth, async (req, res) => {
  try {
    const appointmentId = parseInt(req.params.appointmentId as string, 10);
    const rows = await db
      .select()
      .from(appointmentsTable)
      .where(eq(appointmentsTable.id, appointmentId));

    if (rows.length === 0) {
      return res.status(404).json({ error: "Appointment not found" });
    }

    const enriched = await enrichAppointments(rows);
    return res.json(enriched[0]);
  } catch (err) {
    req.log.error({ err }, "Failed to get appointment");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/appointments/:appointmentId", requireAuth, async (req, res) => {
  try {
    const appointmentId = parseInt(req.params.appointmentId as string, 10);
    const { status } = req.body;

    const updated = await db
      .update(appointmentsTable)
      .set({ status })
      .where(eq(appointmentsTable.id, appointmentId))
      .returning();

    if (updated.length === 0) {
      return res.status(404).json({ error: "Appointment not found" });
    }

    const appt = updated[0];

    if (status === "completed" && !appt.revenueRecorded) {
      const services = await db
        .select()
        .from(servicesTable)
        .where(eq(servicesTable.id, appt.serviceId));

      if (services.length > 0) {
        await db.insert(revenueRecordsTable).values({
          businessId: appt.businessId,
          appointmentId: appt.id,
          amount: services[0].price,
          recordDate: appt.date,
        });

        await db
          .update(appointmentsTable)
          .set({ revenueRecorded: true })
          .where(eq(appointmentsTable.id, appointmentId));
      }
    }

    const enriched = await enrichAppointments([appt]);
    return res.json(enriched[0]);
  } catch (err) {
    req.log.error({ err }, "Failed to update appointment");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/slots", async (req, res) => {
  try {
    const { businessId, date, serviceId } = req.query as {
      businessId: string;
      date: string;
      serviceId?: string;
    };

    const bizId = parseInt(businessId, 10);
    const biz = await db
      .select()
      .from(businessesTable)
      .where(eq(businessesTable.id, bizId));

    if (biz.length === 0) {
      return res.status(404).json({ error: "Business not found" });
    }

    const business = biz[0];
    const openTime = business.openTime ?? "09:00";
    const closeTime = business.closeTime ?? "17:00";

    let slotDuration = 60;
    if (serviceId) {
      const svc = await db
        .select()
        .from(servicesTable)
        .where(eq(servicesTable.id, parseInt(serviceId, 10)));
      if (svc.length > 0) slotDuration = svc[0].durationMinutes;
    }

    const booked = await db
      .select()
      .from(appointmentsTable)
      .where(
        and(
          eq(appointmentsTable.businessId, bizId),
          eq(appointmentsTable.date, date),
        ),
      );

    const bookedTimes = new Set(
      booked.filter((a) => a.status !== "cancelled").map((a) => a.startTime),
    );

    const [openH, openM] = openTime.split(":").map(Number);
    const [closeH, closeM] = closeTime.split(":").map(Number);
    const openMinutes = openH * 60 + openM;
    const closeMinutes = closeH * 60 + closeM;

    const slots = [];
    for (let m = openMinutes; m + slotDuration <= closeMinutes; m += slotDuration) {
      const time = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
      slots.push({ time, available: !bookedTimes.has(time) });
    }

    return res.json(slots);
  } catch (err) {
    req.log.error({ err }, "Failed to get slots");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
