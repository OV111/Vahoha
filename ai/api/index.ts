import { Router } from "express";
import { errorHandler } from "@/api/middleware/error-handler.js";
import { mentorRouter } from "@/api/routes/mentor.route.js";

export const createApiRouter = (): Router => {
  const router = Router();

  router.use("/api/ai", mentorRouter);
  router.use(errorHandler);

  return router;
};
