import express from "express";
import validateBody from "../middleware/validateBody.js";
import validateId from "../middleware/validateId.js";
import verifyAdmin from "../middleware/verifyAdmin.js";
import { productSchema } from "../validation/productSchemas.js";
import {
  getAllProducts,
  getProductById,
  getRanking,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";

const router = express.Router();

router.param("id", validateId);

// Public
router.get("/products", getAllProducts);
router.get("/products/:id", getProductById);
router.get("/ranking", getRanking);

// Admin
router.get("/admin/products", verifyAdmin, getAllProducts);
router.get("/admin/products/:id", verifyAdmin, getProductById);
router.post("/admin/products", verifyAdmin, validateBody(productSchema), createProduct);
router.put("/admin/products/:id", verifyAdmin, validateBody(productSchema), updateProduct);
router.delete("/admin/products/:id", verifyAdmin, deleteProduct);

export default router;
