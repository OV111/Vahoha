import express from "express";
import * as Sentry from "@sentry/node";
import { makeErrorHandler } from "./utils/respond.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import process from "process";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./config/swagger.js";

import authRoutes from "./modules/auth/index.js";
import { blogRoutes } from "./modules/blogs/index.js";
import profileRoutes from "./modules/profile/index.js";
import userRoutes from "./modules/users/index.js";
import searchRoutes from "./modules/search/index.js";
import accountRoutes from "./modules/account/index.js";
import systemMapRoutes, { caseRoutes, commentRoutes, driftRoutes, understandingRoutes, versionRoutes } from "./modules/system-map/index.js";
import libraryRoutes, { adminLibraryRoutes, digestRoutes } from "./modules/library/index.js";
import mentorRoutes from "./modules/mentor/index.js";
import aiBridgeRoutes from "./modules/ai-bridge/index.js";
import roadmapRoutes from "./modules/roadmap/index.js";
import examRoutes from "./modules/exams/index.js";
import analyticsRoutes from "./modules/analytics/index.js";
import codingChallengeRoutes from "./modules/coding-challenges/index.js";
import billingRoutes, { handleBillingWebhook } from "./modules/billing/index.js";
import masteryRoutes from "./modules/mastery/index.js";
import contactRoutes from "./modules/contact/index.js";
import emailRoutes from "./modules/email/index.js";
import capstoneRoutes from "./modules/capstone/index.js";
import teamsRoutes from "./modules/teams/index.js";
import recruiterRoutes from "./modules/recruiter/index.js";
import readinessRoutes from "./modules/readiness/index.js";
import fogRoutes from "./modules/fog/index.js";
import onboardingRoutes from "./modules/onboarding/index.js";
import voiceExamRoutes from "./modules/voice-exam/index.js";
import judgmentRoutes from "./modules/judgment/index.js";
import hiringRoutes from "./modules/hiring/index.js";
import introsRoutes from "./modules/intros/index.js";
import communityRoutes from "./modules/community/index.js";
import learnRoutes from "./modules/learn/index.js";
import { blockRecruiters } from "./middleware/blockRecruiters.js";
import { notFound } from "./middleware/notFound.js";
import { globalIpLimiter } from "./middleware/rateLimits.js";

/**
 * The one origin allowed to call the API from a browser. In production a missing
 * FRONTEND_URL must not turn into localhost (another site could then never be
 * told apart from a developer's machine), so there is no origin at all: false
 * switches CORS off, which is not the same as undefined (the cors package reads
 * undefined as "*").
 */
export const resolveCorsOrigin = (env = process.env) =>
  env.FRONTEND_URL || (env.NODE_ENV === "production" ? false : "http://localhost:5173");

export function createApp(db) {
  const app = express();

  app.locals.db = db;

  // Render puts exactly one proxy in front of the app. Trusting
  // that single hop makes req.ip the real client IP, so the rate limiters key
  // per user instead of lumping everyone under the proxy's IP. Don't use
  // `true`: that trusts any client-sent X-Forwarded-For, letting an attacker
  // spoof a fresh IP per request and walk straight past the limits.
  app.set("trust proxy", 1);

  // The spec lists every route, so it is a map for an attacker; dev only.
  if (process.env.NODE_ENV !== "production") {
    app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  }

  // Security headers for everything below. Mounted after /api-docs on purpose:
  // helmet's default CSP blocks the inline scripts Swagger UI relies on.
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          scriptSrc: ["'self'", "https://*.posthog.com"],
          connectSrc: ["'self'", "https://*.posthog.com"],
          workerSrc: ["'self'", "blob:"],
        },
      },
    }),
  );

  const corsOrigin = resolveCorsOrigin();
  if (corsOrigin === false) console.error("FRONTEND_URL is not set: browser requests from other origins are blocked.");

  app.use(
    cors({
      origin: corsOrigin,
      methods: ["GET", "POST", "PUT", "PATCH", "OPTIONS", "DELETE"],
      // sentry-trace and baggage tie a frontend trace to the API request it made;
      // without them the browser's preflight rejects every traced call.
      allowedHeaders: ["Content-Type", "Authorization", "sentry-trace", "baggage"],
      credentials: true,
    }),
  );

  // Signed by the AI service over the exact body bytes, and every call comes from its
  // one address: before the IP limiter and express.json(), like the webhook below.
  app.use("/api/internal/ai", aiBridgeRoutes);

  // Before body parsing, so a flood is refused before any JSON is read.
  app.use(globalIpLimiter);

  // Polar's webhook signature is computed over the exact request bytes, so this
  // route needs the body UNPARSED. It must be registered before express.json(),
  // which would consume the stream and leave only a parsed object behind.
  app.post(
    "/api/billing/webhook",
    express.raw({ type: "application/json" }),
    handleBillingWebhook,
  );

  app.use(express.json());
  app.use(cookieParser());

  app.use((req, res, next) => {
    const maintenance = process.env.MAINTENANCE_MODE === "true";
    if (maintenance) {
      return res.status(503).json({ code: "MAINTENANCE", message: "Vahoha is under maintenance. Please try again soon." });
    }
    next();
  });

  // Hiring accounts: view-only on learning content, shut out of taking part.
  // (blockRecruiters reads the token itself; each router still runs its own auth.)
  const viewOnly = blockRecruiters({ allowReads: true });
  const noAccess = blockRecruiters();

  app.use("/blogs", viewOnly, blogRoutes);
  app.use("/library", libraryRoutes);
  app.use("/api/library/admin", adminLibraryRoutes);
  app.use("/api/library", digestRoutes);

  app.use(authRoutes);
  app.use("/my-profile/chats", noAccess);
  app.use("/my-profile", profileRoutes);
  app.use(userRoutes);
  app.use("/search", searchRoutes);
  app.use(accountRoutes);
  app.use("/api/mentor", noAccess, mentorRoutes);
  app.use("/api/roadmaps", viewOnly, roadmapRoutes);
  app.use("/api/exams", noAccess, examRoutes);
  app.use("/api/challenges", viewOnly, codingChallengeRoutes);
  app.use("/api/billing", viewOnly, billingRoutes);
  app.use("/api/mastery", noAccess, masteryRoutes);
  app.use("/api/contact", contactRoutes);
  app.use("/api/email", emailRoutes);
  app.use("/api/capstone", noAccess, capstoneRoutes);
  app.use("/api/teams", noAccess, teamsRoutes);
  app.use("/api/system-maps", noAccess);
  app.use("/api/system-maps", systemMapRoutes);
  app.use("/api/system-maps", understandingRoutes);
  app.use("/api/system-maps", driftRoutes);
  app.use("/api/system-maps", commentRoutes);
  app.use("/api/system-maps", versionRoutes);
  app.use("/api/system-maps", caseRoutes);
  app.use("/api/recruiter", recruiterRoutes);
  app.use("/api/readiness", noAccess, readinessRoutes);
  app.use("/api/fog", noAccess, fogRoutes);
  app.use("/api/onboarding", onboardingRoutes);
  app.use("/api/voice-exam", noAccess, voiceExamRoutes);
  app.use("/api/judgment", noAccess, judgmentRoutes);
  app.use("/api/hiring", hiringRoutes);
  app.use("/api/intros", noAccess, introsRoutes);
  app.use("/api/community", noAccess, communityRoutes);
  app.use("/api/learn", viewOnly, learnRoutes);
  app.use("/api/admin", analyticsRoutes);

  // Catches 5xx errors from routes that have no module error handler of their own.
  Sentry.setupExpressErrorHandler(app);

  app.use(notFound)
  // Last, for whatever no module handled: bad JSON bodies, thrown middleware, async
  // rejections. Without it Express's default handler would answer in HTML.
  app.use(makeErrorHandler("app"));
  return app;
}
