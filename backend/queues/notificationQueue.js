import { Queue } from "bullmq";
import { redisConnection } from "../config/redis.js";

// Uses the shared connection from config/redis.js, never its own: a separate
// one would miss the password and every enqueue would fail.
//
// REDIS_ENABLED=false (redisConnection === null): there is no worker, so `add`
// delivers the notification right away (save + live push) instead of dropping
// it.
const deliverInline = async (_name, { type, actorId, targetUserId, ref, meta }) => {
  try {
    // Imported lazily: these pull in the database and websocket modules.
    const [{ default: connectDB }, { createNotification }, { sendToUser }] = await Promise.all([
      import("../config/db.js"),
      import("../modules/notifications/index.js"),
      import("../websocket/connectionRegistry.js"),
    ]);
    const notification = await createNotification(await connectDB(), { type, actorId, targetUserId, ref, meta });
    if (notification) sendToUser(targetUserId, { type: "notification", data: notification });
  } catch (err) {
    console.error("Inline notification failed:", err);
  }
};

const queue = redisConnection ? new Queue("notifications", { connection: redisConnection }) : null;

// While Redis is down, ioredis holds every add() in process memory until it
// reconnects, and a restart meanwhile loses them all. Deliver inline instead:
// the notification is in Mongo at once, only without the queue's retries.
const notificationQueue = queue
  ? {
      add: (name, job) => (redisConnection.status === "ready" ? queue.add(name, job) : deliverInline(name, job)),
      close: () => queue.close(),
    }
  : { add: deliverInline, close: () => Promise.resolve() };

export default notificationQueue;
