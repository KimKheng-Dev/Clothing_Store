import express from "express";
import validateBody from "../middleware/validateBody.js";
import validateId from "../middleware/validateId.js";
import verifyAdmin from "../middleware/verifyAdmin.js";
import verifyCustomer from "../middleware/verifyCustomer.js";
import { checkoutSchema } from "../validation/checkoutSchemas.js";
import { orderStatusSchema } from "../validation/orderSchemas.js";
import {
  checkout,
  getAllOrders,
  getAnyOrder,
  getMyOrder,
  getMyOrders,
  updateOrderStatus,
} from "../controllers/orderController.js";

const router = express.Router();

router.param("id", validateId);

// Customer
router.post("/checkout", verifyCustomer, validateBody(checkoutSchema), checkout);
router.get("/orders", verifyCustomer, getMyOrders);
router.get("/orders/:id", verifyCustomer, getMyOrder);

// Admin
router.get("/admin/orders", verifyAdmin, getAllOrders);
router.get("/admin/orders/:id", verifyAdmin, getAnyOrder);
router.patch("/admin/orders/:id/status", verifyAdmin, validateBody(orderStatusSchema), updateOrderStatus);

export default router;
