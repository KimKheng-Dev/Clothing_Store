import { changeOrderStatus, findOrder, listOrders, placeOrder } from "../services/orderService.js";
import { HttpError } from "../utils/httpError.js";
import { pageSchema } from "../validation/orderSchemas.js";

const readPage = (req) => {
  const page = pageSchema.safeParse(req.query.page);
  if (!page.success) throw new HttpError(400, "Invalid page");
  return page.data;
};

const sendOrder = async (res, where) => {
  const order = await findOrder(where);
  if (!order) throw new HttpError(404, "Order not found");
  res.json(order);
};

export const checkout = async (req, res) => {
  const orderId = await placeOrder({ ...req.body, customerId: req.user.id });
  res.status(201).json({ success: true, orderId });
};

export const getMyOrders = async (req, res) => {
  res.json(await listOrders({ where: { customer_id: req.user.id }, page: readPage(req) }));
};

// Another customer's order gives the same 404 as one that does not exist.
export const getMyOrder = (req, res) =>
  sendOrder(res, { order_id: req.params.id, customer_id: req.user.id });

export const getAllOrders = async (req, res) => {
  res.json(await listOrders({ page: readPage(req) }));
};

export const getAnyOrder = (req, res) => sendOrder(res, { order_id: req.params.id });

export const updateOrderStatus = async (req, res) => {
  await changeOrderStatus(req.params.id, req.body.status, req.user.id);
  await sendOrder(res, { order_id: req.params.id });
};
