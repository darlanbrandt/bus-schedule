'use client'
// Rodapé com a data dos horários e o botão para forçar nova leitura.
import { RefreshCw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { refreshSchedules } from '@/app/actions'
import { formatClock, formatDate } from '@/utils/format'

interface RefreshButtonProps {
  fetchedAt: string
  isSnapshot: boolean
}

export function RefreshButton({ fetchedAt, isSnapshot }: RefreshButtonProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState<string | null>(null)

  // Chama a ação no servidor e recarrega os dados da página se deu certo.
  const handleClick = () => {
    setMessage(null)
    startTransition(async () => {
      const result = await refreshSchedules()
      if (result.ok) {
        router.refresh()
        setMessage('Horários atualizados.')
      } else {
        setMessage(result.message)
      }
    })
  }

  const fetchedDate = fetchedAt ? new Date(fetchedAt) : null

  return (
    <footer className="mt-auto pt-10 text-xs text-zinc-400 dark:text-zinc-500">
      <div className="flex items-center justify-between gap-3">
        <p>
          {fetchedDate
            ? `Horários ${isSnapshot ? 'salvos' : 'lidos'} em ${formatDate(fetchedDate)} às ${formatClock(fetchedDate)}`
            : 'Horários salvos'}
          {isSnapshot && ' (site da empresa indisponível)'}
        </p>
        <button
          type="button"
          onClick={handleClick}
          disabled={isPending}
          className="flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 font-medium text-amber-600 ring-1 ring-amber-500/40 transition-colors hover:bg-amber-500/10 disabled:opacity-60 dark:text-amber-400"
        >
          <RefreshCw className={`size-3.5 ${isPending ? 'animate-spin' : ''}`} aria-hidden />
          {isPending ? 'Atualizando…' : 'Atualizar'}
        </button>
      </div>
      {message && (
        <p role="status" className="mt-2 text-right">
          {message}
        </p>
      )}
    </footer>
  )
}
