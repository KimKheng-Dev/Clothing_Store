import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import jwt from "jsonwebtoken";
import { createTestDatabase } from "./testDatabase.js";

// Seed data used below: product 1 has one variant (id 1, M / Blue), sold in order item 1.
const PRODUCT = { product_name: "Blue T-Shirt", category: "Men", image_url: "", description: "Edited" };
const SOLD_VARIANT = { variant_id: 1, size: "M", color: "Blue", price: 19.99, stock: 50 };
const NEW_VARIANT = { size: "L", color: "Blue", price: 21.5, stock: 5 };
// Passes the API's validation but not the database's (size is VARCHAR(20)).
const UNSAVEABLE_VARIANT = { ...NEW_VARIANT, size: "X".repeat(21) };

let connection;
let sequelize;
let server;
let baseUrl;

const request = async (method, path, body, role = "admin") => {
  const token = jwt.sign({ id: 1, role }, process.env.JWT_SECRET);
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: body && JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
};

const updateProduct = (variants, fields = {}) =>
  request("PUT", "/api/admin/products/1", { ...PRODUCT, ...fields, variants });

const getVariants = async () => (await request("GET", "/api/products/1")).body.variants;

const query = async (sql) => (await connection.query(sql))[0];

before(async () => {
  const { default: productRoutes } = await import("../routes/products.js");
  ({ sequelize } = (await import("../models/index.js")).default);
  const app = express().use(express.json()).use("/api", productRoutes);
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  await connection?.end();
  connection = await createTestDatabase();
});

after(async () => {
  server?.close();
  await sequelize?.close();
  await connection?.end();
});

test("editing a product keeps its order history and variant ids", async () => {
  const response = await updateProduct([{ ...SOLD_VARIANT, price: 25 }]);

  assert.equal(response.status, 200);
  const items = await query("SELECT variant_id, unit_price FROM Order_Items WHERE order_item_id = 1");
  assert.deepEqual(items.map((item) => ({ ...item })), [{ variant_id: 1, unit_price: "19.99" }]);
  const variants = await getVariants();
  assert.deepEqual(variants.map((v) => [v.variant_id, v.price]), [[1, 25]]);
});

test("editing can add one variant and keep another", async () => {
  await updateProduct([SOLD_VARIANT, NEW_VARIANT]);

  const variants = await getVariants();
  assert.deepEqual(variants.map((v) => v.size).sort(), ["L", "M"]);
  assert.ok(variants.some((v) => v.variant_id === 1));
});

test("removing a sold variant hides it but keeps the order item", async () => {
  await updateProduct([NEW_VARIANT]);

  assert.deepEqual((await getVariants()).map((v) => v.size), ["L"]);
  assert.equal((await query("SELECT * FROM Order_Items WHERE variant_id = 1")).length, 1);
});

test("adding back a removed variant restores the original row", async () => {
  await updateProduct([NEW_VARIANT]);
  const { variant_id, ...sameSizeAndColor } = SOLD_VARIANT;

  const response = await updateProduct([{ ...sameSizeAndColor, stock: 7 }]);

  assert.equal(response.status, 200);
  assert.deepEqual((await getVariants()).map((v) => [v.variant_id, v.stock]), [[variant_id, 7]]);
});

test("a failed edit changes nothing", async () => {
  const response = await updateProduct([NEW_VARIANT, UNSAVEABLE_VARIANT], { description: "Half saved" });

  assert.equal(response.status, 500);
  const { body: product } = await request("GET", "/api/products/1");
  assert.equal(product.description, "Cotton t-shirt");
  assert.deepEqual(product.variants.map((v) => v.variant_id), [1]);
});

test("two variants with the same size and color are rejected", async () => {
  await updateProduct([NEW_VARIANT]); // archives M / Blue, which both rows below would match
  const { variant_id, ...mediumBlue } = SOLD_VARIANT;
  const variants = [{ ...mediumBlue, stock: 5 }, { ...mediumBlue, color: "blue", stock: 9 }];

  const updated = await updateProduct(variants);
  const created = await request("POST", "/api/admin/products", { ...PRODUCT, variants });

  assert.equal(updated.status, 400);
  assert.equal(created.status, 400);
  assert.deepEqual((await getVariants()).map((v) => v.size), ["L"]);
});

test("renaming a variant to match an archived one is a conflict", async () => {
  await updateProduct([NEW_VARIANT]);
  const [large] = await getVariants();

  const response = await updateProduct([{ ...large, size: "M" }]);

  assert.equal(response.status, 409);
  assert.deepEqual((await getVariants()).map((v) => v.size), ["L"]);
});

test("a variant of another product is rejected", async () => {
  const response = await updateProduct([{ ...SOLD_VARIANT, variant_id: 3 }]);

  assert.equal(response.status, 400);
  const [other] = await query("SELECT product_id, size FROM Product_Variants WHERE variant_id = 3");
  assert.deepEqual({ ...other }, { product_id: 3, size: "L" });
});

test("a failed create leaves no product behind", async () => {
  const response = await request("POST", "/api/admin/products", {
    ...PRODUCT,
    product_name: "Orphan",
    variants: [NEW_VARIANT, UNSAVEABLE_VARIANT],
  });

  assert.equal(response.status, 500);
  assert.equal((await query("SELECT * FROM Products WHERE product_name = 'Orphan'")).length, 0);
});

test("deleting a product hides it but keeps its order history", async () => {
  const response = await request("DELETE", "/api/admin/products/1");

  assert.equal(response.status, 200);
  assert.equal((await request("GET", "/api/products/1")).status, 404);
  const { body: products } = await request("GET", "/api/products");
  assert.ok(!products.some((p) => p.product_id === 1));
  assert.equal((await query("SELECT * FROM Order_Items WHERE product_id = 1")).length, 1);
});

test("the database refuses to erase a sold variant or product", async () => {
  await assert.rejects(query("DELETE FROM Product_Variants WHERE variant_id = 1"), /foreign key/i);
  await assert.rejects(query("DELETE FROM Products WHERE product_id = 1"), /foreign key/i);
});

test("customers cannot edit or delete products", async () => {
  const body = { ...PRODUCT, variants: [SOLD_VARIANT] };

  assert.equal((await request("PUT", "/api/admin/products/1", body, "user")).status, 403);
  assert.equal((await request("DELETE", "/api/admin/products/1", undefined, "user")).status, 403);
});
