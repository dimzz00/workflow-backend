export interface AccessTokenPayload {
    sub: string;
    tenantId: string;
    roles: string[];
}
export interface RefreshTokenPayload {
    sub: string;
    jti: string;
}
export declare function signAccessToken(payload: AccessTokenPayload): string;
export declare function signRefreshToken(payload: RefreshTokenPayload): string;
export declare function verifyAccessToken(token: string): AccessTokenPayload;
export declare function verifyRefreshToken(token: string): RefreshTokenPayload;
//# sourceMappingURL=jwt.d.ts.map