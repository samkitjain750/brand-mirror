import bcrypt from 'bcryptjs';
import { createRefreshToken, deleteRefreshTokensByToken, findRefreshToken } from '../../db/authTokens.js';
import { findManufacturerByUserId } from '../../db/manufacturers.js';
import { findRetailerWithManufacturerByUserId, mapRetailerWithManufacturer } from '../../db/retailers.js';
import { findUserById } from '../../db/users.js';
import { findUserSecurityById } from '../../db/userSecurity.js';
import { buildUserSecurityFields } from '../../utils/userSecurityPayload.js';
import { AppError } from '../../utils/AppError.js';
import { parseExpiresIn, signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/jwt.js';
import { env } from '../../config/env.js';
import { findUserByExactUsername } from '../../utils/username.js';

export class AuthService {
  async login(username: string, password: string) {
    const user = await findUserByExactUsername(username);

    if (!user) {
      throw new AppError(401, 'Invalid credentials');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'Invalid credentials');
    }

    const manufacturer =
      user.role === 'MANUFACTURER' || user.role === 'ADMIN'
        ? await findManufacturerByUserId(user.id)
        : null;

    const retailerRow =
      user.role === 'RETAILER' ? await findRetailerWithManufacturerByUserId(user.id) : null;
    const retailer = retailerRow ? mapRetailerWithManufacturer(retailerRow) : null;

    const payload = { userId: user.id, role: user.role, username: user.username };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken({ userId: user.id });

    await createRefreshToken(user.id, refreshToken, parseExpiresIn(env.JWT_REFRESH_EXPIRES_IN));

    const securityUser = await findUserSecurityById(user.id);
    const security = buildUserSecurityFields(securityUser ?? undefined);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        ...security,
        manufacturer,
        retailer,
      },
    };
  }

  async refresh(refreshToken: string) {
    let payload: { userId: string };
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw new AppError(401, 'Invalid refresh token');
    }

    const stored = await findRefreshToken(refreshToken);

    if (!stored || stored.expiresAt < new Date()) {
      throw new AppError(401, 'Refresh token expired or revoked');
    }

    const user = await findUserById(payload.userId);
    if (!user) throw new AppError(401, 'Invalid refresh token');

    const accessToken = signAccessToken({
      userId: user.id,
      role: user.role,
      username: user.username,
    });

    return { accessToken };
  }

  async logout(refreshToken: string) {
    await deleteRefreshTokensByToken(refreshToken);
  }

}

export const authService = new AuthService();
