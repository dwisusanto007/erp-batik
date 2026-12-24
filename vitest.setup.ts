import 'dotenv/config'

// Tes selalu memakai database erp_test, tidak pernah database dev.
process.env.DATABASE_URL = (process.env.DATABASE_URL || '').replace(/\/[^/]+$/, '/erp_test')
