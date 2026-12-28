import { useEffect, useState, type MouseEvent } from 'react'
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


type PageKey = 'inicio' | 'funcionalidades' | 'publico' | 'biblioteca' | 'precos' | 'download' | 'faq'

const PAGE_PATHS: Record<PageKey, string> = {
  inicio: '/',
  funcionalidades: '/funcionalidades',
  publico: '/publico',
  biblioteca: '/biblioteca',
  precos: '/precos',
  download: '/download',
  faq: '/faq',
}

const PAGE_TITLES: Record<PageKey, string> = {
  inicio: 'Decreto.ao — Suporte Jurídico Digital para Angola',
  funcionalidades: 'Funcionalidades | Decreto.ao',
  publico: 'Para Quem | Decreto.ao',
  biblioteca: 'Biblioteca Jurídica | Decreto.ao',
  precos: 'Preços | Decreto.ao',
  download: 'Descarregar a aplicação | Decreto.ao',
  faq: 'Perguntas Frequentes | Decreto.ao',
}

function getPageFromPath(): PageKey {
  const currentPath = window.location.pathname
  const path = currentPath.length > 1 && currentPath.endsWith('/')
    ? currentPath.slice(0, -1)
    : currentPath
  const match = (Object.entries(PAGE_PATHS) as [PageKey, string][]).find(([, route]) => route === path)
  return match?.[0] ?? 'inicio'
}

function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [activePage, setActivePage] = useState<PageKey>(() => getPageFromPath())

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

    const hashPages: Record<string, PageKey> = {
      funcionalidades: 'funcionalidades',
      publico: 'publico',
      biblioteca: 'biblioteca',
      precos: 'precos',
      download: 'download',
      faq: 'faq',
    }

    const page = hashPages[hash]
    if (!page) return

    event.preventDefault()
    navigateToPage(page)
  }

  useEffect(() => {
    const syncPageWithHistory = () => {
      setActivePage(getPageFromPath())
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
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b" style={{ backgroundColor: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(12px)', borderColor: `${COLORS.bordeaux}15` }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center shadow-sm" style={{ backgroundColor: COLORS.bordeaux }}>
                <Scale className="w-5 h-5" style={{ color: COLORS.gold }} />
              </div>
              <div>
                <span className="text-xl font-bold tracking-tight" style={{ color: COLORS.bordeaux }}>Decreto</span>
                <span className="hidden sm:block text-[10px] font-medium -mt-0.5 tracking-wider uppercase" style={{ color: COLORS.brownLight }}>República de Angola</span>
              </div>
            </div>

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
                <a href="#funcionalidades" className="block py-2 font-medium" style={{ color: COLORS.brownLight }} onClick={() => setMobileMenuOpen(false)}>Funcionalidades</a>
                <a href="#publico" className="block py-2 font-medium" style={{ color: COLORS.brownLight }} onClick={() => setMobileMenuOpen(false)}>Para Quem</a>
                <a href="#biblioteca" className="block py-2 font-medium" style={{ color: COLORS.brownLight }} onClick={() => setMobileMenuOpen(false)}>Biblioteca</a>
                <a href="#precos" className="block py-2 font-medium" style={{ color: COLORS.brownLight }} onClick={() => setMobileMenuOpen(false)}>Preços</a>
                <a href="#faq" className="block py-2 font-medium" style={{ color: COLORS.brownLight }} onClick={() => setMobileMenuOpen(false)}>FAQ</a>
                <a href="#download" className="block py-3 text-center text-white font-semibold rounded-lg" style={{ backgroundColor: COLORS.bordeaux }} onClick={() => setMobileMenuOpen(false)}>Descarregar App</a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {activePage === 'inicio' && (\n        <>\n      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20" style={{ background: `linear-gradient(135deg, ${COLORS.bordeaux} 0%, ${COLORS.brown} 50%, ${COLORS.bordeaux} 100%)` }}>
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-20 left-10 w-72 h-72 rounded-full blur-3xl animate-pulse-slow" style={{ backgroundColor: `${COLORS.gold}08` }}></div>
          <div className="absolute bottom-20 right-10 w-96 h-96 rounded-full blur-3xl animate-pulse-slow" style={{ backgroundColor: `${COLORS.bordeaux}15` }}></div>
          <div className="absolute top-0 left-0 right-0 h-1" style={{ background: `linear-gradient(90deg, transparent, ${COLORS.gold}60, transparent)` }}></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-6" style={{ backgroundColor: `${COLORS.gold}15`, border: `1px solid ${COLORS.gold}30` }}>
                <Star className="w-4 h-4" style={{ color: COLORS.gold }} />
                <span className="text-sm font-medium" style={{ color: COLORS.goldLight }}>Plataforma Jurídica Oficial</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
                Toda a Lei de Angola,
                <span className="block" style={{ background: `linear-gradient(135deg, ${COLORS.gold} 0%, ${COLORS.goldLight} 50%, ${COLORS.goldDark} 100%)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>na Palma da Mão</span>
              </h1>

              <p className="text-lg mb-8 max-w-xl leading-relaxed" style={{ color: COLORS.creamDarker }}>
                Pesquise diplomas, artigos de lei e aceda a livros jurídicos de referência. 
                Ideal para juízes, procuradores, advogados e toda a administração pública. 
                <strong className="text-white"> Sem livros pesados. Sem post-its.</strong>
              </p>

              <div className="flex flex-col sm:flex-row gap-4 mb-10">
                <a href="#download" className="inline-flex items-center justify-center gap-2 px-8 py-4 font-bold rounded-lg transition-all transform hover:scale-105 shadow-lg" style={{ backgroundColor: COLORS.gold, color: COLORS.brown, boxShadow: `0 10px 25px ${COLORS.gold}30` }}>
                  <Download className="w-5 h-5" />
                  Descarregar Grátis
                </a>
                <a href="#funcionalidades" className="inline-flex items-center justify-center gap-2 px-8 py-4 font-semibold rounded-lg transition-all" style={{ border: `1px solid ${COLORS.gold}40`, color: COLORS.goldLight }}>
                  Saber Mais
                  <ArrowRight className="w-5 h-5" />
                </a>
              </div>

              <div className="flex items-center gap-6">
                <div className="flex -space-x-3">
                  {[1,2,3,4].map((i) => (
                    <div key={i} className="w-10 h-10 rounded-full border-2 flex items-center justify-center text-xs font-bold" style={{ background: `linear-gradient(135deg, ${COLORS.bordeaux}, ${COLORS.brown})`, borderColor: COLORS.bordeauxDark, color: COLORS.goldLight }}>
                      {['J', 'P', 'A', 'M'][i-1]}
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex items-center gap-1 mb-0.5">
                    {[1,2,3,4,5].map((i) => (
                      <Star key={i} className="w-4 h-4 fill-current" style={{ color: COLORS.gold }} />
                    ))}
                  </div>
                  <p className="text-sm" style={{ color: COLORS.creamText }}>Usado por profissionais em todo Angola</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="relative hidden lg:block"
            >
              <div className="relative">
                {/* Phone Mockup */}
                <div className="relative mx-auto w-72 h-[580px] rounded-[3rem] border-4 shadow-2xl overflow-hidden" style={{ backgroundColor: COLORS.brown, borderColor: COLORS.brownLight, boxShadow: '0 25px 50px rgba(0,0,0,0.5)' }}>
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 rounded-b-2xl z-10" style={{ backgroundColor: COLORS.brown }}></div>
                  <div className="h-full p-6 pt-10" style={{ background: `linear-gradient(to bottom, ${COLORS.bordeaux}, ${COLORS.brown})` }}>
                    <div className="flex items-center gap-2 mb-6">
                      <Scale className="w-6 h-6" style={{ color: COLORS.gold }} />
                      <span className="text-white font-bold text-lg">Decreto</span>
                    </div>
                    <div className="rounded-xl p-3 mb-4 border" style={{ backgroundColor: 'rgba(255,255,255,0.1)', borderColor: `${COLORS.gold}15` }}>
                      <div className="flex items-center gap-2" style={{ color: 'rgba(255,255,255,0.6)' }}>
                        <Search className="w-4 h-4" />
                        <span className="text-sm">Pesquisar diplomas...</span>
                      </div>
                    </div>
                    <div className="space-y-3">
                      {['Constituição da República', 'Código Penal', 'Código Civil', 'Lei do Trabalho'].map((item, i) => (
                        <div key={i} className="rounded-lg p-3 border" style={{ backgroundColor: 'rgba(255,255,255,0.1)', borderColor: `${COLORS.gold}15` }}>
                          <p className="text-white text-sm font-medium">{item}</p>
                          <p className="text-xs mt-1" style={{ color: `${COLORS.gold}80` }}>Actualizado 2024</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 rounded-lg p-3 border" style={{ backgroundColor: `${COLORS.gold}15`, borderColor: `${COLORS.gold}30` }}>
                      <p className="text-xs font-medium" style={{ color: COLORS.goldLight }}>📚 200+ livros disponíveis</p>
                    </div>
                  </div>
                </div>

                {/* Floating elements */}
                <div className="absolute -top-4 -right-4 glass-card rounded-xl p-3 animate-float">
                  <div className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-green-400" />
                    <span className="text-white text-sm font-medium">Lei encontrada!</span>
                  </div>
                </div>

                <div className="absolute -bottom-4 -left-4 glass-card rounded-xl p-3 animate-float-delay">
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5" style={{ color: COLORS.gold }} />
                    <span className="text-white text-sm font-medium">2 segundos</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Stats Bar */}
        <div className="relative" style={{ borderTop: `1px solid ${COLORS.gold}30` }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {stats.map((stat, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.5 + i * 0.1 }}
                  className="text-center"
                >
                  <div className="text-2xl lg:text-3xl font-bold" style={{ color: COLORS.gold }}>{stat.value}</div>
                  <div className="text-sm mt-1" style={{ color: COLORS.creamText }}>{stat.label}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="py-20" style={{ backgroundColor: COLORS.cream }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold mb-4" style={{ color: COLORS.bordeaux }}>
              Chega de carregar livros pesados
            </h2>
            <p className="text-lg" style={{ color: COLORS.brownLight }}>
              Profissionais do direito em Angola perdem tempo e energia a transportar volumes de legislação. 
              O Decreto resolve este problema de uma vez por todas.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center p-8 rounded-xl shadow-sm" style={{ backgroundColor: COLORS.white, border: `1px solid ${COLORS.bordeaux}15` }}>
              <div className="w-16 h-16 mx-auto mb-4 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${COLORS.bordeaux}10` }}>
                <X className="w-8 h-8" style={{ color: COLORS.bordeaux }} />
              </div>
              <h3 className="text-xl font-bold mb-2" style={{ color: COLORS.bordeaux }}>Antes</h3>
              <p style={{ color: COLORS.brownLight }}>Livros pesados com post-its, pesquisa lenta, risco de esquecer documentos em audiências.</p>
            </div>
            <div className="text-center p-8 rounded-xl shadow-sm" style={{ backgroundColor: COLORS.white, border: `1px solid ${COLORS.bordeaux}15` }}>
              <div className="w-16 h-16 mx-auto mb-4 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${COLORS.gold}15` }}>
                <ArrowRight className="w-8 h-8" style={{ color: COLORS.gold }} />
              </div>
              <h3 className="text-xl font-bold mb-2" style={{ color: COLORS.bordeaux }}>Transição</h3>
              <p style={{ color: COLORS.brownLight }}>Descarregue o Decreto, crie a sua conta e comece a explorar toda a legislação angolana.</p>
            </div>
            <div className="text-center p-8 rounded-xl shadow-sm" style={{ backgroundColor: COLORS.white, border: `1px solid ${COLORS.bordeaux}15` }}>
              <div className="w-16 h-16 mx-auto mb-4 rounded-xl flex items-center justify-center" style={{ backgroundColor: '#f0fdf4' }}>
                <Check className="w-8 h-8 text-green-700" />
              </div>
              <h3 className="text-xl font-bold mb-2" style={{ color: COLORS.bordeaux }}>Depois</h3>
              <p style={{ color: COLORS.brownLight }}>Pesquisa instantânea, acesso offline, todos os diplomas e livros num só lugar.</p>
            </div>
          </div>
        </div>
      </section>

        </>\n      )}\n\n      {activePage === 'funcionalidades' && (\n      {/* Features Section */}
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

      )}\n\n      {activePage === 'publico' && (\n      {/* Target Audience Section */}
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

      )}\n\n      {activePage === 'biblioteca' && (\n      {/* Library Section */}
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

      )}\n\n      {activePage === 'precos' && (\n      {/* Pricing Section */}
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

      )}\n\n      {activePage === 'download' && (\n      {/* Download Section */}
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

      )}\n\n      {activePage === 'faq' && (\n      {/* FAQ Section */}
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

      )}\n\n      {activePage === 'inicio' && (\n      {/* CTA Section */}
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

      )}\n\n      {/* Footer */}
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
