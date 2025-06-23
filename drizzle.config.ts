import { defineConfig } from 'drizzle-kit'
import './src/envConfig.js'

export default defineConfig({
  schema: './src/lib/db/schema/*.ts', // Point to schema subdirectory
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
})