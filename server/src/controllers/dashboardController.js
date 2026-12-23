import asyncHandler from '../utils/asyncHandler.js';
import * as dashboardService from '../services/dashboardService.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const data = await dashboardService.getDashboardStats();
  res.json({ success: true, data });
});
