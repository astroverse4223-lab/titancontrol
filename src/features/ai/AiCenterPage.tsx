import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FiCpu, FiMessageSquare, FiPlus, FiSend, FiTrash2, FiZap } from 'react-icons/fi'
import { PageHeader } from '@/components/ui/PageHeader'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Button } from '@/components/ui/Button'
import { Select, Textarea } from '@/components/ui/Field'
import { Badge } from '@/components/ui/Badge'
import { Spinner } from '@/components/ui/Loader'
import { timeAgo } from '@/lib/format'
import { cn } from '@/lib/utils'
import { toast } from '@/stores/toast-store'
import type { AiConversationDTO, AiMessageDTO } from '@shared/types/models'
import type { AiProviderId, AiProviderInfo } from '@shared/types/api'

export default function AiCenterPage() {
  const [providers, setProviders] = useState<AiProviderInfo[]>([])
  const [provider, setProvider] = useState<AiProviderId>('ollama')
  const [model, setModel] = useState('')

  const [conversations, setConversations] = useState<AiConversationDTO[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<AiMessageDTO[]>([])

  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(true)
  const scrollRef = useRef<HTMLDivElement>(null)

  const activeProvider = providers.find((p) => p.id === provider)

  const refreshConversations = useCallback(async () => {
    setConversations(await window.titan.ai.conversations())
  }, [])

  useEffect(() => {
    void (async () => {
      setLoading(true)
      try {
        const [provs, convs] = await Promise.all([
          window.titan.ai.providers(),
          window.titan.ai.conversations()
        ])
        setProviders(provs)
        setConversations(convs)
        // Prefer an available provider with at least one model.
        const preferred = provs.find((p) => p.available && p.models.length) ?? provs[0]
        if (preferred) {
          setProvider(preferred.id)
          setModel(preferred.models[0] ?? '')
        }
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  // Keep the model valid when the provider changes.
  useEffect(() => {
    if (!activeProvider) return
    if (!activeProvider.models.includes(model)) setModel(activeProvider.models[0] ?? '')
  }, [provider]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, sending])

  const selectConversation = async (id: string) => {
    setActiveId(id)
    const conv = await window.titan.ai.conversation(id)
    setMessages(conv?.messages ?? [])
    if (conv) {
      setProvider(conv.provider as AiProviderId)
      setModel(conv.model)
    }
  }

  const newConversation = () => {
    setActiveId(null)
    setMessages([])
  }

  const removeConversation = async (id: string) => {
    try {
      await window.titan.ai.removeConversation(id)
      if (activeId === id) newConversation()
      void refreshConversations()
    } catch (err) {
      toast.error('Delete failed', err instanceof Error ? err.message : undefined)
    }
  }

  const send = async () => {
    const content = input.trim()
    if (!content || sending) return
    if (!model) {
      toast.error('No model selected', 'Configure a provider first.')
      return
    }
    setInput('')
    setSending(true)
    // Optimistic user bubble.
    const optimistic: AiMessageDTO = {
      id: `tmp-${Date.now()}`,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
      conversationId: activeId ?? 'pending'
    }
    setMessages((prev) => [...prev, optimistic])
    try {
      const res = await window.titan.ai.send({
        conversationId: activeId ?? undefined,
        provider,
        model,
        content
      })
      setActiveId(res.conversation.id)
      setMessages(res.conversation.messages ?? [])
      void refreshConversations()
    } catch (err) {
      toast.error('Message failed', err instanceof Error ? err.message : undefined)
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id))
      setInput(content)
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="AI Center"
        subtitle="Pluggable AI operations console"
        icon={<FiCpu />}
        actions={
          <Button variant="secondary" onClick={newConversation}>
            <FiPlus /> New chat
          </Button>
        }
      />

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner className="h-7 w-7" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_1fr]">
          {/* Conversation list */}
          <GlassPanel className="flex max-h-[calc(100vh-16rem)] flex-col overflow-hidden">
            <div className="border-b border-surface-border/50 px-4 py-3">
              <h3 className="text-sm font-semibold text-content-primary">Conversations</h3>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {conversations.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-content-muted">
                  No conversations yet. Start chatting to create one.
                </p>
              ) : (
                conversations.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => void selectConversation(c.id)}
                    className={cn(
                      'group mb-1 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left transition-colors',
                      activeId === c.id ? 'bg-titan-cyan/10 text-content-primary' : 'text-content-secondary hover:bg-surface-overlay/50'
                    )}
                  >
                    <FiMessageSquare className="shrink-0 text-content-muted" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">{c.title}</p>
                      <p className="text-[11px] text-content-muted">{timeAgo(c.updatedAt)}</p>
                    </div>
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => { e.stopPropagation(); void removeConversation(c.id) }}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); void removeConversation(c.id) } }}
                      className="shrink-0 text-content-muted opacity-0 transition-opacity hover:text-titan-rose group-hover:opacity-100"
                      aria-label="Delete conversation"
                    >
                      <FiTrash2 size={14} />
                    </span>
                  </button>
                ))
              )}
            </div>
          </GlassPanel>

          {/* Chat */}
          <GlassPanel className="flex max-h-[calc(100vh-16rem)] min-h-[480px] flex-col overflow-hidden">
            {/* Provider bar */}
            <div className="flex flex-wrap items-center gap-3 border-b border-surface-border/50 p-3">
              <Select
                value={provider}
                onChange={(e) => setProvider(e.target.value as AiProviderId)}
                className="w-44"
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                    {p.available ? '' : ' (not configured)'}
                  </option>
                ))}
              </Select>
              <Select value={model} onChange={(e) => setModel(e.target.value)} className="w-52" disabled={!activeProvider?.models.length}>
                {activeProvider?.models.length ? (
                  activeProvider.models.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))
                ) : (
                  <option value="">No models</option>
                )}
              </Select>
              <Badge tone={activeProvider?.available ? 'emerald' : 'slate'} dot>
                {activeProvider?.detail ?? 'Unknown'}
              </Badge>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-5">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-titan-gradient text-3xl text-white shadow-glow">
                    <FiZap />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-content-primary">Start a conversation</h3>
                  <p className="max-w-sm text-sm text-content-muted">
                    Chat with a local Ollama model or a hosted provider. Configure API keys in Settings to enable Claude and OpenAI.
                  </p>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {messages.map((m) => (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}
                    >
                      <div
                        className={cn(
                          'max-w-[78%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
                          m.role === 'user'
                            ? 'bg-titan-gradient text-white'
                            : 'border border-surface-border/60 bg-surface-overlay/50 text-content-primary'
                        )}
                      >
                        {m.content}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
              {sending && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-2 rounded-2xl border border-surface-border/60 bg-surface-overlay/50 px-4 py-3">
                    <Spinner className="h-4 w-4" />
                    <span className="text-xs text-content-muted">Thinking…</span>
                  </div>
                </div>
              )}
            </div>

            {/* Composer */}
            <div className="border-t border-surface-border/50 p-3">
              <div className="flex items-end gap-2">
                <Textarea
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      void send()
                    }
                  }}
                  placeholder="Send a message…  (Enter to send, Shift+Enter for newline)"
                  className="max-h-40 min-h-[44px] flex-1"
                />
                <Button onClick={send} loading={sending} disabled={!input.trim()} className="h-11">
                  <FiSend />
                </Button>
              </div>
            </div>
          </GlassPanel>
        </div>
      )}
    </div>
  )
}
