import { Router, type IRouter } from "express";
import healthRouter from "./health";
import tripsRouter from "./trips";
import placesRouter from "./places";
import itineraryRouter from "./itinerary";

const router: IRouter = Router();

router.use(healthRouter);
router.use(tripsRouter);
router.use(placesRouter);
router.use(itineraryRouter);

export default router;
