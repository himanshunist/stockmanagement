import { Router } from 'express';
import * as stockController from '../controllers/stockController.js';
import validate from '../middleware/validate.js';
import { stockOperationRules, movementQueryRules } from '../validators/stockValidators.js';

const router = Router();

router.post('/in', stockOperationRules, validate, stockController.stockIn);
router.post('/out', stockOperationRules, validate, stockController.stockOut);
router.get('/movements', movementQueryRules, validate, stockController.listMovements);

export default router;
