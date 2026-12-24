import type { ServerProps } from 'payload'
import React from 'react'

import { ringkasanDashboard } from '@/lib/dashboard'

const Tabel = ({ judul, baris }: { judul: string; baris: [string, React.ReactNode][] }) => (
  <section style={{ marginBottom: '1.5rem' }}>
    <h3>{judul}</h3>
    {baris.length === 0 ? (
      <p>Belum ada data.</p>
    ) : (
      <table style={{ width: '100%', maxWidth: 480 }}>
        <tbody>
          {baris.map(([k, v]) => (
            <tr key={k}>
              <td>{k}</td>
              <td style={{ textAlign: 'right' }}>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
  </section>
)

export async function Dashboard({ payload, user }: ServerProps) {
  const d: any = await ringkasanDashboard(payload, (user as any)?.role)
  return (
    <div style={{ marginBottom: '2rem' }}>
      {d.produksi && (
        <>
          <Tabel judul="Work Order per status" baris={Object.entries(d.produksi.status).map(([k, v]) => [k, String(v)])} />
          {d.produksi.menungguBahan.length > 0 && (
            <Tabel
              judul="WO menunggu bahan"
              baris={d.produksi.menungguBahan.map((w: any) => [w.nomor, `${w.kekurangan} bahan kurang`])}
            />
          )}
        </>
      )}
      {d.stokBahan && <Tabel judul="Stok bahan baku" baris={d.stokBahan.map((b: any) => [b.nama, `${b.saldo} ${b.satuan}`])} />}
      {d.qc && (
        <Tabel
          judul="QC 30 hari terakhir"
          baris={Object.entries(d.qc).map(([k, v]) => [k, String(v)])}
        />
      )}
      {d.produkJadi && (
        <Tabel
          judul="Stok produk jadi"
          baris={d.produkJadi.map((p: any) => [p.kode, `A: ${p.gradeA}, B: ${p.gradeB}`])}
        />
      )}
    </div>
  )
}
