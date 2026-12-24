import requireRole from "./requireRole.js";
import verifyToken from "./verifyToken.js";

// Express runs the two checks in order.
const verifyAdmin = [verifyToken, requireRole("admin", "Admin access required")];

export default verifyAdmin;
