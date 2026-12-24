import type { PayloadRequest } from 'payload'

export const ROLES = ['pemilik', 'admin', 'pengawas', 'gudang', 'qc'] as const
export type Role = (typeof ROLES)[number]

export const roleOf = (user: unknown): Role | undefined => (user as { role?: Role } | null)?.role

// Cocok dipakai sebagai access koleksi maupun access field.
export const hanya =
  (...roles: Role[]) =>
  ({ req }: { req: PayloadRequest }) =>
    roles.includes(roleOf(req.user) as Role)

export const login = ({ req }: { req: PayloadRequest }) => Boolean(req.user)

export const tidakBoleh = () => false
