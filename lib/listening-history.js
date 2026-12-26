const HISTORY_LIMIT = 100

export const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const positiveId = (value) => Number.isSafeInteger(value) && value > 0 ? value : 0
const seconds = (value) => Number.isFinite(value) ? Math.max(0, value) : undefined
const text = (value, limit = 512) => typeof value === 'string' ? value.trim().slice(0, limit) : ''
const timestamp = (value) => Number.isSafeInteger(value) && value >= 0 ? value : 0

function normalizedEntry(playback, updatedAt, previous) {
  if (!isRecord(playback)) return null
  const trackId = positiveId(playback.trackId)
  if (!trackId) return null
  const duration = seconds(playback.duration) || previous?.duration || 0
  const position = seconds(playback.currentTime) ?? seconds(playback.position) ?? previous?.currentTime ?? 0
  const completed = playback.completed === true
  const currentTime = duration > 0 ? (completed ? duration : Math.min(position, duration)) : position
  return {
    trackId,
    title: text(playback.title) || text(playback.trackTitle) || previous?.title || '',
    albumId: positiveId(playback.albumId) || previous?.albumId || 0,
    albumTitle: text(playback.albumTitle) || previous?.albumTitle || '',
    cover: text(playback.cover, 2048) || previous?.cover || '',
    anchorName: text(playback.anchorName) || previous?.anchorName || '',
    duration,
    currentTime,
    completed,
    updatedAt: timestamp(updatedAt),
  }
}

export function restoreListeningHistory(saved, legacyPlayback) {
  if (!Array.isArray(saved)) {
    // Only older files with no history field are migrated; a saved empty list is authoritative.
    if (saved !== undefined || legacyPlayback?.started === false) return []
    const progress = seconds(legacyPlayback?.currentTime) ?? seconds(legacyPlayback?.position) ?? 0
    if (progress <= 0) return []
    const entry = normalizedEntry(legacyPlayback, legacyPlayback.updatedAt)
    return entry === null ? [] : [entry]
  }
  const ordered = saved.map((entry) => normalizedEntry(entry, entry?.updatedAt))
    .filter((entry) => entry !== null)
    .sort((a, b) => b.updatedAt - a.updatedAt)
  const unique = new Map()
  for (const entry of ordered) {
    if (!unique.has(entry.trackId)) unique.set(entry.trackId, entry)
    if (unique.size === HISTORY_LIMIT) break
  }
  return [...unique.values()]
}

export function recordListeningProgress(items, playback, updatedAt) {
  if (!isRecord(playback) || playback.started !== true) return items
  const previous = items.find((entry) => entry.trackId === playback.trackId)
  const entry = normalizedEntry(playback, updatedAt, previous)
  return entry === null ? items : [entry, ...items.filter((item) => item.trackId !== entry.trackId)].slice(0, HISTORY_LIMIT)
}
