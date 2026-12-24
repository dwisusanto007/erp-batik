import * as migration_20261224_020631_awal from './20261224_020631_awal';

export const migrations = [
  {
    up: migration_20261224_020631_awal.up,
    down: migration_20261224_020631_awal.down,
    name: '20261224_020631_awal'
  },
];
