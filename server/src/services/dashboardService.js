import Product from '../models/Product.js';
import StockMovement from '../models/StockMovement.js';

export const getDashboardStats = async () => {
  const now = new Date();
  const trendStart = new Date(now);
  trendStart.setDate(trendStart.getDate() - 13);
  trendStart.setHours(0, 0, 0, 0);

  const [
    totalsAgg,
    lowStockCount,
    recentMovements,
    stockByCategory,
    movementTrends,
    restockProducts,
  ] = await Promise.all([
    Product.aggregate([
      { $match: { isArchived: false } },
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalUnits: { $sum: '$quantity' },
          totalInventoryValue: { $sum: { $multiply: ['$quantity', '$unitCost'] } },
        },
      },
    ]),
    Product.countDocuments({ isArchived: false, $expr: { $lte: ['$quantity', '$reorderLevel'] } }),
    StockMovement.find()
      .populate('productId', 'name sku')
      .sort({ createdAt: -1 })
      .limit(8),
    Product.aggregate([
      { $match: { isArchived: false } },
      {
        $group: {
          _id: '$category',
          totalUnits: { $sum: '$quantity' },
          totalValue: { $sum: { $multiply: ['$quantity', '$unitCost'] } },
          productCount: { $sum: 1 },
        },
      },
      { $sort: { totalUnits: -1, _id: 1 } },
    ]),
    StockMovement.aggregate([
      { $match: { createdAt: { $gte: trendStart } } },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            type: '$type',
          },
          totalQuantity: { $sum: '$quantity' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.date': 1 } },
    ]),
    Product.find({ isArchived: false, $expr: { $lte: ['$quantity', '$reorderLevel'] } })
      .select('name sku category quantity reorderLevel unitCost sellingPrice supplierId')
      .populate('supplierId', 'name')
      .sort({ quantity: 1, name: 1 })
      .limit(10),
  ]);

  const totals = totalsAgg[0] || { totalProducts: 0, totalUnits: 0, totalInventoryValue: 0 };

  // Fill trend series for the last 14 days so chart is consistent.
  const trendMap = new Map();
  for (let i = 0; i < 14; i++) {
    const d = new Date(trendStart);
    d.setDate(trendStart.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    trendMap.set(key, { date: key, label: key.slice(5), inQty: 0, outQty: 0, inCount: 0, outCount: 0 });
  }
  for (const row of movementTrends) {
    const key = row._id.date;
    const entry = trendMap.get(key);
    if (!entry) continue;
    if (row._id.type === 'IN') {
      entry.inQty = row.totalQuantity;
      entry.inCount = row.count;
    } else if (row._id.type === 'OUT') {
      entry.outQty = row.totalQuantity;
      entry.outCount = row.count;
    }
  }

  return {
    totals: {
      totalProducts: totals.totalProducts,
      totalUnits: totals.totalUnits,
      totalInventoryValue: Number(totals.totalInventoryValue.toFixed(2)),
      lowStockCount,
    },
    recentMovements,
    stockByCategory: stockByCategory.map((row) => ({
      category: row._id || 'Uncategorized',
      totalUnits: row.totalUnits,
      totalValue: Number(row.totalValue.toFixed(2)),
      productCount: row.productCount,
    })),
    movementTrends: Array.from(trendMap.values()),
    restockProducts,
  };
};
