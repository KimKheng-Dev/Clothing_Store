import jwt from "jsonwebtoken";
import { createTestDatabase } from "./testDatabase.js";

/** Starts the real app on a free port against the test database. */
export const startTestServer = async () => {
  let connection;
  const { createApp } = await import("../app.js");
  const { sequelize } = (await import("../models/index.js")).default;
  const server = await new Promise((resolve, reject) => {
    const listening = createApp().listen(0, "127.0.0.1", (err) => (err ? reject(err) : resolve(listening)));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  return {
    resetDatabase: async () => {
      await connection?.end();
      connection = await createTestDatabase();
    },
    query: async (sql) => (await connection.query(sql))[0],
    /** role: "admin", "user", or null for no token. A string body is sent as it is. */
    request: async (method, path, body, role = null, id = 1) => {
      const headers = { "Content-Type": "application/json" };
      if (role) headers.Authorization = `Bearer ${jwt.sign({ id, role }, process.env.JWT_SECRET)}`;
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: typeof body === "string" ? body : body && JSON.stringify(body),
      });
      const text = await response.text();
      const isJson = response.headers.get("content-type")?.includes("application/json");
      return { status: response.status, body: isJson ? JSON.parse(text) : text };
    },
    stop: async () => {
      server.close();
      await sequelize.close();
      await connection?.end();
    },
  };
};
