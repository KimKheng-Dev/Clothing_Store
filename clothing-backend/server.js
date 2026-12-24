import dotenv from "dotenv";
import { createApp } from "./app.js";
import { assertRequiredEnv } from "./config/env.js";
import db from "./models/index.js";

dotenv.config();
assertRequiredEnv();

const app = createApp();
const PORT = process.env.PORT || 5000;

// Start the server after DB connection
db.sequelize.sync().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
}).catch((err) => {
  console.error("❌ Failed to start the server:", err);
  process.exitCode = 1;
});
