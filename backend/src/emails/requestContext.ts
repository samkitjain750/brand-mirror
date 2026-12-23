import type { Request } from 'express';
import type { EmailDeviceContext } from './types.js';

export function emailContextFromRequest(req: Pick<Request, 'ip' | 'get'>): EmailDeviceContext {
  return {
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
    requestedAt: new Date(),
  };
}
