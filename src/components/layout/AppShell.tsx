import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { TitleBar } from './TitleBar'
import { FullPageLoader } from '@/components/ui/Loader'

/** The authenticated application frame: title bar, sidebar, top bar, and the
 *  animated routed content area. */
export function AppShell() {
  const location = useLocation()

  return (
    <div className="titan-backdrop flex h-screen flex-col overflow-hidden">
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <div className="flex flex-1 flex-col overflow-hidden">
          <Topbar />
          <main className="relative flex-1 overflow-y-auto">
            <div className="pointer-events-none absolute inset-0 bg-grid-faint bg-grid opacity-[0.15]" />
            <Suspense fallback={<FullPageLoader />}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={location.pathname}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  className="relative mx-auto max-w-[1600px] px-6 py-7"
                >
                  <Outlet />
                </motion.div>
              </AnimatePresence>
            </Suspense>
          </main>
        </div>
      </div>
    </div>
  )
}
