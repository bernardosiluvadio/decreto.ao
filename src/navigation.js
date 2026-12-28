export const PAGE_PATHS = Object.freeze({
  inicio: '/',
  funcionalidades: '/funcionalidades',
  publico: '/publico',
  biblioteca: '/biblioteca',
  precos: '/precos',
  download: '/download',
  faq: '/faq',
})

export const PAGE_TITLES = Object.freeze({
  inicio: 'Decreto.ao — Suporte Jurídico Digital para Angola',
  funcionalidades: 'Funcionalidades | Decreto.ao',
  publico: 'Para Quem | Decreto.ao',
  biblioteca: 'Biblioteca Jurídica | Decreto.ao',
  precos: 'Preços | Decreto.ao',
  download: 'Descarregar a aplicação | Decreto.ao',
  faq: 'Perguntas Frequentes | Decreto.ao',
})

const HASH_PAGES = Object.freeze({
  funcionalidades: 'funcionalidades',
  publico: 'publico',
  biblioteca: 'biblioteca',
  precos: 'precos',
  download: 'download',
  faq: 'faq',
})

/** @param {string} pathname */
export function getPageFromPath(pathname) {
  const normalizedPath = pathname.length > 1 && pathname.endsWith('/')
    ? pathname.slice(0, -1)
    : pathname

  return Object.entries(PAGE_PATHS).find(([, path]) => path === normalizedPath)?.[0] ?? 'inicio'
}

/** @param {string} hash */
export function getPageFromHash(hash) {
  const normalizedHash = hash.replace(/^#/, '')
  return HASH_PAGES[normalizedHash] ?? null
}
