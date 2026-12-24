import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { startTestServer } from "./testServer.js";

const NEW_CUSTOMER = {
  full_name: "Dara Sok",
  email: "dara@example.com",
  password: "long-enough",
  gender: "Other",
  phone: "",
  address: "",
};
const ADMIN_LOGIN = { email: "rock@store.com", password: "admin" };

let api;
const register = (fields) => api.request("POST", "/api/auth/register", { ...NEW_CUSTOMER, ...fields });
const login = (body) => api.request("POST", "/api/auth/login", body);

before(async () => {
  api = await startTestServer();
});
beforeEach(() => api.resetDatabase());
after(() => api.stop());

test("a customer can register without a phone number and log in", async () => {
  assert.equal((await register()).status, 201);

  const response = await login({ email: NEW_CUSTOMER.email, password: NEW_CUSTOMER.password });

  assert.equal(response.status, 200);
  assert.equal(response.body.user.role, "user");
  const [customer] = await api.query("SELECT phone FROM Customers WHERE email = 'dara@example.com'");
  assert.equal(customer.phone, null);
});

test("registration rejects invalid fields with a readable message", async () => {
  const invalidFields = [
    { password: "short" },
    { password: "é".repeat(40) }, // 80 bytes: bcrypt would ignore everything after 72
    { email: "not-an-email" },
    { full_name: " " },
    { phone: "call me" },
    { gender: "Unknown" },
  ];
  for (const fields of invalidFields) {
    const response = await register(fields);
    assert.equal(response.status, 400, JSON.stringify(fields));
    assert.equal(typeof response.body.message, "string");
  }
});

test("an email can only be registered once", async () => {
  assert.equal((await register({ email: "alice.johnson@gmail.com" })).status, 409);
});

test("nobody can register with an admin's email", async () => {
  assert.equal((await register({ email: ADMIN_LOGIN.email })).status, 409);
});

test("an admin can log in even if a customer already has the same email", async () => {
  await api.query("UPDATE Customers SET email = 'rock@store.com' WHERE customer_id = 1");

  const response = await login(ADMIN_LOGIN);

  assert.equal(response.status, 200);
  assert.equal(response.body.user.role, "admin");
});

test("a failed login does not reveal whether the email exists", async () => {
  const unknownEmail = await login({ email: "nobody@example.com", password: "wrong" });
  const wrongPassword = await login({ ...ADMIN_LOGIN, password: "wrong" });

  assert.equal(unknownEmail.status, 401);
  assert.deepEqual(unknownEmail, wrongPassword);
});

test("bad requests get JSON errors without internal details", async () => {
  const responses = [
    [400, await login("{bad")],
    [400, await login()],
    [404, await api.request("GET", "/api/nothing-here")],
  ];
  for (const [status, response] of responses) {
    assert.equal(response.status, status);
    assert.deepEqual(Object.keys(response.body), ["message"]);
    assert.doesNotMatch(response.body.message, /node_modules|at position/);
  }
});

test("an invalid token is rejected", async () => {
  assert.equal((await api.request("GET", "/api/auth/me")).status, 401);
});

// Keep last: it uses up the login attempts of this test run.
test("repeated failed logins are blocked", async () => {
  const statuses = [];
  for (let attempt = 0; attempt < 11; attempt += 1) {
    statuses.push((await login({ ...ADMIN_LOGIN, password: "wrong" })).status);
  }

  assert.equal(statuses.at(-1), 429);
  assert.equal(typeof (await login(ADMIN_LOGIN)).body.message, "string");
});
