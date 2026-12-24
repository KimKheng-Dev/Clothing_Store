import express from "express";
import validateBody from "../middleware/validateBody.js";
import verifyAdmin from "../middleware/verifyAdmin.js";
import { HttpError } from "../utils/httpError.js";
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

router.param("id", (req, res, next, id) => {
  if (!/^[1-9]\d{0,9}$/.test(id)) throw new HttpError(400, "Invalid product ID");
  next();
});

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
