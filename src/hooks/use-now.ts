'use client'
// Hook que devolve o instante atual e se atualiza sozinho.
import { useEffect, useState } from 'react'

/**
 * Retorna `null` até montar no navegador (evita divergência de hidratação,
 * já que a página é gerada em cache no servidor) e depois o Date atual,
 * atualizado a cada `intervalMs` e quando a aba volta a ficar visível.
 */
export function useNow(intervalMs = 30_000): Date | null {
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    const tick = () => setNow(new Date())
    tick()
    const id = setInterval(tick, intervalMs)
    // Celular costuma congelar abas em segundo plano: recalcula ao voltar.
    const onVisible = () => document.visibilityState === 'visible' && tick()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [intervalMs])

  return now
}
