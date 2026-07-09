import { AnimatePresence, motion } from 'framer-motion'
import { FiAlertTriangle, FiCheckCircle, FiInfo, FiX, FiXCircle } from 'react-icons/fi'
import { useToastStore, type ToastLevel } from '@/stores/toast-store'

const ICONS: Record<ToastLevel, React.ReactNode> = {
  success: <FiCheckCircle className="text-titan-emerald" />,
  error: <FiXCircle className="text-titan-rose" />,
  warning: <FiAlertTriangle className="text-titan-amber" />,
  info: <FiInfo className="text-titan-cyan" />
}

const ACCENT: Record<ToastLevel, string> = {
  success: 'before:bg-titan-emerald',
  error: 'before:bg-titan-rose',
  warning: 'before:bg-titan-amber',
  info: 'before:bg-titan-cyan'
}

export function ToastHost() {
  const toasts = useToastStore((s) => s.toasts)
  const dismiss = useToastStore((s) => s.dismiss)

  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-[100] flex w-80 flex-col gap-3">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, x: 60, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 60, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className={`glass-strong pointer-events-auto relative overflow-hidden rounded-xl px-4 py-3.5 pl-5 shadow-panel before:absolute before:left-0 before:top-0 before:h-full before:w-1 ${ACCENT[t.level]}`}
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 text-lg">{ICONS[t.level]}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-content-primary">{t.title}</p>
                {t.message && <p className="mt-0.5 text-xs text-content-muted">{t.message}</p>}
              </div>
              <button
                onClick={() => dismiss(t.id)}
                className="text-content-muted hover:text-content-primary"
                aria-label="Dismiss"
              >
                <FiX />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
