import { app, BrowserWindow, ipcMain } from 'electron'
import { z } from 'zod'
import { handle } from './registry'
import {
  aiSendSchema,
  budgetSchema,
  calendarCreateSchema,
  calendarUpdateSchema,
  crmNoteSchema,
  dealCreateSchema,
  dealUpdateSchema,
  fileListQuerySchema,
  fileRemoveSchema,
  idSchema,
  leadCreateSchema,
  leadUpdateSchema,
  limitSchema,
  logQuerySchema,
  loginSchema,
  messageBoxSchema,
  messageSendSchema,
  notificationCreateSchema,
  optionalProjectIdSchema,
  optionalTitleSchema,
  projectCreateSchema,
  projectListQuerySchema,
  projectUpdateSchema,
  quickActionSchema,
  registerSchema,
  reportKindSchema,
  settingSetSchema,
  taskCreateSchema,
  taskMoveSchema,
  taskUpdateSchema,
  transactionCreateSchema,
  transactionListQuerySchema,
  transactionUpdateSchema,
  userCreateSchema,
  userListQuerySchema,
  userUpdateSchema,
  voidSchema
} from './schemas'
import * as auth from '../services/auth-service'
import * as users from '../services/user-service'
import * as dashboard from '../services/dashboard-service'
import * as notifications from '../services/notification-service'
import * as activity from '../services/activity-service'
import * as settings from '../services/settings-service'
import * as system from '../services/system-metrics'
import * as projects from '../services/project-service'
import * as tasks from '../services/task-service'
import * as crm from '../services/crm-service'
import * as finance from '../services/finance-service'
import * as ai from '../services/ai-service'
import * as analytics from '../services/analytics-service'
import * as messages from '../services/message-service'
import * as calendar from '../services/calendar-service'
import * as logs from '../services/logs-service'
import * as files from '../services/file-service'
import {
  backupDatabase,
  exportData,
  generateReport,
  openReportsFolder,
  runReport
} from '../services/reports-service'
import type { AppInfo } from '@shared/types/api'

export function registerIpcHandlers(): void {
  // ── App ──
  handle('app:getInfo', voidSchema, (): AppInfo => {
    return {
      name: 'Titan Control Center',
      version: app.getVersion(),
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node,
      platform: process.platform
    }
  })

  // ── Window controls (need the calling window) ──
  ipcMain.handle('window:minimize', (e) => BrowserWindow.fromWebContents(e.sender)?.minimize())
  ipcMain.handle('window:toggleMaximize', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    if (!win) return
    if (win.isMaximized()) win.unmaximize()
    else win.maximize()
  })
  ipcMain.handle('window:close', (e) => BrowserWindow.fromWebContents(e.sender)?.close())
  ipcMain.handle('window:isMaximized', (e) => BrowserWindow.fromWebContents(e.sender)?.isMaximized() ?? false)

  // ── Auth ──
  handle('auth:register', registerSchema, (input) => auth.register(input))
  handle('auth:login', loginSchema, (input) => auth.login(input))
  handle('auth:logout', voidSchema, () => auth.logout())
  handle('auth:current', voidSchema, () => auth.current())

  // ── Users ──
  handle('users:list', userListQuerySchema, (q) => users.listUsers(q))
  handle('users:get', idSchema, (id) => users.getUser(id))
  handle('users:create', userCreateSchema, (input) => users.createUser(input))
  handle('users:update', userUpdateSchema, (input) => users.updateUser(input))
  handle('users:remove', idSchema, (id) => users.deleteUser(id))
  handle('users:stats', voidSchema, () => users.userStats())
  handle('users:options', voidSchema, () => users.userOptions())

  // ── Dashboard ──
  handle('dashboard:stats', voidSchema, () => dashboard.getStats())
  handle('dashboard:charts', voidSchema, () => dashboard.getCharts())
  handle('dashboard:activity', limitSchema, (limit) => activity.listActivity(limit ?? 20))
  handle('dashboard:quickAction', quickActionSchema, (action) => {
    if (action === 'backup') return backupDatabase()
    if (action === 'export') return exportData()
    return generateReport()
  })

  // ── Notifications ──
  handle('notifications:list', limitSchema, (limit) => notifications.listNotifications(limit ?? 20))
  handle('notifications:unreadCount', voidSchema, () => notifications.unreadCount())
  handle('notifications:markRead', idSchema, (id) => notifications.markRead(id))
  handle('notifications:markAllRead', voidSchema, () => notifications.markAllRead())
  handle('notifications:create', notificationCreateSchema, (input) =>
    notifications.createNotification(input)
  )

  // ── System monitoring ──
  handle('system:snapshot', voidSchema, () => system.sampleMetrics())
  handle('system:processes', voidSchema, () => system.listProcesses())
  handle('system:start', voidSchema, () => system.startMetricsBroadcast())
  handle('system:stop', voidSchema, () => system.stopMetricsBroadcast())

  // ── Settings ──
  handle('settings:all', voidSchema, () => settings.getAllSettings())
  handle('settings:get', z.string().min(1), (key) => settings.getSetting(key))
  handle('settings:set', settingSetSchema, ({ key, value }) => settings.setSetting(key, value))

  // ── Projects ──
  handle('projects:list', projectListQuerySchema, (q) => projects.listProjects(q ?? {}))
  handle('projects:get', idSchema, (id) => projects.getProject(id))
  handle('projects:create', projectCreateSchema, (input) => projects.createProject(input))
  handle('projects:update', projectUpdateSchema, (input) => projects.updateProject(input))
  handle('projects:remove', idSchema, (id) => projects.deleteProject(id))
  handle('projects:stats', voidSchema, () => projects.projectStats())

  // ── Tasks (Kanban) ──
  handle('tasks:board', optionalProjectIdSchema, (projectId) => tasks.board(projectId))
  handle('tasks:create', taskCreateSchema, (input) => tasks.createTask(input))
  handle('tasks:update', taskUpdateSchema, (input) => tasks.updateTask(input))
  handle('tasks:move', taskMoveSchema, (input) => tasks.moveTask(input))
  handle('tasks:remove', idSchema, (id) => tasks.deleteTask(id))

  // ── CRM ──
  handle('crm:listLeads', voidSchema, () => crm.listLeads())
  handle('crm:createLead', leadCreateSchema, (input) => crm.createLead(input))
  handle('crm:updateLead', leadUpdateSchema, (input) => crm.updateLead(input))
  handle('crm:removeLead', idSchema, (id) => crm.deleteLead(id))
  handle('crm:listDeals', voidSchema, () => crm.listDeals())
  handle('crm:createDeal', dealCreateSchema, (input) => crm.createDeal(input))
  handle('crm:updateDeal', dealUpdateSchema, (input) => crm.updateDeal(input))
  handle('crm:removeDeal', idSchema, (id) => crm.deleteDeal(id))
  handle('crm:notes', idSchema, (leadId) => crm.listNotes(leadId))
  handle('crm:addNote', crmNoteSchema, ({ leadId, body }) => crm.addNote(leadId, body))
  handle('crm:stats', voidSchema, () => crm.crmStats())

  // ── Finance ──
  handle('finance:listTransactions', transactionListQuerySchema, (q) =>
    finance.listTransactions(q ?? {})
  )
  handle('finance:createTransaction', transactionCreateSchema, (input) =>
    finance.createTransaction(input)
  )
  handle('finance:updateTransaction', transactionUpdateSchema, (input) =>
    finance.updateTransaction(input)
  )
  handle('finance:removeTransaction', idSchema, (id) => finance.deleteTransaction(id))
  handle('finance:listBudgets', voidSchema, () => finance.listBudgets())
  handle('finance:saveBudget', budgetSchema, (input) => finance.saveBudget(input))
  handle('finance:removeBudget', idSchema, (id) => finance.deleteBudget(id))
  handle('finance:summary', voidSchema, () => finance.financeSummary())

  // ── AI Center ──
  handle('ai:providers', voidSchema, () => ai.providers())
  handle('ai:conversations', voidSchema, () => ai.conversations())
  handle('ai:conversation', idSchema, (id) => ai.conversation(id))
  handle('ai:createConversation', optionalTitleSchema, (title) => ai.createConversation(title))
  handle('ai:removeConversation', idSchema, (id) => ai.removeConversation(id))
  handle('ai:send', aiSendSchema, (input) => ai.send(input))
  handle('ai:templates', voidSchema, () => ai.templates())

  // ── Reports ──
  handle('reports:generate', reportKindSchema, (kind) => runReport(kind))
  handle('reports:openFolder', voidSchema, () => openReportsFolder())

  // ── Analytics ──
  handle('analytics:overview', voidSchema, () => analytics.getAnalytics())

  // ── Messages ──
  handle('messages:list', messageBoxSchema, (box) => messages.listMessages(box))
  handle('messages:get', idSchema, (id) => messages.getMessage(id))
  handle('messages:send', messageSendSchema, (input) => messages.sendMessage(input))
  handle('messages:markRead', idSchema, (id) => messages.markRead(id))
  handle('messages:toggleStar', idSchema, (id) => messages.toggleStar(id))
  handle('messages:remove', idSchema, (id) => messages.deleteMessage(id))
  handle('messages:unreadCount', voidSchema, () => messages.unreadCount())

  // ── Calendar ──
  handle('calendar:list', voidSchema, () => calendar.listEvents())
  handle('calendar:create', calendarCreateSchema, (input) => calendar.createEvent(input))
  handle('calendar:update', calendarUpdateSchema, (input) => calendar.updateEvent(input))
  handle('calendar:remove', idSchema, (id) => calendar.deleteEvent(id))

  // ── Logs ──
  handle('logs:system', logQuerySchema, (q) => logs.systemLogs(q ?? {}))
  handle('logs:activity', limitSchema, (limit) => logs.activityLogs(limit ?? 100))
  handle('logs:clear', voidSchema, () => logs.clearSystemLogs())

  // ── File Manager ──
  handle('files:list', fileListQuerySchema, (q) => files.listFiles(q ?? {}))
  handle('files:vault', voidSchema, () => files.vaultInfo())
  handle('files:import', voidSchema, () => files.importFiles())
  handle('files:toggleStar', idSchema, (id) => files.toggleStar(id))
  handle('files:remove', fileRemoveSchema, ({ id, deleteFile }) => files.removeFile(id, deleteFile))
  handle('files:open', idSchema, (id) => files.openFile(id))
  handle('files:reveal', idSchema, (id) => files.revealFile(id))
  handle('files:setVault', voidSchema, () => files.setVault())
}
