import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { startTestServer } from "./testServer.js";

// Seed data used below: variant 1 costs 19.99 (stock 50), variant 2 is sold out,
// variant 3 costs 89.99 (stock 15). Orders 1-4 belong to customer 1, orders 5-6 to customer 2.
const SEEDED_ORDERS = 6;

let api;
const item = (variant_id, quantity = 1, extra = {}) => ({ variant: { variant_id, ...extra }, quantity });
const checkout = (items, { customer = 1, role = "user", ...fields } = {}) =>
  api.request("POST", "/api/checkout", { items, paymentMethod: "paypal", ...fields }, role, customer);
const asCustomer = (path, customer = 1) => api.request("GET", path, undefined, "user", customer);
const asAdmin = (path) => api.request("GET", path, undefined, "admin");
const setStatus = (orderId, status, role = "admin") =>
  api.request("PATCH", `/api/admin/orders/${orderId}/status`, { status }, role, 2);

const count = async (table) => (await api.query(`SELECT COUNT(*) AS n FROM ${table}`))[0].n;
const stockOf = async (id) =>
  (await api.query(`SELECT stock FROM Product_Variants WHERE variant_id = ${id}`))[0].stock;
const assertNothingSaved = async () => {
  assert.equal(await count("Orders"), SEEDED_ORDERS);
  assert.equal(await stockOf(1), 50);
};

before(async () => {
  api = await startTestServer();
});
beforeEach(() => api.resetDatabase());
after(() => api.stop());

test("checkout saves the order, its items and payment, and reduces stock", async () => {
  const response = await checkout([item(1, 2), item(3)]);

  assert.equal(response.status, 201);
  const { status, body: order } = await asCustomer(`/api/orders/${response.body.orderId}`);
  assert.equal(status, 200);
  assert.deepEqual([order.total_amount, order.status, order.payment_method], [129.97, "Pending", "Paypal"]);
  assert.deepEqual(
    order.items.map((i) => [i.product_name, i.size, i.quantity, i.unit_price]),
    [["Blue T-Shirt", "M", 2, 19.99], ["Denim Jacket", "L", 1, 89.99]]
  );
  assert.deepEqual([await stockOf(1), await stockOf(3)], [48, 14]);
});

test("prices sent by the browser are ignored", async () => {
  const response = await checkout([item(1, 1, { price: 0.01 })]);

  const { body: order } = await asCustomer(`/api/orders/${response.body.orderId}`);
  assert.equal(order.total_amount, 19.99);
});

test("checkout stops when the total the customer saw is out of date", async () => {
  const response = await checkout([item(1)], { expectedTotal: 15 });

  assert.equal(response.status, 409);
  await assertNothingSaved();
  assert.equal((await checkout([item(1, 3)], { expectedTotal: 19.99 * 3 })).status, 201);
});

test("one sold-out item stops the whole order", async () => {
  const response = await checkout([item(1), item(2)]);

  assert.equal(response.status, 409);
  assert.match(response.body.message, /Floral Dress/);
  await assertNothingSaved();
});

test("the same variant on two lines counts towards one stock limit", async () => {
  assert.equal((await checkout([item(1, 30), item(1, 30)])).status, 409);
  await assertNothingSaved();
});

test("archived and unknown items cannot be bought", async () => {
  await api.request("DELETE", "/api/admin/products/3", undefined, "admin");

  assert.equal((await checkout([item(3)])).status, 409);
  assert.equal((await checkout([item(99999)])).status, 409);
});

test("only one of several simultaneous buyers gets the last item", async () => {
  await api.query("UPDATE Product_Variants SET stock = 1 WHERE variant_id = 1");

  const responses = await Promise.all(Array.from({ length: 8 }, () => checkout([item(1)])));

  assert.deepEqual(responses.map((r) => r.status).sort(), [201, ...Array(7).fill(409)]);
  assert.equal(await stockOf(1), 0);
  assert.equal(await count("Orders"), SEEDED_ORDERS + 1);
});

test("simultaneous orders and product edits do not deadlock", async () => {
  const edit = () =>
    api.request(
      "PUT",
      "/api/admin/products/1",
      {
        product_name: "Blue T-Shirt",
        category: "Men",
        variants: [{ variant_id: 1, size: "M", color: "Blue", price: 19.99, stock: 50 }],
      },
      "admin"
    );
  const work = Array.from({ length: 6 }, (_, i) => [
    checkout(i % 2 ? [item(1), item(3)] : [item(3), item(1)]),
    edit(),
  ]);

  const statuses = (await Promise.all(work.flat())).map((r) => r.status);

  assert.ok(statuses.every((status) => status < 300), statuses.join());
});

test("an admin account cannot place an order", async () => {
  assert.equal((await checkout([item(1)], { role: "admin" })).status, 403);
  await assertNothingSaved();
});

test("customers only see their own orders", async () => {
  const { body } = await asCustomer("/api/orders", 2);

  assert.deepEqual(body.orders.map((o) => o.order_id), [6, 5]);
  assert.equal((await asCustomer("/api/orders/1", 2)).status, 404);
  assert.equal((await api.request("GET", "/api/orders")).status, 401);
});

test("past orders still show products that were archived", async () => {
  await api.request("DELETE", "/api/admin/products/1", undefined, "admin");

  const { body: order } = await asCustomer("/api/orders/1");

  assert.equal(order.items[0].product_name, "Blue T-Shirt");
});

test("admins see every order, newest first, in pages", async () => {
  const { body } = await asAdmin("/api/admin/orders");
  assert.deepEqual(body.orders.map((o) => o.order_id), [6, 5, 4, 3, 2, 1]);
  assert.deepEqual([body.page, body.totalPages], [1, 1]);
  assert.equal(body.orders[0].customer.full_name, "Bob Smith");

  assert.deepEqual((await asAdmin("/api/admin/orders?page=2")).body.orders, []);
  assert.equal((await asAdmin("/api/admin/orders?page=0")).status, 400);
  assert.equal((await asCustomer("/api/admin/orders")).status, 403);
  assert.equal((await asCustomer("/api/admin/orders/1")).status, 403);
});

test("an admin moves an order through each step in turn", async () => {
  assert.equal((await setStatus(6, "Delivered")).status, 409);
  for (const status of ["Confirmed", "Out for Delivery", "Delivered"]) {
    assert.equal((await setStatus(6, status)).status, 200, status);
  }

  assert.equal((await setStatus(6, "Cancelled")).status, 409);
  assert.equal((await setStatus(6, "Lost")).status, 400);
  assert.equal((await setStatus(999, "Confirmed")).status, 404);
  assert.equal((await setStatus(1, "Cancelled", "user")).status, 403);
  assert.equal((await asAdmin("/api/admin/orders/6")).body.status, "Delivered");
});

test("cancelling an order returns its stock once", async () => {
  const { body } = await checkout([item(1, 5)]);
  assert.equal(await stockOf(1), 45);

  const responses = await Promise.all([setStatus(body.orderId, "Cancelled"), setStatus(body.orderId, "Cancelled")]);

  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
  assert.equal(await stockOf(1), 50);
});

test("cancelled orders do not count towards the ranking", async () => {
  await setStatus(1, "Cancelled");

  const { body } = await api.request("GET", "/api/ranking?category=Men");

  assert.deepEqual(body.map((p) => p.product_name), ["Denim Jacket"]);
});
