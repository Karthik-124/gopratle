import mongoose from "mongoose";
import { createApp } from "./app.js";
import { Requirement } from "./models.js";

const {
  MONGODB_URI,
  FRONTEND_ORIGIN = "http://localhost:3000",
  PORT = 4000,
} = process.env;
if (!MONGODB_URI) {
  console.error(
    "MONGODB_URI is required. Copy backend/.env.example to backend/.env and configure MongoDB.",
  );
  process.exit(1);
}

try {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  await Requirement.init(); // The unique submission index must exist before requests arrive.
  const app = createApp({
    origins: FRONTEND_ORIGIN.split(",").map((origin) => origin.trim()),
    trustProxy: process.env.TRUST_PROXY === "1",
  });
  const server = app.listen(PORT, () =>
    console.log(`GoPratle API listening on port ${PORT}`),
  );
  const shutdown = () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
} catch (error) {
  console.error(
    "Could not start API:",
    error.name,
    "Check MongoDB credentials and network access.",
  );
  await mongoose.disconnect();
  process.exit(1);
}
