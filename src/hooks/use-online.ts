'use client'
// Hook que diz se o aparelho está com internet.
import { useSyncExternalStore } from 'react'

// Inscreve nos eventos de conexão do navegador.
function subscribe(callback: () => void) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true, // no servidor, assume online
  )
}
