import requireRole from "./requireRole.js";
import verifyToken from "./verifyToken.js";

// Admin tokens hold an employee id, which must never be used as a customer id.
const verifyCustomer = [verifyToken, requireRole("user", "Please use a customer account for orders")];

export default verifyCustomer;
