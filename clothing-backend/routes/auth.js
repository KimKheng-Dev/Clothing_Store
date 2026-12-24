import express from 'express';
import { loginUser, registerUser } from '../controllers/authController.js';
import { loginLimiter, registerLimiter } from '../middleware/rateLimiters.js';
import validateBody from '../middleware/validateBody.js';
import verifyToken from '../middleware/verifyToken.js';
import { loginSchema, registerSchema } from '../validation/authSchemas.js';

const router = express.Router();

router.post('/login', loginLimiter, validateBody(loginSchema), loginUser);
router.post('/register', registerLimiter, validateBody(registerSchema), registerUser);

// Example protected route
router.get('/me', verifyToken, (req, res) => {
  res.json({ message: 'Protected route accessed', user: req.user });
});

export default router;
