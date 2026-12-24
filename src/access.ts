import type { Access } from 'payload'

export const ROLES = ['pemilik', 'admin', 'pengawas', 'gudang', 'qc'] as const
export type Role = (typeof ROLES)[number]

export const roleOf = (user: unknown): Role | undefined => (user as { role?: Role } | null)?.role

export const hanya =
  (...roles: Role[]): Access =>
  ({ req }) =>
    roles.includes(roleOf(req.user) as Role)

export const login: Access = ({ req }) => Boolean(req.user)
