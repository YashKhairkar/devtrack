import { getDatabaseStatus } from "../config/db.js";

export function getHealth(_req, res) {
  const database = getDatabaseStatus();
  const isConnected = database === "connected";

  res.status(isConnected ? 200 : 503).json({
    status: isConnected ? "ok" : "degraded",
    database,
    timestamp: new Date().toISOString(),
  });
}
