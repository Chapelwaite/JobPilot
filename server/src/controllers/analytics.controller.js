import { asyncHandler } from '../utils/asyncHandler.js';
import * as analyticsService from '../services/analytics.service.js';

// GET /api/analytics/dashboard
export const getDashboard = asyncHandler(async (req, res) => {
  const data = await analyticsService.getDashboard(req.user.id);
  res.json(data);
});

// GET /api/analytics/charts
export const getCharts = asyncHandler(async (req, res) => {
  const data = await analyticsService.getCharts(req.user.id);
  res.json(data);
});

// GET /api/analytics/insights
export const getInsights = asyncHandler(async (req, res) => {
  const data = await analyticsService.getInsights(req.user.id);
  res.json(data);
});
