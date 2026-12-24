import { HttpError } from "../utils/httpError.js";

/** Use after verifyToken. */
const requireRole = (role, message) => (req, res, next) => {
  if (req.user.role !== role) throw new HttpError(403, message);
  next();
};

export default requireRole;
