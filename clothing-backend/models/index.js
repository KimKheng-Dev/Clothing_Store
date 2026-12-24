import Sequelize from "sequelize";
import sequelize from "../config/database.js";

import ProductModel from "./product.model.js";
import ProductVariantModel from "./product_variant.model.js";
import CustomerModel from "./customer.model.js";
import OrderItemModel from './order_item.model.js';
import EmployeeModel from "./employee.model.js";
import OrderModel from "./order.model.js";
import PaymentModel from "./payment.model.js";

// Initialize models
const Product = ProductModel(sequelize, Sequelize.DataTypes);
const Product_Variant = ProductVariantModel(sequelize, Sequelize.DataTypes);
const Customer = CustomerModel(sequelize, Sequelize.DataTypes);
const Order_Item = OrderItemModel(sequelize, Sequelize.DataTypes);
const Employee = EmployeeModel(sequelize, Sequelize.DataTypes);
const Order = OrderModel(sequelize, Sequelize.DataTypes);
const Payment = PaymentModel(sequelize, Sequelize.DataTypes);

// Set up associations
Product.associate?.({ Product_Variant });
Product_Variant.associate?.({ Product });
Employee.associate?.({});
Order_Item.associate?.({ Product, Product_Variant, Order });
Order.associate?.({ Customer, Order_Item, Payment });

// Export models and sequelize instance
const db = {
  sequelize,
  Sequelize,
  Product,
  Product_Variant,
  Customer,
  Order,
  Order_Item,
  Payment,
  Employee,
};

export default db;
