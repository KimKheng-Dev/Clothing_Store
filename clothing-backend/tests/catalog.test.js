import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { startTestServer } from "./testServer.js";

const PRODUCT = { product_name: "Cap", category: "Accessories", image_url: "", description: "" };
const VARIANT = { size: "M", color: "Red", price: 10, stock: 3 };

let api;
const createProduct = (variant) =>
  api.request("POST", "/api/admin/products", { ...PRODUCT, variants: [{ ...VARIANT, ...variant }] }, "admin");

before(async () => {
  api = await startTestServer();
});
beforeEach(() => api.resetDatabase());
after(() => api.stop());

test("ranking lists products by units sold", async () => {
  const response = await api.request("GET", "/api/ranking");

  assert.equal(response.status, 200);
  assert.deepEqual(
    response.body.map((p) => [p.product_name, p.totalSold]),
    [["Sunglasses", 3], ["Blue T-Shirt", 2], ["Denim Jacket", 1], ["Summer Hat", 1]]
  );
  assert.equal(response.body[0].variants[0].price, 29.99);
});

test("ranking can be limited to one category", async () => {
  const response = await api.request("GET", "/api/ranking?category=Men");

  assert.deepEqual(response.body.map((p) => p.product_name), ["Blue T-Shirt", "Denim Jacket"]);
  assert.equal((await api.request("GET", "/api/ranking?category=Cars")).status, 400);
});

test("ranking leaves out archived products", async () => {
  await api.request("DELETE", "/api/admin/products/5", undefined, "admin");

  const { body } = await api.request("GET", "/api/ranking");

  assert.equal(body[0].product_name, "Blue T-Shirt");
});

test("a sold-out or free variant can be saved", async () => {
  const response = await createProduct({ stock: 0, price: 0 });

  assert.equal(response.status, 201);
  const { body } = await api.request("GET", `/api/products/${response.body.product_id}`);
  assert.deepEqual([body.variants[0].stock, body.variants[0].price], [0, 0]);
});

test("numbers typed in a form are accepted", async () => {
  const response = await createProduct({ price: ".5", stock: "1e2" });

  assert.equal(response.status, 201);
  const { body } = await api.request("GET", `/api/products/${response.body.product_id}`);
  assert.deepEqual([body.variants[0].price, body.variants[0].stock], [0.5, 100]);
});

test("invalid variants are rejected", async () => {
  const invalidFields = [
    { stock: "" }, { stock: null }, { stock: -1 }, { stock: 1.5 },
    { price: "" }, { price: -1 }, { price: "abc" }, { size: "" }, { size: "X".repeat(21) }, { color: undefined },
  ];
  for (const fields of invalidFields) {
    assert.equal((await createProduct(fields)).status, 400, JSON.stringify(fields));
  }
});

test("a product id must be a positive whole number", async () => {
  for (const id of ["abc", "1.5", "-1", "0"]) {
    assert.equal((await api.request("GET", `/api/products/${id}`)).status, 400, id);
  }
});

test("checkout rejects invalid carts", async () => {
  const cart = (quantity, paymentMethod = "paypal") => ({
    items: [{ variant: { variant_id: 1 }, quantity }],
    paymentMethod,
  });
  const checkout = (body, role = "user") => api.request("POST", "/api/checkout", body, role);

  assert.equal((await checkout(cart(1))).status, 201);
  assert.equal((await checkout(cart(1), null)).status, 401);
  for (const body of [cart(-5), cart(0), cart(1, "nonsense"), { ...cart(1), items: "abc" }, { ...cart(1), items: [] }]) {
    const response = await checkout(body);
    assert.equal(response.status, 400);
    assert.equal(typeof response.body.message, "string");
  }
});
