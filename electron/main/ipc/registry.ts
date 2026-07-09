import { ipcMain } from 'electron'
import type { ZodType } from 'zod'

/**
 * Registers a validated IPC handler. Every payload crossing the boundary is
 * parsed against a zod schema before the handler runs — the single choke point
 * for input validation. Handler errors are sanitized into clean messages so the
 * renderer never sees stack traces.
 */
export function handle<TInput, TOutput>(
  channel: string,
  schema: ZodType<TInput>,
  fn: (input: TInput) => Promise<TOutput> | TOutput
): void {
  ipcMain.handle(channel, async (_event, rawInput) => {
    const parsed = schema.safeParse(rawInput)
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      throw new Error(
        `Invalid request to "${channel}": ${issue ? `${issue.path.join('.')} ${issue.message}` : 'validation failed'}`
      )
    }
    try {
      return await fn(parsed.data)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected error.'
      // eslint-disable-next-line no-console
      console.error(`[ipc:${channel}]`, err)
      throw new Error(message)
    }
  })
}
