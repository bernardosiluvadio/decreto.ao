export type PageKey = 'inicio' | 'funcionalidades' | 'publico' | 'biblioteca' | 'precos' | 'download' | 'faq'

export const PAGE_PATHS: Readonly<Record<PageKey, string>>
export const PAGE_TITLES: Readonly<Record<PageKey, string>>
export function getPageFromPath(pathname: string): PageKey
export function getPageFromHash(hash: string): PageKey | null
