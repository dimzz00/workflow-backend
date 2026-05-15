import type { AuthResponse } from './auth.types';
import type { RegisterInput, LoginInput } from './auth.schema';
export declare const authService: {
    register(input: RegisterInput): Promise<AuthResponse>;
    login(input: LoginInput): Promise<AuthResponse>;
    refresh(refreshToken: string): Promise<AuthResponse>;
    logout(userId: string): Promise<void>;
    getProfile(userId: string): Promise<{
        id: string;
        email: string;
        name: string;
        avatarUrl: string | null;
        role: import(".prisma/client").$Enums.MemberRole;
        createdAt: string;
    }>;
};
//# sourceMappingURL=auth.service.d.ts.map