import db from "../models/index.js";
import { HttpError } from "../utils/httpError.js";
const { sequelize, Sequelize, Order, Order_Item, Product, Product_Variant } = db;

const VARIANT_CONFLICT =
  "Another variant already uses this size and color. If you removed it earlier, add it as a new variant to restore it.";

/** Runs a product write as one transaction and explains size/color conflicts. */
const inProductTransaction = async (work) => {
  try {
    return await sequelize.transaction(work);
  } catch (err) {
    if (err instanceof Sequelize.UniqueConstraintError) throw new HttpError(409, VARIANT_CONFLICT);
    throw err;
  }
};

const toVariantFields = ({ size, color, price, stock }) => ({ size, color, price, stock });

const sizeColorKey = ({ size, color }) => `${size}|${color}`.toLowerCase();

const assertUniqueVariants = (variants) => {
  if (new Set(variants.map(sizeColorKey)).size !== variants.length) {
    throw new HttpError(400, "Two variants have the same size and color");
  }
};

/** Decides which stock to save when orders may have changed it since the edit form was opened. */
const resolveStock = (row, { stock, original_stock }) => {
  if (original_stock === undefined || row.stock === original_stock) return stock;
  if (stock === original_stock) return row.stock; // the admin did not touch it, so keep the sales
  throw new HttpError(
    409,
    `The stock of ${row.size}, ${row.color} changed to ${row.stock} while you were editing. Reload the page and try again.`
  );
};

/**
 * Pairs each submitted variant with the row it refers to: by variant_id when given,
 * otherwise by size and color. Pairs without a row are new variants.
 */
const matchVariants = (submitted, rows) => {
  const rowsById = new Map(rows.map((row) => [row.variant_id, row]));
  const submittedIds = submitted.filter((v) => v.variant_id).map((v) => v.variant_id);

  if (submittedIds.some((id) => !rowsById.has(id))) {
    throw new HttpError(400, "A variant does not belong to this product");
  }
  if (new Set(submittedIds).size !== submittedIds.length) {
    throw new HttpError(400, "The same variant was submitted twice");
  }

  const unclaimed = rows.filter((row) => !submittedIds.includes(row.variant_id));
  const rowsByKey = new Map(unclaimed.map((row) => [sizeColorKey(row), row]));

  return submitted.map((variant) => {
    const row = variant.variant_id
      ? rowsById.get(variant.variant_id)
      : rowsByKey.get(sizeColorKey(variant));
    const fields = toVariantFields(variant);
    return { row, fields: row ? { ...fields, stock: resolveStock(row, variant) } : fields };
  });
};

/** The best-selling products by units ordered (not cancelled), optionally within one category. */
export const getTopSellingProducts = async ({ category, limit }) => {
  const sales = await Order_Item.findAll({
    attributes: ["product_id", [Sequelize.fn("SUM", Sequelize.col("quantity")), "totalSold"]],
    include: [
      { model: Product, as: "product", attributes: [], required: true, where: category ? { category } : {} },
      {
        model: Order,
        as: "order",
        attributes: [],
        required: true,
        where: { status: { [Sequelize.Op.ne]: "Cancelled" } },
      },
    ],
    group: ["Order_Item.product_id"],
    order: [[Sequelize.literal("totalSold"), "DESC"], ["product_id", "ASC"]],
    limit,
    raw: true,
  });
  const products = await Product.findAll({
    where: { product_id: sales.map((sale) => sale.product_id) },
    include: [{ model: Product_Variant, as: "variants" }],
  });
  const productsById = new Map(products.map((product) => [product.product_id, product]));

  return sales
    .filter((sale) => productsById.has(sale.product_id))
    .map((sale) => ({ ...productsById.get(sale.product_id).toJSON(), totalSold: Number(sale.totalSold) }));
};

export const createProductWithVariants = (productFields, variants) =>
  inProductTransaction(async (transaction) => {
    assertUniqueVariants(variants);
    const product = await Product.create(productFields, { transaction });
    await Product_Variant.bulkCreate(
      variants.map((variant) => ({ ...toVariantFields(variant), product_id: product.product_id })),
      { transaction }
    );
    return product;
  });

/**
 * Updates a product and its variants, all or nothing. Existing variants keep their ids because
 * order items point to them; variants left out are archived, not deleted.
 * Returns null when the product does not exist.
 */
export const updateProductWithVariants = (productId, productFields, variants) =>
  inProductTransaction(async (transaction) => {
    assertUniqueVariants(variants);

    // The lock makes simultaneous edits of the same product wait for each other.
    const product = await Product.findByPk(productId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!product) return null;

    await product.update(productFields, { transaction });

    const rows = await Product_Variant.findAll({
      where: { product_id: product.product_id },
      paranoid: false, // include archived variants so they can be restored
      order: ["variant_id"], // same lock order as orders: product first, then variants by id
      lock: transaction.LOCK.UPDATE,
      transaction,
    });
    const matches = matchVariants(variants, rows);
    const keptRows = new Set(matches.map(({ row }) => row));

    for (const row of rows) {
      if (!keptRows.has(row) && !row.isSoftDeleted()) await row.destroy({ transaction });
    }
    for (const { row, fields } of matches) {
      if (!row) {
        await Product_Variant.create({ ...fields, product_id: product.product_id }, { transaction });
        continue;
      }
      if (row.isSoftDeleted()) await row.restore({ transaction });
      await row.update(fields, { transaction });
    }
    return product;
  });
