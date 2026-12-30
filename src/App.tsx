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

function renderLegalAnswer(markdown: string) {
  const renderInline = (value: string, keyPrefix: string) => {
    const tokenPattern = /(\*\*[^*]+\*\*|\*[^*]+\*|\`[^\`]+\`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
    return value.split(tokenPattern).filter(Boolean).map((part, index) => {
      const key = `${keyPrefix}-${index}`;
      if (part.startsWith("**") && part.endsWith("**")) return <strong key={key} className="font-semibold text-[#35241f]">{part.slice(2, -2)}</strong>;
      if (part.startsWith("*") && part.endsWith("*")) return <em key={key}>{part.slice(1, -1)}</em>;
      if (part.startsWith("`") && part.endsWith("`")) return <code key={key} className="rounded bg-[#f4f0ea] px-1.5 py-0.5 text-[0.92em]">{part.slice(1, -1)}</code>;
      const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (link) return <a key={key} href={link[2]} target="_blank" rel="noreferrer" className="font-medium text-[#85452e] underline decoration-[#c9b58a] underline-offset-2 hover:text-[#4A100F]">{link[1]}</a>;
      return part;
    });
  };

  const lines = markdown.replace(/\r/g, "").split("\n");
  const blocks: Array<{ type: "heading" | "paragraph" | "list" | "table" | "quote"; lines: string[]; level?: number; ordered?: boolean }> = [];
  const isTableRow = (line: string) => /^\s*\|.*\|\s*$/.test(line);
  const isTableDivider = (line: string) => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
  for (let i = 0; i < lines.length;) {
    const line = lines[i].trim();
    if (!line || /^---+$/.test(line) || /^___+$/.test(line) || /^\*\*\*+$/.test(line)) { i++; continue; }
    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) { blocks.push({ type: "heading", lines: [heading[2]], level: heading[1].length }); i++; continue; }
    if (isTableRow(line)) {
      const rows: string[] = [line]; i++;
      while (i < lines.length && isTableRow(lines[i].trim())) rows.push(lines[i++].trim());
      blocks.push({ type: "table", lines: rows }); continue;
    }
    if (/^>\s?/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) quote.push(lines[i++].replace(/^\s*>\s?/, ""));
      blocks.push({ type: "quote", lines: quote }); continue;
    }
    if (/^[-*+]\s+/.test(line) || /^\d+[.)]\s+/.test(line)) {
      const ordered = /^\d+[.)]\s+/.test(line); const items: string[] = [];
      while (i < lines.length && (/^\s*[-*+]\s+/.test(lines[i]) || (ordered && /^\s*\d+[.)]\s+/.test(lines[i])))) {
        items.push(lines[i++].replace(/^\s*(?:[-*+]\s+|\d+[.)]\s+)/, ""));
      }
      blocks.push({ type: "list", lines: items, ordered }); continue;
    }
    const paragraph = [line]; i++;
    while (i < lines.length && lines[i].trim() && !/^(#{1,4})\s+/.test(lines[i].trim()) && !isTableRow(lines[i].trim()) && !/^>\s?/.test(lines[i].trim()) && !/^([-*+]\s+|\d+[.)]\s+)/.test(lines[i].trim()) && !/^---+$/.test(lines[i].trim())) paragraph.push(lines[i++].trim());
    blocks.push({ type: "paragraph", lines: paragraph });
  }

  const parseCells = (line: string) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(cell => cell.trim());
  return <div className="legal-answer space-y-3 text-[14px] leading-7 text-[#49362e]">
    {blocks.map((block, index) => {
      if (block.type === "heading") {
        const Tag = block.level === 1 ? "h2" : block.level === 2 ? "h3" : "h4";
        return <Tag key={index} className="pt-2 font-semibold tracking-tight text-[#4A100F]">{renderInline(block.lines[0], `h-${index}`)}</Tag>;
      }
      if (block.type === "list") {
        const ListTag = block.ordered ? "ol" : "ul";
        return <ListTag key={index} className={block.ordered ? "list-decimal space-y-1 pl-6 marker:text-[#9b7b3f]" : "list-disc space-y-1 pl-6 marker:text-[#B69A50]"}>{block.lines.map((item, itemIndex) => <li key={itemIndex} className="pl-1">{renderInline(item, `l-${index}-${itemIndex}`)}</li>)}</ListTag>;
      }
      if (block.type === "quote") return <blockquote key={index} className="border-l-2 border-[#B69A50] bg-[#fbf8f2] py-2 pl-4 pr-3 text-[#65574d]">{block.lines.map((line, lineIndex) => <p key={lineIndex}>{renderInline(line, `q-${index}-${lineIndex}`)}</p>)}</blockquote>;
      if (block.type === "table") {
        const rows = block.lines.filter(row => !isTableDivider(row)).map(parseCells);
        const header = rows[0] ?? [];
        return <div key={index} className="my-4 w-full overflow-x-auto rounded-xl border border-[#e9e2d8]"><table className="w-full min-w-[760px] table-fixed border-collapse text-left text-[13px] leading-6"><thead className="bg-[#f6f1e8]"><tr>{header.map((cell, cellIndex) => <th key={cellIndex} scope="col" className="border-b border-[#e5dccd] px-3 py-2.5 font-semibold text-[#4A100F]">{renderInline(cell, `th-${index}-${cellIndex}`)}</th>)}</tr></thead><tbody>{rows.slice(1).map((row, rowIndex) => <tr key={rowIndex} className="odd:bg-white even:bg-[#fdfbf8]">{header.map((_, cellIndex) => <td key={cellIndex} className="border-b border-[#f0ebe4] px-3 py-2.5 align-top last:border-b-0">{renderInline(row[cellIndex] ?? "", `td-${index}-${rowIndex}-${cellIndex}`)}</td>)}</tr>)}</tbody></table></div>;
      }
      return <p key={index}>{renderInline(block.lines.join(" "), `p-${index}`)}</p>;
    })}
  </div>;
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
            <img src="/decreto-logo.svg" alt="DECRETO — Direito Angolano" className="h-12 w-[82px] shrink-0 object-contain" />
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
              Acesso e estado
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
            <img src="/decreto-logo.svg" alt="DECRETO" className="h-9 w-[58px] shrink-0 object-contain" />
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
                      <div className="mb-6 flex w-full max-w-[220px] items-center justify-center"><img src="/decreto-logo.svg" alt="DECRETO — Direito Angolano" className="h-auto w-full object-contain" /></div>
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
                  <div className="text-[14px] leading-7 text-[#49362e]">{renderLegalAnswer(message.content)}</div>
                  {message.sources && message.sources.length > 0 && (
                    <div className="mt-5 space-y-2 border-t border-[#f1ede8] pt-4">
                      <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#9b7b3f]">Fontes documentais recuperadas</p>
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
                  <Clock className="h-4 w-4 animate-spin text-[#9b7b3f]" />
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
                {isSubmitting ? <Clock className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
              </button>
            </div>
          </form>
          <p className="mt-2 w-full max-w-[760px] px-2 text-[10px] leading-5 text-[#9b9085]">
            Aviso de dados: a consulta é processada pelo motor documental e pode utilizar fornecedores externos de IA configurados no serviço, como Groq, Google Gemini, Cloudflare ou OpenRouter. Conforme o fornecedor e o percurso da consulta, podem ser enviados a pergunta, o histórico recente e os excertos documentais recuperados. Não inclua dados pessoais nem informação confidencial.
          </p>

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
      description: 'Consulte diplomas e disposições que já foram incorporados no corpus documental, com a respectiva identificação da fonte.',
    },
    {
      icon: <FileText className="w-7 h-7" />,
      title: 'Diplomas disponíveis',
      description: 'O acervo está em expansão. Cada documento deve ter origem identificada e validação documental antes de ser apresentado como fonte de pesquisa.',
    },
    {
      icon: <Zap className="w-7 h-7" />,
      title: 'Pesquisa online',
      description: 'Pesquise o conteúdo documental disponível através de uma ligação à internet.',
    },
    {
      icon: <Globe className="w-7 h-7" />,
      title: 'Fontes rastreáveis',
      description: 'Cada resultado apresenta a referência do diploma e a ligação para consultar a fonte documental.',
    },
    {
      icon: <Lock className="w-7 h-7" />,
      title: 'Transparência documental',
      description: 'A validação da transcrição é distinta da confirmação da vigência. O sistema assinala os limites documentais e evita afirmar o que não foi confirmado.',
    },
  ]

  const targetAudience = [
    {
      icon: <Gavel className="w-8 h-8" />,
      title: 'Juízes',
      description: 'Apoio à localização de legislação e referências documentais, sujeito à conferência da fonte oficial.',
    },
    {
      icon: <Scale className="w-8 h-8" />,
      title: 'Procuradores',
      description: 'Localização de disposições legais e fontes para análise e confirmação profissional.',
    },
    {
      icon: <Briefcase className="w-8 h-8" />,
      title: 'Advogados',
      description: 'Pesquise diplomas disponíveis e confirme sempre o texto, a versão e a vigência antes de os utilizar.',
    },
    {
      icon: <Award className="w-8 h-8" />,
      title: 'Magistrados',
      description: 'Ferramenta de consulta documental complementar, sem substituir a análise jurídica nem as fontes oficiais.',
    },
    {
      icon: <Building2 className="w-8 h-8" />,
      title: 'Admin. Pública',
      description: 'Apoio à pesquisa de normas administrativas disponíveis no corpus documental.',
    },
    {
      icon: <Users className="w-8 h-8" />,
      title: 'Estudantes de Direito',
      description: 'Acesso a diplomas e disposições documentais disponíveis para estudo e investigação.',
    },
  ]

  const books = [
    { title: 'Lei Geral do Trabalho — Lei n.º 12/23', category: 'Direito Laboral', note: '322 disposições indexadas' },
    { title: 'Lei n.º 5/20 — Branqueamento de Capitais', category: 'Direito Financeiro e Penal', note: 'Texto original e alterações relacionadas' },
    { title: 'Lei n.º 11/24', category: 'Branqueamento de Capitais', note: 'Diploma modificativo indexado' },
    { title: 'Lei n.º 14/21', category: 'Instituições Financeiras', note: '444 disposições indexadas' },
    { title: 'Lei n.º 22/15', category: 'Valores Mobiliários', note: 'Código dos Valores Mobiliários' },
    { title: 'Lei n.º 8/22', category: 'Direito Fiscal', note: 'Código dos Benefícios Fiscais' },
    { title: 'Lei n.º 10/21', category: 'Investimento Privado', note: 'Diploma modificativo e republicação' },
    { title: 'Decreto Presidencial n.º 237/26', category: 'Energia', note: 'Estratégia dos Biocombustíveis' },
  ]

  const faqs = [
    {
      question: 'O que é o decreto.ao?',
      answer: 'O decreto.ao é uma plataforma web de pesquisa jurídica dedicada ao ordenamento jurídico angolano. Permite pesquisar disposições incluídas no corpus documental disponível e consultar as respectivas referências e fontes.',
    },
    {
      question: 'A plataforma já tem planos pagos?',
      answer: 'Não. Nesta fase de validação não há subscrições pagas nem pagamentos activados. Não efectue pagamentos em nome do decreto.ao. Qualquer plano comercial será anunciado apenas quando estiver efectivamente disponível.',
    },
    {
      question: 'Posso consultar sem internet?',
      answer: 'Não. A versão actual é uma aplicação web e precisa de ligação à internet para pesquisar e consultar o corpus. A consulta offline e a aplicação móvel ainda não estão disponíveis.',
    },
    {
      question: 'Como são actualizadas as fontes?',
      answer: 'As fontes públicas oficiais são identificadas e os documentos são incorporados após verificação da origem e da transcrição. A cobertura ainda é parcial e a vigência de cada diploma pode exigir uma verificação jurídica adicional. Não apresentamos o corpus como a totalidade da legislação angolana.',
    },
    {
      question: 'A resposta substitui aconselhamento jurídico?',
      answer: 'Não. O decreto.ao é uma ferramenta de pesquisa documental. Confirme sempre o diploma, a versão, as alterações e a vigência nas fontes oficiais e faça a análise jurídica adequada ao caso concreto.',
    },
    {
      question: 'Como são tratados os meus dados?',
      answer: 'A plataforma usa uma sessão anónima e guarda o identificador dessa sessão e a contagem horária de consultas para aplicar limites de utilização. Quando existem resultados e a síntese por IA está activa, a pergunta, o histórico recente e os excertos jurídicos recuperados são enviados à API da Anthropic para gerar a resposta. Não introduza nomes, números de Bilhete de Identidade, números de processo ou informação pessoal/confidencial. A política de privacidade completa está em preparação.',
    },
    {
      question: 'Que documentos estão disponíveis?',
      answer: 'O corpus inclui, entre outros, legislação laboral, branqueamento de capitais, instituições financeiras, valores mobiliários, benefícios fiscais e investimento privado. O catálogo indica as fontes e os temas que ainda não estão cobertos.',
    },
  ]

  const stats = [
    { value: '16', label: 'Fontes institucionais registadas' },
    { value: '11', label: 'Documentos no corpus' },
    { value: '14', label: 'Diplomas e actos indexados' },
    { value: '1.580', label: 'Disposições pesquisáveis' },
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
              <a href="#precos" className="text-sm font-medium transition-colors hover:opacity-80" style={getNavStyle('precos')}>Acesso</a>
              <a href="#faq" className="text-sm font-medium transition-colors hover:opacity-80" style={getNavStyle('faq')}>FAQ</a>
            </div>

            <div className="hidden md:flex items-center gap-3">
              <a href="/" className="px-5 py-2.5 text-white text-sm font-semibold rounded-lg transition-all shadow-sm hover:shadow-md" style={{ backgroundColor: COLORS.bordeaux }}>
                Abrir pesquisa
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
                <a href="#precos" aria-current={activePage === 'precos' ? 'page' : undefined} className="block py-2 font-medium" style={{ color: activePage === 'precos' ? COLORS.bordeaux : COLORS.brownLight, fontWeight: activePage === 'precos' ? 700 : 500 }} onClick={() => setMobileMenuOpen(false)}>Acesso</a>
                <a href="#faq" aria-current={activePage === 'faq' ? 'page' : undefined} className="block py-2 font-medium" style={{ color: activePage === 'faq' ? COLORS.bordeaux : COLORS.brownLight, fontWeight: activePage === 'faq' ? 700 : 500 }} onClick={() => setMobileMenuOpen(false)}>FAQ</a>
                <a href="/" className="block py-3 text-center text-white font-semibold rounded-lg" style={{ backgroundColor: COLORS.bordeaux }} onClick={() => setMobileMenuOpen(false)}>Abrir pesquisa</a>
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
              Pesquisa jurídica com fontes identificadas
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
                Legislação organizada para consulta,
                <span className="block" style={{ background: `linear-gradient(135deg, ${COLORS.gold} 0%, ${COLORS.goldLight} 50%, ${COLORS.goldDark} 100%)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>com fontes identificadas</span>
              </h2>
              <p className="text-lg mb-6 leading-relaxed" style={{ color: COLORS.brownLight }}>
                Consulte uma selecção de diplomas já incorporados no corpus jurídico actualmente disponível. A cobertura é parcial e está em expansão; cada documento deve ser confirmado na sua fonte oficial.
              </p>
              <ul className="space-y-3 mb-8">
                {['Leis e decretos incorporados no corpus', 'Artigos e disposições pesquisáveis', 'Fontes institucionais identificadas', 'Referências documentais para consulta'].map((item, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${COLORS.gold}15`, border: `1px solid ${COLORS.gold}30` }}>
                      <Check className="w-4 h-4" style={{ color: COLORS.goldDark }} />
                    </div>
                    <span style={{ color: COLORS.brownLight }}>{item}</span>
                  </li>
                ))}
              </ul>
              <a href="#precos" className="inline-flex items-center gap-2 font-semibold transition-colors" style={{ color: COLORS.bordeaux }}>
                Consultar acervo disponível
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
                  <p className="text-xs mt-1" style={{ color: COLORS.creamText }}>{book.note}</p>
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
              <span className="text-sm font-medium" style={{ color: COLORS.bordeaux }}>Acesso</span>
            </div>
            <h2 className="text-3xl lg:text-4xl font-bold mb-4" style={{ color: COLORS.bordeaux }}>
              Acesso à plataforma
            </h2>
            <p className="text-lg" style={{ color: COLORS.brownLight }}>
              A plataforma está disponível para consulta e validação. Os planos comerciais serão anunciados quando a cobertura, os serviços e os pagamentos estiverem formalmente prontos.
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
                    Sem pagamentos
                  </div>
                  <div className="flex items-baseline justify-center gap-1">
                    <span className="text-3xl lg:text-4xl font-bold" style={{ color: COLORS.bordeaux }}>Acesso de avaliação</span>
                  </div>
                  <p className="mt-2" style={{ color: COLORS.brownLight }}>Sem subscrição ou pagamento activo nesta fase</p>
                </div>

                <div className="space-y-4 mb-8">
                  {[
                    'Pesquisa textual nos documentos disponíveis',
                    'Referências e ligações às fontes documentais',
                    'Consulta online através do navegador',
                    'Corpus jurídico em expansão',
                    'Indicação de limites de cobertura e validação',
                    'Sem pagamentos activados nesta fase',
                  ].map((feature, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${COLORS.gold}15`, border: `1px solid ${COLORS.gold}30` }}>
                        <Check className="w-3 h-3" style={{ color: COLORS.goldDark }} />
                      </div>
                      <span style={{ color: COLORS.brownLight }}>{feature}</span>
                    </div>
                  ))}
                </div>

                <a href="/" className="block w-full text-center px-8 py-4 text-white font-bold rounded-lg transition-all shadow-md hover:shadow-lg" style={{ backgroundColor: COLORS.bordeaux }}>
                  Abrir pesquisa jurídica
                </a>

                <p className="text-center text-sm mt-4" style={{ color: COLORS.brownLight }}>
                  Não são cobrados valores nesta fase de avaliação.
                </p>
              </div>
            </motion.div>

            {/* Value comparison */}
            <div className="mt-8 rounded-xl p-6 text-center" style={{ backgroundColor: COLORS.cream, border: `1px solid ${COLORS.creamDark}` }}>
              <p className="font-semibold" style={{ color: COLORS.bordeaux }}>Transparência sobre o estado do produto</p>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: COLORS.brownLight }}>A pesquisa textual está activa. A pesquisa semântica, a cobertura integral da legislação e os serviços móveis ainda não estão disponíveis. O estado de cada diploma deve ser confirmado antes de uso profissional.</p>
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
              Aceda ao decreto.ao
            </h2>
            <p className="text-lg mb-10 max-w-2xl mx-auto" style={{ color: COLORS.creamDarker }}>
              A plataforma funciona no navegador do telemóvel ou computador. A aplicação móvel para iOS e Android ainda não foi publicada.
            </p>

            <div className="mb-12">
              <a href="/" className="inline-flex items-center justify-center gap-3 rounded-xl px-8 py-4 font-semibold shadow-lg" style={{ backgroundColor: COLORS.white, color: COLORS.bordeaux }}>
                <Search className="h-5 w-5" />
                Abrir pesquisa jurídica
              </a>
            </div>

            <div className="flex items-center justify-center gap-2 text-sm" style={{ color: COLORS.creamText }}>
              <Shield className="w-4 h-4" />
              <span>Consulta documental online · confirme sempre a fonte oficial</span>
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
            Consulte o corpus jurídico actualmente disponível e acompanhe a expansão da plataforma.
          </p>
          <a href="/" className="inline-flex items-center gap-2 px-8 py-4 font-bold rounded-lg transition-all transform hover:scale-105 shadow-lg" style={{ backgroundColor: COLORS.gold, color: COLORS.bordeaux, boxShadow: `0 10px 25px ${COLORS.gold}30` }}>
            <Search className="w-5 h-5" />
            Abrir decreto.ao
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
                <img src="/decreto-logo.svg" alt="DECRETO — Direito Angolano" className="h-12 w-[82px] object-contain" />
                <div>
                  <span className="text-xl font-bold">Decreto</span>
                  <span className="block text-[10px] font-medium -mt-0.5 tracking-wider uppercase" style={{ color: COLORS.gold }}>República de Angola</span>
                </div>
              </div>
              <p className="text-sm leading-relaxed mb-4" style={{ color: COLORS.creamText }}>
                Plataforma de pesquisa documental do ordenamento jurídico angolano. O corpus é parcial, tem fontes identificadas e continua em expansão.
              </p>
              <div className="flex items-center gap-3">
                <p className="text-xs leading-relaxed" style={{ color: COLORS.creamText }}>Os canais oficiais de comunicação serão anunciados nesta página.</p>
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-4" style={{ color: COLORS.gold }}>Produto</h4>
              <ul className="space-y-2">
                <li><a href="#funcionalidades" className="text-sm transition-colors" style={{ color: COLORS.creamText }}>Funcionalidades</a></li>
                <li><a href="#precos" className="text-sm transition-colors" style={{ color: COLORS.creamText }}>Acesso</a></li>
                <li><a href="#biblioteca" className="text-sm transition-colors" style={{ color: COLORS.creamText }}>Biblioteca</a></li>
                <li><a href="#download" className="text-sm transition-colors" style={{ color: COLORS.creamText }}>Aceder</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4" style={{ color: COLORS.gold }}>Suporte</h4>
              <ul className="space-y-2">
                <li><a href="#faq" className="text-sm transition-colors" style={{ color: COLORS.creamText }}>FAQ</a></li>
                <li><span className="text-sm" style={{ color: COLORS.creamText }}>Centro de ajuda — em preparação</span></li>
                <li><a href="/termos.html" className="text-sm transition-colors" style={{ color: COLORS.creamText }}>Termos de utilização</a></li>
                <li><a href="/privacidade.html" className="text-sm transition-colors" style={{ color: COLORS.creamText }}>Política de privacidade</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4" style={{ color: COLORS.gold }}>Contacto</h4>
              <ul className="space-y-3">
                <li className="flex items-center gap-2 text-sm" style={{ color: COLORS.creamText }}>
                  <MapPin className="w-4 h-4" style={{ color: COLORS.gold }} />
                  Luanda, Angola
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4" style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            <p className="text-sm" style={{ color: COLORS.creamText }}>
              © 2026 decreto.ao. Todos os direitos reservados.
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
