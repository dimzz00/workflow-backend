export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}
export interface AuthResponse {
    user: {
        id: string;
        email: string;
        name: string;
        role: string;
    };
    tenantId: string;
    accessToken: string;
    refreshToken: string;
}
export interface UserProfile {
    id: string;
    email: string;
    name: string;
    avatarUrl: string | null;
    role: string;
    createdAt: string;
}
//# sourceMappingURL=auth.types.d.ts.map