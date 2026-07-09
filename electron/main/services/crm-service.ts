import type { Prisma } from '@prisma/client'
import { prisma } from './db'
import { toCrmNoteDTO, toDealDTO, toLeadDTO } from './mappers'
import { currentUserId } from './auth-service'
import { logActivity } from './activity-service'
import type { CrmNoteDTO, DealDTO, LeadDTO, LeadStatus } from '@shared/types/models'
import type {
  CrmStatsSummary,
  DealCreateInput,
  DealUpdateInput,
  LeadCreateInput,
  LeadUpdateInput
} from '@shared/types/api'

// ───────────────────────────── Leads ─────────────────────────────

export async function listLeads(): Promise<LeadDTO[]> {
  const rows = await prisma.lead.findMany({
    include: { _count: { select: { deals: true } } },
    orderBy: { createdAt: 'desc' }
  })
  return rows.map(toLeadDTO)
}

export async function createLead(input: LeadCreateInput): Promise<LeadDTO> {
  const lead = await prisma.lead.create({
    data: {
      name: input.name.trim(),
      company: input.company?.trim() ?? '',
      email: input.email?.trim() ?? '',
      phone: input.phone?.trim() ?? '',
      source: input.source?.trim() || 'Web',
      status: input.status ?? 'NEW',
      value: input.value ?? 0,
      ownerId: currentUserId()
    },
    include: { _count: { select: { deals: true } } }
  })
  await logActivity({ action: 'lead.created', entity: 'Lead', detail: lead.name })
  return toLeadDTO(lead)
}

export async function updateLead(input: LeadUpdateInput): Promise<LeadDTO> {
  const data: Prisma.LeadUpdateInput = {}
  if (input.name !== undefined) data.name = input.name.trim()
  if (input.company !== undefined) data.company = input.company.trim()
  if (input.email !== undefined) data.email = input.email.trim()
  if (input.phone !== undefined) data.phone = input.phone.trim()
  if (input.source !== undefined) data.source = input.source.trim() || 'Web'
  if (input.status !== undefined) data.status = input.status
  if (input.value !== undefined) data.value = input.value

  const lead = await prisma.lead.update({
    where: { id: input.id },
    data,
    include: { _count: { select: { deals: true } } }
  })
  await logActivity({ action: 'lead.updated', entity: 'Lead', detail: lead.name })
  return toLeadDTO(lead)
}

export async function deleteLead(id: string): Promise<{ id: string }> {
  const lead = await prisma.lead.findUnique({ where: { id } })
  if (!lead) throw new Error('Lead not found.')
  await prisma.lead.delete({ where: { id } })
  await logActivity({ action: 'lead.deleted', entity: 'Lead', detail: lead.name })
  return { id }
}

// ───────────────────────────── Deals ─────────────────────────────

export async function listDeals(): Promise<DealDTO[]> {
  const rows = await prisma.deal.findMany({
    include: { lead: { select: { name: true } } },
    orderBy: { createdAt: 'desc' }
  })
  return rows.map(toDealDTO)
}

export async function createDeal(input: DealCreateInput): Promise<DealDTO> {
  const lead = await prisma.lead.findUnique({ where: { id: input.leadId } })
  if (!lead) throw new Error('Select a valid lead for this deal.')
  const deal = await prisma.deal.create({
    data: {
      title: input.title.trim(),
      amount: input.amount ?? 0,
      stage: input.stage ?? 'PROSPECT',
      closeDate: input.closeDate ? new Date(input.closeDate) : null,
      leadId: input.leadId,
      ownerId: currentUserId()
    },
    include: { lead: { select: { name: true } } }
  })
  await logActivity({ action: 'deal.created', entity: 'Deal', detail: deal.title })
  return toDealDTO(deal)
}

export async function updateDeal(input: DealUpdateInput): Promise<DealDTO> {
  const data: Prisma.DealUpdateInput = {}
  if (input.title !== undefined) data.title = input.title.trim()
  if (input.amount !== undefined) data.amount = input.amount
  if (input.stage !== undefined) data.stage = input.stage
  if (input.closeDate !== undefined) data.closeDate = input.closeDate ? new Date(input.closeDate) : null

  const deal = await prisma.deal.update({
    where: { id: input.id },
    data,
    include: { lead: { select: { name: true } } }
  })
  return toDealDTO(deal)
}

export async function deleteDeal(id: string): Promise<{ id: string }> {
  await prisma.deal.delete({ where: { id } })
  return { id }
}

// ───────────────────────────── Notes ─────────────────────────────

export async function listNotes(leadId: string): Promise<CrmNoteDTO[]> {
  const rows = await prisma.crmNote.findMany({ where: { leadId }, orderBy: { createdAt: 'desc' } })
  return rows.map(toCrmNoteDTO)
}

export async function addNote(leadId: string, body: string): Promise<CrmNoteDTO> {
  const note = await prisma.crmNote.create({ data: { leadId, body: body.trim() } })
  return toCrmNoteDTO(note)
}

// ───────────────────────────── Stats ─────────────────────────────

export async function crmStats(): Promise<CrmStatsSummary> {
  const [totalLeads, grouped, pipelineAgg, wonAgg] = await Promise.all([
    prisma.lead.count(),
    prisma.lead.groupBy({ by: ['status'], _count: { status: true } }),
    prisma.deal.aggregate({ _sum: { amount: true }, where: { stage: { notIn: ['WON', 'LOST'] } } }),
    prisma.deal.aggregate({ _sum: { amount: true }, where: { stage: 'WON' } })
  ])
  const byStatus: Record<LeadStatus, number> = {
    NEW: 0,
    CONTACTED: 0,
    QUALIFIED: 0,
    CUSTOMER: 0,
    LOST: 0
  }
  for (const g of grouped) byStatus[g.status as LeadStatus] = g._count.status
  return {
    totalLeads,
    byStatus,
    pipelineValue: Math.round(pipelineAgg._sum.amount ?? 0),
    wonValue: Math.round(wonAgg._sum.amount ?? 0)
  }
}
