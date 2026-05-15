"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = void 0;
const crypto_1 = __importDefault(require("crypto"));
const uuid_1 = require("uuid");
const auth_repository_1 = require("./auth.repository");
const password_1 = require("../../lib/password");
const jwt_1 = require("../../lib/jwt");
const prisma_1 = require("../../lib/prisma");
const errors_1 = require("../../shared/errors");
function generateTokenHash(token) {
    return crypto_1.default.createHash('sha256').update(token).digest('hex');
}
function buildAuthResponse(user) {
    const membership = user.memberships[0];
    const tenantId = membership?.tenantId || '';
    const role = membership?.role || 'viewer';
    const accessToken = (0, jwt_1.signAccessToken)({
        sub: user.id,
        tenantId,
        roles: [role],
    });
    const jti = (0, uuid_1.v4)();
    const refreshToken = (0, jwt_1.signRefreshToken)({ sub: user.id, jti });
    const tokenHash = generateTokenHash(refreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    auth_repository_1.authRepository.saveRefreshToken({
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
exports.authService = {
    async register(input) {
        const existing = await auth_repository_1.authRepository.findByEmail(input.email);
        if (existing) {
            throw new errors_1.ConflictError('Email already registered');
        }
        const passwordHash = await (0, password_1.hashPassword)(input.password);
        const user = await prisma_1.prisma.$transaction(async (tx) => {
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
                    slug: `${input.name.toLowerCase().replace(/\s+/g, '-')}-${(0, uuid_1.v4)().slice(0, 8)}`,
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
        if (!user)
            throw new errors_1.ValidationError('Failed to create user');
        return buildAuthResponse(user);
    },
    async login(input) {
        const user = await auth_repository_1.authRepository.findByEmail(input.email);
        if (!user) {
            throw new errors_1.AuthenticationError('Invalid email or password');
        }
        const isValid = await (0, password_1.comparePassword)(input.password, user.passwordHash);
        if (!isValid) {
            throw new errors_1.AuthenticationError('Invalid email or password');
        }
        if (!user.isActive) {
            throw new errors_1.AuthenticationError('Account is disabled');
        }
        return buildAuthResponse(user);
    },
    async refresh(refreshToken) {
        let payload;
        try {
            payload = (0, jwt_1.verifyRefreshToken)(refreshToken);
        }
        catch {
            throw new errors_1.AuthenticationError('Invalid or expired refresh token');
        }
        const tokenHash = generateTokenHash(refreshToken);
        const stored = await auth_repository_1.authRepository.findRefreshToken(tokenHash);
        if (!stored) {
            throw new errors_1.AuthenticationError('Refresh token revoked or expired');
        }
        await auth_repository_1.authRepository.revokeRefreshToken(stored.id);
        const user = await auth_repository_1.authRepository.findById(payload.sub);
        if (!user) {
            throw new errors_1.AuthenticationError('User not found');
        }
        if (!user.isActive) {
            throw new errors_1.AuthenticationError('Account is disabled');
        }
        return buildAuthResponse(user);
    },
    async logout(userId) {
        await auth_repository_1.authRepository.revokeUserRefreshTokens(userId);
    },
    async getProfile(userId) {
        const user = await auth_repository_1.authRepository.findById(userId);
        if (!user)
            throw new errors_1.AuthenticationError('User not found');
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
//# sourceMappingURL=auth.service.js.map