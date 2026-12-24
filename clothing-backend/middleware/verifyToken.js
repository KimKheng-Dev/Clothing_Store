import jwt from 'jsonwebtoken';
import { HttpError } from '../utils/httpError.js';

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    throw new HttpError(401, 'Please log in first');
  }

  try {
    req.user = jwt.verify(authHeader.slice('Bearer '.length), process.env.JWT_SECRET);
  } catch {
    throw new HttpError(401, 'Your session is invalid or has expired. Please log in again.');
  }
  next();
};

export default verifyToken;
