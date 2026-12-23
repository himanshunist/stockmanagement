import { Router } from 'express';
import * as productController from '../controllers/productController.js';
import validate from '../middleware/validate.js';
import validateObjectId from '../middleware/validateObjectId.js';
import {
  createProductRules,
  updateProductRules,
  productIdRules,
  listProductsRules,
} from '../validators/productValidators.js';

const router = Router();

router.get('/', listProductsRules, validate, productController.listProducts);
router.get('/categories', productController.getCategories);
router.get('/:id', validateObjectId('id'), productController.getProduct);
router.post('/', createProductRules, validate, productController.createProduct);
router.put('/:id', updateProductRules, validate, productController.updateProduct);
router.delete('/:id', productIdRules, validate, productController.deleteProduct);

export default router;
