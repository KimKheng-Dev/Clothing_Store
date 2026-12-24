import db from "../models/index.js";
import {
  createProductWithVariants,
  updateProductWithVariants,
  InvalidVariantError,
} from "../services/productService.js";
const { Product, Product_Variant, Order_Item, Sequelize } = db;

// Maps the expected failures of a product write to a response; anything else is a server error.
const sendWriteError = (res, err, action) => {
  if (err instanceof InvalidVariantError) {
    return res.status(400).json({ message: err.message });
  }
  if (err instanceof Sequelize.UniqueConstraintError) {
    return res.status(409).json({
      message:
        "Another variant already uses this size and color. If you removed it earlier, add it as a new variant to restore it.",
    });
  }
  console.error(`Error ${action} product:`, err);
  return res.status(500).json({ message: `Server error: ${err.message}` });
};

// ─────────────────────────────────────────
// Public: Get all products
export const getAllProducts = async (req, res) => {
  try {
    const products = await Product.findAll({
      include: [{ model: Product_Variant, as: "variants" }],
    });
    res.json(products);
  } catch (err) {
    console.error("Error fetching all products:", err);
    res.status(500).json({ message: "Failed to fetch products" });
  }
};

// Public: Get single product by ID
export const getProductById = async (req, res) => {
  const id = req.params.id;
  if (isNaN(id)) {
    return res.status(400).json({ message: "Invalid product ID" });
  }

  try {
    const product = await Product.findByPk(id, {
      include: [{ model: Product_Variant, as: "variants" }],
    });

    if (!product) return res.status(404).json({ message: "Product not found" });

    res.json(product);
  } catch (err) {
    console.error("Product ID error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Public: Product ranking
export const getRanking = async (req, res) => {
  try {
    const results = await Order_Item.findAll({
      attributes: [
        "product_id",
        [Sequelize.fn("SUM", Sequelize.col("quantity")), "totalSold"],
      ],
      group: ["product_id"],
      order: [[Sequelize.literal("totalSold"), "DESC"]],
      limit: 5,
      include: {
        model: Product,
        include: [{ model: Product_Variant, as: "variants" }],
      },
    });

    res.json(results);
  } catch (err) {
    console.error("Ranking error:", err);
    res.status(500).json({ message: "Failed to load ranking" });
  }
};

// Admin: Get all products
export const getAdminProducts = async (req, res) => {
  try {
    const products = await Product.findAll({
      include: [
        {
          model: Product_Variant,
          as: "variants",
          attributes: ["variant_id", "size", "color", "price", "stock"],
        },
      ],
    });
    res.json(products);
  } catch (err) {
    console.error("Error fetching admin products:", err);
    res.status(500).json({ message: `Server error: ${err.message}` });
  }
};

// Admin: Get product by ID
export const getAdminProductById = async (req, res) => {
  const { id } = req.params;
  if (isNaN(id)) {
    return res.status(400).json({ message: "Invalid product ID" });
  }
  try {
    const product = await Product.findByPk(id, {
      include: [
        {
          model: Product_Variant,
          as: "variants",
          attributes: ["variant_id", "size", "color", "price", "stock"],
        },
      ],
    });
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json(product);
  } catch (err) {
    console.error("Error fetching product:", err);
    res.status(500).json({ message: `Server error: ${err.message}` });
  }
};

// Admin: Create product
export const createProduct = async (req, res) => {
  const { product_name, category, image_url, description, variants } = req.body;
  try {
    if (!product_name || !category || !variants || !Array.isArray(variants) || variants.length === 0) {
      return res.status(400).json({ message: "Product name, category, and at least one variant are required" });
    }
    if (!["Men", "Women", "Girls", "Boys", "Accessories"].includes(category)) {
      return res.status(400).json({ message: "Invalid category" });
    }
    for (const variant of variants) {
      if (!variant.size || !variant.color || !variant.price || !variant.stock) {
        return res.status(400).json({ message: "Each variant must have size, color, price, and stock" });
      }
      if (isNaN(variant.price) || variant.price < 0 || isNaN(variant.stock) || variant.stock < 0) {
        return res.status(400).json({ message: "Price and stock must be non-negative numbers" });
      }
    }

    const product = await createProductWithVariants(
      { product_name, category, image_url, description },
      variants
    );

    res.status(201).json({ message: "Product created successfully", product_id: product.product_id });
  } catch (err) {
    sendWriteError(res, err, "creating");
  }
};

// Admin: Update product
export const updateProduct = async (req, res) => {
  const { id } = req.params;
  const { product_name, category, image_url, description, variants } = req.body;
  if (isNaN(id)) {
    return res.status(400).json({ message: "Invalid product ID" });
  }
  try {
    if (!product_name || !category || !variants || !Array.isArray(variants) || variants.length === 0) {
      return res.status(400).json({ message: "Product name, category, and at least one variant are required" });
    }
    if (!["Men", "Women", "Girls", "Boys", "Accessories"].includes(category)) {
      return res.status(400).json({ message: "Invalid category" });
    }
    for (const variant of variants) {
      if (!variant.size || !variant.color || !variant.price || !variant.stock) {
        return res.status(400).json({ message: "Each variant must have size, color, price, and stock" });
      }
      if (isNaN(variant.price) || variant.price < 0 || isNaN(variant.stock) || variant.stock < 0) {
        return res.status(400).json({ message: "Price and stock must be non-negative numbers" });
      }
    }

    const product = await updateProductWithVariants(
      id,
      { product_name, category, image_url, description },
      variants
    );
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({ message: "Product updated successfully" });
  } catch (err) {
    sendWriteError(res, err, "updating");
  }
};

// Admin: Delete product (archives it, so past orders keep their items)
export const deleteProduct = async (req, res) => {
  const { id } = req.params;
  if (isNaN(id)) {
    return res.status(400).json({ message: "Invalid product ID" });
  }
  try {
    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    await product.destroy();
    res.json({ message: "Product deleted successfully" });
  } catch (err) {
    console.error("Error deleting product:", err);
    res.status(500).json({ message: `Server error: ${err.message}` });
  }
};
