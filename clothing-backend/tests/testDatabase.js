import { readFile } from "node:fs/promises";
import dotenv from "dotenv";
import mysql from "mysql2/promise";
import { getMysqlOptions } from "../config/mysqlOptions.js";

dotenv.config({ quiet: true });

const TEST_DB_NAME = process.env.TEST_DB_NAME || "clothing_store_test";

// The tests drop and recreate this database, so refuse anything that is not clearly a test one.
if (!/^\w+_test$/i.test(TEST_DB_NAME)) {
  throw new Error(`TEST_DB_NAME must end with "_test", got "${TEST_DB_NAME}"`);
}

// Must be set before the Sequelize models are imported.
process.env.DB_NAME = TEST_DB_NAME;
process.env.JWT_SECRET = "test-only-secret";

const readSql = async (fileName) => {
  const sql = await readFile(new URL(`../../MySQL/${fileName}`, import.meta.url), "utf8");
  // The scripts select the real database by name; the connection below selects the test one.
  const withoutDatabase = sql.replace(/^\s*(CREATE DATABASE|USE)\b.*$/gim, "");
  if (/Clothing_Store_DB/i.test(withoutDatabase)) {
    throw new Error(`${fileName} still refers to the real database`);
  }
  return withoutDatabase;
};

/** Rebuilds the test database from the project's own SQL scripts and returns a connection. */
export const createTestDatabase = async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true,
    ...getMysqlOptions(process.env.DB_HOST),
  });
  await connection.query(
    `DROP DATABASE IF EXISTS ${TEST_DB_NAME}; CREATE DATABASE ${TEST_DB_NAME}; USE ${TEST_DB_NAME};`
  );
  await connection.query(await readSql("1_Tables_(DDL).sql"));
  await connection.query(await readSql("4_Inserts.sql"));
  return connection;
};
