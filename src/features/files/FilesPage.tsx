import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  FiArchive,
  FiCode,
  FiExternalLink,
  FiFile,
  FiFileText,
  FiFolder,
  FiHardDrive,
  FiImage,
  FiMusic,
  FiSearch,
  FiStar,
  FiTrash2,
  FiUpload,
  FiVideo
} from 'react-icons/fi'
import { PageHeader } from '@/components/ui/PageHeader'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { EmptyState } from '@/components/ui/EmptyState'
import { Spinner } from '@/components/ui/Loader'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useDebounced } from '@/lib/useDebounced'
import { formatBytes, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { toast } from '@/stores/toast-store'
import type { FileEntryDTO } from '@shared/types/models'
import type { FileVaultInfo } from '@shared/types/api'

const CATEGORIES = ['All', 'Images', 'Documents', 'Videos', 'Audio', 'Archives', 'Code', 'Other']

const CATEGORY_ICON: Record<string, JSX.Element> = {
  Images: <FiImage />,
  Documents: <FiFileText />,
  Videos: <FiVideo />,
  Audio: <FiMusic />,
  Archives: <FiArchive />,
  Code: <FiCode />,
  Other: <FiFile />
}

const CATEGORY_CLASS: Record<string, string> = {
  Images: 'bg-titan-violet/15 text-titan-violet',
  Documents: 'bg-titan-cyan/15 text-titan-cyan',
  Videos: 'bg-titan-rose/15 text-titan-rose',
  Audio: 'bg-titan-amber/15 text-titan-amber',
  Archives: 'bg-titan-blue/15 text-titan-blue',
  Code: 'bg-titan-emerald/15 text-titan-emerald',
  Other: 'bg-surface-overlay text-content-muted'
}

export default function FilesPage() {
  const [files, setFiles] = useState<FileEntryDTO[]>([])
  const [vault, setVault] = useState<FileVaultInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [importing, setImporting] = useState(false)
  const [category, setCategory] = useState('All')
  const [starredOnly, setStarredOnly] = useState(false)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounced(search, 300)
  const [deleting, setDeleting] = useState<FileEntryDTO | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [list, info] = await Promise.all([
        window.titan.files.list({
          category: category === 'All' ? undefined : category,
          search: debouncedSearch || undefined,
          starred: starredOnly || undefined
        }),
        window.titan.files.vault()
      ])
      setFiles(list)
      setVault(info)
    } finally {
      setLoading(false)
    }
  }, [category, debouncedSearch, starredOnly])

  useEffect(() => {
    void load()
  }, [load])

  const importFiles = async () => {
    setImporting(true)
    try {
      const res = await window.titan.files.import()
      if (res.imported > 0) toast.success(`Imported ${res.imported} file(s)`)
      void load()
    } catch (err) {
      toast.error('Import failed', err instanceof Error ? err.message : undefined)
    } finally {
      setImporting(false)
    }
  }

  const changeVault = async () => {
    try {
      const info = await window.titan.files.setVault()
      if (info) {
        setVault(info)
        toast.success('Vault folder updated', info.path)
      }
    } catch (err) {
      toast.error('Could not set vault', err instanceof Error ? err.message : undefined)
    }
  }

  const toggleStar = async (f: FileEntryDTO) => {
    setFiles((prev) => prev.map((x) => (x.id === f.id ? { ...x, starred: !x.starred } : x)))
    await window.titan.files.toggleStar(f.id).catch(() => undefined)
  }

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await window.titan.files.remove(deleting.id, false)
      setFiles((prev) => prev.filter((x) => x.id !== deleting.id))
      toast.success('Removed from library', 'The file remains in your vault folder.')
      void load()
    } catch (err) {
      toast.error('Remove failed', err instanceof Error ? err.message : undefined)
    }
  }

  return (
    <div>
      <PageHeader
        title="File Manager"
        subtitle="Keep your files private in a local vault"
        icon={<FiHardDrive />}
        actions={
          <Button onClick={importFiles} loading={importing}>
            <FiUpload /> Import files
          </Button>
        }
      />

      {/* Vault bar */}
      {vault && (
        <GlassPanel className="mb-5 flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-titan-cyan/15 text-titan-cyan">
              <FiFolder />
            </span>
            <div className="min-w-0">
              <p className="truncate font-mono text-xs text-content-secondary">{vault.path}</p>
              <p className="text-xs text-content-muted">
                {vault.count} file{vault.count === 1 ? '' : 's'} · {formatBytes(vault.totalSize)}
              </p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={changeVault}>
            <FiFolder /> Change vault
          </Button>
        </GlassPanel>
      )}

      <GlassPanel className="mb-5 flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-content-muted" />
          <Input placeholder="Search files…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={cn(
                'rounded-lg border px-3 py-1.5 text-xs font-medium transition-all',
                category === c ? 'border-titan-cyan/70 bg-titan-cyan/10 text-content-primary' : 'border-surface-border/60 text-content-secondary hover:text-content-primary'
              )}
            >
              {c}
            </button>
          ))}
        </div>
        <button
          onClick={() => setStarredOnly((s) => !s)}
          className={cn(
            'flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all',
            starredOnly ? 'border-titan-amber/70 bg-titan-amber/10 text-titan-amber' : 'border-surface-border/60 text-content-secondary hover:text-content-primary'
          )}
        >
          <FiStar fill={starredOnly ? 'currentColor' : 'none'} /> Starred
        </button>
      </GlassPanel>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner className="h-7 w-7" />
        </div>
      ) : files.length === 0 ? (
        <GlassPanel>
          <EmptyState
            icon={<FiHardDrive />}
            title="No files yet"
            message="Import files to copy them into your private vault folder."
            action={
              <Button variant="secondary" onClick={importFiles}>
                <FiUpload /> Import files
              </Button>
            }
          />
        </GlassPanel>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {files.map((f, i) => (
              <motion.div
                key={f.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ delay: Math.min(i * 0.03, 0.25) }}
              >
                <GlassPanel className="group flex h-full flex-col p-4">
                  <div className="flex items-start justify-between">
                    <span className={cn('flex h-11 w-11 items-center justify-center rounded-xl text-xl', CATEGORY_CLASS[f.category] ?? CATEGORY_CLASS.Other)}>
                      {CATEGORY_ICON[f.category] ?? CATEGORY_ICON.Other}
                    </span>
                    <button
                      onClick={() => void toggleStar(f)}
                      className={cn('transition-colors', f.starred ? 'text-titan-amber' : 'text-content-muted hover:text-titan-amber')}
                      aria-label="Star"
                    >
                      <FiStar fill={f.starred ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <p className="mt-3 truncate text-sm font-medium text-content-primary" title={f.name}>
                    {f.name}
                  </p>
                  <p className="text-xs text-content-muted">
                    {f.category} · {formatBytes(f.size)}
                  </p>
                  <p className="mt-0.5 text-xs text-content-muted">{formatDate(f.createdAt)}</p>

                  <div className="mt-3 flex items-center gap-1 border-t border-surface-border/40 pt-3 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button variant="ghost" size="sm" onClick={() => void window.titan.files.open(f.id)}>
                      Open
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => void window.titan.files.reveal(f.id)} aria-label="Reveal in folder">
                      <FiExternalLink size={14} />
                    </Button>
                    <Button variant="ghost" size="icon" className="ml-auto h-8 w-8 hover:text-titan-rose" onClick={() => setDeleting(f)} aria-label="Remove">
                      <FiTrash2 size={14} />
                    </Button>
                  </div>
                </GlassPanel>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Remove file"
        message={`Remove "${deleting?.name}" from your library? The file itself stays in your vault folder on disk.`}
        confirmLabel="Remove"
        danger
      />
    </div>
  )
}
