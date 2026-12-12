'use client'

import { useSyncExternalStore } from 'react'
import { DEFAULT_SETTINGS } from './options'
import type { HistoryAction, StudioProduct, VideoProject } from './types'

/**
 * Browser-only persistence for the prototype stage. The API mirrors what a
 * future server repository will expose so the UI does not need to change.
 */

const STORAGE_KEY = 'garimpo:studio:projects:v1'
const MAX_HISTORY = 30
const EMPTY: VideoProject[] = []
const listeners = new Set<() => void>()
let cache: VideoProject[] | null = null

export class StorageQuotaError extends Error {}

function isProject(v: unknown): v is VideoProject {
  return typeof v === 'object' && v !== null && (v as VideoProject).schemaVersion === 1 && typeof (v as VideoProject).id === 'string'
}

function read(): VideoProject[] {
  if (cache) return cache
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]')
    cache = Array.isArray(parsed) ? parsed.filter(isProject) : []
  } catch {
    cache = []
  }
  return cache
}

function write(projects: VideoProject[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects))
  } catch (error) {
    if (error instanceof DOMException && error.name === 'QuotaExceededError') {
      throw new StorageQuotaError(
        'O armazenamento do navegador está cheio. Remova imagens enviadas ou exclua projetos antigos.',
      )
    }
    throw error
  }
  cache = projects
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cache = null
      listener()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

function newId() {
  return `prj_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
}

function withHistory(project: VideoProject, action: HistoryAction): VideoProject {
  const at = new Date().toISOString()
  return { ...project, updatedAt: at, history: [{ at, action }, ...project.history].slice(0, MAX_HISTORY) }
}

export function createDraftProject(product: StudioProduct | null): VideoProject {
  const now = new Date().toISOString()
  return {
    id: newId(),
    name: product ? `Vídeo · ${product.name.slice(0, 48)}` : 'Novo vídeo',
    createdAt: now,
    updatedAt: now,
    product,
    settings: { ...DEFAULT_SETTINGS },
    script: null,
    scenes: [],
    history: [],
    schemaVersion: 1,
  }
}

export const projectStore = {
  list: read,
  get(id: string) {
    return read().find((p) => p.id === id) ?? null
  },
  save(project: VideoProject): VideoProject {
    const projects = read()
    const exists = projects.some((p) => p.id === project.id)
    const next = withHistory(project, exists ? 'saved' : 'created')
    write(exists ? projects.map((p) => (p.id === project.id ? next : p)) : [next, ...projects])
    return next
  },
  rename(id: string, name: string) {
    const trimmed = name.trim().slice(0, 120)
    if (!trimmed) return
    write(read().map((p) => (p.id === id ? withHistory({ ...p, name: trimmed }, 'renamed') : p)))
  },
  duplicate(id: string): VideoProject | null {
    const source = read().find((p) => p.id === id)
    if (!source) return null
    const now = new Date().toISOString()
    const copy = withHistory(
      { ...structuredClone(source), id: newId(), name: `${source.name} (cópia)`, createdAt: now, history: [] },
      'duplicated',
    )
    write([copy, ...read()])
    return copy
  },
  remove(id: string) {
    write(read().filter((p) => p.id !== id))
  },
}

/** Sorted by last update, newest first. Empty during SSR. */
export function useProjects(): VideoProject[] {
  const projects = useSyncExternalStore(subscribe, read, () => EMPTY)
  return projects
}

export function sortByUpdated(projects: VideoProject[]) {
  return [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}
