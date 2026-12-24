import { HttpError } from "../utils/httpError.js";

/** For router.param("id", validateId). */
const validateId = (req, res, next, id) => {
  if (!/^[1-9]\d{0,9}$/.test(id)) throw new HttpError(400, "Invalid ID");
  next();
};

export default validateId;
