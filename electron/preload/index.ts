import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { TitanApi } from '@shared/types/api'
import type { SystemMetrics } from '@shared/types/models'

/** Subscribe to a main→renderer push channel; returns an unsubscribe function. */
function subscribe<T>(channel: string, cb: (payload: T) => void): () => void {
  const listener = (_e: IpcRendererEvent, payload: T) => cb(payload)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

const api: TitanApi = {
  app: {
    getInfo: () => ipcRenderer.invoke('app:getInfo')
  },
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('window:toggleMaximize'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
    onStateChange: (cb) => subscribe('window:state', cb)
  },
  auth: {
    register: (input) => ipcRenderer.invoke('auth:register', input),
    login: (input) => ipcRenderer.invoke('auth:login', input),
    logout: () => ipcRenderer.invoke('auth:logout'),
    current: () => ipcRenderer.invoke('auth:current')
  },
  users: {
    list: (query) => ipcRenderer.invoke('users:list', query),
    get: (id) => ipcRenderer.invoke('users:get', id),
    create: (input) => ipcRenderer.invoke('users:create', input),
    update: (input) => ipcRenderer.invoke('users:update', input),
    remove: (id) => ipcRenderer.invoke('users:remove', id),
    stats: () => ipcRenderer.invoke('users:stats'),
    options: () => ipcRenderer.invoke('users:options')
  },
  dashboard: {
    stats: () => ipcRenderer.invoke('dashboard:stats'),
    charts: () => ipcRenderer.invoke('dashboard:charts'),
    activity: (limit) => ipcRenderer.invoke('dashboard:activity', limit),
    runQuickAction: (action) => ipcRenderer.invoke('dashboard:quickAction', action)
  },
  notifications: {
    list: (limit) => ipcRenderer.invoke('notifications:list', limit),
    unreadCount: () => ipcRenderer.invoke('notifications:unreadCount'),
    markRead: (id) => ipcRenderer.invoke('notifications:markRead', id),
    markAllRead: () => ipcRenderer.invoke('notifications:markAllRead'),
    create: (input) => ipcRenderer.invoke('notifications:create', input)
  },
  system: {
    snapshot: () => ipcRenderer.invoke('system:snapshot'),
    processes: () => ipcRenderer.invoke('system:processes'),
    start: () => ipcRenderer.invoke('system:start'),
    stop: () => ipcRenderer.invoke('system:stop'),
    onMetrics: (cb) => subscribe<SystemMetrics>('system:metrics', cb)
  },
  settings: {
    all: () => ipcRenderer.invoke('settings:all'),
    get: (key) => ipcRenderer.invoke('settings:get', key),
    set: (key, value) => ipcRenderer.invoke('settings:set', { key, value })
  },
  projects: {
    list: (query) => ipcRenderer.invoke('projects:list', query),
    get: (id) => ipcRenderer.invoke('projects:get', id),
    create: (input) => ipcRenderer.invoke('projects:create', input),
    update: (input) => ipcRenderer.invoke('projects:update', input),
    remove: (id) => ipcRenderer.invoke('projects:remove', id),
    stats: () => ipcRenderer.invoke('projects:stats')
  },
  tasks: {
    board: (projectId) => ipcRenderer.invoke('tasks:board', projectId),
    create: (input) => ipcRenderer.invoke('tasks:create', input),
    update: (input) => ipcRenderer.invoke('tasks:update', input),
    move: (input) => ipcRenderer.invoke('tasks:move', input),
    remove: (id) => ipcRenderer.invoke('tasks:remove', id)
  },
  crm: {
    listLeads: () => ipcRenderer.invoke('crm:listLeads'),
    createLead: (input) => ipcRenderer.invoke('crm:createLead', input),
    updateLead: (input) => ipcRenderer.invoke('crm:updateLead', input),
    removeLead: (id) => ipcRenderer.invoke('crm:removeLead', id),
    listDeals: () => ipcRenderer.invoke('crm:listDeals'),
    createDeal: (input) => ipcRenderer.invoke('crm:createDeal', input),
    updateDeal: (input) => ipcRenderer.invoke('crm:updateDeal', input),
    removeDeal: (id) => ipcRenderer.invoke('crm:removeDeal', id),
    notes: (leadId) => ipcRenderer.invoke('crm:notes', leadId),
    addNote: (leadId, body) => ipcRenderer.invoke('crm:addNote', { leadId, body }),
    stats: () => ipcRenderer.invoke('crm:stats')
  },
  finance: {
    listTransactions: (query) => ipcRenderer.invoke('finance:listTransactions', query),
    createTransaction: (input) => ipcRenderer.invoke('finance:createTransaction', input),
    updateTransaction: (input) => ipcRenderer.invoke('finance:updateTransaction', input),
    removeTransaction: (id) => ipcRenderer.invoke('finance:removeTransaction', id),
    listBudgets: () => ipcRenderer.invoke('finance:listBudgets'),
    saveBudget: (input) => ipcRenderer.invoke('finance:saveBudget', input),
    removeBudget: (id) => ipcRenderer.invoke('finance:removeBudget', id),
    summary: () => ipcRenderer.invoke('finance:summary')
  },
  ai: {
    providers: () => ipcRenderer.invoke('ai:providers'),
    conversations: () => ipcRenderer.invoke('ai:conversations'),
    conversation: (id) => ipcRenderer.invoke('ai:conversation', id),
    createConversation: (title) => ipcRenderer.invoke('ai:createConversation', title),
    removeConversation: (id) => ipcRenderer.invoke('ai:removeConversation', id),
    send: (input) => ipcRenderer.invoke('ai:send', input),
    templates: () => ipcRenderer.invoke('ai:templates')
  },
  reports: {
    generate: (kind) => ipcRenderer.invoke('reports:generate', kind),
    openFolder: () => ipcRenderer.invoke('reports:openFolder')
  },
  analytics: {
    overview: () => ipcRenderer.invoke('analytics:overview')
  },
  messages: {
    list: (box) => ipcRenderer.invoke('messages:list', box),
    get: (id) => ipcRenderer.invoke('messages:get', id),
    send: (input) => ipcRenderer.invoke('messages:send', input),
    markRead: (id) => ipcRenderer.invoke('messages:markRead', id),
    toggleStar: (id) => ipcRenderer.invoke('messages:toggleStar', id),
    remove: (id) => ipcRenderer.invoke('messages:remove', id),
    unreadCount: () => ipcRenderer.invoke('messages:unreadCount')
  },
  calendar: {
    list: () => ipcRenderer.invoke('calendar:list'),
    create: (input) => ipcRenderer.invoke('calendar:create', input),
    update: (input) => ipcRenderer.invoke('calendar:update', input),
    remove: (id) => ipcRenderer.invoke('calendar:remove', id)
  },
  logs: {
    system: (query) => ipcRenderer.invoke('logs:system', query),
    activity: (limit) => ipcRenderer.invoke('logs:activity', limit),
    clear: () => ipcRenderer.invoke('logs:clear')
  },
  files: {
    list: (query) => ipcRenderer.invoke('files:list', query),
    vault: () => ipcRenderer.invoke('files:vault'),
    import: () => ipcRenderer.invoke('files:import'),
    toggleStar: (id) => ipcRenderer.invoke('files:toggleStar', id),
    remove: (id, deleteFile) => ipcRenderer.invoke('files:remove', { id, deleteFile }),
    open: (id) => ipcRenderer.invoke('files:open', id),
    reveal: (id) => ipcRenderer.invoke('files:reveal', id),
    setVault: () => ipcRenderer.invoke('files:setVault')
  }
}

contextBridge.exposeInMainWorld('titan', api)
