import { useState } from 'react'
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

function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(null)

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
    <div className="min-h-screen bg-cream-100">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-bordeaux-500/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-lg bg-bordeaux-500 flex items-center justify-center shadow-sm">
                <Scale className="w-5 h-5 text-gold-400" />
              </div>
              <div>
                <span className="text-xl font-bold text-bordeaux-500 tracking-tight">Decreto</span>
                <span className="hidden sm:block text-[10px] text-brown-400 font-medium -mt-0.5 tracking-wider uppercase">República de Angola</span>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-8">
              <a href="#funcionalidades" className="text-sm font-medium text-brown-500 hover:text-bordeaux-500 transition-colors">Funcionalidades</a>
              <a href="#publico" className="text-sm font-medium text-brown-500 hover:text-bordeaux-500 transition-colors">Para Quem</a>
              <a href="#biblioteca" className="text-sm font-medium text-brown-500 hover:text-bordeaux-500 transition-colors">Biblioteca</a>
              <a href="#precos" className="text-sm font-medium text-brown-500 hover:text-bordeaux-500 transition-colors">Preços</a>
              <a href="#faq" className="text-sm font-medium text-brown-500 hover:text-bordeaux-500 transition-colors">FAQ</a>
            </div>

            <div className="hidden md:flex items-center gap-3">
              <a href="#download" className="px-5 py-2.5 bg-bordeaux-500 text-white text-sm font-semibold rounded-lg hover:bg-bordeaux-600 transition-all shadow-sm hover:shadow-md">
                Descarregar App
              </a>
            </div>

            <button
              className="md:hidden p-2 text-bordeaux-500"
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
              className="md:hidden bg-white border-t border-cream-200"
            >
              <div className="px-4 py-4 space-y-3">
                <a href="#funcionalidades" className="block py-2 text-brown-500 font-medium" onClick={() => setMobileMenuOpen(false)}>Funcionalidades</a>
                <a href="#publico" className="block py-2 text-brown-500 font-medium" onClick={() => setMobileMenuOpen(false)}>Para Quem</a>
                <a href="#biblioteca" className="block py-2 text-brown-500 font-medium" onClick={() => setMobileMenuOpen(false)}>Biblioteca</a>
                <a href="#precos" className="block py-2 text-brown-500 font-medium" onClick={() => setMobileMenuOpen(false)}>Preços</a>
                <a href="#faq" className="block py-2 text-brown-500 font-medium" onClick={() => setMobileMenuOpen(false)}>FAQ</a>
                <a href="#download" className="block py-3 text-center bg-bordeaux-500 text-white font-semibold rounded-lg" onClick={() => setMobileMenuOpen(false)}>Descarregar App</a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Section */}
      <section className="gradient-hero relative overflow-hidden pt-20">
        {/* Decorative patterns */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-20 left-10 w-72 h-72 bg-gold-400/5 rounded-full blur-3xl animate-pulse-slow"></div>
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-bordeaux-400/10 rounded-full blur-3xl animate-pulse-slow"></div>
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-gold-400/40 to-transparent"></div>
          {/* Subtle pattern overlay */}
          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23B69A50' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
          }}></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gold-400/10 border border-gold-400/20 mb-6">
                <Star className="w-4 h-4 text-gold-400" />
                <span className="text-sm font-medium text-gold-300">Plataforma Jurídica Oficial</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
                Toda a Lei de Angola,
                <span className="text-gradient-gold block">na Palma da Mão</span>
              </h1>

              <p className="text-lg text-cream-300 mb-8 max-w-xl leading-relaxed">
                Pesquise diplomas, artigos de lei e aceda a livros jurídicos de referência. 
                Ideal para juízes, procuradores, advogados e toda a administração pública. 
                <strong className="text-white"> Sem livros pesados. Sem post-its.</strong>
              </p>

              <div className="flex flex-col sm:flex-row gap-4 mb-10">
                <a href="#download" className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-gold-400 text-brown-500 font-bold rounded-lg hover:bg-gold-300 transition-all transform hover:scale-105 shadow-lg shadow-gold-400/20">
                  <Download className="w-5 h-5" />
                  Descarregar Grátis
                </a>
                <a href="#funcionalidades" className="inline-flex items-center justify-center gap-2 px-8 py-4 border border-gold-400/30 text-gold-300 font-semibold rounded-lg hover:bg-gold-400/10 transition-all">
                  Saber Mais
                  <ArrowRight className="w-5 h-5" />
                </a>
              </div>

              <div className="flex items-center gap-6">
                <div className="flex -space-x-3">
                  {[1,2,3,4].map((i) => (
                    <div key={i} className="w-10 h-10 rounded-full bg-gradient-to-br from-bordeaux-400 to-brown-500 border-2 border-bordeaux-600 flex items-center justify-center text-xs font-bold text-gold-300">
                      {['J', 'P', 'A', 'M'][i-1]}
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex items-center gap-1 mb-0.5">
                    {[1,2,3,4,5].map((i) => (
                      <Star key={i} className="w-4 h-4 text-gold-400 fill-gold-400" />
                    ))}
                  </div>
                  <p className="text-sm text-cream-400">Usado por profissionais em todo Angola</p>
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
                <div className="relative mx-auto w-72 h-[580px] bg-brown-500 rounded-[3rem] border-4 border-brown-400 shadow-2xl shadow-black/50 overflow-hidden">
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-brown-500 rounded-b-2xl z-10"></div>
                  <div className="h-full bg-gradient-to-b from-bordeaux-500 to-brown-500 p-6 pt-10">
                    <div className="flex items-center gap-2 mb-6">
                      <Scale className="w-6 h-6 text-gold-400" />
                      <span className="text-white font-bold text-lg">Decreto</span>
                    </div>
                    <div className="bg-white/10 rounded-xl p-3 mb-4 border border-gold-400/10">
                      <div className="flex items-center gap-2 text-white/60">
                        <Search className="w-4 h-4" />
                        <span className="text-sm">Pesquisar diplomas...</span>
                      </div>
                    </div>
                    <div className="space-y-3">
                      {['Constituição da República', 'Código Penal', 'Código Civil', 'Lei do Trabalho'].map((item, i) => (
                        <div key={i} className="bg-white/10 rounded-lg p-3 border border-gold-400/10">
                          <p className="text-white text-sm font-medium">{item}</p>
                          <p className="text-gold-400/60 text-xs mt-1">Actualizado 2024</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 bg-gold-400/10 rounded-lg p-3 border border-gold-400/20">
                      <p className="text-gold-300 text-xs font-medium">📚 200+ livros disponíveis</p>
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
                    <Clock className="w-5 h-5 text-gold-400" />
                    <span className="text-white text-sm font-medium">2 segundos</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Stats Bar */}
        <div className="relative border-t border-gold-400/20">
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
                  <div className="text-2xl lg:text-3xl font-bold text-gold-400">{stat.value}</div>
                  <div className="text-sm text-cream-400 mt-1">{stat.label}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="py-20 bg-cream-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-bordeaux-500 mb-4">
              Chega de carregar livros pesados
            </h2>
            <p className="text-lg text-brown-400">
              Profissionais do direito em Angola perdem tempo e energia a transportar volumes de legislação. 
              O Decreto resolve este problema de uma vez por todas.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center p-8 bg-white rounded-xl institutional-border shadow-sm">
              <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-bordeaux-50 flex items-center justify-center">
                <X className="w-8 h-8 text-bordeaux-500" />
              </div>
              <h3 className="text-xl font-bold text-bordeaux-500 mb-2">Antes</h3>
              <p className="text-brown-400">Livros pesados com post-its, pesquisa lenta, risco de esquecer documentos em audiências.</p>
            </div>
            <div className="text-center p-8 bg-white rounded-xl institutional-border shadow-sm">
              <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-gold-50 flex items-center justify-center">
                <ArrowRight className="w-8 h-8 text-gold-400" />
              </div>
              <h3 className="text-xl font-bold text-bordeaux-500 mb-2">Transição</h3>
              <p className="text-brown-400">Descarregue o Decreto, crie a sua conta e comece a explorar toda a legislação angolana.</p>
            </div>
            <div className="text-center p-8 bg-white rounded-xl institutional-border shadow-sm">
              <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-green-50 flex items-center justify-center">
                <Check className="w-8 h-8 text-green-700" />
              </div>
              <h3 className="text-xl font-bold text-bordeaux-500 mb-2">Depois</h3>
              <p className="text-brown-400">Pesquisa instantânea, acesso offline, todos os diplomas e livros num só lugar.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="funcionalidades" className="py-20 lg:py-28 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-bordeaux-50 border border-bordeaux-100 mb-4">
              <Zap className="w-4 h-4 text-bordeaux-500" />
              <span className="text-sm font-medium text-bordeaux-500">Funcionalidades</span>
            </div>
            <h2 className="text-3xl lg:text-4xl font-bold text-bordeaux-500 mb-4">
              Tudo o que precisa, num só lugar
            </h2>
            <p className="text-lg text-brown-400">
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
                className="group p-8 rounded-xl bg-cream-100 border border-cream-200 hover:border-gold-400/50 hover:shadow-lg transition-all duration-300"
              >
                <div className="w-14 h-14 rounded-lg bg-bordeaux-500 flex items-center justify-center text-gold-400 mb-5 group-hover:scale-110 transition-transform shadow-sm">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-bordeaux-500 mb-2">{feature.title}</h3>
                <p className="text-brown-400 leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Target Audience Section */}
      <section id="publico" className="py-20 lg:py-28 gradient-hero relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 right-0 w-96 h-96 bg-gold-400/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-bordeaux-400/10 rounded-full blur-3xl"></div>
          {/* Pattern */}
          <div className="absolute inset-0 opacity-[0.02]" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23B69A50' fill-opacity='1' fill-rule='evenodd'%3E%3Cpath d='M0 40L40 0H20L0 20M40 40V20L20 40'/%3E%3C/g%3E%3C/svg%3E")`
          }}></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gold-400/10 border border-gold-400/20 mb-4">
              <Users className="w-4 h-4 text-gold-400" />
              <span className="text-sm font-medium text-gold-300">Para Quem</span>
            </div>
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
              Feito para profissionais do Direito
            </h2>
            <p className="text-lg text-cream-300">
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
                className="glass-card rounded-xl p-6 hover:bg-white/10 transition-all"
              >
                <div className="w-14 h-14 rounded-lg bg-gold-400/10 flex items-center justify-center text-gold-400 mb-4">
                  {item.icon}
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{item.title}</h3>
                <p className="text-cream-400">{item.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Library Section */}
      <section id="biblioteca" className="py-20 lg:py-28 bg-cream-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gold-50 border border-gold-200 mb-4">
                <BookMarked className="w-4 h-4 text-gold-600" />
                <span className="text-sm font-medium text-gold-700">Biblioteca Jurídica</span>
              </div>
              <h2 className="text-3xl lg:text-4xl font-bold text-bordeaux-500 mb-4">
                Livros jurídicos caros,
                <span className="text-gradient-gold">acessíveis a todos</span>
              </h2>
              <p className="text-lg text-brown-400 mb-6 leading-relaxed">
                Tenha acesso a uma biblioteca completa de livros jurídicos de referência angolana. 
                Obras que individualmente custam centenas de milhares de kwanzas, disponíveis por apenas 
                <strong className="text-bordeaux-500"> 10.000 Kz/mês</strong>.
              </p>
              <ul className="space-y-3 mb-8">
                {['Códigos actualizados e comentados', 'Doutrina jurídica angolana', 'Jurisprudência dos tribunais superiores', 'Manuais de prática forense'].map((item, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-gold-50 border border-gold-200 flex items-center justify-center flex-shrink-0">
                      <Check className="w-4 h-4 text-gold-600" />
                    </div>
                    <span className="text-brown-500">{item}</span>
                  </li>
                ))}
              </ul>
              <a href="#precos" className="inline-flex items-center gap-2 text-bordeaux-500 font-semibold hover:text-bordeaux-600 transition-colors">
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
                  className="group p-4 rounded-xl bg-white border border-cream-200 hover:border-gold-400/50 hover:shadow-md transition-all"
                >
                  <div className="w-10 h-10 rounded-lg bg-bordeaux-50 flex items-center justify-center mb-3">
                    <BookOpen className="w-5 h-5 text-bordeaux-500" />
                  </div>
                  <h4 className="font-semibold text-bordeaux-500 text-sm mb-1 group-hover:text-bordeaux-600 transition-colors">{book.title}</h4>
                  <p className="text-xs text-brown-400">{book.category}</p>
                  <p className="text-xs text-cream-500 mt-1">{book.pages} páginas</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="precos" className="py-20 lg:py-28 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-bordeaux-50 border border-bordeaux-100 mb-4">
              <Shield className="w-4 h-4 text-bordeaux-500" />
              <span className="text-sm font-medium text-bordeaux-500">Preços</span>
            </div>
            <h2 className="text-3xl lg:text-4xl font-bold text-bordeaux-500 mb-4">
              Simples e Acessível
            </h2>
            <p className="text-lg text-brown-400">
              Uma subscrição única para acesso completo a toda a legislação e biblioteca jurídica.
            </p>
          </div>

          <div className="max-w-lg mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="relative bg-cream-100 rounded-2xl shadow-xl shadow-bordeaux-500/5 border-2 border-bordeaux-500 overflow-hidden"
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-gold-400 via-gold-300 to-gold-500"></div>
              
              <div className="p-8 lg:p-10">
                <div className="text-center mb-8">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-50 text-gold-700 text-sm font-medium mb-4 border border-gold-200">
                    <Star className="w-4 h-4" />
                    Plano Completo
                  </div>
                  <div className="flex items-baseline justify-center gap-1">
                    <span className="text-5xl lg:text-6xl font-bold text-bordeaux-500">10.000</span>
                    <span className="text-xl text-brown-400 font-medium">Kz/mês</span>
                  </div>
                  <p className="text-brown-400 mt-2">Acesso completo a todo o conteúdo</p>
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
                      <div className="w-5 h-5 rounded-full bg-gold-50 border border-gold-200 flex items-center justify-center flex-shrink-0">
                        <Check className="w-3 h-3 text-gold-600" />
                      </div>
                      <span className="text-brown-500">{feature}</span>
                    </div>
                  ))}
                </div>

                <a href="#download" className="block w-full text-center px-8 py-4 bg-bordeaux-500 text-white font-bold rounded-lg hover:bg-bordeaux-600 transition-all shadow-md hover:shadow-lg">
                  Começar Agora
                </a>

                <p className="text-center text-sm text-brown-400 mt-4">
                  Cancele quando quiser. Sem compromissos.
                </p>
              </div>
            </motion.div>

            {/* Value comparison */}
            <div className="mt-8 p-6 bg-cream-100 rounded-xl border border-cream-200">
              <h4 className="font-bold text-bordeaux-500 mb-3 text-center">Poupe dinheiro com o Decreto</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-brown-400 text-sm">Livros jurídicos (compra individual)</span>
                  <span className="text-bordeaux-500 font-semibold text-sm">+500.000 Kz</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-brown-400 text-sm">Códigos actualizados anualmente</span>
                  <span className="text-bordeaux-500 font-semibold text-sm">+200.000 Kz/ano</span>
                </div>
                <div className="border-t border-cream-200 pt-3 flex items-center justify-between">
                  <span className="text-bordeaux-500 font-semibold">Decreto (subscrição mensal)</span>
                  <span className="text-gold-600 font-bold text-lg">10.000 Kz/mês</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Download Section */}
      <section id="download" className="py-20 lg:py-28 gradient-hero relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gold-400/5 rounded-full blur-3xl"></div>
          <div className="absolute inset-0 opacity-[0.02]" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23B69A50' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
          }}></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gold-400 flex items-center justify-center shadow-xl shadow-gold-400/20">
              <Scale className="w-10 h-10 text-bordeaux-500" />
            </div>

            <h2 className="text-3xl lg:text-5xl font-bold text-white mb-4">
              Descarregue o Decreto
            </h2>
            <p className="text-lg text-cream-300 mb-10 max-w-2xl mx-auto">
              Disponível gratuitamente para iOS e Android. Comece a pesquisar legislação angolana em menos de 1 minuto.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
              <button className="flex items-center gap-3 px-8 py-4 bg-white rounded-xl hover:bg-cream-50 transition-colors shadow-lg group">
                <Apple className="w-8 h-8 text-bordeaux-500" />
                <div className="text-left">
                  <p className="text-xs text-brown-400">Disponível na</p>
                  <p className="text-lg font-bold text-bordeaux-500 group-hover:text-bordeaux-600 transition-colors">App Store</p>
                </div>
              </button>
              <button className="flex items-center gap-3 px-8 py-4 bg-white rounded-xl hover:bg-cream-50 transition-colors shadow-lg group">
                <Play className="w-8 h-8 text-bordeaux-500" />
                <div className="text-left">
                  <p className="text-xs text-brown-400">Disponível no</p>
                  <p className="text-lg font-bold text-bordeaux-500 group-hover:text-bordeaux-600 transition-colors">Google Play</p>
                </div>
              </button>
            </div>

            <div className="flex items-center justify-center gap-8 text-cream-400 text-sm">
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

      {/* FAQ Section */}
      <section id="faq" className="py-20 lg:py-28 bg-cream-100">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-bordeaux-50 border border-bordeaux-100 mb-4">
              <FileText className="w-4 h-4 text-bordeaux-500" />
              <span className="text-sm font-medium text-bordeaux-500">FAQ</span>
            </div>
            <h2 className="text-3xl lg:text-4xl font-bold text-bordeaux-500 mb-4">
              Perguntas Frequentes
            </h2>
            <p className="text-lg text-brown-400">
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
                className="bg-white border border-cream-200 rounded-xl overflow-hidden shadow-sm"
              >
                <button
                  className="w-full flex items-center justify-between p-5 text-left hover:bg-cream-50 transition-colors"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                >
                  <span className="font-semibold text-bordeaux-500 pr-4">{faq.question}</span>
                  {openFaq === i ? (
                    <ChevronUp className="w-5 h-5 text-gold-400 flex-shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-brown-400 flex-shrink-0" />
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
                      <div className="px-5 pb-5 text-brown-400 leading-relaxed">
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

      {/* CTA Section */}
      <section className="py-16 bg-bordeaux-500">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl lg:text-3xl font-bold text-white mb-4">
            Pronto para modernizar a sua prática jurídica?
          </h2>
          <p className="text-lg text-cream-200 mb-8">
            Junte-se a milhares de profissionais que já usam o Decreto no dia-a-dia.
          </p>
          <a href="#download" className="inline-flex items-center gap-2 px-8 py-4 bg-gold-400 text-bordeaux-500 font-bold rounded-lg hover:bg-gold-300 transition-all transform hover:scale-105 shadow-lg shadow-gold-400/20">
            <Download className="w-5 h-5" />
            Descarregar Decreto Agora
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-brown-500 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-10 h-10 rounded-lg bg-bordeaux-500 flex items-center justify-center">
                  <Scale className="w-5 h-5 text-gold-400" />
                </div>
                <div>
                  <span className="text-xl font-bold">Decreto</span>
                  <span className="block text-[10px] text-gold-400 font-medium -mt-0.5 tracking-wider uppercase">República de Angola</span>
                </div>
              </div>
              <p className="text-cream-400 text-sm leading-relaxed mb-4">
                O sistema de suporte jurídico mais completo de Angola. Legislação, livros e pesquisa ao seu dispor.
              </p>
              <div className="flex items-center gap-3">
                <a href="#" className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center hover:bg-gold-400/20 transition-colors">
                  <Facebook className="w-4 h-4 text-gold-400" />
                </a>
                <a href="#" className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center hover:bg-gold-400/20 transition-colors">
                  <Instagram className="w-4 h-4 text-gold-400" />
                </a>
                <a href="#" className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center hover:bg-gold-400/20 transition-colors">
                  <Linkedin className="w-4 h-4 text-gold-400" />
                </a>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-gold-400 mb-4">Produto</h4>
              <ul className="space-y-2">
                <li><a href="#funcionalidades" className="text-cream-400 text-sm hover:text-gold-300 transition-colors">Funcionalidades</a></li>
                <li><a href="#precos" className="text-cream-400 text-sm hover:text-gold-300 transition-colors">Preços</a></li>
                <li><a href="#biblioteca" className="text-cream-400 text-sm hover:text-gold-300 transition-colors">Biblioteca</a></li>
                <li><a href="#download" className="text-cream-400 text-sm hover:text-gold-300 transition-colors">Descarregar</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-gold-400 mb-4">Suporte</h4>
              <ul className="space-y-2">
                <li><a href="#faq" className="text-cream-400 text-sm hover:text-gold-300 transition-colors">FAQ</a></li>
                <li><a href="#" className="text-cream-400 text-sm hover:text-gold-300 transition-colors">Centro de Ajuda</a></li>
                <li><a href="#" className="text-cream-400 text-sm hover:text-gold-300 transition-colors">Termos de Uso</a></li>
                <li><a href="#" className="text-cream-400 text-sm hover:text-gold-300 transition-colors">Política de Privacidade</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-gold-400 mb-4">Contacto</h4>
              <ul className="space-y-3">
                <li className="flex items-center gap-2 text-cream-400 text-sm">
                  <Mail className="w-4 h-4 text-gold-400" />
                  info@decreto.ao
                </li>
                <li className="flex items-center gap-2 text-cream-400 text-sm">
                  <Phone className="w-4 h-4 text-gold-400" />
                  +244 923 000 000
                </li>
                <li className="flex items-center gap-2 text-cream-400 text-sm">
                  <MapPin className="w-4 h-4 text-gold-400" />
                  Luanda, Angola
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-cream-500 text-sm">
              © 2024 Decreto. Todos os direitos reservados.
            </p>
            <p className="text-cream-500 text-sm flex items-center gap-1">
              Feito com ❤️ em <span className="text-gold-400 font-medium">Angola</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
