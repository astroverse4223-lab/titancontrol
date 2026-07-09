import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  FiSettings,
  FiSliders,
  FiShield,
  FiDatabase,
  FiInfo,
  FiSun,
  FiMoon,
  FiDownloadCloud,
  FiFileText
} from 'react-icons/fi'
import { PageHeader } from '@/components/ui/PageHeader'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Button } from '@/components/ui/Button'
import { Field, Input, Label, Select } from '@/components/ui/Field'
import { useThemeStore } from '@/stores/theme-store'
import { toast } from '@/stores/toast-store'
import { cn } from '@/lib/utils'
import type { AppInfo } from '@shared/types/api'

export default function SettingsPage() {
  const theme = useThemeStore((s) => s.theme)
  const setTheme = useThemeStore((s) => s.setTheme)

  const [settings, setSettings] = useState<Record<string, string>>({})
  const [info, setInfo] = useState<AppInfo | null>(null)
  const [saving, setSaving] = useState(false)
  const [busyAction, setBusyAction] = useState<string | null>(null)

  useEffect(() => {
    void window.titan.settings.all().then(setSettings)
    void window.titan.app.getInfo().then(setInfo)
  }, [])

  const set = (key: string, value: string) => setSettings((s) => ({ ...s, [key]: value }))

  const saveGeneral = async () => {
    setSaving(true)
    try {
      await window.titan.settings.set('app.name', settings['app.name'] ?? 'Titan Control Center')
      await window.titan.settings.set('app.language', settings['app.language'] ?? 'en')
      await window.titan.settings.set('security.sessionMinutes', settings['security.sessionMinutes'] ?? '720')
      toast.success('Settings saved')
    } catch (err) {
      toast.error('Save failed', err instanceof Error ? err.message : undefined)
    } finally {
      setSaving(false)
    }
  }

  const runDbAction = async (action: 'backup' | 'export' | 'report') => {
    setBusyAction(action)
    try {
      const res = await window.titan.dashboard.runQuickAction(action)
      toast.success(res.message, res.path)
    } catch (err) {
      toast.error('Action failed', err instanceof Error ? err.message : undefined)
    } finally {
      setBusyAction(null)
    }
  }

  return (
    <div>
      <PageHeader title="Settings" subtitle="Configure your control center" icon={<FiSettings />} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* General */}
        <Section icon={<FiSliders />} title="General" index={0}>
          <Field label="Application name">
            <Input
              value={settings['app.name'] ?? ''}
              onChange={(e) => set('app.name', e.target.value)}
              placeholder="Titan Control Center"
            />
          </Field>
          <Field label="Language">
            <Select value={settings['app.language'] ?? 'en'} onChange={(e) => set('app.language', e.target.value)}>
              <option value="en">English</option>
              <option value="es">Español</option>
              <option value="fr">Français</option>
              <option value="de">Deutsch</option>
              <option value="ja">日本語</option>
            </Select>
          </Field>
          <Button onClick={saveGeneral} loading={saving} className="mt-1 w-fit">
            Save changes
          </Button>
        </Section>

        {/* Appearance */}
        <Section icon={<FiSun />} title="Appearance" index={1}>
          <Label>Theme</Label>
          <div className="grid grid-cols-2 gap-3">
            <ThemeOption active={theme === 'dark'} onClick={() => setTheme('dark')} icon={<FiMoon />} label="Dark" />
            <ThemeOption active={theme === 'light'} onClick={() => setTheme('light')} icon={<FiSun />} label="Light" />
          </div>
          <p className="mt-2 text-xs text-content-muted">
            Theme preference is saved locally and applied instantly across the app.
          </p>
        </Section>

        {/* Security */}
        <Section icon={<FiShield />} title="Security" index={2}>
          <Field label="Session length (minutes)" hint="How long a signed-in session stays valid.">
            <Input
              type="number"
              min={5}
              value={settings['security.sessionMinutes'] ?? '720'}
              onChange={(e) => set('security.sessionMinutes', e.target.value)}
            />
          </Field>
          <div className="rounded-xl border border-surface-border/60 bg-surface-overlay/40 px-4 py-3 text-sm text-content-secondary">
            <p className="font-medium text-content-primary">Password hashing</p>
            <p className="mt-0.5 text-xs text-content-muted">
              Passwords are stored as bcrypt hashes. IPC payloads are validated and the database uses
              parameterized queries.
            </p>
          </div>
          <Button onClick={saveGeneral} loading={saving} variant="secondary" className="w-fit">
            Save security
          </Button>
        </Section>

        {/* Database */}
        <Section icon={<FiDatabase />} title="Database" index={3}>
          <p className="text-sm text-content-muted">Maintain your local SQLite database.</p>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="secondary" loading={busyAction === 'backup'} onClick={() => runDbAction('backup')}>
              <FiDatabase /> Backup
            </Button>
            <Button variant="secondary" loading={busyAction === 'export'} onClick={() => runDbAction('export')}>
              <FiDownloadCloud /> Export data
            </Button>
            <Button variant="secondary" loading={busyAction === 'report'} onClick={() => runDbAction('report')}>
              <FiFileText /> Report
            </Button>
          </div>
        </Section>

        {/* About */}
        <Section icon={<FiInfo />} title="About" index={4} className="lg:col-span-2">
          {info && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <Stat label="Version" value={info.version} />
              <Stat label="Electron" value={info.electron} />
              <Stat label="Chromium" value={info.chrome} />
              <Stat label="Node" value={info.node} />
              <Stat label="Platform" value={info.platform} />
            </div>
          )}
        </Section>
      </div>
    </div>
  )
}

function Section({
  icon,
  title,
  children,
  index,
  className
}: {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
  index: number
  className?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className={className}
    >
      <GlassPanel className="h-full p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-overlay text-titan-cyan">
            {icon}
          </span>
          <h3 className="font-display text-base font-semibold text-content-primary">{title}</h3>
        </div>
        <div className="flex flex-col gap-3">{children}</div>
      </GlassPanel>
    </motion.div>
  )
}

function ThemeOption({
  active,
  onClick,
  icon,
  label
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-all',
        active
          ? 'border-titan-cyan/70 bg-titan-cyan/10 text-content-primary shadow-glow'
          : 'border-surface-border/60 text-content-secondary hover:border-surface-border'
      )}
    >
      <span className="text-lg">{icon}</span>
      {label}
      {active && <span className="ml-auto h-2 w-2 rounded-full bg-titan-cyan" />}
    </button>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-surface-border/60 bg-surface-overlay/40 px-4 py-3">
      <p className="text-xs text-content-muted">{label}</p>
      <p className="mt-0.5 truncate font-mono text-sm text-content-primary">{value}</p>
    </div>
  )
}
