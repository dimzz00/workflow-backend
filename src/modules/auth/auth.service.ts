import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { authRepository } from './auth.repository';
import { hashPassword, comparePassword } from '../../lib/password';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../lib/jwt';
import { prisma } from '../../lib/prisma';
import { ValidationError, AuthenticationError, ConflictError } from '../../shared/errors';
import type { AuthResponse } from './auth.types';
import type { RegisterInput, LoginInput } from './auth.schema';

function generateTokenHash(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function buildAuthResponse(user: {
  id: string;
  email: string;
  name: string;
  memberships: Array<{ tenantId: string; role: string }>;
}): AuthResponse {
  const membership = user.memberships[0];
  const tenantId = membership?.tenantId || '';
  const role = membership?.role || 'viewer';

  const accessToken = signAccessToken({
    sub: user.id,
    tenantId,
    roles: [role],
  });

  const jti = uuidv4();
  const refreshToken = signRefreshToken({ sub: user.id, jti });

  const tokenHash = generateTokenHash(refreshToken);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  authRepository.saveRefreshToken({
    userId: user.id,
    tokenHash,
    expiresAt,
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role,
    },
    tenantId,
    accessToken,
    refreshToken,
  };
}

export const authService = {
  async register(input: RegisterInput): Promise<AuthResponse> {
    const existing = await authRepository.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('Email already registered');
    }

    const passwordHash = await hashPassword(input.password);

    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name: input.name,
          email: input.email,
          passwordHash,
        },
      });

      const tenant = await tx.tenant.create({
        data: {
          name: input.tenantName || `${input.name}'s Workspace`,
          slug: `${input.name.toLowerCase().replace(/\s+/g, '-')}-${uuidv4().slice(0, 8)}`,
          plan: 'free',
        },
      });

      await tx.tenantMembership.create({
        data: {
          userId: newUser.id,
          tenantId: tenant.id,
          role: 'admin',
        },
      });

      return tx.user.findUnique({
        where: { id: newUser.id },
        include: {
          memberships: {
            take: 1,
            include: { tenant: true },
          },
        },
      });
    });

    if (!user) throw new ValidationError('Failed to create user');
    return buildAuthResponse(user);
  },

  async login(input: LoginInput): Promise<AuthResponse> {
    const user = await authRepository.findByEmail(input.email);
    if (!user) {
      throw new AuthenticationError('Invalid email or password');
    }

    const isValid = await comparePassword(input.password, user.passwordHash);
    if (!isValid) {
      throw new AuthenticationError('Invalid email or password');
    }

    if (!user.isActive) {
      throw new AuthenticationError('Account is disabled');
    }

    return buildAuthResponse(user);
  },

  async refresh(refreshToken: string): Promise<AuthResponse> {
    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw new AuthenticationError('Invalid or expired refresh token');
    }

    const tokenHash = generateTokenHash(refreshToken);
    const stored = await authRepository.findRefreshToken(tokenHash);
    if (!stored) {
      throw new AuthenticationError('Refresh token revoked or expired');
    }

    await authRepository.revokeRefreshToken(stored.id);

    const user = await authRepository.findById(payload.sub);
    if (!user) {
      throw new AuthenticationError('User not found');
    }

    if (!user.isActive) {
      throw new AuthenticationError('Account is disabled');
    }

    return buildAuthResponse(user);
  },

  async logout(userId: string): Promise<void> {
    await authRepository.revokeUserRefreshTokens(userId);
  },

  async getProfile(userId: string) {
    const user = await authRepository.findById(userId);
    if (!user) throw new AuthenticationError('User not found');

    const membership = user.memberships[0];
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      role: membership?.role || 'viewer',
      createdAt: user.createdAt.toISOString(),
    };
  },
};
