import * as migration_20261224_020631_awal from './20261224_020631_awal';
import * as migration_20261224_021246_master_data from './20261224_021246_master_data';
import * as migration_20261224_021449_inventory from './20261224_021449_inventory';
import * as migration_20261224_021843_wo from './20261224_021843_wo';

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
    name: '20261224_021843_wo'
  },
];
