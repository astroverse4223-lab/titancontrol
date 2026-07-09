import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek
} from 'date-fns'
import { FiCalendar, FiChevronLeft, FiChevronRight, FiPlus } from 'react-icons/fi'
import { PageHeader } from '@/components/ui/PageHeader'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Loader'
import { EventModal } from './EventModal'
import { cn } from '@/lib/utils'
import type { CalendarEventDTO } from '@shared/types/models'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function CalendarPage() {
  const [cursor, setCursor] = useState(new Date())
  const [events, setEvents] = useState<CalendarEventDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<CalendarEventDTO | null>(null)
  const [pickedDate, setPickedDate] = useState<Date | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setEvents(await window.titan.calendar.list())
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor))
    const end = endOfWeek(endOfMonth(cursor))
    return eachDayOfInterval({ start, end })
  }, [cursor])

  const eventsForDay = (day: Date) => events.filter((e) => isSameDay(parseISO(e.start), day))

  const openNew = (day: Date) => {
    setEditing(null)
    setPickedDate(day)
    setModalOpen(true)
  }
  const openEdit = (e: CalendarEventDTO, ev: React.MouseEvent) => {
    ev.stopPropagation()
    setEditing(e)
    setPickedDate(null)
    setModalOpen(true)
  }

  return (
    <div>
      <PageHeader
        title="Calendar"
        subtitle="Schedule events and reminders"
        icon={<FiCalendar />}
        actions={
          <Button onClick={() => openNew(new Date())}>
            <FiPlus /> New event
          </Button>
        }
      />

      <GlassPanel className="p-5">
        {/* Toolbar */}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-content-primary">{format(cursor, 'MMMM yyyy')}</h2>
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="sm" onClick={() => setCursor(new Date())}>
              Today
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setCursor((c) => addMonths(c, -1))} aria-label="Previous month">
              <FiChevronLeft />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setCursor((c) => addMonths(c, 1))} aria-label="Next month">
              <FiChevronRight />
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex h-96 items-center justify-center">
            <Spinner className="h-7 w-7" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-7 border-b border-surface-border/40 pb-2 text-center text-xs font-medium uppercase tracking-wide text-content-muted">
              {WEEKDAYS.map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-px overflow-hidden rounded-b-xl bg-surface-border/20">
              {days.map((day) => {
                const dayEvents = eventsForDay(day)
                const inMonth = isSameMonth(day, cursor)
                return (
                  <button
                    key={day.toISOString()}
                    onClick={() => openNew(day)}
                    className={cn(
                      'flex min-h-[104px] flex-col gap-1 bg-surface-base/40 p-2 text-left transition-colors hover:bg-surface-overlay/40',
                      !inMonth && 'opacity-40'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-6 w-6 items-center justify-center self-end rounded-full text-xs',
                        isToday(day) ? 'bg-titan-gradient font-semibold text-white' : 'text-content-secondary'
                      )}
                    >
                      {format(day, 'd')}
                    </span>
                    <div className="flex flex-col gap-1">
                      {dayEvents.slice(0, 3).map((e) => (
                        <span
                          key={e.id}
                          onClick={(ev) => openEdit(e, ev)}
                          role="button"
                          className="truncate rounded px-1.5 py-0.5 text-[11px] font-medium text-white"
                          style={{ background: e.color }}
                        >
                          {e.allDay ? '' : format(parseISO(e.start), 'HH:mm ')}
                          {e.title}
                        </span>
                      ))}
                      {dayEvents.length > 3 && (
                        <span className="px-1 text-[10px] text-content-muted">+{dayEvents.length - 3} more</span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </>
        )}
      </GlassPanel>

      <EventModal open={modalOpen} onClose={() => setModalOpen(false)} editing={editing} defaultDate={pickedDate} onSaved={load} />
    </div>
  )
}
