import { NextFunction, Response } from 'express';
import { Role } from '../db/enums.js';
import { findUserById } from '../db/users.js';
import { AppError } from '../utils/AppError.js';
import { AuthenticatedRequest } from '../types/index.js';
import { asyncHandler } from '../utils/errorHandler.js';
import { verifyAccessToken } from '../utils/jwt.js';

/** Reject tokens issued before a DB reset (user row deleted) so clients refresh the session. */
export const authenticate = asyncHandler(async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;

  if (!token) {
    throw new AppError(401, 'Authentication required');
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw new AppError(401, 'Invalid or expired token');
  }

  const user = await findUserById(payload.userId);
  if (!user) {
    throw new AppError(401, 'Session expired. Please sign in again.');
  }

  req.user = {
    userId: user.id,
    role: user.role as Role,
    username: user.username,
  };
  next();
});

export function authorize(...roles: Role[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError(403, 'Insufficient permissions'));
    }
    next();
  };
}
