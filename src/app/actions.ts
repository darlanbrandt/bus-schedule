'use server'
// Ações de servidor chamadas pela página.
import { revalidatePath, revalidateTag } from 'next/cache'
import { fetchAllLines, SCHEDULES_CACHE_TAG } from '@/lib/fetch-schedules'

export type RefreshResult = { ok: true } | { ok: false; message: string }

/**
 * Força uma nova leitura das páginas da empresa.
 * Primeiro testa a leitura sem cache: se o site estiver fora do ar ou o
 * layout mudar, o cache atual é mantido (em vez de cair no snapshot).
 */
export async function refreshSchedules(): Promise<RefreshResult> {
  try {
    await fetchAllLines({ cache: 'no-store' })
  } catch (error) {
    console.error('Atualização manual falhou:', error)
    return { ok: false, message: 'Site da empresa indisponível. Mantidos os horários atuais.' }
  }
  // Leitura OK: descarta o cache das páginas e a página gerada.
  revalidateTag(SCHEDULES_CACHE_TAG)
  revalidatePath('/')
  return { ok: true }
}
