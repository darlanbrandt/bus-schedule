import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

// Simula o servidor do Vercel, que roda em UTC: toda a lógica de horário
// precisa funcionar independentemente do fuso da máquina.
process.env.TZ = 'UTC'

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { include: ['tests/**/*.test.ts'] },
})
