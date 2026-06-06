import { Router } from "express";
import { db } from "@workspace/db";
import {
  revenueRecordsTable,
  appointmentsTable,
  businessesTable,
  userProfilesTable,
} from "@workspace/db";
import { eq, and, gte, sql, sum, count } from "drizzle-orm";
import { requireAuth } from "../middlewares/authMiddleware";

const router = Router();

router.get("/businesses/me/analytics", requireAuth, async (req, res) => {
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

    const businessId = biz[0].id;
    const { period = "week" } = req.query as { period?: string };

    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];

    let startDate: Date;
    if (period === "today") {
      startDate = new Date(todayStr);
    } else if (period === "month") {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      // week default
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    const startDateStr = startDate.toISOString().split("T")[0];

    // Today's revenue
    const todayRevenue = await db
      .select({ total: sum(revenueRecordsTable.amount) })
      .from(revenueRecordsTable)
      .where(
        and(
          eq(revenueRecordsTable.businessId, businessId),
          eq(revenueRecordsTable.recordDate, todayStr),
        ),
      );

    // Total revenue
    const totalRevenue = await db
      .select({ total: sum(revenueRecordsTable.amount) })
      .from(revenueRecordsTable)
      .where(eq(revenueRecordsTable.businessId, businessId));

    // Appointment counts
    const allAppointments = await db
      .select({ status: appointmentsTable.status })
      .from(appointmentsTable)
      .where(eq(appointmentsTable.businessId, businessId));

    const totalAppointments = allAppointments.length;
    const completedAppointments = allAppointments.filter((a) => a.status === "completed").length;
    const pendingAppointments = allAppointments.filter((a) => a.status === "pending").length;
    const cancelledAppointments = allAppointments.filter((a) => a.status === "cancelled").length;

    // Daily revenue for the period
    const dailyRevenue = await db
      .select({
        date: revenueRecordsTable.recordDate,
        revenue: sum(revenueRecordsTable.amount),
        appointmentCount: count(revenueRecordsTable.id),
      })
      .from(revenueRecordsTable)
      .where(
        and(
          eq(revenueRecordsTable.businessId, businessId),
          gte(revenueRecordsTable.recordDate, startDateStr),
        ),
      )
      .groupBy(revenueRecordsTable.recordDate)
      .orderBy(revenueRecordsTable.recordDate);

    return res.json({
      todayRevenue: Number(todayRevenue[0]?.total ?? 0),
      totalRevenue: Number(totalRevenue[0]?.total ?? 0),
      totalAppointments,
      completedAppointments,
      pendingAppointments,
      cancelledAppointments,
      dailyRevenue: dailyRevenue.map((d) => ({
        date: d.date,
        revenue: Number(d.revenue ?? 0),
        appointmentCount: Number(d.appointmentCount ?? 0),
      })),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get analytics");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
