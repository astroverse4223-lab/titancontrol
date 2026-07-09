import os from 'node:os'
import si from 'systeminformation'
import { BrowserWindow } from 'electron'
import type { ProcessInfo, SystemMetrics } from '@shared/types/models'

let latest: SystemMetrics | null = null
let timer: NodeJS.Timeout | null = null
let staticInfo: { cpuBrand: string; cores: number; speedGHz: number; distro: string } | null = null

async function loadStatic() {
  if (staticInfo) return staticInfo
  const [cpu, osInfo] = await Promise.all([si.cpu(), si.osInfo()])
  staticInfo = {
    cpuBrand: `${cpu.manufacturer} ${cpu.brand}`.trim(),
    cores: cpu.cores,
    speedGHz: cpu.speed,
    distro: osInfo.distro
  }
  return staticInfo
}

export async function sampleMetrics(): Promise<SystemMetrics> {
  const info = await loadStatic()
  const [load, mem, fs, net, disk] = await Promise.all([
    si.currentLoad(),
    si.mem(),
    si.fsSize(),
    si.networkStats(),
    // disksIO can resolve to null on Windows; normalize to a safe shape.
    si.disksIO().catch(() => null)
  ])

  const totalDisk = fs.reduce((a, d) => a + d.size, 0)
  const usedDisk = fs.reduce((a, d) => a + d.used, 0)
  const primaryNet = net[0] ?? { rx_sec: 0, tx_sec: 0, iface: 'n/a' }

  const metrics: SystemMetrics = {
    timestamp: Date.now(),
    cpu: {
      load: load.currentLoad,
      cores: info.cores,
      speedGHz: info.speedGHz,
      perCore: load.cpus.map((c) => c.load),
      brand: info.cpuBrand
    },
    memory: {
      total: mem.total,
      used: mem.active,
      free: mem.available,
      usedPercent: (mem.active / mem.total) * 100
    },
    disk: {
      total: totalDisk,
      used: usedDisk,
      usedPercent: totalDisk > 0 ? (usedDisk / totalDisk) * 100 : 0,
      readPerSec: disk?.rIO_sec ?? 0,
      writePerSec: disk?.wIO_sec ?? 0
    },
    network: {
      rxSec: Math.max(0, primaryNet.rx_sec ?? 0),
      txSec: Math.max(0, primaryNet.tx_sec ?? 0),
      iface: primaryNet.iface ?? 'n/a'
    },
    uptimeSec: os.uptime(),
    os: {
      platform: process.platform,
      distro: info.distro,
      hostname: os.hostname(),
      arch: process.arch
    }
  }
  latest = metrics
  return metrics
}

export function getLatestSnapshot(): SystemMetrics | null {
  return latest
}

export async function listProcesses(): Promise<ProcessInfo[]> {
  const data = await si.processes()
  return data.list
    .sort((a, b) => b.cpu - a.cpu)
    .slice(0, 30)
    .map((p) => ({
      pid: p.pid,
      name: p.name,
      cpu: Math.round(p.cpu * 10) / 10,
      memPercent: Math.round(p.mem * 10) / 10
    }))
}

/** Starts the 1Hz broadcast loop. Pushes each sample to every renderer window. */
export function startMetricsBroadcast(): void {
  if (timer) return
  const tick = async () => {
    try {
      const m = await sampleMetrics()
      for (const win of BrowserWindow.getAllWindows()) {
        if (!win.isDestroyed()) win.webContents.send('system:metrics', m)
      }
    } catch {
      /* transient sampling errors are non-fatal */
    }
  }
  void tick()
  timer = setInterval(tick, 1000)
}

export function stopMetricsBroadcast(): void {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}
