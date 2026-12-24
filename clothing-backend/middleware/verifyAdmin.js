import verifyToken from "./verifyToken.js";
import { HttpError } from "../utils/httpError.js";

const requireAdmin = (req, res, next) => {
  if (req.user.role !== "admin") throw new HttpError(403, "Admin access required");
  next();
};

// Express runs the two checks in order.
const verifyAdmin = [verifyToken, requireAdmin];

export default verifyAdmin;
