import express from "express";
import cors from "cors";

import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import checkoutRoutes from "./routes/checkout.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

// Building the app separately from starting it lets the tests run it on their own port.
export const createApp = () => {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.use("/api/auth", authRoutes);
  app.use("/api", productRoutes);
  app.use("/api/checkout", checkoutRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};
