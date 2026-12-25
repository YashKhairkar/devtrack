import mongoose from "mongoose";

const READY_STATE_LABELS = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

export async function connectDatabase(mongodbUri) {
  if (!mongodbUri) {
    throw new Error(
      "MONGODB_URI is not set. Copy server/.env.example to server/.env and provide a valid MongoDB URI."
    );
  }

  await mongoose.connect(mongodbUri);
  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseStatus() {
  return READY_STATE_LABELS[mongoose.connection.readyState] || "disconnected";
}
