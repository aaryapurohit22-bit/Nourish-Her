import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import contactRouter from "./contact";
import cycleRouter from "./cycle";
import symptomsRouter from "./symptoms";
import nutritionRouter from "./nutrition";
import hygieneRouter from "./hygiene";
import fitnessRouter from "./fitness";
import sleepRouter from "./sleep";
import remindersRouter from "./reminders";
import communityRouter from "./community";
import progressRouter from "./progress";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(contactRouter);
router.use(cycleRouter);
router.use(symptomsRouter);
router.use(nutritionRouter);
router.use(hygieneRouter);
router.use(fitnessRouter);
router.use(sleepRouter);
router.use(remindersRouter);
router.use(communityRouter);
router.use(progressRouter);

export default router;
