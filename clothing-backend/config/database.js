import { Sequelize } from "sequelize";
import dotenv from "dotenv";
import { getMysqlOptions } from "./mysqlOptions.js";
dotenv.config();

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    dialect: "mysql",
    dialectOptions: getMysqlOptions(process.env.DB_HOST),
  }
);

export default sequelize;
