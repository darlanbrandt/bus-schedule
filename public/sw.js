// Service worker: deixa o site abrir sem internet.
//
// - Página ("/"): rede primeiro (com limite de 3s para sinal fraco); se falhar,
//   usa a última cópia salva. Os horários vêm embutidos no HTML e a conta de
//   "em X min" é feita no aparelho, então a cópia salva funciona offline.
// - Arquivos estáticos (/_next/static, ícones): cache primeiro; os nomes têm hash,
//   então nunca ficam desatualizados.
// - Demais requisições (atualização de dados, ação "Atualizar"): passam direto.

const PAGE_CACHE = 'page-v1'
const STATIC_CACHE = 'static-v1'
const PAGE_KEY = '/'
const NETWORK_TIMEOUT_MS = 3000

// Lista os arquivos estáticos citados no HTML da página.
function extractAssetUrls(html) {
  const urls = new Set()
  for (const match of html.matchAll(/(?:src|href)="(\/(?:_next\/static|icons)\/[^"]+)"/g)) {
    urls.add(match[1])
  }
  for (const match of html.matchAll(/(\/_next\/static\/media\/[^"'\\)]+)/g)) {
    urls.add(match[1])
  }
  return [...urls]
}

// Salva a página e todos os arquivos que ela usa; remove arquivos de versões antigas.
async function storePage(response) {
  const html = await response.clone().text()
  const pageCache = await caches.open(PAGE_CACHE)
  await pageCache.put(PAGE_KEY, response)

  const assets = extractAssetUrls(html)
  const staticCache = await caches.open(STATIC_CACHE)
  await Promise.all(
    assets.map(async (url) => {
      if (await staticCache.match(url)) return
      try {
        const res = await fetch(url)
        if (res.ok) await staticCache.put(url, res)
      } catch {
        // Sem rede no meio do caminho: tenta de novo na próxima visita.
      }
    }),
  )
  // Limpa arquivos que não são mais usados pela página atual.
  const keep = new Set(assets.map((u) => new URL(u, self.location.origin).href))
  for (const request of await staticCache.keys()) {
    const path = new URL(request.url).pathname
    if (path.startsWith('/_next/static/') && !keep.has(request.url)) {
      await staticCache.delete(request)
    }
  }
}

// Instalação: já salva a página atual para o primeiro uso offline.
self.addEventListener('install', (event) => {
  event.waitUntil(
    fetch(PAGE_KEY)
      .then((res) => (res.ok ? storePage(res) : undefined))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  )
})

// Ativação: remove caches de versões antigas do service worker.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== PAGE_CACHE && k !== STATIC_CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

// Navegação: rede primeiro, cópia salva se falhar ou demorar.
async function handleNavigation(event) {
  const network = fetch(event.request)
  try {
    const response = await Promise.race([
      network,
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), NETWORK_TIMEOUT_MS)),
    ])
    if (response.ok) event.waitUntil(storePage(response.clone()))
    return response
  } catch {
    const cached = await caches.match(PAGE_KEY, { cacheName: PAGE_CACHE })
    if (cached) {
      // Se a rede responder depois do limite, atualiza a cópia para a próxima vez.
      event.waitUntil(network.then((res) => (res.ok ? storePage(res) : undefined)).catch(() => {}))
      return cached
    }
    return network
  }
}

// Arquivos estáticos: cópia salva primeiro, rede se não tiver.
async function handleStatic(request) {
  const cache = await caches.open(STATIC_CACHE)
  const cached = await cache.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (response.ok) cache.put(request, response.clone())
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate' && url.pathname === '/') {
    event.respondWith(handleNavigation(event))
    return
  }
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(handleStatic(request))
  }
})
