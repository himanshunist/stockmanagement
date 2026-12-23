import { Router } from 'express';
import * as supplierController from '../controllers/supplierController.js';
import validate from '../middleware/validate.js';
import validateObjectId from '../middleware/validateObjectId.js';
import { createSupplierRules, updateSupplierRules, supplierIdRules } from '../validators/supplierValidators.js';

const router = Router();

router.get('/', supplierController.listSuppliers);
router.get('/:id', validateObjectId('id'), supplierController.getSupplier);
router.post('/', createSupplierRules, validate, supplierController.createSupplier);
router.put('/:id', updateSupplierRules, validate, supplierController.updateSupplier);
router.delete('/:id', supplierIdRules, validate, supplierController.deleteSupplier);

export default router;
