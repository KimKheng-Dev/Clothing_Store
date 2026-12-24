import express from 'express';
import checkoutController from '../controllers/checkoutController.js';
import validateBody from '../middleware/validateBody.js';
import verifyToken from '../middleware/verifyToken.js';
import { checkoutSchema } from '../validation/checkoutSchemas.js';

const router = express.Router();

router.post('/', verifyToken, validateBody(checkoutSchema), checkoutController.processCheckout);

export default router;
