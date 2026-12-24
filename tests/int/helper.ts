import { getPayload } from 'payload'
import config from '@/payload.config'

let n = 0
export const bangun = async () => {
  const payload = await getPayload({ config: await config })
  const buat = async (collection: string, data: Record<string, unknown>, user?: any): Promise<any> =>
    payload.create({
      collection: collection as any,
      data: data as any,
      user: user && { ...user, collection: 'users' },
      overrideAccess: !user,
    })
  // Pengguna pertama selalu Pemilik, jadi buat Pemilik lebih dulu.
  const pengguna = (role: string) =>
    buat('users', { email: `${role}.${Date.now()}.${n++}@test.id`, password: 'rahasia123', role })
  return { payload, buat, pengguna }
}
