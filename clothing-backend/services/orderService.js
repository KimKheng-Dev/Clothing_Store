import db from "../models/index.js";
import { HttpError } from "../utils/httpError.js";
import { NEXT_STATUSES } from "./orderStatus.js";
const { sequelize, Customer, Order, Order_Item, Payment, Product, Product_Variant } = db;

const PAGE_SIZE = 20;
const MAX_ORDER_CENTS = 9999999999; // DECIMAL(10,2)
const PAYMENT_METHODS = { credit_card: "Credit Card", paypal: "Paypal", cash_on_delivery: "Cash" };

// Money is added up in whole cents, because decimals like 0.1 + 0.2 are not exact.
const toCents = (amount) => Math.round(amount * 100);
const fromCents = (cents) => cents / 100;

const byIdAscending = (a, b) => a - b;

/** Adds up lines for the same variant: Map of variant_id to quantity. */
const totalQuantities = (items) =>
  items.reduce(
    (totals, { variant, quantity }) =>
      new Map(totals).set(variant.variant_id, (totals.get(variant.variant_id) ?? 0) + quantity),
    new Map()
  );

/**
 * Loads the ordered variants and locks them until the transaction ends, so nobody else can buy
 * the same stock. Everything that needs both locks takes products first, then variants, each in
 * id order. That shared order is what prevents deadlocks.
 */
const lockOrderLines = async (quantities, productIds, transaction) => {
  const variantIds = [...quantities.keys()].sort(byIdAscending);
  const products = await Product.findAll({
    where: { product_id: productIds },
    order: ["product_id"],
    lock: transaction.LOCK.SHARE,
    transaction,
  });
  const variants = await Product_Variant.findAll({
    where: { variant_id: variantIds },
    order: ["variant_id"],
    lock: transaction.LOCK.UPDATE,
    transaction,
  });

  const productsById = new Map(products.map((product) => [product.product_id, product]));
  const variantsById = new Map(variants.map((variant) => [variant.variant_id, variant]));

  return variantIds.map((variantId) => {
    const variant = variantsById.get(variantId);
    const product = productsById.get(variant?.product_id);
    if (!product) throw new HttpError(409, "An item in your cart is no longer available");
    return { product, variant, quantity: quantities.get(variantId) };
  });
};

const assertInStock = ({ product, variant, quantity }) => {
  if (variant.stock >= quantity) return;
  const name = `${product.product_name} (${variant.size}, ${variant.color})`;
  throw new HttpError(409, variant.stock === 0 ? `${name} is sold out` : `Only ${variant.stock} left of ${name}`);
};

/** Saves an order using the database's own prices and stock. Returns the new order's id. */
export const placeOrder = async ({ customerId, items, paymentMethod, expectedTotal }) => {
  const quantities = totalQuantities(items);
  // A variant never moves to another product, so this needs no lock. It runs before the transaction
  // because a query outside it needs a second connection, and busy checkouts could use them all up.
  const variantRefs = await Product_Variant.findAll({
    attributes: ["product_id"],
    where: { variant_id: [...quantities.keys()] },
  });
  const productIds = variantRefs.map((ref) => ref.product_id);

  return sequelize.transaction(async (transaction) => {
    const lines = await lockOrderLines(quantities, productIds, transaction);
    lines.forEach(assertInStock);

    const totalCents = lines.reduce((sum, { variant, quantity }) => sum + toCents(variant.price) * quantity, 0);
    if (totalCents > MAX_ORDER_CENTS) throw new HttpError(400, "This order is too large");
    if (expectedTotal !== undefined && toCents(expectedTotal) !== totalCents) {
      throw new HttpError(409, "A price in your cart has changed. Please check the new total and try again.");
    }

    const total = fromCents(totalCents);
    const { order_id } = await Order.create({ customer_id: customerId, total_amount: total }, { transaction });
    await Order_Item.bulkCreate(
      lines.map(({ product, variant, quantity }) => ({
        order_id,
        product_id: product.product_id,
        variant_id: variant.variant_id,
        quantity,
        unit_price: variant.price,
      })),
      { transaction }
    );
    await Payment.create(
      { order_id, payment_method: PAYMENT_METHODS[paymentMethod], amount: total },
      { transaction }
    );
    for (const { variant, quantity } of lines) {
      await variant.update({ stock: variant.stock - quantity }, { transaction });
    }
    return order_id;
  });
};

const orderDetails = [
  { model: Customer, as: "customer", attributes: ["full_name", "email"] },
  { model: Payment, as: "payment", attributes: ["payment_method", "status"] },
  {
    model: Order_Item,
    as: "order_items",
    // paranoid: false keeps archived products visible in old orders
    include: [
      { model: Product, as: "product", attributes: ["product_name"], paranoid: false },
      { model: Product_Variant, as: "variant", attributes: ["size", "color"], paranoid: false },
    ],
  },
];

const toOrderResponse = (order) => ({
  order_id: order.order_id,
  order_date: order.order_date,
  status: order.status,
  next_statuses: NEXT_STATUSES[order.status] ?? [],
  total_amount: order.total_amount,
  payment_method: order.payment?.payment_method ?? null,
  payment_status: order.payment?.status ?? null,
  customer: order.customer,
  items: order.order_items.map((item) => ({
    order_item_id: item.order_item_id,
    product_name: item.product?.product_name ?? null,
    size: item.variant?.size ?? null,
    color: item.variant?.color ?? null,
    quantity: item.quantity,
    unit_price: item.unit_price,
  })),
});

/** One page of orders, newest first. `where` limits it, for example to one customer. */
export const listOrders = async ({ where = {}, page }) => {
  const { rows, count } = await Order.findAndCountAll({
    where,
    include: orderDetails,
    distinct: true, // count orders, not joined rows
    order: [["order_date", "DESC"], ["order_id", "DESC"]],
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });
  return { orders: rows.map(toOrderResponse), page, totalPages: Math.max(1, Math.ceil(count / PAGE_SIZE)) };
};

/** Returns null when no order matches. */
export const findOrder = async (where) => {
  const order = await Order.findOne({ where, include: orderDetails });
  return order && toOrderResponse(order);
};

const returnStock = async (orderId, transaction) => {
  const items = await Order_Item.findAll({ where: { order_id: orderId }, order: ["variant_id"], transaction });
  for (const { variant_id, quantity } of items) {
    await Product_Variant.increment("stock", { by: quantity, where: { variant_id }, transaction });
  }
};

/** Moves an order to its next status. Cancelling returns the items to stock. */
export const changeOrderStatus = (orderId, status, employeeId) =>
  sequelize.transaction(async (transaction) => {
    // The lock stops two admins from cancelling at once and returning the stock twice.
    const order = await Order.findByPk(orderId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!order) throw new HttpError(404, "Order not found");
    if (!NEXT_STATUSES[order.status]?.includes(status)) {
      throw new HttpError(409, `An order that is "${order.status}" cannot be changed to "${status}"`);
    }
    if (status === "Cancelled") await returnStock(orderId, transaction);
    await order.update({ status, employee_id: employeeId }, { transaction });
  });
