import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'
import { apply } from '../lib/index.js'
import { recordListeningProgress, restoreListeningHistory } from '../lib/listening-history.js'

function createTestHost(dshHome) {
  const previousHome = process.env.DSH_HOME
  process.env.DSH_HOME = dshHome
  let handler = null
  const ctx = {
    effect(fn) { return fn() },
    webServer: {
      register(route) {
        handler = route.handler
        return () => { handler = null }
      },
    },
    tools: { register() { return () => {} } },
    systemPrompt: { section() { return () => {} } },
  }
  apply(ctx)
  return {
    async request(method, url, body) {
      assert.ok(handler, 'route handler must be registered')
      const stream = Readable.from(body === undefined ? [] : [JSON.stringify(body)])
      stream.method = method
      stream.url = url
      stream.headers = {}
      let status = 200
      let payload = ''
      const res = {
        writeHead(code) { status = code },
        end(chunk = '') { payload += String(chunk) },
      }
      await handler(stream, res)
      return { status, json: payload ? JSON.parse(payload) : null }
    },
    restoreEnv() {
      if (previousHome === undefined) delete process.env.DSH_HOME
      else process.env.DSH_HOME = previousHome
    },
  }
}

test('restoreListeningHistory migrates meaningful legacy playback once and respects saved array', () => {
  const migrated = restoreListeningHistory(undefined, {
    trackId: 101,
    trackTitle: '三体 第一集',
    albumId: 202,
    albumTitle: '三体广播剧',
    position: 42.5,
    duration: 300,
    updatedAt: 1700000000000,
  })
  assert.equal(migrated.length, 1)
  assert.equal(migrated[0].trackId, 101)
  assert.equal(migrated[0].title, '三体 第一集')
  assert.equal(migrated[0].currentTime, 42.5)
  assert.equal(migrated[0].completed, false)

  // Authoritative empty list is not re-migrated
  assert.deepEqual(restoreListeningHistory([], {
    trackId: 101,
    trackTitle: '三体 第一集',
    position: 42.5,
  }), [])

  // Zero progress legacy playback is ignored
  assert.deepEqual(restoreListeningHistory(undefined, {
    trackId: 101,
    trackTitle: '三体 第一集',
    position: 0,
  }), [])
})

test('recordListeningProgress requires started === true, deduplicates by trackId, and clamps completion', () => {
  const initial = recordListeningProgress([], {
    trackId: 11,
    title: '未起播曲目',
    currentTime: 10,
    started: false,
  }, 1000)
  assert.deepEqual(initial, [])

  const afterFirst = recordListeningProgress([], {
    trackId: 11,
    trackTitle: '第一集',
    albumId: 99,
    albumTitle: '测试专辑',
    cover: 'https://example.com/a.jpg',
    anchorName: '主播A',
    currentTime: 35,
    duration: 120,
    started: true,
  }, 2000)
  assert.equal(afterFirst.length, 1)
  assert.equal(afterFirst[0].currentTime, 35)

  const afterSecond = recordListeningProgress(afterFirst, {
    trackId: 22,
    title: '第二集',
    albumId: 99,
    albumTitle: '测试专辑',
    currentTime: 15,
    duration: 200,
    started: true,
  }, 3000)
  assert.deepEqual(afterSecond.map((x) => x.trackId), [22, 11])

  // Re-playing track 11 moves it to the top, retains existing cover/anchorName, and marks completion
  const afterComplete = recordListeningProgress(afterSecond, {
    trackId: 11,
    currentTime: 119,
    started: true,
    completed: true,
  }, 4000)
  assert.deepEqual(afterComplete.map((x) => x.trackId), [11, 22])
  assert.equal(afterComplete[0].completed, true)
  assert.equal(afterComplete[0].currentTime, 120)
  assert.equal(afterComplete[0].cover, 'https://example.com/a.jpg')
  assert.equal(afterComplete[0].anchorName, '主播A')
})

test('host routes expose and persist listeningHistory with private file permissions', async () => {
  const tempHome = mkdtempSync(join(tmpdir(), 'agy_task_xmly_test_'))
  const statePath = join(tempHome, 'ximalaya-state.json')
  writeFileSync(statePath, JSON.stringify({
    history: ['郭德纲'],
    playback: {
      trackId: 555,
      trackTitle: '旧版续听单集',
      albumId: 88,
      albumTitle: '旧专辑',
      position: 64,
      duration: 180,
      updatedAt: 1700000001000,
    },
  }), 'utf8')

  const host = createTestHost(tempHome)
  try {
    const manifest = await host.request('GET', '/dsh-ximalaya/manifest')
    assert.equal(manifest.status, 200)
    assert.deepEqual(manifest.json.history, ['郭德纲'])
    assert.equal(manifest.json.listeningHistory.length, 1)
    assert.equal(manifest.json.listeningHistory[0].trackId, 555)
    assert.equal(manifest.json.listeningHistory[0].currentTime, 64)

    const postPrefsOnly = await host.request('POST', '/dsh-ximalaya/prefs', {
      prefs: { rate: 1.25 },
    })
    assert.equal(postPrefsOnly.status, 200)
    assert.equal(postPrefsOnly.json.prefs.rate, 1.25)
    assert.equal(Object.hasOwn(postPrefsOnly.json, 'listeningHistory'), false)

    const postPlayback = await host.request('POST', '/dsh-ximalaya/prefs', {
      prefs: { volume: 0.8 },
      playback: {
        trackId: 777,
        trackTitle: '新单集',
        albumId: 88,
        albumTitle: '旧专辑',
        cover: 'https://example.com/c.jpg',
        anchorName: '主播B',
        currentTime: 91,
        duration: 300,
        started: true,
        completed: false,
      },
    })
    assert.equal(postPlayback.status, 200)
    assert.equal(postPlayback.json.listeningHistory.length, 2)
    assert.equal(postPlayback.json.listeningHistory[0].trackId, 777)
    assert.equal(postPlayback.json.listeningHistory[0].currentTime, 91)

    const listRes = await host.request('GET', '/dsh-ximalaya/listening-history')
    assert.equal(listRes.status, 200)
    assert.deepEqual(listRes.json.items.map((x) => x.trackId), [777, 555])

    const persisted = JSON.parse(readFileSync(statePath, 'utf8'))
    assert.equal(persisted.listeningHistory.length, 2)
    if (process.platform !== 'win32') {
      assert.equal(statSync(statePath).mode & 0o777, 0o600)
    }
  } finally {
    host.restoreEnv()
    // Danger: clean up isolated temporary test directory under /tmp
    rmSync(tempHome, { recursive: true, force: true })
  }
})
