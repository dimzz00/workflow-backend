"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.inviteMemberSchema = exports.updateTenantSchema = exports.createTenantSchema = void 0;
const zod_1 = require("zod");
exports.createTenantSchema = zod_1.z.object({
    name: zod_1.z.string().min(2).max(255),
    slug: zod_1.z.string().min(2).max(100).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with dashes'),
});
exports.updateTenantSchema = zod_1.z.object({
    name: zod_1.z.string().min(2).max(255).optional(),
    settings: zod_1.z.record(zod_1.z.unknown()).optional(),
});
exports.inviteMemberSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    role: zod_1.z.enum(['admin', 'editor', 'viewer']),
});
//# sourceMappingURL=tenant.schema.js.map