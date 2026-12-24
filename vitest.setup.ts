import 'dotenv/config'
import { createHash } from 'node:crypto'

import pg from 'pg'
import { expect } from 'vitest'

// Setiap file tes memakai database sendiri (erp_t_<hash>), dibuat ulang tiap run.
// Database dev tidak pernah disentuh.
const dasar = process.env.DATABASE_URL || ''
const nama = 'erp_t_' + createHash('md5').update(expect.getState().testPath ?? 'x').digest('hex').slice(0, 8)
const admin = new pg.Client({ connectionString: dasar.replace(/\/[^/]+$/, '/postgres') })
await admin.connect()
await admin.query(`drop database if exists ${nama} with (force)`)
await admin.query(`create database ${nama}`)
await admin.end()
process.env.DATABASE_URL = dasar.replace(/\/[^/]+$/, '/' + nama)
