import db from "../models/index.js";
import {
  createProductWithVariants,
  getTopSellingProducts,
  updateProductWithVariants,
} from "../services/productService.js";
import { HttpError } from "../utils/httpError.js";
import { categorySchema } from "../validation/productSchemas.js";
const { Product, Product_Variant } = db;

const RANKING_SIZE = 5;

const withVariants = { include: [{ model: Product_Variant, as: "variants" }] };

const orNotFound = (product) => {
  if (!product) throw new HttpError(404, "Product not found");
  return product;
};

export const getAllProducts = async (req, res) => {
  res.json(await Product.findAll(withVariants));
};

export const getProductById = async (req, res) => {
  res.json(orNotFound(await Product.findByPk(req.params.id, withVariants)));
};

export const getRanking = async (req, res) => {
  const category = categorySchema.optional().safeParse(req.query.category);
  if (!category.success) throw new HttpError(400, "Invalid category");

  res.json(await getTopSellingProducts({ category: category.data, limit: RANKING_SIZE }));
};

export const createProduct = async (req, res) => {
  const { variants, ...productFields } = req.body;
  const { product_id } = await createProductWithVariants(productFields, variants);
  res.status(201).json({ message: "Product created successfully", product_id });
};

export const updateProduct = async (req, res) => {
  const { variants, ...productFields } = req.body;
  orNotFound(await updateProductWithVariants(req.params.id, productFields, variants));
  res.json({ message: "Product updated successfully" });
};

// Archives the product, so past orders keep their items.
export const deleteProduct = async (req, res) => {
  const product = orNotFound(await Product.findByPk(req.params.id));
  await product.destroy();
  res.json({ message: "Product deleted successfully" });
};
