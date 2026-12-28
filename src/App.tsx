import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import { getPageFromHash, getPageFromPath, PAGE_PATHS, PAGE_TITLES, type PageKey } from './navigation.js'
import { askLegalQuestion, type LegalSource } from './lib/legal-engine-client.js'
import { supabase } from './lib/supabase'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Scale,
  BookOpen,
  Search,
  Shield,
  Download,
  Menu,
  X,
  Check,
  Star,
  Gavel,
  FileText,
  Users,
  Smartphone,
  ChevronDown,
  ChevronUp,
  Apple,
  Play,
  Zap,
  Globe,
  Lock,
  Clock,
  Award,
  Briefcase,
  Building2,
  BookMarked,
  ArrowRight,
  Mail,
  Phone,
  MapPin,
  Facebook,
  Instagram,
  Linkedin,
  Plus,
  ArrowUp,
  Sparkles,
  ChevronRight,
  LoaderCircle,
} from 'lucide-react'

// Paleta de cores institucional
const COLORS = {
  bordeaux: '#4A100F',
  bordeauxDark: '#3d0d0c',
  brown: '#28120F',
  brownLight: '#6b4a35',
  gold: '#B69A50',
  goldLight: '#d4b970',
  goldDark: '#9a8240',
  cream: '#F5F2ED',
  creamDark: '#EBE6DE',
  creamDarker: '#D9D2C6',
  creamText: '#B8AE9E',
  white: '#FFFFFF',
}




type WorkspaceMessage = { role: 'user' | 'assistant'; content: string; sources?: LegalSource[] }

type HomeWorkspaceProps = {
  onNavigate: (page: PageKey) => void
}

function HomeWorkspace({ onNavigate }: HomeWorkspaceProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [messages, setMessages] = useState<WorkspaceMessage[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const queryRef = useRef<HTMLTextAreaElement>(null)

  const topicPrompts = [
    { label: 'Direito Constitucional', prompt: 'Pesquisar legislação de Direito Constitucional em Angola' },
    { label: 'Direito Penal', prompt: 'Pesquisar legislação de Direito Penal em Angola' },
    { label: 'Direito Civil', prompt: 'Pesquisar legislação de Direito Civil em Angola' },
    { label: 'Direito Administrativo', prompt: 'Pesquisar legislação de Direito Administrativo em Angola' },
    { label: 'Direito Laboral', prompt: 'Pesquisar legislação de Direito Laboral em Angola' },
  ]

  const suggestedQuestions = [
    'Que normas regulam o registo criminal?',
    'Quais são os requisitos para o registo de nascimento?',
    'O que estabelece a Constituição da República de Angola?',
    'Que lei regula as relações jurídico-laborais?',
  ]

  const startNewConsultation = () => {
    setQuery('')
    setMessages([])
    setErrorMessage('')
    setSidebarOpen(false)
    queryRef.current?.focus()
  }

  const goTo = (page: PageKey) => {
    setSidebarOpen(false)
    onNavigate(page)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const question = query.trim()
    if (!question || isSubmitting) return

    const history = messages.map(({ role, content }) => ({ role, content })).slice(-8)
    setMessages((current) => [...current, { role: 'user', content: question }])
    setQuery('')
    setErrorMessage('')
    setIsSubmitting(true)

    try {
      const result = await askLegalQuestion({ client: supabase, query: question, history })
      setMessages((current) => [
        ...current,
        { role: 'assistant', content: result.answer, sources: result.sources }
      ])
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Não foi possível efectuar a consulta.')
    } finally {
      setIsSubmitting(false)
      queryRef.current?.focus()
    }
  }

  return (
    <div className="flex min-h-[100svh] bg-[#fbfaf8] text-[#28120F]">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Fechar menu"
          className="fixed inset-0 z-30 bg-black/25 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={sidebarOpen
        ? "fixed inset-y-0 left-0 z-40 flex w-[284px] translate-x-0 flex-col border-r border-[#eee9e2] bg-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen"
        : "fixed inset-y-0 left-0 z-40 flex w-[284px] -translate-x-full flex-col border-r border-[#eee9e2] bg-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0"
      }>
        <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#f1ede8] px-5">
          <button type="button" onClick={startNewConsultation} className="flex items-center gap-3 text-left">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4A100F] shadow-sm">
              <Scale className="h-5 w-5 text-[#d4b970]" />
            </span>
            <span>
              <span className="block text-[17px] font-bold tracking-tight text-[#4A100F]">decreto.ao</span>
              <span className="mt-[-2px] block text-[9px] font-semibold uppercase tracking-[0.16em] text-[#8b7966]">Direito de Angola</span>
            </span>
          </button>
          <button type="button" aria-label="Fechar menu" className="rounded-lg p-2 text-[#897e72] hover:bg-[#f7f4f0] lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          <button
            type="button"
            onClick={startNewConsultation}
            className="flex w-full items-center gap-3 rounded-xl border border-[#eee9e2] bg-[#f7f5f2] px-3.5 py-3 text-left text-[13px] font-semibold text-[#3c2b25] transition hover:border-[#d9c7a3] hover:bg-[#f3eee6]"
          >
            <Plus className="h-[17px] w-[17px] text-[#7a241f]" />
            Nova consulta
            <span className="ml-auto text-[10px] font-medium text-[#a3998e]">Nova</span>
          </button>

          <div className="mt-5 space-y-1">
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#a79c90]">Explorar</p>
            <button type="button" onClick={() => goTo('biblioteca')} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] text-[#65574d] transition hover:bg-[#f7f5f2] hover:text-[#4A100F]">
              <BookOpen className="h-[17px] w-[17px] text-[#9b7b3f]" />
              Biblioteca jurídica
              <ChevronRight className="ml-auto h-4 w-4 text-[#c5bdb3]" />
            </button>
            <button type="button" onClick={() => goTo('funcionalidades')} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] text-[#65574d] transition hover:bg-[#f7f5f2] hover:text-[#4A100F]">
              <Sparkles className="h-[17px] w-[17px] text-[#9b7b3f]" />
              Funcionalidades
              <ChevronRight className="ml-auto h-4 w-4 text-[#c5bdb3]" />
            </button>
            <button type="button" onClick={() => goTo('publico')} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] text-[#65574d] transition hover:bg-[#f7f5f2] hover:text-[#4A100F]">
              <Users className="h-[17px] w-[17px] text-[#9b7b3f]" />
              Para quem
              <ChevronRight className="ml-auto h-4 w-4 text-[#c5bdb3]" />
            </button>
            <button type="button" onClick={() => goTo('precos')} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] text-[#65574d] transition hover:bg-[#f7f5f2] hover:text-[#4A100F]">
              <FileText className="h-[17px] w-[17px] text-[#9b7b3f]" />
              Planos e acesso
              <ChevronRight className="ml-auto h-4 w-4 text-[#c5bdb3]" />
            </button>
          </div>

          <div className="mt-7">
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#a79c90]">Áreas do Direito</p>
            <div className="space-y-0.5">
              {topicPrompts.map((topic) => (
                <button
                  key={topic.label}
                  type="button"
                  onClick={() => {
                    setQuery(topic.prompt)
                    setErrorMessage('')
                    setSidebarOpen(false)
                    queryRef.current?.focus()
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[12px] text-[#766a60] transition hover:bg-[#f7f5f2] hover:text-[#4A100F]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#b69a50]" />
                  {topic.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-7 rounded-xl border border-[#eee7dc] bg-[#fbf8f2] p-3.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-[#5a3428]">
              <Shield className="h-4 w-4 text-[#9b7b3f]" />
              Fontes jurídicas
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#897d70]">
              Consulte diplomas e confirme sempre a versão publicada nas fontes oficiais.
            </p>
          </div>
        </div>

        <div className="shrink-0 border-t border-[#f1ede8] p-4">
          <button type="button" onClick={() => goTo('faq')} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-[#f7f5f2]">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#4A100F] text-[11px] font-bold text-[#e1c987]">D</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] font-semibold text-[#504239]">decreto.ao</span>
              <span className="block text-[10px] text-[#a1988e]">Suporte jurídico digital</span>
            </span>
            <ChevronRight className="h-4 w-4 text-[#b8aea3]" />
          </button>
        </div>
      </aside>

      <main className="flex min-h-[100svh] min-w-0 flex-1 flex-col">
        <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#f1ede8] bg-white/80 px-4 backdrop-blur sm:px-7 lg:px-9">
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Abrir menu" className="rounded-lg p-2 text-[#695d53] transition hover:bg-[#f5f2ed] lg:hidden" onClick={() => setSidebarOpen(true)}>
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-[13px] font-semibold text-[#4A100F]">Pesquisa jurídica</p>
              <p className="hidden text-[10px] text-[#a3998e] sm:block">Legislação e conhecimento jurídico de Angola</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full border border-[#ebe5dc] bg-white px-3 py-1.5 text-[10px] font-medium text-[#887d72] sm:inline-flex">Português · Angola</span>
            <button type="button" onClick={() => goTo('faq')} className="rounded-lg px-3 py-2 text-[12px] font-medium text-[#6d5d51] transition hover:bg-[#f5f2ed]">
              Ajuda
            </button>
          </div>
        </header>

        <section className="flex flex-1 flex-col items-center justify-center px-4 pb-12 pt-10 sm:px-8">

          {messages.length === 0 ? (
            <>
                      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#eadfca] bg-white shadow-[0_8px_30px_rgba(74,16,15,0.07)]">
                        <Scale className="h-7 w-7 text-[#8b2922]" />
                      </div>
                      <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#eee5d6] bg-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.13em] text-[#917744]">
                        Plataforma jurídica de Angola
                      </div>
                      <h1 className="max-w-2xl text-center text-3xl font-semibold tracking-tight text-[#35241f] sm:text-4xl lg:text-[42px]">
                        Como posso ajudar na sua pesquisa jurídica?
                      </h1>
                      <p className="mt-4 max-w-xl text-center text-[14px] leading-7 text-[#91867b] sm:text-[15px]">
                        Pesquise diplomas, artigos e matérias do ordenamento jurídico angolano num único lugar.
                      </p>
            
            
            </>
          ) : (
            <div className="mb-8 w-full max-w-[820px] space-y-6">
              {messages.map((message, index) => (
                <div key={index} className={message.role === 'user' ? 'ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-[#f0eae1] px-5 py-4 text-[14px] leading-7 text-[#49362e]' : 'mr-auto w-full max-w-full rounded-2xl border border-[#eee9e2] bg-white px-5 py-5 shadow-[0_4px_18px_rgba(40,18,15,0.035)]'}>
                  {message.role === 'assistant' && (
                    <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold text-[#7b241f]">
                      <Scale className="h-4 w-4 text-[#b69a50]" />
                      decreto.ao
                    </div>
                  )}
                  <div className="whitespace-pre-wrap text-[13px] leading-7 text-[#49362e]">{message.content}</div>
                  {message.sources && message.sources.length > 0 && (
                    <div className="mt-5 space-y-2 border-t border-[#f1ede8] pt-4">
                      <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#9b7b3f]">Fontes documentais validadas</p>
                      {message.sources.map((source, sourceIndex) => (
                        <details key={sourceIndex} className="group rounded-xl border border-[#eee9e2] bg-[#fffdfa] px-3.5 py-3">
                          <summary className="flex cursor-pointer list-none items-start justify-between gap-3 text-left">
                            <span className="min-w-0">
                              <span className="block text-[11px] font-semibold text-[#4A100F]">{source.reference} · {source.diploma}</span>
                              <span className="mt-1 block text-[11px] leading-5 text-[#65574d]">{source.title}</span>
                              <span className="mt-1 block text-[10px] text-[#a09588]">{source.provision}{source.heading ? ' — ' + source.heading : ''} · Estado: {source.legal_status}</span>
                            </span>
                            <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-[#a09588] transition group-open:rotate-180" />
                          </summary>
                          <p className="mt-3 whitespace-pre-wrap border-t border-[#f1ede8] pt-3 text-[11px] leading-6 text-[#65574d]">{source.text}</p>
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#9b9085]">
                            <span>{source.official_source}</span>
                            <a href={source.url} target="_blank" rel="noreferrer" className="font-semibold text-[#8a4d2c] underline underline-offset-2">Abrir fonte documental</a>
                          </div>
                        </details>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {isSubmitting && (
                <div className="flex items-center gap-3 px-2 py-3 text-[12px] text-[#8e8175]" role="status" aria-live="polite">
                  <LoaderCircle className="h-4 w-4 animate-spin text-[#9b7b3f]" />
                  A pesquisar o corpus jurídico e a preparar a resposta…
                </div>
              )}
            </div>
          )}
          <form onSubmit={handleSubmit} className="mt-9 w-full max-w-[760px] rounded-2xl border border-[#e8e2d9] bg-white p-3 shadow-[0_10px_38px_rgba(40,18,15,0.07)] transition focus-within:border-[#c8b27f] focus-within:shadow-[0_12px_42px_rgba(74,16,15,0.10)]">
            <textarea
              ref={queryRef}
              rows={2}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setErrorMessage('')
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }
              }}
              placeholder="Pergunte sobre uma lei, um diploma ou um artigo..."
              aria-label="Escreva a sua consulta jurídica"
              className="min-h-[70px] w-full resize-none border-0 bg-transparent px-2 py-2 text-[14px] leading-6 text-[#49362e] outline-none placeholder:text-[#b1a79d] focus:ring-0"
            />
            <div className="flex items-center justify-between border-t border-[#f1ede8] px-1 pt-3">
              <span className="flex items-center gap-2 text-[10px] text-[#9b9085]">
                <Search className="h-3.5 w-3.5" />
                Pesquisa de legislação angolana
              </span>
              <button type="submit" disabled={!query.trim() || isSubmitting} aria-label="Enviar consulta" className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4A100F] text-white shadow-sm transition hover:bg-[#5a1916] disabled:cursor-not-allowed disabled:bg-[#d9d3cc]">
                {isSubmitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
              </button>
            </div>
          </form>

          {errorMessage && (
            <p role="alert" className="mt-4 w-full max-w-[760px] rounded-lg border border-[#ead3cf] bg-[#fff8f7] px-4 py-3 text-[12px] leading-5 text-[#8b2922]">
              {errorMessage}
            </p>
          )}

          {messages.length === 0 && (
                      <div className="mt-8 w-full max-w-[760px]">
                        <div className="mb-3 flex items-center justify-center gap-2 text-[10px] font-semibold uppercase tracking-[0.13em] text-[#a69b8f]">
                          <Sparkles className="h-3.5 w-3.5 text-[#b69a50]" />
                          Comece por aqui
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {suggestedQuestions.map((question) => (
                            <button
                              key={question}
                              type="button"
                              onClick={() => {
                                setQuery(question)
                                setErrorMessage('')
                                queryRef.current?.focus()
                              }}
                              className="group flex min-h-[48px] items-center justify-between gap-3 rounded-xl border border-[#eee9e2] bg-white px-4 py-3 text-left text-[12px] leading-5 text-[#766a60] transition hover:border-[#d7c5a0] hover:bg-[#fffdfa] hover:text-[#4A100F]"
                            >
                              <span>{question}</span>
                              <ChevronRight className="h-4 w-4 shrink-0 text-[#b6aa9d] transition group-hover:translate-x-0.5 group-hover:text-[#9b7b3f]" />
                            </button>
                          ))}
                        </div>
                      </div>
          )}



          {messages.length === 0 && (
          <p className="mt-9 max-w-xl text-center text-[10px] leading-5 text-[#aaa095]">
            A informação jurídica deve ser confirmada nos diplomas e nas publicações oficiais aplicáveis.
          </p>
          )}
        </section>
      </main>
    </div>
  )
}

function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [activePage, setActivePage] = useState<PageKey>(() => getPageFromPath(window.location.pathname))

  const navigateToPage = (page: PageKey) => {
    const destination = PAGE_PATHS[page]
    if (window.location.pathname !== destination) {
      window.history.pushState({}, '', destination)
    }
    setActivePage(page)
    setMobileMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const getNavStyle = (page: PageKey) => ({
    color: activePage === page ? COLORS.bordeaux : COLORS.brownLight,
    borderBottom: activePage === page ? `2px solid ${COLORS.gold}` : '2px solid transparent',
    paddingBottom: '6px',
  })

  const handleAppClick = (event: MouseEvent<HTMLDivElement>) => {
    const element = event.target as HTMLElement
    const anchor = element.closest('a[href^="#"]') as HTMLAnchorElement | null
    if (!anchor) return

    const hash = anchor.getAttribute('href')?.slice(1)
    if (!hash) return

    const page = getPageFromHash(hash)
    if (!page) return

    event.preventDefault()
    navigateToPage(page)
  }

  useEffect(() => {
    const syncPageWithHistory = () => {
      setActivePage(getPageFromPath(window.location.pathname))
      setMobileMenuOpen(false)
      window.scrollTo({ top: 0, behavior: 'auto' })
    }

    window.addEventListener('popstate', syncPageWithHistory)
    return () => window.removeEventListener('popstate', syncPageWithHistory)
  }, [])

  useEffect(() => {
    document.title = PAGE_TITLES[activePage]
  }, [activePage])

  const features = [
    {
      icon: <Search className="w-7 h-7" />,
      title: 'Pesquisa Inteligente',
      description: 'Pesquise diplomas legais, artigos de lei e legislação angolana de forma rápida e intuitiva.',
    },
    {
      icon: <BookOpen className="w-7 h-7" />,
      title: 'Biblioteca Jurídica',
      description: 'Acesso a livros jurídicos de alto valor, normalmente caros, com apenas uma subscrição mensal.',
    },
    {
      icon: <FileText className="w-7 h-7" />,
      title: 'Diplomas Completos',
      description: 'Todos os diplomas legais angolanos organizados e actualizados para consulta imediata.',
    },
    {
      icon: <Zap className="w-7 h-7" />,
      title: 'Acesso Instantâneo',
      description: 'Encontre o que precisa em segundos, sem precisar de carregar livros físicos para audiências.',
    },
    {
      icon: <Globe className="w-7 h-7" />,
      title: 'Offline Disponível',
      description: 'Consulte legislação mesmo sem ligação à internet. Ideal para qualquer lugar.',
    },
    {
      icon: <Lock className="w-7 h-7" />,
      title: 'Seguro & Confiável',
      description: 'Dados jurídicos verificados e actualizados por especialistas em direito angolano.',
    },
  ]

  const targetAudience = [
    {
      icon: <Gavel className="w-8 h-8" />,
      title: 'Juízes',
      description: 'Consulta rápida de legislação durante audiências e deliberações.',
    },
    {
      icon: <Scale className="w-8 h-8" />,
      title: 'Procuradores',
      description: 'Acesso imediato a artigos de lei para fundamentar acusações e defesas.',
    },
    {
      icon: <Briefcase className="w-8 h-8" />,
      title: 'Advogados',
      description: 'Pesquise diplomas e prepare casos com referências legais precisas.',
    },
    {
      icon: <Award className="w-8 h-8" />,
      title: 'Magistrados',
      description: 'Ferramenta essencial para o exercício das funções magistrativas.',
    },
    {
      icon: <Building2 className="w-8 h-8" />,
      title: 'Admin. Pública',
      description: 'Suporte jurídico para decisões administrativas conformes à lei.',
    },
    {
      icon: <Users className="w-8 h-8" />,
      title: 'Estudantes de Direito',
      description: 'Material de estudo completo e acessível para formação jurídica.',
    },
  ]

  const books = [
    { title: 'Código Penal de Angola', category: 'Direito Penal', pages: '856' },
    { title: 'Código Civil Angolano', category: 'Direito Civil', pages: '1.240' },
    { title: 'Código de Processo Civil', category: 'Processual Civil', pages: '678' },
    { title: 'Código de Processo Penal', category: 'Processual Penal', pages: '542' },
    { title: 'Lei Geral do Trabalho', category: 'Direito Laboral', pages: '320' },
    { title: 'Lei de Investimento Privado', category: 'Direito Comercial', pages: '198' },
    { title: 'Constituição da República', category: 'Direito Constitucional', pages: '412' },
    { title: 'Código Comercial', category: 'Direito Comercial', pages: '756' },
  ]

  const faqs = [
    {
      question: 'O que é o Decreto?',
      answer: 'O Decreto é uma aplicação móvel para iOS e Android que funciona como um sistema completo de suporte jurídico em Angola. Permite pesquisar diplomas legais, artigos de lei e aceder a uma vasta biblioteca de livros jurídicos de referência.',
    },
    {
      question: 'Quanto custa a subscrição?',
      answer: 'A subscrição mensal do Decreto custa apenas 10.000 Kz (dez mil kwanzas). Este valor dá acesso completo a toda a legislação angolana e à biblioteca de livros jurídicos, que individualmente custariam centenas de milhares de kwanzas.',
    },
    {
      question: 'Posso usar o Decreto sem internet?',
      answer: 'Sim! O Decreto permite descarregar diplomas e livros para consulta offline. Isto é especialmente útil em tribunais, plenárias ou locais com conectividade limitada.',
    },
    {
      question: 'A legislação é actualizada regularmente?',
      answer: 'Sim. A nossa equipa de juristas actualiza constantemente a base de dados com novos diplomas, alterações legislativas e jurisprudência relevante do sistema jurídico angolano.',
    },
    {
      question: 'Como funciona em audiências?',
      answer: 'O Decreto foi desenhado para ser usado em audiências. Com a pesquisa inteligente, encontra qualquer artigo de lei em segundos, substituindo a necessidade de carregar livros físicos com post-its e marcadores.',
    },
    {
      question: 'Que formas de pagamento são aceites?',
      answer: 'Aceitamos pagamento por transferência bancária, Multicaixa Express, e pagamento via operadoras móveis (Unitel Money, Africell Money). Brevemente também por cartão Visa/Mastercard.',
    },
  ]

  const stats = [
    { value: '5.000+', label: 'Diplomas Legais' },
    { value: '200+', label: 'Livros Jurídicos' },
    { value: '10.000+', label: 'Artigos de Lei' },
    { value: '24/7', label: 'Disponibilidade' },
  ]

  return (
    <div className="min-h-screen" style={{ backgroundColor: COLORS.cream }} onClick={handleAppClick}>
      {activePage !== 'inicio' && (
      <nav className="fixed top-0 left-0 right-0 z-50 border-b" style={{ backgroundColor: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(12px)', borderColor: `${COLORS.bordeaux}15` }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">
            <a href="/" aria-label="Voltar à página inicial" className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center shadow-sm" style={{ backgroundColor: COLORS.bordeaux }}>
                <Scale className="w-5 h-5" style={{ color: COLORS.gold }} />
              </div>
              <div>
                <span className="text-xl font-bold tracking-tight" style={{ color: COLORS.bordeaux }}>Decreto</span>
                <span className="hidden sm:block text-[10px] font-medium -mt-0.5 tracking-wider uppercase" style={{ color: COLORS.brownLight }}>República de Angola</span>
              </div>
            </a>

            <div className="hidden md:flex items-center gap-8">
              <a href="#funcionalidades" className="text-sm font-medium transition-colors hover:opacity-80" style={getNavStyle('funcionalidades')}>Funcionalidades</a>
              <a href="#publico" className="text-sm font-medium transition-colors hover:opacity-80" style={getNavStyle('publico')}>Para Quem</a>
              <a href="#biblioteca" className="text-sm font-medium transition-colors hover:opacity-80" style={getNavStyle('biblioteca')}>Biblioteca</a>
              <a href="#precos" className="text-sm font-medium transition-colors hover:opacity-80" style={getNavStyle('precos')}>Preços</a>
              <a href="#faq" className="text-sm font-medium transition-colors hover:opacity-80" style={getNavStyle('faq')}>FAQ</a>
            </div>

            <div className="hidden md:flex items-center gap-3">
              <a href="#download" className="px-5 py-2.5 text-white text-sm font-semibold rounded-lg transition-all shadow-sm hover:shadow-md" style={{ backgroundColor: COLORS.bordeaux }}>
                Descarregar App
              </a>
            </div>

            <button
              className="md:hidden p-2"
              style={{ color: COLORS.bordeaux }}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t"
              style={{ backgroundColor: COLORS.white, borderColor: COLORS.creamDark }}
            >
              <div className="px-4 py-4 space-y-3">
                <a href="#funcionalidades" aria-current={activePage === 'funcionalidades' ? 'page' : undefined} className="block py-2 font-medium" style={{ color: activePage === 'funcionalidades' ? COLORS.bordeaux : COLORS.brownLight, fontWeight: activePage === 'funcionalidades' ? 700 : 500 }} onClick={() => setMobileMenuOpen(false)}>Funcionalidades</a>
                <a href="#publico" aria-current={activePage === 'publico' ? 'page' : undefined} className="block py-2 font-medium" style={{ color: activePage === 'publico' ? COLORS.bordeaux : COLORS.brownLight, fontWeight: activePage === 'publico' ? 700 : 500 }} onClick={() => setMobileMenuOpen(false)}>Para Quem</a>
                <a href="#biblioteca" aria-current={activePage === 'biblioteca' ? 'page' : undefined} className="block py-2 font-medium" style={{ color: activePage === 'biblioteca' ? COLORS.bordeaux : COLORS.brownLight, fontWeight: activePage === 'biblioteca' ? 700 : 500 }} onClick={() => setMobileMenuOpen(false)}>Biblioteca</a>
                <a href="#precos" aria-current={activePage === 'precos' ? 'page' : undefined} className="block py-2 font-medium" style={{ color: activePage === 'precos' ? COLORS.bordeaux : COLORS.brownLight, fontWeight: activePage === 'precos' ? 700 : 500 }} onClick={() => setMobileMenuOpen(false)}>Preços</a>
                <a href="#faq" aria-current={activePage === 'faq' ? 'page' : undefined} className="block py-2 font-medium" style={{ color: activePage === 'faq' ? COLORS.bordeaux : COLORS.brownLight, fontWeight: activePage === 'faq' ? 700 : 500 }} onClick={() => setMobileMenuOpen(false)}>FAQ</a>
                <a href="#download" className="block py-3 text-center text-white font-semibold rounded-lg" style={{ backgroundColor: COLORS.bordeaux }} onClick={() => setMobileMenuOpen(false)}>Descarregar App</a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
      )}

      {activePage === 'inicio' && <HomeWorkspace onNavigate={navigateToPage} />}

      {activePage === 'funcionalidades' && (
      <section id="funcionalidades" className="py-20 lg:py-28" style={{ backgroundColor: COLORS.white }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-4" style={{ backgroundColor: `${COLORS.bordeaux}08`, border: `1px solid ${COLORS.bordeaux}15` }}>
              <Zap className="w-4 h-4" style={{ color: COLORS.bordeaux }} />
              <span className="text-sm font-medium" style={{ color: COLORS.bordeaux }}>Funcionalidades</span>
            </div>
            <h2 className="text-3xl lg:text-4xl font-bold mb-4" style={{ color: COLORS.bordeaux }}>
              Tudo o que precisa, num só lugar
            </h2>
            <p className="text-lg" style={{ color: COLORS.brownLight }}>
              Ferramentas poderosas desenhadas especificamente para profissionais do direito em Angola.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="group p-8 rounded-xl transition-all duration-300 hover:shadow-lg"
                style={{ backgroundColor: COLORS.cream, border: `1px solid ${COLORS.creamDark}` }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = `${COLORS.gold}60`
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = COLORS.creamDark
                }}
              >
                <div className="w-14 h-14 rounded-lg flex items-center justify-center mb-5 transition-transform group-hover:scale-110 shadow-sm" style={{ backgroundColor: COLORS.bordeaux, color: COLORS.gold }}>
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold mb-2" style={{ color: COLORS.bordeaux }}>{feature.title}</h3>
                <p className="leading-relaxed" style={{ color: COLORS.brownLight }}>{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      )}

      {activePage === 'publico' && (
      <section id="publico" className="py-20 lg:py-28 relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${COLORS.bordeaux} 0%, ${COLORS.brown} 50%, ${COLORS.bordeaux} 100%)` }}>
        <div className="absolute inset-0">
          <div className="absolute top-0 right-0 w-96 h-96 rounded-full blur-3xl" style={{ backgroundColor: `${COLORS.gold}08` }}></div>
          <div className="absolute bottom-0 left-0 w-72 h-72 rounded-full blur-3xl" style={{ backgroundColor: `${COLORS.bordeaux}15` }}></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-4" style={{ backgroundColor: `${COLORS.gold}15`, border: `1px solid ${COLORS.gold}30` }}>
              <Users className="w-4 h-4" style={{ color: COLORS.gold }} />
              <span className="text-sm font-medium" style={{ color: COLORS.goldLight }}>Para Quem</span>
            </div>
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
              Feito para profissionais do Direito
            </h2>
            <p className="text-lg" style={{ color: COLORS.creamDarker }}>
              O Decreto foi desenhado a pensar nas necessidades reais de quem trabalha com o sistema jurídico angolano todos os dias.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {targetAudience.map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="glass-card rounded-xl p-6 transition-all hover:bg-white/10"
              >
                <div className="w-14 h-14 rounded-lg flex items-center justify-center mb-4" style={{ backgroundColor: `${COLORS.gold}15`, color: COLORS.gold }}>
                  {item.icon}
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{item.title}</h3>
                <p style={{ color: COLORS.creamText }}>{item.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      )}

      {activePage === 'biblioteca' && (
      <section id="biblioteca" className="py-20 lg:py-28" style={{ backgroundColor: COLORS.cream }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-4" style={{ backgroundColor: `${COLORS.gold}15`, border: `1px solid ${COLORS.gold}30` }}>
                <BookMarked className="w-4 h-4" style={{ color: COLORS.goldDark }} />
                <span className="text-sm font-medium" style={{ color: COLORS.goldDark }}>Biblioteca Jurídica</span>
              </div>
              <h2 className="text-3xl lg:text-4xl font-bold mb-4" style={{ color: COLORS.bordeaux }}>
                Livros jurídicos caros,
                <span className="block" style={{ background: `linear-gradient(135deg, ${COLORS.gold} 0%, ${COLORS.goldLight} 50%, ${COLORS.goldDark} 100%)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>acessíveis a todos</span>
              </h2>
              <p className="text-lg mb-6 leading-relaxed" style={{ color: COLORS.brownLight }}>
                Tenha acesso a uma biblioteca completa de livros jurídicos de referência angolana. 
                Obras que individualmente custam centenas de milhares de kwanzas, disponíveis por apenas 
                <strong style={{ color: COLORS.bordeaux }}> 10.000 Kz/mês</strong>.
              </p>
              <ul className="space-y-3 mb-8">
                {['Códigos actualizados e comentados', 'Doutrina jurídica angolana', 'Jurisprudência dos tribunais superiores', 'Manuais de prática forense'].map((item, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${COLORS.gold}15`, border: `1px solid ${COLORS.gold}30` }}>
                      <Check className="w-4 h-4" style={{ color: COLORS.goldDark }} />
                    </div>
                    <span style={{ color: COLORS.brownLight }}>{item}</span>
                  </li>
                ))}
              </ul>
              <a href="#precos" className="inline-flex items-center gap-2 font-semibold transition-colors" style={{ color: COLORS.bordeaux }}>
                Ver planos de subscrição
                <ArrowRight className="w-5 h-5" />
              </a>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {books.map((book, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.05 }}
                  className="group p-4 rounded-xl transition-all hover:shadow-md"
                  style={{ backgroundColor: COLORS.white, border: `1px solid ${COLORS.creamDark}` }}
                >
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-3" style={{ backgroundColor: `${COLORS.bordeaux}10` }}>
                    <BookOpen className="w-5 h-5" style={{ color: COLORS.bordeaux }} />
                  </div>
                  <h4 className="font-semibold text-sm mb-1 transition-colors" style={{ color: COLORS.bordeaux }}>{book.title}</h4>
                  <p className="text-xs" style={{ color: COLORS.brownLight }}>{book.category}</p>
                  <p className="text-xs mt-1" style={{ color: COLORS.creamText }}>{book.pages} páginas</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      )}

      {activePage === 'precos' && (
      <section id="precos" className="py-20 lg:py-28" style={{ backgroundColor: COLORS.white }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-4" style={{ backgroundColor: `${COLORS.bordeaux}08`, border: `1px solid ${COLORS.bordeaux}15` }}>
              <Shield className="w-4 h-4" style={{ color: COLORS.bordeaux }} />
              <span className="text-sm font-medium" style={{ color: COLORS.bordeaux }}>Preços</span>
            </div>
            <h2 className="text-3xl lg:text-4xl font-bold mb-4" style={{ color: COLORS.bordeaux }}>
              Simples e Acessível
            </h2>
            <p className="text-lg" style={{ color: COLORS.brownLight }}>
              Uma subscrição única para acesso completo a toda a legislação e biblioteca jurídica.
            </p>
          </div>

          <div className="max-w-lg mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="relative rounded-2xl shadow-xl overflow-hidden"
              style={{ backgroundColor: COLORS.cream, border: `2px solid ${COLORS.bordeaux}`, boxShadow: `0 20px 40px ${COLORS.bordeaux}10` }}
            >
              <div className="absolute top-0 left-0 right-0 h-1" style={{ background: `linear-gradient(90deg, ${COLORS.gold}, ${COLORS.goldLight}, ${COLORS.gold})` }}></div>
              
              <div className="p-8 lg:p-10">
                <div className="text-center mb-8">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium mb-4" style={{ backgroundColor: `${COLORS.gold}15`, color: COLORS.goldDark, border: `1px solid ${COLORS.gold}30` }}>
                    <Star className="w-4 h-4" />
                    Plano Completo
                  </div>
                  <div className="flex items-baseline justify-center gap-1">
                    <span className="text-5xl lg:text-6xl font-bold" style={{ color: COLORS.bordeaux }}>10.000</span>
                    <span className="text-xl font-medium" style={{ color: COLORS.brownLight }}>Kz/mês</span>
                  </div>
                  <p className="mt-2" style={{ color: COLORS.brownLight }}>Acesso completo a todo o conteúdo</p>
                </div>

                <div className="space-y-4 mb-8">
                  {[
                    'Pesquisa ilimitada de diplomas legais',
                    'Acesso a todos os artigos de lei',
                    'Biblioteca completa de livros jurídicos',
                    'Consulta offline (download de conteúdo)',
                    'Actualizações automáticas',
                    'Suporte prioritário',
                    'Disponível em iOS e Android',
                    'Sem anúncios',
                  ].map((feature, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${COLORS.gold}15`, border: `1px solid ${COLORS.gold}30` }}>
                        <Check className="w-3 h-3" style={{ color: COLORS.goldDark }} />
                      </div>
                      <span style={{ color: COLORS.brownLight }}>{feature}</span>
                    </div>
                  ))}
                </div>

                <a href="#download" className="block w-full text-center px-8 py-4 text-white font-bold rounded-lg transition-all shadow-md hover:shadow-lg" style={{ backgroundColor: COLORS.bordeaux }}>
                  Começar Agora
                </a>

                <p className="text-center text-sm mt-4" style={{ color: COLORS.brownLight }}>
                  Cancele quando quiser. Sem compromissos.
                </p>
              </div>
            </motion.div>

            {/* Value comparison */}
            <div className="mt-8 p-6 rounded-xl" style={{ backgroundColor: COLORS.cream, border: `1px solid ${COLORS.creamDark}` }}>
              <h4 className="font-bold mb-3 text-center" style={{ color: COLORS.bordeaux }}>Poupe dinheiro com o Decreto</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm" style={{ color: COLORS.brownLight }}>Livros jurídicos (compra individual)</span>
                  <span className="font-semibold text-sm" style={{ color: COLORS.bordeaux }}>+500.000 Kz</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm" style={{ color: COLORS.brownLight }}>Códigos actualizados anualmente</span>
                  <span className="font-semibold text-sm" style={{ color: COLORS.bordeaux }}>+200.000 Kz/ano</span>
                </div>
                <div className="pt-3 flex items-center justify-between" style={{ borderTop: `1px solid ${COLORS.creamDark}` }}>
                  <span className="font-semibold" style={{ color: COLORS.bordeaux }}>Decreto (subscrição mensal)</span>
                  <span className="font-bold text-lg" style={{ color: COLORS.goldDark }}>10.000 Kz/mês</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      )}

      {activePage === 'download' && (
      <section id="download" className="py-20 lg:py-28 relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${COLORS.bordeaux} 0%, ${COLORS.brown} 50%, ${COLORS.bordeaux} 100%)` }}>
        <div className="absolute inset-0">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full blur-3xl" style={{ backgroundColor: `${COLORS.gold}08` }}></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl flex items-center justify-center shadow-xl" style={{ backgroundColor: COLORS.gold, boxShadow: `0 10px 25px ${COLORS.gold}30` }}>
              <Scale className="w-10 h-10" style={{ color: COLORS.bordeaux }} />
            </div>

            <h2 className="text-3xl lg:text-5xl font-bold text-white mb-4">
              Descarregue o Decreto
            </h2>
            <p className="text-lg mb-10 max-w-2xl mx-auto" style={{ color: COLORS.creamDarker }}>
              Disponível gratuitamente para iOS e Android. Comece a pesquisar legislação angolana em menos de 1 minuto.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
              <button className="flex items-center gap-3 px-8 py-4 rounded-xl transition-colors shadow-lg group" style={{ backgroundColor: COLORS.white }}>
                <Apple className="w-8 h-8" style={{ color: COLORS.bordeaux }} />
                <div className="text-left">
                  <p className="text-xs" style={{ color: COLORS.brownLight }}>Disponível na</p>
                  <p className="text-lg font-bold transition-colors" style={{ color: COLORS.bordeaux }}>App Store</p>
                </div>
              </button>
              <button className="flex items-center gap-3 px-8 py-4 rounded-xl transition-colors shadow-lg group" style={{ backgroundColor: COLORS.white }}>
                <Play className="w-8 h-8" style={{ color: COLORS.bordeaux }} />
                <div className="text-left">
                  <p className="text-xs" style={{ color: COLORS.brownLight }}>Disponível no</p>
                  <p className="text-lg font-bold transition-colors" style={{ color: COLORS.bordeaux }}>Google Play</p>
                </div>
              </button>
            </div>

            <div className="flex items-center justify-center gap-8 text-sm" style={{ color: COLORS.creamText }}>
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4" />
                <span>iOS 14+ & Android 8+</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4" />
                <span>Seguro & Privado</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      )}

      {activePage === 'faq' && (
      <section id="faq" className="py-20 lg:py-28" style={{ backgroundColor: COLORS.cream }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-4" style={{ backgroundColor: `${COLORS.bordeaux}08`, border: `1px solid ${COLORS.bordeaux}15` }}>
              <FileText className="w-4 h-4" style={{ color: COLORS.bordeaux }} />
              <span className="text-sm font-medium" style={{ color: COLORS.bordeaux }}>FAQ</span>
            </div>
            <h2 className="text-3xl lg:text-4xl font-bold mb-4" style={{ color: COLORS.bordeaux }}>
              Perguntas Frequentes
            </h2>
            <p className="text-lg" style={{ color: COLORS.brownLight }}>
              Tire as suas dúvidas sobre o Decreto.
            </p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
                className="rounded-xl overflow-hidden shadow-sm"
                style={{ backgroundColor: COLORS.white, border: `1px solid ${COLORS.creamDark}` }}
              >
                <button
                  className="w-full flex items-center justify-between p-5 text-left transition-colors"
                  style={{ color: COLORS.bordeaux }}
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                >
                  <span className="font-semibold pr-4">{faq.question}</span>
                  {openFaq === i ? (
                    <ChevronUp className="w-5 h-5 flex-shrink-0" style={{ color: COLORS.gold }} />
                  ) : (
                    <ChevronDown className="w-5 h-5 flex-shrink-0" style={{ color: COLORS.brownLight }} />
                  )}
                </button>
                <AnimatePresence>
                  {openFaq === i && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className="px-5 pb-5 leading-relaxed" style={{ color: COLORS.brownLight }}>
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      )}

      {activePage === 'inicio' && (
      <section className="py-16" style={{ backgroundColor: COLORS.bordeaux }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl lg:text-3xl font-bold text-white mb-4">
            Pronto para modernizar a sua prática jurídica?
          </h2>
          <p className="text-lg mb-8" style={{ color: COLORS.creamDark }}>
            Junte-se a milhares de profissionais que já usam o Decreto no dia-a-dia.
          </p>
          <a href="#download" className="inline-flex items-center gap-2 px-8 py-4 font-bold rounded-lg transition-all transform hover:scale-105 shadow-lg" style={{ backgroundColor: COLORS.gold, color: COLORS.bordeaux, boxShadow: `0 10px 25px ${COLORS.gold}30` }}>
            <Download className="w-5 h-5" />
            Descarregar Decreto Agora
          </a>
        </div>
      </section>

      )}

      {/* Footer */}
      <footer className="text-white py-16" style={{ backgroundColor: COLORS.brown }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: COLORS.bordeaux }}>
                  <Scale className="w-5 h-5" style={{ color: COLORS.gold }} />
                </div>
                <div>
                  <span className="text-xl font-bold">Decreto</span>
                  <span className="block text-[10px] font-medium -mt-0.5 tracking-wider uppercase" style={{ color: COLORS.gold }}>República de Angola</span>
                </div>
              </div>
              <p className="text-sm leading-relaxed mb-4" style={{ color: COLORS.creamText }}>
                O sistema de suporte jurídico mais completo de Angola. Legislação, livros e pesquisa ao seu dispor.
              </p>
              <div className="flex items-center gap-3">
                <a href="#" className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors" style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}>
                  <Facebook className="w-4 h-4" style={{ color: COLORS.gold }} />
                </a>
                <a href="#" className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors" style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}>
                  <Instagram className="w-4 h-4" style={{ color: COLORS.gold }} />
                </a>
                <a href="#" className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors" style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}>
                  <Linkedin className="w-4 h-4" style={{ color: COLORS.gold }} />
                </a>
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-4" style={{ color: COLORS.gold }}>Produto</h4>
              <ul className="space-y-2">
                <li><a href="#funcionalidades" className="text-sm transition-colors" style={{ color: COLORS.creamText }}>Funcionalidades</a></li>
                <li><a href="#precos" className="text-sm transition-colors" style={{ color: COLORS.creamText }}>Preços</a></li>
                <li><a href="#biblioteca" className="text-sm transition-colors" style={{ color: COLORS.creamText }}>Biblioteca</a></li>
                <li><a href="#download" className="text-sm transition-colors" style={{ color: COLORS.creamText }}>Descarregar</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4" style={{ color: COLORS.gold }}>Suporte</h4>
              <ul className="space-y-2">
                <li><a href="#faq" className="text-sm transition-colors" style={{ color: COLORS.creamText }}>FAQ</a></li>
                <li><a href="#" className="text-sm transition-colors" style={{ color: COLORS.creamText }}>Centro de Ajuda</a></li>
                <li><a href="#" className="text-sm transition-colors" style={{ color: COLORS.creamText }}>Termos de Uso</a></li>
                <li><a href="#" className="text-sm transition-colors" style={{ color: COLORS.creamText }}>Política de Privacidade</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4" style={{ color: COLORS.gold }}>Contacto</h4>
              <ul className="space-y-3">
                <li className="flex items-center gap-2 text-sm" style={{ color: COLORS.creamText }}>
                  <Mail className="w-4 h-4" style={{ color: COLORS.gold }} />
                  info@decreto.ao
                </li>
                <li className="flex items-center gap-2 text-sm" style={{ color: COLORS.creamText }}>
                  <Phone className="w-4 h-4" style={{ color: COLORS.gold }} />
                  +244 923 000 000
                </li>
                <li className="flex items-center gap-2 text-sm" style={{ color: COLORS.creamText }}>
                  <MapPin className="w-4 h-4" style={{ color: COLORS.gold }} />
                  Luanda, Angola
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4" style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            <p className="text-sm" style={{ color: COLORS.creamText }}>
              © 2024 Decreto. Todos os direitos reservados.
            </p>
            <p className="text-sm flex items-center gap-1" style={{ color: COLORS.creamText }}>
              Feito com ❤️ em <span className="font-medium" style={{ color: COLORS.gold }}>Angola</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
