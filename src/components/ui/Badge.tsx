import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import type {
  DealStage,
  LeadStatus,
  Priority,
  ProjectStatus,
  Role,
  TaskStatus,
  UserStatus
} from '@shared/types/models'

type Tone = 'cyan' | 'violet' | 'magenta' | 'emerald' | 'amber' | 'rose' | 'blue' | 'slate'

const tones: Record<Tone, string> = {
  cyan: 'bg-titan-cyan/15 text-titan-cyan border-titan-cyan/30',
  violet: 'bg-titan-violet/15 text-titan-violet border-titan-violet/30',
  magenta: 'bg-titan-magenta/15 text-titan-magenta border-titan-magenta/30',
  emerald: 'bg-titan-emerald/15 text-titan-emerald border-titan-emerald/30',
  amber: 'bg-titan-amber/15 text-titan-amber border-titan-amber/30',
  rose: 'bg-titan-rose/15 text-titan-rose border-titan-rose/30',
  blue: 'bg-titan-blue/15 text-titan-blue border-titan-blue/30',
  slate: 'bg-surface-overlay text-content-secondary border-surface-border'
}

export function Badge({
  children,
  tone = 'slate',
  className,
  dot
}: {
  children: ReactNode
  tone?: Tone
  className?: string
  dot?: boolean
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        tones[tone],
        className
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

const ROLE_TONE: Record<Role, Tone> = {
  ADMIN: 'magenta',
  MODERATOR: 'violet',
  MANAGER: 'blue',
  USER: 'slate'
}

export function RoleBadge({ role }: { role: Role }) {
  return <Badge tone={ROLE_TONE[role]}>{role.charAt(0) + role.slice(1).toLowerCase()}</Badge>
}

const STATUS_TONE: Record<UserStatus, Tone> = {
  ACTIVE: 'emerald',
  INACTIVE: 'slate',
  SUSPENDED: 'rose'
}

export function StatusBadge({ status }: { status: UserStatus }) {
  return (
    <Badge tone={STATUS_TONE[status]} dot>
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </Badge>
  )
}

/** Turns SNAKE_CASE enum values into Title Case labels. */
function humanize(value: string): string {
  return value
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

const PRIORITY_TONE: Record<Priority, Tone> = {
  LOW: 'slate',
  MEDIUM: 'blue',
  HIGH: 'amber',
  CRITICAL: 'rose'
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge tone={PRIORITY_TONE[priority]}>{humanize(priority)}</Badge>
}

const PROJECT_STATUS_TONE: Record<ProjectStatus, Tone> = {
  PENDING: 'slate',
  IN_PROGRESS: 'cyan',
  REVIEW: 'violet',
  COMPLETED: 'emerald'
}

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <Badge tone={PROJECT_STATUS_TONE[status]} dot>
      {humanize(status)}
    </Badge>
  )
}

const TASK_STATUS_TONE: Record<TaskStatus, Tone> = {
  BACKLOG: 'slate',
  TODO: 'blue',
  IN_PROGRESS: 'cyan',
  REVIEW: 'violet',
  DONE: 'emerald'
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <Badge tone={TASK_STATUS_TONE[status]}>{humanize(status)}</Badge>
}

const LEAD_STATUS_TONE: Record<LeadStatus, Tone> = {
  NEW: 'blue',
  CONTACTED: 'cyan',
  QUALIFIED: 'violet',
  CUSTOMER: 'emerald',
  LOST: 'rose'
}

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  return (
    <Badge tone={LEAD_STATUS_TONE[status]} dot>
      {humanize(status)}
    </Badge>
  )
}

const DEAL_STAGE_TONE: Record<DealStage, Tone> = {
  PROSPECT: 'slate',
  PROPOSAL: 'blue',
  NEGOTIATION: 'amber',
  WON: 'emerald',
  LOST: 'rose'
}

export function DealStageBadge({ stage }: { stage: DealStage }) {
  return <Badge tone={DEAL_STAGE_TONE[stage]}>{humanize(stage)}</Badge>
}
