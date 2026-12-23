import { NextFunction, Response } from 'express';
import { PLATFORM_ROLES, Role } from '../db/enums.js';
import { AppError } from '../utils/AppError.js';
import type { AuthenticatedRequest } from '../types/index.js';

export function isPlatformRole(role: Role) {
  return (PLATFORM_ROLES as readonly Role[]).includes(role);
}

export function authorizePlatform(...allowed: Role[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.user || !allowed.includes(req.user.role)) {
      return next(new AppError(403, 'Insufficient permissions'));
    }
    next();
  };
}

export const authorizePlatformRead = authorizePlatform(
  Role.SUPER_ADMIN,
  Role.ADMIN,
  Role.SUPPORT,
);

export const authorizePlatformWrite = authorizePlatform(Role.SUPER_ADMIN, Role.ADMIN);

export function assertPlatformWrite(req: AuthenticatedRequest) {
  if (!req.user || (req.user.role !== Role.SUPER_ADMIN && req.user.role !== Role.ADMIN)) {
    throw new AppError(403, 'Write access requires admin privileges');
  }
}
