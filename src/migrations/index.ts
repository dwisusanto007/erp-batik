import * as migration_20261224_020631_awal from './20261224_020631_awal';
import * as migration_20261224_021246_master_data from './20261224_021246_master_data';
import * as migration_20261224_021449_inventory from './20261224_021449_inventory';
import * as migration_20261224_021843_wo from './20261224_021843_wo';
import * as migration_20261224_022046_hasil_kerja from './20261224_022046_hasil_kerja';
import * as migration_20261224_022253_qc from './20261224_022253_qc';
import * as migration_20261224_022500_hpp_tutup_bulan from './20261224_022500_hpp_tutup_bulan';
import * as migration_20261224_022657_produk_jadi from './20261224_022657_produk_jadi';

export const migrations = [
  {
    up: migration_20261224_020631_awal.up,
    down: migration_20261224_020631_awal.down,
    name: '20261224_020631_awal',
  },
  {
    up: migration_20261224_021246_master_data.up,
    down: migration_20261224_021246_master_data.down,
    name: '20261224_021246_master_data',
  },
  {
    up: migration_20261224_021449_inventory.up,
    down: migration_20261224_021449_inventory.down,
    name: '20261224_021449_inventory',
  },
  {
    up: migration_20261224_021843_wo.up,
    down: migration_20261224_021843_wo.down,
    name: '20261224_021843_wo',
  },
  {
    up: migration_20261224_022046_hasil_kerja.up,
    down: migration_20261224_022046_hasil_kerja.down,
    name: '20261224_022046_hasil_kerja',
  },
  {
    up: migration_20261224_022253_qc.up,
    down: migration_20261224_022253_qc.down,
    name: '20261224_022253_qc',
  },
  {
    up: migration_20261224_022500_hpp_tutup_bulan.up,
    down: migration_20261224_022500_hpp_tutup_bulan.down,
    name: '20261224_022500_hpp_tutup_bulan',
  },
  {
    up: migration_20261224_022657_produk_jadi.up,
    down: migration_20261224_022657_produk_jadi.down,
    name: '20261224_022657_produk_jadi'
  },
];
