import { prisma } from './db'
import { getSetting } from './settings-service'
import { currentUserId } from './auth-service'
import { toAiConversationDTO, toAiMessageDTO, toPromptTemplateDTO } from './mappers'
import { logActivity } from './activity-service'
import type { AiConversationDTO, PromptTemplateDTO } from '@shared/types/models'
import type { AiProviderId, AiProviderInfo, AiSendInput, AiSendResult } from '@shared/types/api'

const OLLAMA_URL = 'http://localhost:11434'

// Settings keys where API credentials are stored.
const KEY_ANTHROPIC = 'ai.anthropic.key'
const KEY_OPENAI = 'ai.openai.key'

const CLAUDE_MODELS = ['claude-sonnet-5', 'claude-opus-4-8', 'claude-haiku-4-5-20251001']
const OPENAI_MODELS = ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo']

interface ChatTurn {
  role: 'user' | 'assistant' | 'system'
  content: string
}

// ───────────────────────────── Providers ─────────────────────────────

async function ollamaModels(): Promise<string[] | null> {
  try {
    const res = await fetch(`${OLLAMA_URL}/api/tags`, {
      signal: AbortSignal.timeout(1500)
    })
    if (!res.ok) return null
    const data = (await res.json()) as { models?: { name: string }[] }
    return (data.models ?? []).map((m) => m.name)
  } catch {
    return null
  }
}

export async function providers(): Promise<AiProviderInfo[]> {
  const [ollama, anthropicKey, openaiKey] = await Promise.all([
    ollamaModels(),
    getSetting(KEY_ANTHROPIC),
    getSetting(KEY_OPENAI)
  ])

  return [
    {
      id: 'ollama',
      label: 'Ollama (local)',
      available: ollama !== null,
      models: ollama ?? [],
      detail:
        ollama === null
          ? 'Not detected on localhost:11434'
          : ollama.length
            ? `${ollama.length} model(s) available`
            : 'Running — no models pulled yet'
    },
    {
      id: 'claude',
      label: 'Claude API',
      available: !!anthropicKey,
      models: CLAUDE_MODELS,
      detail: anthropicKey ? 'API key configured' : 'Add an API key in Settings'
    },
    {
      id: 'openai',
      label: 'OpenAI / GPT',
      available: !!openaiKey,
      models: OPENAI_MODELS,
      detail: openaiKey ? 'API key configured' : 'Add an API key in Settings'
    }
  ]
}

// ───────────────────────────── Provider calls ─────────────────────────────

async function callOllama(model: string, messages: ChatTurn[]): Promise<string> {
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model, messages, stream: false }),
    signal: AbortSignal.timeout(120_000)
  })
  if (!res.ok) throw new Error(`Ollama error ${res.status}`)
  const data = (await res.json()) as { message?: { content?: string } }
  return data.message?.content?.trim() || '(empty response)'
}

async function callClaude(model: string, messages: ChatTurn[]): Promise<string> {
  const key = await getSetting(KEY_ANTHROPIC)
  if (!key) throw new Error('No Anthropic API key configured.')
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model,
      max_tokens: 1024,
      messages: messages.filter((m) => m.role !== 'system').map((m) => ({ role: m.role, content: m.content }))
    }),
    signal: AbortSignal.timeout(120_000)
  })
  if (!res.ok) throw new Error(`Anthropic error ${res.status}`)
  const data = (await res.json()) as { content?: { text?: string }[] }
  return data.content?.map((c) => c.text ?? '').join('').trim() || '(empty response)'
}

async function callOpenAI(model: string, messages: ChatTurn[]): Promise<string> {
  const key = await getSetting(KEY_OPENAI)
  if (!key) throw new Error('No OpenAI API key configured.')
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, messages }),
    signal: AbortSignal.timeout(120_000)
  })
  if (!res.ok) throw new Error(`OpenAI error ${res.status}`)
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] }
  return data.choices?.[0]?.message?.content?.trim() || '(empty response)'
}

async function complete(provider: AiProviderId, model: string, messages: ChatTurn[]): Promise<string> {
  if (provider === 'ollama') return callOllama(model, messages)
  if (provider === 'claude') return callClaude(model, messages)
  return callOpenAI(model, messages)
}

// ───────────────────────────── Conversations ─────────────────────────────

export async function conversations(): Promise<AiConversationDTO[]> {
  const rows = await prisma.aiConversation.findMany({ orderBy: { updatedAt: 'desc' } })
  return rows.map((c) => toAiConversationDTO(c))
}

export async function conversation(id: string): Promise<AiConversationDTO | null> {
  const c = await prisma.aiConversation.findUnique({
    where: { id },
    include: { messages: { orderBy: { createdAt: 'asc' } } }
  })
  return c ? toAiConversationDTO(c) : null
}

export async function createConversation(title?: string): Promise<AiConversationDTO> {
  const c = await prisma.aiConversation.create({
    data: { title: title?.trim() || 'New conversation', userId: currentUserId() }
  })
  return toAiConversationDTO({ ...c, messages: [] })
}

export async function removeConversation(id: string): Promise<{ id: string }> {
  await prisma.aiConversation.delete({ where: { id } })
  return { id }
}

export async function send(input: AiSendInput): Promise<AiSendResult> {
  // Ensure a conversation exists.
  let conversationId = input.conversationId
  if (!conversationId) {
    const created = await prisma.aiConversation.create({
      data: {
        title: input.content.slice(0, 48) || 'New conversation',
        provider: input.provider,
        model: input.model,
        userId: currentUserId()
      }
    })
    conversationId = created.id
  } else {
    await prisma.aiConversation.update({
      where: { id: conversationId },
      data: { provider: input.provider, model: input.model }
    })
  }

  // Persist the user turn.
  await prisma.aiMessage.create({
    data: { conversationId, role: 'user', content: input.content.trim() }
  })

  // Build the full history for context.
  const history = await prisma.aiMessage.findMany({
    where: { conversationId },
    orderBy: { createdAt: 'asc' }
  })
  const turns: ChatTurn[] = history.map((m) => ({ role: m.role as ChatTurn['role'], content: m.content }))

  // Call the provider — on failure, store a graceful assistant message so the
  // conversation flow keeps working even with no provider configured.
  let answer: string
  try {
    answer = await complete(input.provider, input.model, turns)
    await logActivity({ action: 'ai.message', entity: 'AiConversation', detail: input.provider })
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'unknown error'
    answer = `⚠️ Could not reach the ${input.provider} provider (${reason}). Check that the provider is running and its API key is set in Settings.`
  }

  const assistant = await prisma.aiMessage.create({
    data: { conversationId, role: 'assistant', content: answer }
  })
  const updated = await prisma.aiConversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
    include: { messages: { orderBy: { createdAt: 'asc' } } }
  })

  return { conversation: toAiConversationDTO(updated), message: toAiMessageDTO(assistant) }
}

export async function templates(): Promise<PromptTemplateDTO[]> {
  const rows = await prisma.promptTemplate.findMany({ orderBy: { title: 'asc' } })
  return rows.map(toPromptTemplateDTO)
}
