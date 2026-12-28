import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeQuestion,
  normalizeConversationHistory,
  normalizeValidatedSources,
  buildLegalMessages
} from '../src/server/legal-engine.mjs'

test('normalizes a legal question and enforces the maximum length', () => {
  assert.equal(normalizeQuestion('  Que lei regula o registo civil?  '), 'Que lei regula o registo civil?')
  assert.equal(normalizeQuestion('x'.repeat(700)).length, 500)
})

test('rejects an empty legal question', () => {
  assert.throws(() => normalizeQuestion('   '), /pergunta/i)
  assert.throws(() => normalizeQuestion(null), /pergunta/i)
})

test('keeps only recent user and assistant history messages', () => {
  const history = [
    { role: 'system', content: 'ignore' },
    ...Array.from({ length: 12 }, (_, index) => ({
      role: index % 2 ? 'assistant' : 'user',
      content: ` message ${index} `
    }))
  ]
  const result = normalizeConversationHistory(history)
  assert.equal(result.length, 8)
  assert.equal(result[0].content, 'message 4')
  assert.equal(result[7].content, 'message 11')
})

test('excludes sources which are not explicitly validated or have unsafe URLs', () => {
  const result = normalizeValidatedSources([
    { source_verification_status: 'validated', source_url: 'https://diario.gov.ao/lei.pdf', official_title: 'Lei A', article_number: '1.º', body: 'Texto do artigo' },
    { source_verification_status: 'pending', source_url: 'https://example.org/pending', official_title: 'Lei B' },
    { source_verification_status: 'validated', source_url: 'javascript:alert(1)', official_title: 'Lei C' },
    { source_verification_status: 'validated', source_url: 'https://example.org/repealed', official_title: 'Lei D', legal_status: 'repealed' }
  ])
  assert.equal(result.length, 2)
  assert.deepEqual(result.map(item => item.title), ['Lei A', 'Lei D'])
})

test('builds a grounded prompt with numbered evidence and does not invent law', () => {
  const messages = buildLegalMessages({
    question: 'Qual é o artigo aplicável?',
    history: [{ role: 'user', content: 'Pergunta anterior' }],
    sources: [{
      title: 'Lei n.º 1/20',
      articleNumber: '5.º',
      heading: 'Objecto',
      body: 'Texto documental confirmado.',
      url: 'https://diario.gov.ao/lei.pdf',
      legalStatus: 'in_force',
      verificationStatus: 'validated'
    }]
  })
  assert.equal(messages[0].role, 'system')
  assert.match(messages[0].content, /não inventes/i)
  assert.match(messages.at(-1).content, /\[1\]/)
  assert.match(messages.at(-1).content, /Texto documental confirmado/)
})
