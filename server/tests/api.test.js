import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import Product from '../src/models/Product.js';
import Supplier from '../src/models/Supplier.js';
import StockMovement from '../src/models/StockMovement.js';

const makeProduct = (overrides = {}) => ({
  name: 'Test Widget',
  sku: 'TW-001',
  category: 'Widgets',
  description: 'A test product',
  unitCost: 10,
  sellingPrice: 15,
  quantity: 20,
  reorderLevel: 5,
  ...overrides,
});

const createProduct = async (overrides = {}) => {
  const res = await request(app).post('/api/products').send(makeProduct(overrides));
  return res;
};

describe('Health check', () => {
  it('returns API health status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
  });
});

describe('Products API', () => {
  it('creates a valid product', async () => {
    const res = await createProduct();
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('Test Widget');
    expect(res.body.data.sku).toBe('TW-001');
    expect(res.body.data.quantity).toBe(20);
  });

  it('rejects a product with invalid fields', async () => {
    const res = await request(app).post('/api/products').send({
      name: '',
      sku: '',
      category: '',
      unitCost: -5,
      sellingPrice: -1,
      quantity: -2,
      reorderLevel: -1,
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects duplicate SKUs (case-insensitive/normalized)', async () => {
    await createProduct({ sku: 'ABC-123' });
    const res = await createProduct({ sku: 'abc-123', name: 'Another' });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('updates product details', async () => {
    const created = await createProduct();
    const id = created.body.data._id;
    const res = await request(app)
      .put(`/api/products/${id}`)
      .send({ name: 'Updated Widget', sellingPrice: 25, reorderLevel: 10 });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Updated Widget');
    expect(res.body.data.sellingPrice).toBe(25);
    expect(res.body.data.reorderLevel).toBe(10);
  });

  it('lists products with search and filters', async () => {
    await createProduct({ name: 'Blue Pen', sku: 'PEN-001', category: 'Stationery', quantity: 2, reorderLevel: 5 });
    await createProduct({ name: 'Red Notebook', sku: 'NOTE-001', category: 'Stationery', quantity: 50, reorderLevel: 5 });
    await createProduct({ name: 'USB Cable', sku: 'USB-001', category: 'Electronics', quantity: 0, reorderLevel: 3 });

    const searchRes = await request(app).get('/api/products?search=pen');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);
    expect(searchRes.body.data[0].name).toBe('Blue Pen');

    const categoryRes = await request(app).get('/api/products?category=Stationery');
    expect(categoryRes.status).toBe(200);
    expect(categoryRes.body.data).toHaveLength(2);

    const lowRes = await request(app).get('/api/products?stockStatus=low');
    expect(lowRes.status).toBe(200);
    // Blue Pen qty 2 <= reorder 5 is low (and >0)
    expect(lowRes.body.data.some((p) => p.sku === 'PEN-001')).toBe(true);

    const outRes = await request(app).get('/api/products?stockStatus=out-of-stock');
    expect(outRes.status).toBe(200);
    expect(outRes.body.data).toHaveLength(1);
    expect(outRes.body.data[0].sku).toBe('USB-001');
  });

  it('handles invalid IDs and missing products', async () => {
    const badId = await request(app).get('/api/products/not-an-id');
    expect(badId.status).toBe(400);

    const missing = await request(app).get(`/api/products/${new mongoose.Types.ObjectId()}`);
    expect(missing.status).toBe(404);
  });
});

describe('Stock API', () => {
  let product;

  beforeEach(async () => {
    const res = await createProduct({ quantity: 10, reorderLevel: 3, sku: 'STOCK-001' });
    product = res.body.data;
  });

  it('records stock-in and updates quantity', async () => {
    const res = await request(app).post('/api/stock/in').send({
      productId: product._id,
      quantity: 5,
      reason: 'Purchase',
    });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.product.quantity).toBe(15);
    expect(res.body.data.movement.type).toBe('IN');
    expect(res.body.data.movement.previousQuantity).toBe(10);
    expect(res.body.data.movement.newQuantity).toBe(15);

    const stored = await Product.findById(product._id);
    expect(stored.quantity).toBe(15);
  });

  it('records stock-out and updates quantity', async () => {
    const res = await request(app).post('/api/stock/out').send({
      productId: product._id,
      quantity: 4,
      reason: 'Sale',
    });
    expect(res.status).toBe(201);
    expect(res.body.data.product.quantity).toBe(6);
    expect(res.body.data.movement.type).toBe('OUT');
    expect(res.body.data.movement.previousQuantity).toBe(10);
    expect(res.body.data.movement.newQuantity).toBe(6);
  });

  it('rejects stock-out beyond available quantity', async () => {
    const res = await request(app).post('/api/stock/out').send({
      productId: product._id,
      quantity: 999,
      reason: 'Sale',
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);

    const stored = await Product.findById(product._id);
    expect(stored.quantity).toBe(10);
  });

  it('rejects invalid stock quantities (zero/negative/non-integer)', async () => {
    const zero = await request(app).post('/api/stock/in').send({
      productId: product._id,
      quantity: 0,
      reason: 'Purchase',
    });
    expect(zero.status).toBe(400);

    const negative = await request(app).post('/api/stock/out').send({
      productId: product._id,
      quantity: -2,
      reason: 'Damage',
    });
    expect(negative.status).toBe(400);

    const fractional = await request(app).post('/api/stock/in').send({
      productId: product._id,
      quantity: 1.5,
      reason: 'Purchase',
    });
    expect(fractional.status).toBe(400);
  });

  it('ensures stock movements are recorded correctly', async () => {
    await request(app).post('/api/stock/in').send({ productId: product._id, quantity: 5, reason: 'Purchase' });
    await request(app).post('/api/stock/out').send({ productId: product._id, quantity: 3, reason: 'Sale' });

    const movementsRes = await request(app).get('/api/stock/movements');
    expect(movementsRes.status).toBe(200);
    expect(movementsRes.body.data).toHaveLength(2);
    // Newest first
    expect(movementsRes.body.data[0].type).toBe('OUT');
    expect(movementsRes.body.data[1].type).toBe('IN');

    const byProduct = await request(app).get(`/api/stock/movements?productId=${product._id}&type=IN`);
    expect(byProduct.status).toBe(200);
    expect(byProduct.body.data).toHaveLength(1);
    expect(byProduct.body.data[0].reason).toBe('Purchase');
  });

  it('rejects stock operation for missing product', async () => {
    const res = await request(app).post('/api/stock/in').send({
      productId: new mongoose.Types.ObjectId().toString(),
      quantity: 1,
      reason: 'Purchase',
    });
    expect(res.status).toBe(404);
  });

  it('prevents direct quantity edit through product update', async () => {
    const res = await request(app).put(`/api/products/${product._id}`).send({ quantity: 999, name: 'Name Changed' });
    expect(res.status).toBe(200);
    const stored = await Product.findById(product._id);
    expect(stored.quantity).toBe(10); // unchanged
    expect(stored.name).toBe('Name Changed');
  });
});

describe('Suppliers API', () => {
  it('creates and lists suppliers', async () => {
    const createRes = await request(app).post('/api/suppliers').send({
      name: 'Acme Supplies',
      contactPerson: 'Jane Doe',
      email: 'jane@acme.com',
      phone: '+1-555-0100',
      address: '123 Main St',
    });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.name).toBe('Acme Supplies');

    const listRes = await request(app).get('/api/suppliers');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBe(1);
  });

  it('rejects invalid supplier payload', async () => {
    const res = await request(app).post('/api/suppliers').send({
      name: '',
      contactPerson: '',
      email: 'not-an-email',
      phone: '',
      address: '',
    });
    expect(res.status).toBe(400);
  });

  it('prevents deleting supplier linked to products', async () => {
    const supplierRes = await request(app).post('/api/suppliers').send({
      name: 'Linked Supplier',
      contactPerson: 'John',
      email: 'john@supplier.com',
      phone: '1234567890',
      address: 'Somewhere',
    });
    const supplierId = supplierRes.body.data._id;

    await createProduct({ sku: 'LINK-001', supplierId });

    const delRes = await request(app).delete(`/api/suppliers/${supplierId}`);
    expect(delRes.status).toBe(409);
  });
});

describe('Dashboard API', () => {
  it('returns dashboard stats from persisted data', async () => {
    const p1 = await createProduct({ name: 'A', sku: 'DASH-001', quantity: 10, unitCost: 5, reorderLevel: 3, category: 'Cat1' });
    const p2 = await createProduct({ name: 'B', sku: 'DASH-002', quantity: 2, unitCost: 20, reorderLevel: 5, category: 'Cat2' });
    // p2 is low stock (2 <= 5)

    await request(app).post('/api/stock/in').send({ productId: p1.body.data._id, quantity: 5, reason: 'Purchase' });
    await request(app).post('/api/stock/out').send({ productId: p1.body.data._id, quantity: 3, reason: 'Sale' });

    const res = await request(app).get('/api/dashboard');
    expect(res.status).toBe(200);
    const data = res.body.data;
    expect(data.totals.totalProducts).toBe(2);
    // quantities after movements: p1 = 10+5-3 = 12, p2 = 2 => total 14
    expect(data.totals.totalUnits).toBe(14);
    // inventory value = 12*5 + 2*20 = 60 + 40 = 100
    expect(data.totals.totalInventoryValue).toBe(100);
    expect(data.totals.lowStockCount).toBe(1);
    expect(Array.isArray(data.recentMovements)).toBe(true);
    expect(data.recentMovements.length).toBe(2);
    expect(Array.isArray(data.stockByCategory)).toBe(true);
    expect(Array.isArray(data.movementTrends)).toBe(true);
    expect(Array.isArray(data.restockProducts)).toBe(true);
    expect(data.restockProducts.some((p) => p.sku === 'DASH-002')).toBe(true);
  });
});
