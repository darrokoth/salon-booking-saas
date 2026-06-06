import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import businessesRouter from "./businesses";
import servicesRouter from "./services";
import productsRouter from "./products";
import appointmentsRouter from "./appointments";
import messagesRouter from "./messages";
import analyticsRouter from "./analytics";
import subscriptionRouter from "./subscription";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(businessesRouter);
router.use(servicesRouter);
router.use(productsRouter);
router.use(appointmentsRouter);
router.use(messagesRouter);
router.use(analyticsRouter);
router.use(subscriptionRouter);
router.use(adminRouter);

export default router;
