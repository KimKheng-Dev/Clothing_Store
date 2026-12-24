import db from "../models/index.js";
const { sequelize, Product, Product_Variant } = db;

export class InvalidVariantError extends Error {}

const toVariantFields = ({ size, color, price, stock }) => ({
  size,
  color,
  price: parseFloat(price),
  stock: parseInt(stock, 10),
});

const sizeColorKey = ({ size, color }) => `${size}|${color}`.toLowerCase();

const assertUniqueVariants = (variants) => {
  if (new Set(variants.map(sizeColorKey)).size !== variants.length) {
    throw new InvalidVariantError("Two variants have the same size and color");
  }
};

/**
 * Pairs each submitted variant with the row it refers to: by variant_id when given,
 * otherwise by size and color. Pairs without a row are new variants.
 */
const matchVariants = (submitted, rows) => {
  const rowsById = new Map(rows.map((row) => [row.variant_id, row]));
  const submittedIds = submitted.filter((v) => v.variant_id).map((v) => Number(v.variant_id));

  if (submittedIds.some((id) => !rowsById.has(id))) {
    throw new InvalidVariantError("A variant does not belong to this product");
  }
  if (new Set(submittedIds).size !== submittedIds.length) {
    throw new InvalidVariantError("The same variant was submitted twice");
  }

  const unclaimed = rows.filter((row) => !submittedIds.includes(row.variant_id));
  const rowsByKey = new Map(unclaimed.map((row) => [sizeColorKey(row), row]));

  return submitted.map((variant) => ({
    fields: toVariantFields(variant),
    row: variant.variant_id
      ? rowsById.get(Number(variant.variant_id))
      : rowsByKey.get(sizeColorKey(variant)),
  }));
};

export const createProductWithVariants = (productFields, variants) =>
  sequelize.transaction(async (transaction) => {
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
  sequelize.transaction(async (transaction) => {
    assertUniqueVariants(variants);

    // The lock makes simultaneous edits of the same product wait for each other.
    const product = await Product.findByPk(productId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!product) return null;

    await product.update(productFields, { transaction });

    const rows = await Product_Variant.findAll({
      where: { product_id: product.product_id },
      paranoid: false, // include archived variants so they can be restored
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
