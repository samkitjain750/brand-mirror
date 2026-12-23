import { Response } from 'express';
import { asyncHandler } from '../../utils/errorHandler.js';
import { AuthenticatedRequest } from '../../types/index.js';
import { authService } from './auth.service.js';
import { loginSchema, refreshSchema } from './auth.validation.js';

export const login = asyncHandler(async (req, res) => {
  const { username, password } = loginSchema.parse(req.body);
  const result = await authService.login(username, password);
  res.json({ success: true, data: result });
});

export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = refreshSchema.parse(req.body);
  const result = await authService.refresh(refreshToken);
  res.json({ success: true, data: result });
});

export const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = refreshSchema.parse(req.body);
  await authService.logout(refreshToken);
  res.json({ success: true, message: 'Logged out successfully' });
});

export const me = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  res.json({ success: true, data: req.user });
});
