/**
 * Seeds the Titan Control Center database with a default admin account and a
 * spread of realistic demo data across every domain so the dashboards, boards,
 * and charts are populated on first run.
 *
 * Run with:  npm run db:seed   (tsx prisma/seed.ts)
 */
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const ACCENTS = ['#22d3ee', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b', '#f43f5e', '#3b82f6']
const rand = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000)
const monthsAgo = (n: number) => {
  const d = new Date()
  d.setMonth(d.getMonth() - n)
  return d
}

async function main() {
  console.log('Seeding Titan Control Center…')

  // ── Users ──
  const adminHash = await bcrypt.hash('admin', 10)
  const userHash = await bcrypt.hash('password', 10)

  const admin = await prisma.user.upsert({
    where: { email: 'admin@titan.dev' },
    update: {},
    create: {
      email: 'admin@titan.dev',
      name: 'Titan Admin',
      passwordHash: adminHash,
      role: 'ADMIN',
      status: 'ACTIVE',
      avatarColor: '#22d3ee',
      department: 'Operations',
      lastLoginAt: new Date()
    }
  })

  const team = [
    { email: 'maya.chen@titan.dev', name: 'Maya Chen', role: 'MANAGER', department: 'Product' },
    { email: 'leo.park@titan.dev', name: 'Leo Park', role: 'MODERATOR', department: 'Engineering' },
    { email: 'ava.singh@titan.dev', name: 'Ava Singh', role: 'USER', department: 'Design' },
    { email: 'noah.reed@titan.dev', name: 'Noah Reed', role: 'USER', department: 'Sales' },
    { email: 'zoe.kim@titan.dev', name: 'Zoe Kim', role: 'MANAGER', department: 'Marketing' }
  ]
  const members = [admin]
  for (const t of team) {
    const u = await prisma.user.upsert({
      where: { email: t.email },
      update: {},
      create: {
        email: t.email,
        name: t.name,
        passwordHash: userHash,
        role: t.role,
        status: 'ACTIVE',
        avatarColor: rand(ACCENTS),
        department: t.department,
        lastLoginAt: daysAgo(Math.floor(Math.random() * 10))
      }
    })
    members.push(u)
  }

  // Reset demo data (idempotent re-seed).
  await prisma.task.deleteMany()
  await prisma.projectMember.deleteMany()
  await prisma.project.deleteMany()
  await prisma.deal.deleteMany()
  await prisma.crmNote.deleteMany()
  await prisma.contact.deleteMany()
  await prisma.lead.deleteMany()
  await prisma.transaction.deleteMany()
  await prisma.budget.deleteMany()
  await prisma.notification.deleteMany()
  await prisma.promptTemplate.deleteMany()
  await prisma.message.deleteMany()
  await prisma.calendarEvent.deleteMany()
  await prisma.systemLog.deleteMany()
  await prisma.activityLog.deleteMany()

  // ── Projects + Tasks ──
  const projectDefs = [
    { name: 'Apollo Platform Redesign', status: 'IN_PROGRESS', priority: 'HIGH', progress: 62, budget: 85000, color: '#8b5cf6' },
    { name: 'Mobile App v2', status: 'IN_PROGRESS', priority: 'CRITICAL', progress: 40, budget: 120000, color: '#22d3ee' },
    { name: 'Q3 Marketing Campaign', status: 'REVIEW', priority: 'MEDIUM', progress: 88, budget: 45000, color: '#ec4899' },
    { name: 'Data Warehouse Migration', status: 'PENDING', priority: 'HIGH', progress: 10, budget: 200000, color: '#f59e0b' },
    { name: 'Customer Portal', status: 'COMPLETED', priority: 'MEDIUM', progress: 100, budget: 60000, color: '#10b981' }
  ]
  const taskStatuses = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'REVIEW', 'DONE']
  const priorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

  for (const def of projectDefs) {
    const project = await prisma.project.create({
      data: {
        name: def.name,
        description: `${def.name} — tracked in Titan Control Center.`,
        status: def.status,
        priority: def.priority,
        progress: def.progress,
        budget: def.budget,
        color: def.color,
        startDate: monthsAgo(3),
        deadline: daysAgo(-30),
        ownerId: rand(members).id
      }
    })
    // Members
    const memberSet = new Set<string>()
    for (let i = 0; i < 3; i++) memberSet.add(rand(members).id)
    for (const uid of memberSet) {
      await prisma.projectMember.create({ data: { projectId: project.id, userId: uid } })
    }
    // Tasks
    const taskCount = 5 + Math.floor(Math.random() * 5)
    for (let i = 0; i < taskCount; i++) {
      await prisma.task.create({
        data: {
          title: `${def.name.split(' ')[0]} task ${i + 1}`,
          description: 'Auto-generated demo task.',
          status: rand(taskStatuses),
          priority: rand(priorities),
          order: i,
          tags: rand([['frontend'], ['backend', 'api'], ['design'], ['urgent'], []]).join(','),
          projectId: project.id,
          assigneeId: rand(members).id,
          dueDate: daysAgo(-Math.floor(Math.random() * 20))
        }
      })
    }
  }

  // ── CRM: Leads + Deals ──
  const companies = ['Nebula Inc', 'Quantum Labs', 'Vertex Co', 'Orbit Media', 'Pulse Systems', 'Zenith Corp']
  const leadStatuses = ['NEW', 'CONTACTED', 'QUALIFIED', 'CUSTOMER', 'LOST']
  const dealStages = ['PROSPECT', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST']
  for (let i = 0; i < 12; i++) {
    const company = rand(companies)
    const lead = await prisma.lead.create({
      data: {
        name: `Contact ${i + 1}`,
        company,
        email: `contact${i + 1}@${company.toLowerCase().replace(/\s/g, '')}.com`,
        phone: `+1 555 0${100 + i}`,
        source: rand(['Web', 'Referral', 'Event', 'Cold outreach']),
        status: rand(leadStatuses),
        value: Math.floor(5000 + Math.random() * 45000),
        ownerId: rand(members).id
      }
    })
    if (Math.random() > 0.4) {
      await prisma.deal.create({
        data: {
          title: `${company} deal`,
          amount: Math.floor(10000 + Math.random() * 90000),
          stage: rand(dealStages),
          leadId: lead.id,
          ownerId: rand(members).id,
          closeDate: daysAgo(-Math.floor(Math.random() * 60))
        }
      })
    }
  }

  // ── Finance: Transactions + Budgets ──
  const incomeCats = ['Sales', 'Consulting', 'Subscriptions', 'Licensing']
  const expenseCats = ['Payroll', 'Marketing', 'Infrastructure', 'Office', 'Software']
  for (let m = 0; m < 6; m++) {
    // A few income + expense records per month.
    for (let i = 0; i < 4; i++) {
      await prisma.transaction.create({
        data: {
          label: `${rand(incomeCats)} income`,
          type: 'INCOME',
          category: rand(incomeCats),
          amount: Math.floor(8000 + Math.random() * 20000),
          date: monthsAgo(m)
        }
      })
    }
    for (let i = 0; i < 5; i++) {
      await prisma.transaction.create({
        data: {
          label: `${rand(expenseCats)} expense`,
          type: 'EXPENSE',
          category: rand(expenseCats),
          amount: Math.floor(2000 + Math.random() * 12000),
          date: monthsAgo(m)
        }
      })
    }
  }
  for (const cat of expenseCats) {
    await prisma.budget.create({
      data: { category: cat, limit: Math.floor(10000 + Math.random() * 20000), period: 'MONTHLY' }
    })
  }

  // ── Notifications ──
  const notifs = [
    { title: 'Welcome to Titan Control Center', body: 'Your mission-control dashboard is ready.', level: 'SUCCESS' },
    { title: 'Mobile App v2 is behind schedule', body: 'Critical priority — review the board.', level: 'WARNING' },
    { title: 'New lead assigned', body: 'A qualified lead was added to your pipeline.', level: 'INFO' },
    { title: 'Backup completed', body: 'Nightly database backup finished successfully.', level: 'SUCCESS' },
    { title: 'Infrastructure cost spike', body: 'Cloud spend exceeded the monthly budget.', level: 'ERROR' }
  ]
  for (const n of notifs) {
    await prisma.notification.create({ data: { ...n, userId: admin.id, read: Math.random() > 0.6 } })
  }

  // ── Prompt templates ──
  const templates = [
    { title: 'Summarize project status', body: 'Summarize the current status, risks, and next steps for {project}.', category: 'Projects' },
    { title: 'Draft a follow-up email', body: 'Write a friendly follow-up email to {lead} about their interest in {product}.', category: 'CRM' },
    { title: 'Explain a metric', body: 'Explain what {metric} means and how to improve it.', category: 'Analytics' }
  ]
  for (const t of templates) await prisma.promptTemplate.create({ data: t })

  // ── Messages ──
  const others = members.filter((m) => m.id !== admin.id)
  const msgBodies = [
    'Can you review the latest design mockups when you get a chance?',
    'The Q3 numbers look great — nice work on the campaign.',
    'Standup moved to 10am tomorrow.',
    'I pushed the fix for the login bug, please verify.',
    'Lunch to celebrate the launch on Friday?'
  ]
  for (let i = 0; i < msgBodies.length; i++) {
    const other = rand(others)
    // Half to admin's inbox, half sent by admin.
    if (i % 2 === 0) {
      await prisma.message.create({
        data: { subject: 'Quick note', body: msgBodies[i], senderId: other.id, recipientId: admin.id, read: i > 2 }
      })
    } else {
      await prisma.message.create({
        data: { subject: 'Re: update', body: msgBodies[i], senderId: admin.id, recipientId: other.id, read: true }
      })
    }
  }

  // ── Calendar events (this month) ──
  const now = new Date()
  const eventDefs = [
    { title: 'Sprint planning', day: 2, hour: 10, color: '#8b5cf6' },
    { title: 'Design review', day: 8, hour: 14, color: '#22d3ee' },
    { title: 'Client demo', day: 12, hour: 15, color: '#ec4899' },
    { title: 'Team offsite', day: 18, hour: 9, color: '#10b981' },
    { title: 'Budget review', day: 24, hour: 11, color: '#f59e0b' }
  ]
  for (const e of eventDefs) {
    const start = new Date(now.getFullYear(), now.getMonth(), e.day, e.hour, 0)
    const end = new Date(now.getFullYear(), now.getMonth(), e.day, e.hour + 1, 0)
    await prisma.calendarEvent.create({
      data: { title: e.title, description: '', location: 'HQ', color: e.color, start, end, userId: admin.id }
    })
  }

  // ── System logs ──
  const logDefs = [
    { level: 'INFO', source: 'system', message: 'Application started.' },
    { level: 'INFO', source: 'db', message: 'Database connection established.' },
    { level: 'WARN', source: 'updater', message: 'No update endpoint configured.' },
    { level: 'INFO', source: 'auth', message: 'Admin signed in.' },
    { level: 'ERROR', source: 'ai', message: 'Ollama provider not detected on localhost:11434.' },
    { level: 'DEBUG', source: 'metrics', message: 'Sampled system metrics (1Hz).' }
  ]
  for (const l of logDefs) {
    await prisma.systemLog.create({ data: { ...l, createdAt: daysAgo(Math.random()) } })
  }

  // ── Activity log ──
  const actions = ['project.created', 'task.created', 'lead.created', 'transaction.created', 'login']
  for (const action of actions) {
    await prisma.activityLog.create({
      data: { action, entity: action.split('.')[0], detail: 'Demo activity', userId: rand(members).id, createdAt: daysAgo(Math.random() * 3) }
    })
  }

  // ── Settings ──
  const settings = [
    { key: 'app.name', value: 'Titan Control Center' },
    { key: 'app.language', value: 'en' },
    { key: 'security.sessionMinutes', value: '720' }
  ]
  for (const s of settings) {
    await prisma.setting.upsert({ where: { key: s.key }, update: { value: s.value }, create: s })
  }

  const counts = {
    users: await prisma.user.count(),
    projects: await prisma.project.count(),
    tasks: await prisma.task.count(),
    leads: await prisma.lead.count(),
    deals: await prisma.deal.count(),
    transactions: await prisma.transaction.count()
  }
  console.log('Seed complete:', counts)
  console.log('Login with  admin@titan.dev  /  admin')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
