/** DSH browser half: full listening page, resident audio and a compact composer control. */
window.__ModuleLoader__.load({
  id: 'dsh-ximalaya',
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

    const React = require('react');
    const useState = React.useState;
    const useEffect = React.useEffect;
    const useRef = React.useRef;
    const h = React.createElement;
    const PAGE = 'ximalaya';
    const copy = {
      zh: { name: '喜马拉雅', search: '发现', history: '最近收听', mine: '我的', album: '专辑', anchor: '主播', listen: '声音电台', heading: '把耳朵交给故事', sub: '搜播客、有声书与相声。听到一半的节目，下次接着听。', local: '仅保存在本机，不与手机 App 同步。', empty: '还没有收听记录', emptyHelp: '播放一集后，它就会出现在这里。', discover: '去发现节目', play: '播放', pause: '暂停', resume: '继续听', replay: '重听', completed: '已听完', playedAt: '听到', noTrack: '尚未选择节目', now: '正在播放', previous: '上一集', next: '下一集', progress: '播放进度', volume: '音量', rate: '倍速', step: '跳转秒数', latest: '接着听', offline: '无法读取收听记录', waiting: '正在读取收听记录…', reload: '重试', account: '账号与收藏' },
      en: { name: 'Ximalaya', search: 'Discover', history: 'Listening history', mine: 'Library', album: 'Album', anchor: 'Creator', listen: 'Listening room', heading: 'Make time for a story', sub: 'Find podcasts and audiobooks, and pick up right where you left off.', local: 'Saved locally. Not synced to the mobile app.', empty: 'No listening history yet', emptyHelp: 'Episodes you play will appear here.', discover: 'Discover episodes', play: 'Play', pause: 'Pause', resume: 'Resume', replay: 'Replay', completed: 'Finished', playedAt: 'At', noTrack: 'Pick an episode to listen', now: 'Now playing', previous: 'Previous episode', next: 'Next episode', progress: 'Playback position', volume: 'Volume', rate: 'Speed', step: 'Skip interval', latest: 'Continue listening', offline: 'Could not load listening history', waiting: 'Loading listening history…', reload: 'Retry', account: 'Account and favorites' },
    };
    let layout;
    let translate;
    const t = (key) => translate?.(key) || copy[document.documentElement.lang.startsWith('en') ? 'en' : 'zh'][key] || key;
    function goTo(tab) {
      if (tab) set({ tab });
      layout?.selectPanel(PAGE);
    }
    const icon = (name, size = 18) => h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: {
      wave: 'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4', play: 'm8 5 12 7-12 7z', pause: 'M9 5v14m6-14v14', prev: 'M5 5v14m14-13L7 12l12 6z', next: 'M19 5v14M5 6l12 6-12 6z', arrow: 'M5 12h14m-6-6 6 6-6 6', history: 'M3 12a9 9 0 1 1 2.6 6.4M3 5v7h7m2-5v5l3 2', volume: 'M4 10v4h4l5 4V6l-5 4H4m13-1a5 5 0 0 1 0 6',
    }[name] }));

    // ------------------------------------------------------------------
    // helpers
    // ------------------------------------------------------------------
    const fmtTime = (sec) => {
      const s = Math.max(0, Math.floor(sec || 0));
      const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
      const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
      const ss = String(r).padStart(2, '0');
      return h > 0 ? h + ':' + mm + ':' + ss : mm + ':' + ss;
    };
    const fmtCount = (n) => {
      const v = Number(n) || 0;
      if (v >= 100000000) return (v / 100000000).toFixed(1) + '亿';
      if (v >= 10000) return (v / 10000).toFixed(1) + '万';
      return String(v);
    };
    const jsonGet = (url) => fetch(url, { cache: 'no-store' }).then((r) => r.json());
    const jsonPost = (url, body) => fetch(url, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}),
    }).then((r) => r.json());

    // ------------------------------------------------------------------
    // store（React 靠 set() 触发重渲染）
    // ------------------------------------------------------------------
    const store = {
      manifestReady: false, loggedIn: false, user: null, favs: [], history: [],
      tab: 'search', listeningHistory: [], historyLoading: false, historyError: false,
      // 搜索页
      searchKw: '', searching: false, searchError: '',
      searchResults: [], searchTotal: 0, searchPage: 1, searchTotalPages: 1, searchDone: false,
      // 专辑页
      album: null, albumTracks: [], albumPageId: 1, albumMaxPageId: 1,
      albumPageSize: 50, albumAsc: true, albumGroupIdx: 0, albumPickerOpen: true,
      albumFilter: '', albumHighlightTrackId: null,
      albumTotal: 0, albumLoading: false, albumMore: false, albumFav: false, albumError: '',
      // 登录弹层
      qr: null, qrStatus: '', // '' | 'waiting' | 'expired' | 'loading'
      // 「我的」分段：likes 收藏的声音 / subs 订阅的专辑 / anchors 关注的主播 / albums 本地收藏专辑
      mineSeg: 'likes',
      likes: { list: [], total: 0, pageNum: 1, hasMore: false, loading: false, error: '' },
      likesLoaded: false,
      subs: { list: [], total: 0, page: 1, hasMore: false, loading: false, error: '' },
      subsLoaded: false,
      following: { list: [], total: 0, page: 1, hasMore: false, loading: false, error: '' },
      followingLoaded: false,
      // 主播浏览（从关注列表点进某位主播）
      anchorView: null, anchorAlbums: [], anchorTotal: 0, anchorLoading: false, anchorError: '',
      // 云端订阅状态（id → true 已订阅 / false 未订阅）：订阅列表水合 + 写操作维护
      cloudSubs: {},
      // 播放态
      current: null, // { trackId, trackTitle, albumId, albumTitle, cover, duration, quality }
      playing: false, buffering: false, position: 0, duration: 0,
      volume: 0.9, rate: 1, seekStep: 15, albumSkips: {}, playerSkipOpen: false,
      error: '', pendingTrack: null, restored: false,
      // 提示条
      toast: null, // { text, ok }
    };
    const listeners = new Set();
    function set(patch) {
      Object.assign(store, patch);
      for (const fn of [...listeners]) fn();
      if ('current' in patch || 'pendingTrack' in patch || 'playing' in patch) {
        try { syncAudioHub(); } catch {}
      }
    }
    function useStore() {
      const [snap, setSnap] = useState(store);
      useEffect(() => {
        const update = () => setSnap({ ...store });
        listeners.add(update);
        update();
        return () => { listeners.delete(update); };
      }, []);
      return snap;
    }
    function showToast(text, ok = true) {
      set({ toast: { text, ok } });
      clearTimeout(showToast._t);
      showToast._t = setTimeout(() => set({ toast: null }), 2200);
    }

    // ------------------------------------------------------------------
    // audio engine
    // ------------------------------------------------------------------
    const audio = new Audio();
    audio.preload = 'auto';
    let playSequence = 0, started = false, completed = false, pendingSeek = null, saveTimer = null, lastSavedAt = 0;
    let writes = Promise.resolve(), writeSequence = 0, historyRevision = 0;

    // 解锁自动播放：用户手势里同步 resume AudioContext，之后的异步 play() 才被放行。
    let unlockCtx = null;
    function unlockAutoplay() {
      try {
        if (unlockCtx === null) {
          const Ctor = window.AudioContext || window.webkitAudioContext;
          if (Ctor === undefined) return;
          unlockCtx = new Ctor();
        }
        if (unlockCtx.state === 'suspended') {
          const p = unlockCtx.resume();
          if (p && p.catch) p.catch(() => {});
        }
      } catch { /* best-effort */ }
    }

    const streamUrl = (trackId) => '/dsh-ximalaya/stream?trackId=' + encodeURIComponent(trackId);

    // 播放地址预检：确认可播（登录/权限）并拿到质量标签，再真正起播。
    async function resolvePlay(trackId) {
      const res = await jsonGet('/dsh-ximalaya/play?trackId=' + encodeURIComponent(trackId));
      if (!res || res.ok !== true) {
        const err = new Error((res && res.error) || '播放地址获取失败');
        err.needAuth = !!(res && res.needAuth);
        throw err;
      }
      return res;
    }

    function persistPlayback({ immediate = false, keepalive = false, prefsOnly = false } = {}) {
      const cur = store.current;
      const body = { prefs: { volume: store.volume, rate: store.rate } };
      if (cur && started && !prefsOnly) {
        const currentTime = pendingSeek ?? (Number.isFinite(audio.currentTime) ? audio.currentTime : store.position);
        body.playback = {
          ...cur, title: cur.trackTitle, currentTime, position: currentTime,
          duration: Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : store.duration || 0,
          started: true, completed,
        };
      }
      if (!body.playback && !prefsOnly) return;
      if (body.playback) { clearTimeout(saveTimer); saveTimer = null; }
      const post = () => {
        const sequence = ++writeSequence;
        if (body.playback) lastSavedAt = Date.now();
        return fetch('/dsh-ximalaya/prefs', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body), keepalive,
        }).then((r) => r.json()).then((reply) => {
          if (sequence >= historyRevision && reply.ok && Array.isArray(reply.listeningHistory)) {
            historyRevision = sequence;
            set({ listeningHistory: reply.listeningHistory });
          }
        }).catch(() => {});
      };
      const send = () => { writes = writes.then(post); };
      if (keepalive) void post();
      else if (immediate || prefsOnly) send();
      else saveTimer = setTimeout(send, 550);
    }
    function getAlbumSkip(albumId) {
      const key = String(Number(albumId) || 0);
      const rec = (store.albumSkips && store.albumSkips[key]) || null;
      return {
        intro: rec && Number.isFinite(Number(rec.intro)) ? Math.min(600, Math.max(0, Math.round(Number(rec.intro)))) : 0,
        outro: rec && Number.isFinite(Number(rec.outro)) ? Math.min(600, Math.max(0, Math.round(Number(rec.outro)))) : 0,
      };
    }
    function setAlbumSkip(albumId, patch, { toast = false, applyNow = false } = {}) {
      const idNum = Number(albumId) || 0;
      if (idNum <= 0) return;
      const key = String(idNum);
      const prev = getAlbumSkip(idNum);
      const intro = patch.intro !== undefined
        ? Math.min(600, Math.max(0, Math.round(Number(patch.intro) || 0)))
        : prev.intro;
      const outro = patch.outro !== undefined
        ? Math.min(600, Math.max(0, Math.round(Number(patch.outro) || 0)))
        : prev.outro;
      const nextMap = { ...store.albumSkips };
      if (intro > 0 || outro > 0) nextMap[key] = { intro, outro };
      else delete nextMap[key];
      set({ albumSkips: nextMap });
      jsonPost('/dsh-ximalaya/prefs', {
        prefs: { albumSkips: { [key]: { intro, outro } } },
      }).then((reply) => {
        if (reply && reply.ok && reply.prefs && reply.prefs.albumSkips) {
          set({ albumSkips: reply.prefs.albumSkips });
        }
      }).catch(() => {});
      if (applyNow && store.current && Number(store.current.albumId) === idNum && intro > 0) {
        const curPos = Number.isFinite(audio.currentTime) ? audio.currentTime : store.position;
        const dur = (Number.isFinite(audio.duration) && audio.duration > 0) ? audio.duration : (store.duration || store.current.duration || 0);
        if (curPos < intro && (!(dur > 0) || intro < dur - 5)) {
          try { audio.currentTime = intro; set({ position: intro }); } catch {}
        }
      }
      if (toast) {
        if (intro === 0 && outro === 0) showToast('已关闭本书跳过片头/片尾');
        else showToast('本书已设：跳片头 ' + intro + 's / 跳片尾 ' + outro + 's');
      }
    }

    function loadAudio(trackId, position = 0) {
      started = false;
      completed = false;
      pendingSeek = position > 0 ? position : null;
      audio.src = streamUrl(trackId);
      audio.playbackRate = store.rate;
    }
    function tryAudioPlay(sequence = playSequence) {
      const promise = audio.play();
      if (promise && promise.catch) promise.catch((err) => {
        if (sequence !== playSequence || err?.name === 'AbortError') return;
        set({ playing: false, buffering: false, error: err?.name === 'NotAllowedError'
          ? '浏览器拦截了自动播放，点播放键即可继续' : '无法播放音频，请重试' });
      });
    }
    async function playTrack(track, albumCtx, opts = {}) {
      unlockAutoplay();
      const sequence = ++playSequence;
      const targetAlbumId = albumCtx?.id || track.albumId || 0;
      const target = {
        trackId: track.id, trackTitle: track.title, albumId: targetAlbumId,
        albumTitle: albumCtx?.title || track.albumTitle || '', cover: track.cover || '',
        anchorName: track.anchorName || albumCtx?.anchorName || '', duration: Number(track.duration) || 0, quality: '',
      };
      set({ error: '', pendingTrack: target, buffering: true });
      syncAudioHub({ claim: true });
      try {
        const info = await resolvePlay(track.id);
        if (sequence !== playSequence) return;
        target.quality = info.quality || '';
        if (Number.isFinite(info.duration) && info.duration > 0) target.duration = info.duration;
        const skip = getAlbumSkip(targetAlbumId);
        const explicitPos = Number(opts.position) || 0;
        let startPos = explicitPos;
        if (!(explicitPos > 0) && skip.intro > 0) {
          startPos = target.duration > 0
            ? (skip.intro < Math.max(0, target.duration - 5) ? skip.intro : 0)
            : skip.intro;
        }
        persistPlayback({ immediate: true });
        audio.pause();
        loadAudio(track.id, startPos);
        set({ current: { ...target }, position: startPos, duration: target.duration,
          pendingTrack: null, playing: false, buffering: true, restored: false, error: '' });
        tryAudioPlay(sequence);
      } catch (err) {
        if (sequence !== playSequence) return;
        set({ pendingTrack: null, buffering: false,
          error: err?.needAuth ? '该节目需要已购或会员权限。可在「我的」扫码登录。' : '播放失败：' + (err?.message || err) });
      }
    }

    function step(dir) {
      const cur = store.current;
      if (cur === null) return;
      const list = store.albumTracks.filter((t) => t.id !== undefined);
      const idx = list.findIndex((t) => Number(t.id) === Number(cur.trackId));
      if (idx < 0) {
        // 列表里没有当前曲目（恢复播放/直跳场景）：拉取专辑第一页后再试。
        if (cur.albumId) void openAlbum(cur.albumId, { autoAdvanceTo: cur.trackId, dir, silent: true });
        return;
      }
      const nextIdx = idx + dir;
      if (nextIdx >= 0 && nextIdx < list.length) {
        void playTrack(list[nextIdx], albumCtxOf());
        return;
      }
      if (nextIdx >= list.length) {
        if (store.albumPageId < store.albumMaxPageId) {
          void loadAlbumPage(store.albumPageId + 1, { autoAdvanceEdge: 'first' });
        }
        return;
      }
      if (nextIdx < 0) {
        if (store.albumPageId > 1) {
          void loadAlbumPage(store.albumPageId - 1, { autoAdvanceEdge: 'last' });
        } else if (list[0]) {
          void playTrack(list[0], albumCtxOf());
        }
      }
    }
    const albumCtxOf = () => store.album ? { id: store.album.id, title: store.album.title } : null;

    // 快进/快退：按步长在 [0, 总时长] 内跳转。与进度条点选、音量一样，
    // 落在浏览器侧 <audio> 上直接 seek（Host 只负责把步长持久化进 prefs），
    // 播放中与暂停状态均可操作，结果被钳制在进度边界内。
    function seekBy(delta) {
      const cur = store.current;
      if (cur === null) return; // 没有曲目，无从跳转
      const dur = (Number.isFinite(audio.duration) && audio.duration > 0)
        ? audio.duration
        : (store.duration || cur.duration || 0);
      if (!(dur > 0)) return; // 时长未知（元数据未就绪），先不动
      const from = Number.isFinite(audio.currentTime) ? audio.currentTime : store.position;
      const target = Math.min(dur, Math.max(0, from + delta));
      try { audio.currentTime = target; } catch (e) { return; }
      // 立即同步 store：时间显示与进度条填充马上更新（不等 timeupdate）。
      set({ position: target });
      persistPlayback();
    }

    function togglePlayPause() {
      unlockAutoplay();
      if (store.current === null) { goTo('search'); return; }
      if (audio.paused) {
        syncAudioHub({ claim: true });
        tryAudioPlay();
      } else {
        audio.pause();
      }
    }

    async function loadManifest() {
      try {
        const res = await jsonGet('/dsh-ximalaya/manifest');
        if (!res || res.ok !== true) return;
        set({
          manifestReady: true,
          loggedIn: !!res.loggedIn, user: res.user || null,
          favs: res.favs || [], history: res.history || [],
          listeningHistory: res.listeningHistory || [],
        });
        const prefs = res.prefs || {};
        if (typeof prefs.volume === 'number') { store.volume = prefs.volume; audio.volume = prefs.volume; }
        if (typeof prefs.rate === 'number') { store.rate = prefs.rate; audio.playbackRate = prefs.rate; }
        if (typeof prefs.seekStep === 'number' && Number.isFinite(prefs.seekStep)) {
          store.seekStep = Math.min(120, Math.max(5, Math.round(prefs.seekStep)));
        }
        if (prefs.albumSkips && typeof prefs.albumSkips === 'object') {
          set({ albumSkips: prefs.albumSkips });
        }
        // 恢复上次播放（不自动播，点 ▶ 续听）。
        const pb = res.playback;
        if (pb && pb.trackId && !store.current) {
          set({
            current: {
              trackId: pb.trackId, trackTitle: pb.trackTitle || '',
              albumId: pb.albumId || 0, albumTitle: pb.albumTitle || '',
              cover: pb.cover || '', anchorName: pb.anchorName || '', quality: '',
            },
            restored: true, position: pb.completed ? 0 : (pb.position || 0), duration: pb.duration || 0,
          });
          loadAudio(pb.trackId, pb.completed ? 0 : (pb.position || 0));
        }
        set({ manifestReady: true });
      } catch { /* 后端未就绪时静默 */ }
    }

    async function doSearch(kw, page = 1) {
      const q = (kw || '').trim();
      if (q === '') return;
      set({ searching: true, searchError: '', searchKw: q });
      try {
        const res = await jsonGet('/dsh-ximalaya/search?kw=' + encodeURIComponent(q) + '&page=' + page);
        if (!res || res.ok !== true) throw new Error((res && res.error) || '搜索失败');
        const merged = page > 1 ? store.searchResults.concat(res.albums || []) : (res.albums || []);
        set({
          searching: false,
          history: page === 1 && merged.length ? [q, ...store.history.filter((entry) => entry !== q)].slice(0, 20) : store.history,
          searchResults: merged,
          searchTotal: res.total || 0,
          searchPage: res.page || page,
          searchTotalPages: res.totalPages || 1,
          searchDone: (res.page || page) >= (res.totalPages || 1) || (res.albums || []).length === 0,
        });
      } catch (err) {
        set({ searching: false, searchError: String((err && err.message) || err) });
      }
    }

    let albumRequest = 0;
    let highlightTimer = null;
    function scrollTrackIntoView(trackId) {
      if (!trackId) return;
      clearTimeout(highlightTimer);
      set({ albumHighlightTrackId: trackId });
      setTimeout(() => {
        try {
          const row = document.querySelector('.xmly-track-row[data-track-id="' + trackId + '"]');
          if (row && typeof row.scrollIntoView === 'function') {
            row.scrollIntoView({ block: 'center', behavior: 'smooth' });
          }
        } catch {}
      }, 60);
      highlightTimer = setTimeout(() => {
        if (store.albumHighlightTrackId === trackId) set({ albumHighlightTrackId: null });
      }, 3200);
    }

    async function openAlbum(albumId, opts = {}) {
      const request = ++albumRequest;
      const switchTab = !opts.silent;
      const pageSize = opts.pageSize || store.albumPageSize || 50;
      const asc = opts.asc !== undefined ? Boolean(opts.asc) : true;
      const initPage = Math.max(1, Number(opts.pageId) || 1);
      set({
        ...(switchTab ? { tab: 'album' } : {}),
        albumLoading: true, albumMore: false, albumError: '', album: null, albumTracks: [],
        albumTotal: 0, albumPageId: initPage, albumMaxPageId: 1, albumPageSize: pageSize,
        albumAsc: asc, albumGroupIdx: Math.floor((initPage - 1) / 10),
        albumFilter: '', albumHighlightTrackId: null, albumFav: false,
      });
      try {
        const [info, list] = await Promise.all([
          jsonGet('/dsh-ximalaya/album?id=' + encodeURIComponent(albumId)),
          jsonGet('/dsh-ximalaya/tracks?albumId=' + encodeURIComponent(albumId) + '&pageId=' + initPage + '&pageSize=' + pageSize + '&asc=' + (asc ? '1' : '0')),
        ]);
        if (request !== albumRequest) return;
        if (!info || info.ok !== true) throw new Error((info && info.error) || '专辑获取失败');
        if (!list || list.ok !== true) throw new Error((list && list.error) || '曲目列表获取失败');
        // show 级联接口（部分播客类专辑）不返回 totalCount：回退专辑详情的 trackCount。
        const totalFallback = (info.album && info.album.trackCount) || (list.tracks || []).length;
        const total = list.totalCount > 0 ? list.totalCount : totalFallback;
        const resolvedPage = list.pageId || initPage;
        const maxPage = list.maxPageId || Math.max(1, Math.ceil(total / pageSize));
        set({
          albumLoading: false,
          album: info.album,
          albumTracks: list.tracks || [],
          albumPageId: resolvedPage,
          albumMaxPageId: maxPage,
          albumGroupIdx: Math.floor((resolvedPage - 1) / 10),
          albumTotal: total,
          albumFav: store.favs.some((f) => f.id === albumId),
        });
        if (opts.autoAdvanceTo) {
          const idx = (list.tracks || []).findIndex((t) => t.id === opts.autoAdvanceTo);
          if (idx >= 0) {
            const nextIdx = idx + (opts.dir || 1);
            if (nextIdx >= 0 && nextIdx < list.tracks.length) {
              void playTrack(list.tracks[nextIdx], { id: albumId, title: info.album.title });
            }
          }
        }
        // 已登录且订阅状态未水合：静默拉一次，专辑页「订阅/已订阅」按钮才能显示正确状态。
        if (store.loggedIn && !store.subsLoaded) void loadSubs(1);
      } catch (err) {
        if (request !== albumRequest) return;
        set({ albumLoading: false, albumError: String((err && err.message) || err) });
      }
    }

    async function loadAlbumPage(pageId, opts = {}) {
      if (store.album === null) return 0;
      const request = ++albumRequest;
      const pageSize = opts.pageSize || store.albumPageSize || 50;
      const asc = opts.asc !== undefined ? Boolean(opts.asc) : store.albumAsc;
      const targetPage = Math.max(1, Number(pageId) || 1);
      set({
        albumMore: true,
        albumError: '',
        albumPageSize: pageSize,
        albumAsc: asc,
        albumFilter: opts.keepFilter ? store.albumFilter : '',
      });
      try {
        const list = await jsonGet(
          '/dsh-ximalaya/tracks?albumId=' + encodeURIComponent(store.album.id) +
          '&pageId=' + targetPage + '&pageSize=' + pageSize + '&asc=' + (asc ? '1' : '0')
        );
        if (request !== albumRequest) return 0;
        if (!list || list.ok !== true) {
          set({ albumMore: false });
          showToast((list && list.error) || '加载选集失败', false);
          return 0;
        }
        const tracks = list.tracks || [];
        const total = list.totalCount > 0 ? list.totalCount : store.albumTotal;
        const resolvedPage = list.pageId || targetPage;
        const maxPage = list.maxPageId || Math.max(1, Math.ceil((total || tracks.length) / pageSize));
        set({
          albumMore: false,
          albumTracks: tracks,
          albumPageId: resolvedPage,
          albumMaxPageId: maxPage,
          albumTotal: total,
          albumGroupIdx: Math.floor((resolvedPage - 1) / 10),
        });
        if (opts.autoAdvanceEdge === 'first' && tracks.length > 0) {
          void playTrack(tracks[0], albumCtxOf());
        } else if (opts.autoAdvanceEdge === 'last' && tracks.length > 0) {
          void playTrack(tracks[tracks.length - 1], albumCtxOf());
        } else if (opts.targetEpisode && tracks.length > 0) {
          const ep = Number(opts.targetEpisode);
          const offset = asc
            ? (ep - 1) % pageSize
            : (total > 0 ? (total - ep) % pageSize : 0);
          const hit = tracks.find((t) => Number(t.orderNo) === ep) || tracks[Math.max(0, Math.min(tracks.length - 1, offset))] || tracks[0];
          if (hit) {
            scrollTrackIntoView(hit.id);
            if (opts.autoPlayEpisode) {
              void playTrack(hit, albumCtxOf());
              showToast('正在播放第 ' + ep + ' 集：' + (hit.title || '').slice(0, 18));
            } else {
              showToast('已定位到第 ' + ep + ' 集：' + (hit.title || '').slice(0, 18));
            }
          }
        } else if (opts.targetTrackId && tracks.length > 0) {
          const hit = tracks.find((t) => Number(t.id) === Number(opts.targetTrackId));
          if (hit) scrollTrackIntoView(hit.id);
        } else if (opts.scrollToTop) {
          try {
            const el = document.querySelector('.xmly-ep-toolbar');
            if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'start', behavior: 'smooth' });
          } catch {}
        }
        return tracks.length;
      } catch (err) {
        if (request === albumRequest) {
          set({ albumMore: false });
          showToast('加载选集失败：' + String((err && err.message) || err), false);
        }
        return 0;
      }
    }

    async function jumpToEpisode(rawEp, { autoPlay = false } = {}) {
      if (!store.album) return;
      const ep = Math.floor(Number(String(rawEp || '').trim()));
      if (!Number.isFinite(ep) || ep < 1) {
        showToast('请输入有效的集数（如 1 ~ ' + (store.albumTotal || 100) + '）', false);
        return;
      }
      if (store.albumTotal > 0 && ep > store.albumTotal) {
        showToast('超出总集数（共 ' + store.albumTotal + ' 集）', false);
        return;
      }
      const pageSize = store.albumPageSize || 50;
      const asc = store.albumAsc;
      const total = store.albumTotal;
      let targetPage;
      let useAsc = asc;
      if (asc) {
        targetPage = Math.max(1, Math.ceil(ep / pageSize));
      } else if (total > 0) {
        targetPage = Math.max(1, Math.ceil((total - ep + 1) / pageSize));
      } else {
        useAsc = true;
        targetPage = Math.max(1, Math.ceil(ep / pageSize));
      }
      if (store.albumMaxPageId > 0) {
        targetPage = Math.min(store.albumMaxPageId, targetPage);
      }
      // 若目标页正是当前页且已加载，直接页内定位无需重复请求
      if (useAsc === store.albumAsc && targetPage === store.albumPageId && store.albumTracks.length > 0 && !store.albumMore) {
        const offset = useAsc
          ? (ep - 1) % pageSize
          : (total > 0 ? (total - ep) % pageSize : 0);
        const hit = store.albumTracks.find((t) => Number(t.orderNo) === ep)
          || store.albumTracks[Math.max(0, Math.min(store.albumTracks.length - 1, offset))]
          || store.albumTracks[0];
        if (hit) {
          set({ albumFilter: '' });
          scrollTrackIntoView(hit.id);
          if (autoPlay) {
            void playTrack(hit, albumCtxOf());
            showToast('正在播放第 ' + ep + ' 集：' + (hit.title || '').slice(0, 18));
          } else {
            showToast('已定位到第 ' + ep + ' 集：' + (hit.title || '').slice(0, 18));
          }
          return;
        }
      }
      await loadAlbumPage(targetPage, { asc: useAsc, pageSize, targetEpisode: ep, autoPlayEpisode: autoPlay });
    }

    async function toggleFav(album) {
      const active = store.favs.some((f) => f.id === album.id);
      const res = await jsonPost('/dsh-ximalaya/fav', { album, remove: active });
      if (res && res.ok === true) {
        set({ favs: res.favs || [], albumFav: !active });
        showToast(active ? '已取消收藏' : '已收藏「' + (album.title || '').slice(0, 20) + '」');
      } else {
        showToast('收藏操作失败', false);
      }
    }

    // ---- 收藏的声音 / 已关注的主播 / 主播浏览 ----
    async function loadLikes(pageNum = 1) {
      if (!store.loggedIn || store.likes.loading) return;
      set({ likes: { ...store.likes, loading: true, error: '' } });
      try {
        const res = await jsonGet('/dsh-ximalaya/likes?pageNum=' + pageNum + '&pageSize=30');
        if (!res || res.ok !== true) {
          throw new Error((res && res.error) || '获取收藏的声音失败');
        }
        const merged = pageNum > 1 ? store.likes.list.concat(res.tracks || []) : (res.tracks || []);
        set({
          likes: {
            list: merged, total: res.total || 0, pageNum: res.pageNum || pageNum,
            hasMore: !!res.hasMore, loading: false, error: '',
          },
          likesLoaded: true,
        });
      } catch (err) {
        set({ likes: { ...store.likes, loading: false, error: String((err && err.message) || err) } });
      }
    }

    async function loadFollowing(page = 1) {
      if (!store.loggedIn || store.following.loading) return;
      set({ following: { ...store.following, loading: true, error: '' } });
      try {
        const res = await jsonGet('/dsh-ximalaya/following?page=' + page + '&pageSize=20');
        if (!res || res.ok !== true) {
          throw new Error((res && res.error) || '获取关注列表失败');
        }
        const merged = page > 1 ? store.following.list.concat(res.anchors || []) : (res.anchors || []);
        const total = res.total || 0;
        set({
          following: {
            list: merged, total, page: res.page || page,
            hasMore: merged.length < total, loading: false, error: '',
          },
          followingLoaded: true,
        });
      } catch (err) {
        set({ following: { ...store.following, loading: false, error: String((err && err.message) || err) } });
      }
    }

    async function loadSubs(page = 1) {
      if (!store.loggedIn || store.subs.loading) return;
      set({ subs: { ...store.subs, loading: true, error: '' } });
      try {
        const res = await jsonGet('/dsh-ximalaya/subscriptions?page=' + page + '&pageSize=30');
        if (!res || res.ok !== true) {
          throw new Error((res && res.error) || '获取订阅列表失败');
        }
        const merged = page > 1 ? store.subs.list.concat(res.albums || []) : (res.albums || []);
        const total = res.total || 0;
        // 水合云端订阅状态（专辑页的「订阅/已订阅」按钮用）。
        const cloudSubs = { ...store.cloudSubs };
        for (const a of merged) cloudSubs[a.id] = true;
        set({
          subs: {
            list: merged, total, page: res.page || page,
            hasMore: merged.length < total, loading: false, error: '',
          },
          subsLoaded: true,
          cloudSubs,
        });
      } catch (err) {
        set({ subs: { ...store.subs, loading: false, error: String((err && err.message) || err) } });
      }
    }

    async function openAnchor(anchor) {
      set({
        anchorView: anchor, anchorAlbums: [], anchorTotal: 0,
        anchorLoading: true, anchorError: '', tab: 'anchor',
      });
      try {
        const res = await jsonGet('/dsh-ximalaya/anchor?uid=' + encodeURIComponent(anchor.uid));
        if (!res || res.ok !== true) throw new Error((res && res.error) || '获取主播专辑失败');
        set({ anchorAlbums: res.albums || [], anchorTotal: res.total || 0, anchorLoading: false });
      } catch (err) {
        set({ anchorLoading: false, anchorError: String((err && err.message) || err) });
      }
    }

    // 云端写操作（Host 转发网页端写接口）：返回 { ok, msg?, error?, needLogin? }。
    async function cloudWrite(op, id, on) {
      try {
        const res = await jsonPost('/dsh-ximalaya/write', { op, id, on });
        if (res && res.ok === true) return { ok: true, msg: res.msg || '' };
        return { ok: false, error: (res && res.error) || '操作失败', needLogin: !!(res && res.needLogin) };
      } catch {
        return { ok: false, error: '网络错误，请稍后重试' };
      }
    }

    function cloudFail(r) {
      if (r.needLogin) { goTo('mine'); showToast('请先在「我的」页扫码登录', false); }
      else showToast(r.error || '操作失败', false);
    }

    // 取消收藏声音（云端同步：手机 App 收藏列表同步移除）。
    async function unlikeTrack(t) {
      const r = await cloudWrite('like', t.id, false);
      if (!r.ok) { cloudFail(r); return; }
      set({
        likes: {
          ...store.likes,
          list: store.likes.list.filter((x) => x.id !== t.id),
          total: Math.max(0, store.likes.total - 1),
        },
      });
      showToast('已取消收藏：' + (t.title || '').slice(0, 18));
    }

    // 订阅/退订专辑（云端同步，两个方向均可纯接口完成）。
    async function toggleSubscribe(album, trackCount) {
      const on = !store.cloudSubs[album.id];
      const r = await cloudWrite('sub', album.id, on);
      if (!r.ok) { cloudFail(r); return; }
      const cloudSubs = { ...store.cloudSubs, [album.id]: on };
      let list = store.subs.list;
      let total = store.subs.total;
      if (on) {
        list = [{ id: album.id, title: album.title || '', cover: album.cover || '', trackCount: trackCount || 0, isPaid: !!album.isPaid, isFinished: !!album.isFinished, anchorName: album.anchorName || '', category: album.category || '', lastTrackTitle: '', lastUpdateText: '' }, ...list];
        total = total + 1;
      } else {
        list = list.filter((a) => a.id !== album.id);
        total = Math.max(0, total - 1);
      }
      set({ cloudSubs, subs: { ...store.subs, list, total } });
      showToast(on ? '已订阅「' + (album.title || '').slice(0, 16) + '」（云端同步）' : '已退订「' + (album.title || '').slice(0, 16) + '」');
    }

    // 取消关注主播（云端同步）。
    async function unfollowAnchor(anchor) {
      const r = await cloudWrite('follow', anchor.uid, false);
      if (!r.ok) { cloudFail(r); return; }
      set({
        following: {
          ...store.following,
          list: store.following.list.filter((a) => a.uid !== anchor.uid),
          total: Math.max(0, store.following.total - 1),
        },
      });
      showToast('已取消关注：' + (anchor.nickname || '').slice(0, 16));
    }

    async function startQrLogin() {
      set({ qrStatus: 'loading', qr: null });
      try {
        const res = await jsonPost('/dsh-ximalaya/qr/create', {});
        if (!res || res.ok !== true) throw new Error((res && res.error) || '二维码获取失败');
        set({ qr: res, qrStatus: 'waiting' });
      } catch (err) {
        set({ qrStatus: '', qr: null });
        showToast('二维码获取失败：' + String((err && err.message) || err), false);
      }
    }
    async function pollQr() {
      if (store.qr === null || store.qrStatus !== 'waiting') return;
      try {
        const res = await jsonGet('/dsh-ximalaya/qr/check?qrId=' + encodeURIComponent(store.qr.qrId));
        if (!res || res.ok !== true) return;
        if (res.status === 'success') {
          set({ qr: null, qrStatus: '', loggedIn: true, user: res.user || null });
          showToast('登录成功' + (res.user && res.user.nickname ? '，欢迎 ' + res.user.nickname : ''));
          void loadManifest();
        } else if (res.status === 'expired') {
          set({ qr: null, qrStatus: 'expired' });
        }
      } catch { /* 轮询失败忽略，下次再试 */ }
    }

    // ------------------------------------------------------------------
    // intent 轮询（agent 工具触发的播放/控制）
    // ------------------------------------------------------------------
    async function handleIntent(intent) {
      if (intent === null || typeof intent !== 'object') return;
      const action = intent.action || 'play';
      if (action === 'pause') { audio.pause(); set({ playing: false }); return; }
      if (action === 'resume') {
        unlockAutoplay();
        if (store.current) tryAudioPlay();
        return;
      }
      if (action === 'stop') {
        ++playSequence;
        persistPlayback({ immediate: true });
        started = false;
        try { audio.pause(); } catch (e) {}
        audio.removeAttribute('src'); try { audio.load(); } catch (e) {}
        set({ playing: false, current: null, pendingTrack: null, buffering: false, position: 0, duration: 0 });
        return;
      }
      if (action === 'next') { step(1); return; }
      if (action === 'prev') { step(-1); return; }
      // play：优先 trackId；带 albumId 时顺便把专辑载进面板（保证连续播放上下文）。
      if (typeof intent.trackId === 'number' && intent.trackId > 0) {
        const track = {
          id: intent.trackId,
          title: intent.trackTitle || ('曲目 #' + intent.trackId),
          albumId: intent.albumId || 0,
          albumTitle: intent.albumTitle || '',
          cover: '',
        };
        if (intent.albumId) {
          // 后台静默预载专辑（供连续播放/稍后浏览），不切换当前视图 tab。
          if (store.album?.id !== intent.albumId) void openAlbum(intent.albumId, { silent: true });
        }
        void playTrack(track, intent.albumId ? { id: intent.albumId, title: intent.albumTitle || '' } : null);
        if (store.restored) set({ restored: false });
      }
    }

    // ------------------------------------------------------------------
    // Shared top-right Header Pill & Audio Focus Coordinator (with dsh-music-panel)
    // ------------------------------------------------------------------
    function getAudioHub() {
      if (typeof window === 'undefined') {
        return { activeSource: 'ximalaya', musicPlaying: false, musicHasTrack: false, ximalayaPlaying: false, ximalayaHasTrack: false };
      }
      if (!window.__dshAudioHub__) {
        window.__dshAudioHub__ = {
          activeSource: 'ximalaya',
          musicPlaying: false,
          musicHasTrack: false,
          ximalayaPlaying: false,
          ximalayaHasTrack: false,
        };
      }
      return window.__dshAudioHub__;
    }
    function notifyAudioHub() {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('dsh:audio-hub-change'));
      }
    }
    function syncAudioHub({ claim = false } = {}) {
      const hub = getAudioHub();
      const playing = Boolean(store.playing);
      const hasTrack = Boolean(store.current || store.pendingTrack);
      if (claim) {
        hub.activeSource = 'ximalaya';
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('dsh:audio-claim', { detail: { source: 'ximalaya' } }));
        }
      }
      hub.ximalayaPlaying = playing;
      hub.ximalayaHasTrack = hasTrack;
      notifyAudioHub();
    }
    function resolveHeaderPillOwner(hub) {
      if (hub.ximalayaPlaying && !hub.musicPlaying) return 'ximalaya';
      if (hub.musicPlaying && !hub.ximalayaPlaying) return 'music';
      if (hub.activeSource === 'ximalaya' && hub.ximalayaHasTrack) return 'ximalaya';
      if (hub.activeSource === 'music' && hub.musicHasTrack) return 'music';
      if (hub.ximalayaHasTrack) return 'ximalaya';
      if (hub.musicHasTrack) return 'music';
      return null;
    }

    function HeaderNowPlayingPill() {
      const s = useStore();
      const [, setHubTick] = useState(0);
      useEffect(() => {
        const onUpdate = () => setHubTick((n) => n + 1);
        window.addEventListener('dsh:audio-hub-change', onUpdate);
        return () => window.removeEventListener('dsh:audio-hub-change', onUpdate);
      }, []);
      const cur = s.current || s.pendingTrack;
      const hub = getAudioHub();
      hub.ximalayaPlaying = Boolean(s.playing);
      hub.ximalayaHasTrack = Boolean(cur);
      if (!cur || resolveHeaderPillOwner(hub) !== 'ximalaya') return null;
      const line1 = cur.trackTitle || t('name');
      const dur = s.duration || cur.duration || 0;
      const subParts = [
        dur > 0 || s.position > 0 ? fmtTime(s.position) + (dur > 0 ? ' / ' + fmtTime(dur) : '') : '',
        cur.albumTitle || cur.anchorName || t('name'),
      ].filter(Boolean);
      const line2 = subParts.join(' · ');
      return h('div', { className: 'xmly-header-pill' },
        h('button', {
          type: 'button',
          className: 'xmly-header-pill-main',
          title: '点击打开喜马拉雅页面',
          onClick: () => goTo(),
        },
          cur.cover
            ? h('img', { src: cur.cover, alt: '', className: 'xmly-header-pill-cover' })
            : h('span', { className: 'xmly-header-pill-cover xmly-cover-fallback' }, icon('wave', 14)),
          h('span', { className: 'xmly-header-lines' },
            h('span', { className: 'xmly-header-line-1' }, line1),
            h('span', { className: 'xmly-header-line-2' }, line2))),
        h('div', { className: 'xmly-header-controls' },
          h('button', {
            type: 'button',
            className: 'xmly-header-ctrl-btn',
            title: t('previous'),
            onClick: () => step(-1),
          }, icon('prev', 12)),
          h('button', {
            type: 'button',
            className: 'xmly-header-ctrl-btn',
            title: t(s.playing ? 'pause' : 'play'),
            onClick: togglePlayPause,
          }, icon(s.playing ? 'pause' : 'play', 12)),
          h('button', {
            type: 'button',
            className: 'xmly-header-ctrl-btn',
            title: t('next'),
            onClick: () => step(1),
          }, icon('next', 12))));
    }

    function XimalayaNavBadge({ size = 18 }) {
      const s = useStore();
      return h('span', { className: 'xmly-nav-icon-wrap' },
        icon('wave', size),
        s.playing ? h('span', { className: 'xmly-nav-dot', 'aria-label': t('now') }) : null);
    }

    // ------------------------------------------------------------------
    // Flow-layout player inside the Ximalaya full page.
    // ------------------------------------------------------------------
    function Controls() {
      const s = useStore();
      const cur = s.current;
      const dur = s.duration || cur?.duration || 0;
      const curAlbumId = cur?.albumId || 0;
      const curSkip = getAlbumSkip(curAlbumId);
      const hasSkip = curSkip.intro > 0 || curSkip.outro > 0;
      const control = (name, label, onClick, disabled = false, primary = false) => h('button', {
        key: name, className: 'xmly-player-icon' + (primary ? ' xmly-player-primary' : ''), type: 'button',
        disabled, title: label, 'aria-label': label, onClick,
      }, icon(name, 18));
      const toggle = control(s.playing ? 'pause' : 'play', t(s.playing ? 'pause' : 'play'), togglePlayPause, Boolean(s.pendingTrack && !cur), true);
      return h('footer', { className: 'xmly-player', 'aria-label': t('now') },
        s.error ? h('div', { className: 'xmly-player-alert', role: 'status' }, s.error) : null,
        h('div', { className: 'xmly-player-top' },
          h('div', { className: 'xmly-player-track' },
            cur?.cover ? h('img', { src: cur.cover, alt: '', className: 'xmly-player-cover' }) : h('span', { className: 'xmly-player-cover xmly-cover-fallback' }, icon('wave', 21)),
            h('div', null, h('span', { className: 'xmly-player-track-title', title: cur?.trackTitle }, cur?.trackTitle || t('noTrack')),
              cur?.albumId ? h('button', { type: 'button', className: 'xmly-text-link', onClick: () => void openAlbum(cur.albumId) }, cur.albumTitle || t('album')) : null)),
          h('div', { className: 'xmly-transport' },
            control('prev', t('previous'), () => step(-1), !cur),
            h('button', { className: 'xmly-skip', type: 'button', title: '快退 ' + s.seekStep + ' 秒', disabled: !dur, onClick: () => seekBy(-s.seekStep) }, '−' + s.seekStep),
            toggle,
            h('button', { className: 'xmly-skip', type: 'button', title: '快进 ' + s.seekStep + ' 秒', disabled: !dur, onClick: () => seekBy(s.seekStep) }, '+' + s.seekStep),
            control('next', t('next'), () => step(1), !cur)),
          h('div', { className: 'xmly-player-prefs' },
            curAlbumId > 0 ? h('button', {
              type: 'button',
              className: 'xmly-skip xmly-skip-toggle' + (hasSkip ? ' active' : '') + (s.playerSkipOpen ? ' open' : ''),
              title: '设置当前小说《' + (cur.albumTitle || '') + '》专属跳过片头/片尾',
              onClick: () => set({ playerSkipOpen: !s.playerSkipOpen }),
            }, hasSkip ? ('跳过 头' + curSkip.intro + 's/尾' + curSkip.outro + 's') : '跳过片头/尾') : null,
            h('select', { 'aria-label': t('step'), title: t('step'), value: s.seekStep, onChange: (e) => { const value = Number(e.target.value); set({ seekStep: value }); jsonPost('/dsh-ximalaya/prefs', { prefs: { seekStep: value } }).catch(() => {}); } },
              ...[...new Set([5, 10, 15, 30, 60, s.seekStep])].sort((a,b) => a-b).map((n) => h('option', { key: n, value: n }, n + 's'))),
            h('select', { 'aria-label': t('rate'), title: t('rate'), value: s.rate, onChange: (e) => { const value = Number(e.target.value); audio.playbackRate = value; set({ rate: value }); persistPlayback({ prefsOnly: true }); } },
              ...[.75, 1, 1.25, 1.5, 2].map((n) => h('option', { key: n, value: n }, n + '×'))),
            h('label', { className: 'xmly-volume', title: t('volume') }, icon('volume', 16),
              h('input', { type: 'range', 'aria-label': t('volume'), min: 0, max: 1, step: .05, value: s.volume, onChange: (e) => { const value = Number(e.target.value); audio.volume = value; set({ volume: value }); persistPlayback({ prefsOnly: true }); } })))),
        s.playerSkipOpen && curAlbumId > 0
          ? h('div', { className: 'xmly-player-skip-drawer' },
              h('span', { className: 'xmly-skip-drawer-title', title: cur.albumTitle },
                '《' + ((cur.albumTitle || '当前小说').slice(0, 18)) + '》独立跳过：'),
              h('div', { className: 'xmly-skip-group' },
                h('span', { className: 'xmly-muted' }, '片头'),
                h('button', { type: 'button', className: 'xmly-btn xmly-btn-xs', onClick: () => setAlbumSkip(curAlbumId, { intro: Math.max(0, curSkip.intro - 5) }, { toast: true }) }, '−5s'),
                h('input', {
                  type: 'number', min: 0, max: 600, className: 'xmly-skip-input',
                  'aria-label': '当前小说跳过片头秒数',
                  value: curSkip.intro,
                  onChange: (e) => setAlbumSkip(curAlbumId, { intro: Number(e.target.value) || 0 }, { applyNow: true }),
                }),
                h('span', { className: 'xmly-muted' }, '秒'),
                h('button', { type: 'button', className: 'xmly-btn xmly-btn-xs', onClick: () => setAlbumSkip(curAlbumId, { intro: Math.min(600, curSkip.intro + 5) }, { toast: true, applyNow: true }) }, '+5s'),
                s.position > 0 ? h('button', {
                  type: 'button', className: 'xmly-btn xmly-btn-xs',
                  title: '将当前已播放秒数设为本书片头跳过时长',
                  onClick: () => setAlbumSkip(curAlbumId, { intro: Math.floor(s.position) }, { toast: true }),
                }, '设为当前(' + Math.floor(s.position) + 's)') : null),
              h('div', { className: 'xmly-skip-group' },
                h('span', { className: 'xmly-muted' }, '片尾'),
                h('button', { type: 'button', className: 'xmly-btn xmly-btn-xs', onClick: () => setAlbumSkip(curAlbumId, { outro: Math.max(0, curSkip.outro - 5) }, { toast: true }) }, '−5s'),
                h('input', {
                  type: 'number', min: 0, max: 600, className: 'xmly-skip-input',
                  'aria-label': '当前小说跳过片尾秒数',
                  value: curSkip.outro,
                  onChange: (e) => setAlbumSkip(curAlbumId, { outro: Number(e.target.value) || 0 }),
                }),
                h('span', { className: 'xmly-muted' }, '秒'),
                h('button', { type: 'button', className: 'xmly-btn xmly-btn-xs', onClick: () => setAlbumSkip(curAlbumId, { outro: Math.min(600, curSkip.outro + 5) }, { toast: true }) }, '+5s'),
                dur > s.position && dur - s.position <= 600 ? h('button', {
                  type: 'button', className: 'xmly-btn xmly-btn-xs',
                  title: '将当前剩余秒数设为本书片尾跳过时长',
                  onClick: () => setAlbumSkip(curAlbumId, { outro: Math.max(0, Math.floor(dur - s.position)) }, { toast: true }),
                }, '设为剩余(' + Math.max(0, Math.floor(dur - s.position)) + 's)') : null),
              hasSkip ? h('button', {
                type: 'button', className: 'xmly-btn xmly-btn-xs xmly-btn-ghost',
                onClick: () => setAlbumSkip(curAlbumId, { intro: 0, outro: 0 }, { toast: true }),
              }, '清零') : null)
          : null,
        h('div', { className: 'xmly-timeline' }, h('span', null, fmtTime(s.position)),
          h('input', { type: 'range', 'aria-label': t('progress'), 'aria-valuetext': fmtTime(s.position) + ' / ' + fmtTime(dur),
            min: 0, max: dur || 1, step: .1, value: Math.min(s.position, dur), disabled: !dur,
            onChange: (e) => { const pos = Number(e.target.value); if (audio.readyState) audio.currentTime = pos; else pendingSeek = pos; set({ position: pos }); persistPlayback(); } }),
          h('span', null, fmtTime(dur))));
    }

    function SearchTab() {
      const s = useStore();
      const [kw, setKw] = useState(s.searchKw || '');
      const inputRef = useRef(null);
      useEffect(() => { if (inputRef.current) inputRef.current.focus(); }, []);
      return React.createElement('div', { className: 'xmly-tab-body xmly-search-body' }, [
        React.createElement('div', { key: 'input', className: 'xmly-search-row' }, [
          React.createElement('input', {
            key: 'i', ref: inputRef, className: 'xmly-input', placeholder: '搜专辑 / 播客 / 有声书（如：三体、郭德纲、晓说）',
            value: kw, onChange: (ev) => setKw(ev.target.value),
            'aria-label': '搜索喜马拉雅专辑', onKeyDown: (ev) => { if (ev.key === 'Enter' && !ev.nativeEvent?.isComposing) void doSearch(kw, 1); },
          }),
          React.createElement('button', {
            key: 'b', className: 'xmly-btn xmly-btn-primary', disabled: s.searching,
            onClick: () => void doSearch(kw, 1),
          }, s.searching ? '搜索中…' : '搜索'),
        ]),
        s.history.length > 0 && s.searchResults.length === 0 && !s.searching
          ? React.createElement('div', { key: 'hist', className: 'xmly-history' }, [
              React.createElement('span', { key: 'label', className: 'xmly-muted' }, '最近搜索：'),
              ...s.history.slice(0, 8).map((h) =>
                React.createElement('button', {
                  key: 'h-' + h, className: 'xmly-chip', onClick: () => { setKw(h); void doSearch(h, 1); },
                }, h)),
            ])
          : null,
        s.searchError ? React.createElement('div', { key: 'err', className: 'xmly-error-text' }, s.searchError) : null,
        React.createElement('div', { key: 'list', className: 'xmly-album-list' },
          s.searchResults.length === 0 && !s.searching && !s.searchError
            ? React.createElement('div', { key: 'empty', className: 'xmly-empty' }, '输入关键词开始搜索喜马拉雅内容')
            : s.searchResults.map((a) => React.createElement('div', {
                key: a.id, className: 'xmly-album-card', role: 'button', tabIndex: 0,
                onKeyDown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); void openAlbum(a.id); } }, onClick: () => void openAlbum(a.id),
              }, [
                a.cover ? React.createElement('img', { key: 'c', className: 'xmly-album-cover', src: a.cover, loading: 'lazy', alt: '' }) : React.createElement('div', { key: 'c', className: 'xmly-album-cover xmly-album-cover-ph' }, '🎧'),
                React.createElement('div', { key: 'm', className: 'xmly-album-meta' }, [
                  React.createElement('div', { key: 't', className: 'xmly-album-title', title: a.title },
                    a.title,
                    a.isPaid ? React.createElement('span', { key: 'p', className: 'xmly-badge xmly-badge-paid' }, '付费') : null,
                  ),
                  React.createElement('div', { key: 'a', className: 'xmly-muted' }, (a.anchorName || '') + ' · ' + (a.category || '')),
                  React.createElement('div', { key: 'i', className: 'xmly-album-intro xmly-muted', title: a.intro }, a.intro || ''),
                  React.createElement('div', { key: 's', className: 'xmly-muted xmly-album-stat' }, [
                    React.createElement('span', { key: 'n' }, a.trackCount + ' 集'),
                    React.createElement('span', { key: 'f' }, a.isFinished ? '完结' : '连载'),
                    React.createElement('span', { key: 'p' }, fmtCount(a.playCount) + ' 次播放'),
                  ]),
                ]),
              ])),
        ),
        !s.searchDone && s.searchResults.length > 0
          ? React.createElement('button', {
              key: 'more', className: 'xmly-btn xmly-btn-block', disabled: s.searching,
              onClick: () => void doSearch(s.searchKw, s.searchPage + 1),
            }, s.searching ? '加载中…' : '加载更多（' + fmtCount(s.searchTotal) + ' 个结果）')
          : (s.searchDone && s.searchResults.length > 0
              ? React.createElement('div', { key: 'done', className: 'xmly-empty xmly-empty-thin' }, '共 ' + fmtCount(s.searchTotal) + ' 个结果，已全部加载')
              : null),
      ]);
    }

    function AlbumTab() {
      const s = useStore();
      const [jumpInput, setJumpInput] = useState('');
      if (s.albumLoading) return React.createElement('div', { className: 'xmly-tab-body' }, React.createElement('div', { className: 'xmly-empty' }, '专辑加载中…'));
      if (s.albumError) return React.createElement('div', { className: 'xmly-tab-body' }, [
        React.createElement('div', { key: 'e', className: 'xmly-error-text' }, s.albumError),
        React.createElement('button', { key: 'b', className: 'xmly-btn', onClick: () => set({ tab: 'search' }) }, '返回搜索'),
      ]);
      if (s.album === null) return React.createElement('div', { className: 'xmly-tab-body' }, [
        React.createElement('div', { key: 'e', className: 'xmly-empty' }, '还没有选择专辑'),
        React.createElement('button', { key: 'b', className: 'xmly-btn', onClick: () => set({ tab: 'search' }) }, '去搜索'),
      ]);
      const a = s.album;
      const favActive = s.favs.some((f) => f.id === a.id);
      const pageSize = s.albumPageSize || 50;
      const total = s.albumTotal || s.albumTracks.length;
      const maxPage = Math.max(1, s.albumMaxPageId || Math.ceil(total / pageSize) || 1);
      const curPage = Math.min(maxPage, Math.max(1, s.albumPageId || 1));

      // 计算第 p 页对应的集数范围文案（如正序 "1-50"，倒序 "3434-3385"）
      const pageRangeLabel = (p) => {
        if (s.albumAsc) {
          const start = (p - 1) * pageSize + 1;
          const end = total > 0 ? Math.min(total, p * pageSize) : p * pageSize;
          return start + '-' + Math.max(start, end);
        }
        if (total > 0) {
          const start = Math.max(1, total - (p - 1) * pageSize);
          const end = Math.max(1, total - p * pageSize + 1);
          return start + '-' + end;
        }
        return '第' + p + '页';
      };

      // 两级分组：每 10 页（如 500 集或 1000 集）为一个大段，解决几千集按钮过多问题
      const PAGES_PER_GROUP = 10;
      const groupCount = Math.ceil(maxPage / PAGES_PER_GROUP);
      const activeGroup = Math.min(groupCount - 1, Math.max(0, s.albumGroupIdx || 0));
      const groupStartPage = activeGroup * PAGES_PER_GROUP + 1;
      const groupEndPage = Math.min(maxPage, (activeGroup + 1) * PAGES_PER_GROUP);
      const groupRangeLabel = (gIdx) => {
        const pStart = gIdx * PAGES_PER_GROUP + 1;
        const pEnd = Math.min(maxPage, (gIdx + 1) * PAGES_PER_GROUP);
        if (s.albumAsc) {
          const epStart = (pStart - 1) * pageSize + 1;
          const epEnd = total > 0 ? Math.min(total, pEnd * pageSize) : pEnd * pageSize;
          return epStart + '-' + Math.max(epStart, epEnd);
        }
        if (total > 0) {
          const epStart = Math.max(1, total - (pStart - 1) * pageSize);
          const epEnd = Math.max(1, total - pEnd * pageSize + 1);
          return epStart + '-' + epEnd;
        }
        return '第' + pStart + '-' + pEnd + '页';
      };

      const pagesInGroup = [];
      for (let p = groupStartPage; p <= groupEndPage; p++) pagesInGroup.push(p);

      // 查找本专辑最近一次收听记录（方便一键续听 + 定位）
      const lastInAlbum = s.listeningHistory.find((item) => Number(item.albumId) === Number(a.id));
      const albumSkip = getAlbumSkip(a.id);
      const isCurAlbum = Boolean(s.current && Number(s.current.albumId) === Number(a.id));
      const curDur = s.duration || (isCurAlbum && s.current?.duration) || 0;
      const filterKw = (s.albumFilter || '').trim().toLowerCase();
      const visibleTracks = filterKw
        ? s.albumTracks.filter((t, i) => {
            const ord = t.orderNo || (s.albumAsc ? (curPage - 1) * pageSize + i + 1 : Math.max(1, total - (curPage - 1) * pageSize - i));
            return String(t.title || '').toLowerCase().includes(filterKw) || String(ord).includes(filterKw);
          })
        : s.albumTracks;

      return React.createElement('div', { className: 'xmly-tab-body xmly-album-body' }, [
        React.createElement('div', { key: 'head', className: 'xmly-album-head' }, [
          a.cover ? React.createElement('img', { key: 'c', className: 'xmly-album-cover-lg', src: a.cover, alt: '' }) : React.createElement('div', { key: 'c', className: 'xmly-album-cover-lg xmly-album-cover-ph' }, '🎧'),
          React.createElement('div', { key: 'm', className: 'xmly-album-head-meta' }, [
            React.createElement('div', { key: 't', className: 'xmly-album-title-lg', title: a.title }, a.title),
            React.createElement('div', { key: 'a', className: 'xmly-muted' }, (a.anchorName || '') + (a.category ? ' · ' + a.category : '')),
            React.createElement('div', { key: 's', className: 'xmly-muted' }, (a.isFinished ? '完结' : '连载') + ' · 共 ' + total + ' 集' + (a.isPaid ? ' · 含付费内容' : '')),
            React.createElement('div', { key: 'ops', className: 'xmly-album-ops' }, [
              s.albumTracks.length > 0
                ? React.createElement('button', {
                    key: 'play', className: 'xmly-btn xmly-btn-primary',
                    onClick: () => void playTrack(s.albumTracks[0], { id: a.id, title: a.title }),
                  }, '▶ 播放本页首集')
                : null,
              lastInAlbum
                ? React.createElement('button', {
                    key: 'resume', className: 'xmly-btn xmly-btn-subbed',
                    title: '继续收听上次听到的集数：' + lastInAlbum.title,
                    onClick: () => playHistory(lastInAlbum),
                  }, '⏮ 续听：' + (lastInAlbum.title || '').slice(0, 14) + (lastInAlbum.title && lastInAlbum.title.length > 14 ? '…' : ''))
                : null,
              s.loggedIn
                ? React.createElement('button', {
                    key: 'sub', className: 'xmly-btn' + (s.cloudSubs[a.id] ? ' xmly-btn-subbed' : ''),
                    title: '云端订阅（手机 App「订阅」同步可见）',
                    onClick: () => void toggleSubscribe(a, total),
                  }, s.cloudSubs[a.id] ? '📻 已订阅' : '📻 订阅')
                : null,
              React.createElement('button', {
                key: 'fav', className: 'xmly-btn' + (favActive ? ' xmly-btn-fav' : ''),
                onClick: () => void toggleFav({ id: a.id, title: a.title, cover: a.cover, anchorName: a.anchorName, trackCount: total, category: a.category, isPaid: a.isPaid }),
              }, favActive ? '♥ 已收藏' : '♡ 收藏'),
            ]),
          ]),
        ]),
        a.intro ? React.createElement('div', { key: 'intro', className: 'xmly-album-intro-full xmly-muted', title: a.intro }, a.intro) : null,

        // ---- 本书独立跳过片头 / 片尾设置栏（每部小说各自独立保存） ----
        React.createElement('div', { key: 'skip-bar', className: 'xmly-skip-card' }, [
          React.createElement('div', { key: 'label', className: 'xmly-skip-card-head' }, [
            React.createElement('span', { key: 't', className: 'xmly-skip-card-title' }, '✂️ 本书跳过片头 / 片尾'),
            React.createElement('span', {
              key: 'b',
              className: 'xmly-badge ' + ((albumSkip.intro > 0 || albumSkip.outro > 0) ? 'xmly-badge-vip' : 'xmly-muted'),
            }, (albumSkip.intro > 0 || albumSkip.outro > 0)
              ? ('已启用：片头 ' + albumSkip.intro + 's · 片尾 ' + albumSkip.outro + 's（仅对本书生效）')
              : '未启用（每部小说独立保存）'),
          ]),
          React.createElement('div', { key: 'ctrls', className: 'xmly-skip-card-controls' }, [
            React.createElement('div', { key: 'intro', className: 'xmly-skip-group' }, [
              React.createElement('span', { key: 'l', className: 'xmly-muted' }, '片头跳过'),
              React.createElement('button', {
                key: 'dec', type: 'button', className: 'xmly-btn xmly-btn-xs',
                onClick: () => setAlbumSkip(a.id, { intro: Math.max(0, albumSkip.intro - 5) }, { toast: true }),
              }, '−5s'),
              React.createElement('input', {
                key: 'in', type: 'number', min: 0, max: 600,
                className: 'xmly-skip-input',
                'aria-label': '本书跳过片头秒数',
                value: albumSkip.intro,
                onChange: (ev) => setAlbumSkip(a.id, { intro: Number(ev.target.value) || 0 }, { applyNow: true }),
              }),
              React.createElement('span', { key: 'u', className: 'xmly-muted' }, '秒'),
              React.createElement('button', {
                key: 'inc', type: 'button', className: 'xmly-btn xmly-btn-xs',
                onClick: () => setAlbumSkip(a.id, { intro: Math.min(600, albumSkip.intro + 5) }, { toast: true, applyNow: true }),
              }, '+5s'),
              isCurAlbum && s.position > 0
                ? React.createElement('button', {
                    key: 'cur', type: 'button', className: 'xmly-btn xmly-btn-xs',
                    title: '将当前正在播放的秒数设为本书片头跳过时长',
                    onClick: () => setAlbumSkip(a.id, { intro: Math.floor(s.position) }, { toast: true }),
                  }, '取当前已播(' + Math.floor(s.position) + 's)')
                : null,
            ]),
            React.createElement('div', { key: 'outro', className: 'xmly-skip-group' }, [
              React.createElement('span', { key: 'l', className: 'xmly-muted' }, '片尾跳过'),
              React.createElement('button', {
                key: 'dec', type: 'button', className: 'xmly-btn xmly-btn-xs',
                onClick: () => setAlbumSkip(a.id, { outro: Math.max(0, albumSkip.outro - 5) }, { toast: true }),
              }, '−5s'),
              React.createElement('input', {
                key: 'in', type: 'number', min: 0, max: 600,
                className: 'xmly-skip-input',
                'aria-label': '本书跳过片尾秒数',
                value: albumSkip.outro,
                onChange: (ev) => setAlbumSkip(a.id, { outro: Number(ev.target.value) || 0 }),
              }),
              React.createElement('span', { key: 'u', className: 'xmly-muted' }, '秒'),
              React.createElement('button', {
                key: 'inc', type: 'button', className: 'xmly-btn xmly-btn-xs',
                onClick: () => setAlbumSkip(a.id, { outro: Math.min(600, albumSkip.outro + 5) }, { toast: true }),
              }, '+5s'),
              isCurAlbum && curDur > s.position && curDur - s.position <= 600
                ? React.createElement('button', {
                    key: 'rem', type: 'button', className: 'xmly-btn xmly-btn-xs',
                    title: '将当前单集剩余秒数设为本书片尾跳过时长',
                    onClick: () => setAlbumSkip(a.id, { outro: Math.max(0, Math.floor(curDur - s.position)) }, { toast: true }),
                  }, '取当前剩余(' + Math.max(0, Math.floor(curDur - s.position)) + 's)')
                : null,
            ]),
            (albumSkip.intro > 0 || albumSkip.outro > 0)
              ? React.createElement('button', {
                  key: 'reset', type: 'button', className: 'xmly-btn xmly-btn-xs xmly-btn-ghost',
                  onClick: () => setAlbumSkip(a.id, { intro: 0, outro: 0 }, { toast: true }),
                }, '重置清零')
              : null,
          ]),
        ]),

        // ---- 选集工具栏：选集折叠 / 正序倒序 / 每页集数 / 集数直达 / 本页过滤 ----
        React.createElement('div', { key: 'toolbar', className: 'xmly-ep-toolbar' }, [
          React.createElement('div', { key: 'left', className: 'xmly-ep-toolbar-left' }, [
            React.createElement('button', {
              key: 'toggle', type: 'button',
              className: 'xmly-btn xmly-btn-sm' + (s.albumPickerOpen ? ' xmly-btn-subbed' : ''),
              onClick: () => set({ albumPickerOpen: !s.albumPickerOpen }),
            }, '选集 ' + pageRangeLabel(curPage) + ' (' + curPage + '/' + maxPage + '页) ' + (s.albumPickerOpen ? '▴' : '▾')),
            React.createElement('div', { key: 'sort', className: 'xmly-ep-pill-group', role: 'group', 'aria-label': '排序方式' }, [
              React.createElement('button', {
                key: 'asc', type: 'button',
                className: 'xmly-ep-pill-btn' + (s.albumAsc ? ' active' : ''),
                disabled: s.albumMore,
                onClick: () => { if (!s.albumAsc) void loadAlbumPage(1, { asc: true }); },
              }, '正序 ↑'),
              React.createElement('button', {
                key: 'desc', type: 'button',
                className: 'xmly-ep-pill-btn' + (!s.albumAsc ? ' active' : ''),
                disabled: s.albumMore,
                onClick: () => { if (s.albumAsc) void loadAlbumPage(1, { asc: false }); },
              }, '倒序 ↓'),
            ]),
            React.createElement('div', { key: 'size', className: 'xmly-ep-pill-group', role: 'group', 'aria-label': '每页集数' },
              [50, 100].map((sz) => React.createElement('button', {
                key: sz, type: 'button',
                className: 'xmly-ep-pill-btn' + (pageSize === sz ? ' active' : ''),
                disabled: s.albumMore,
                onClick: () => {
                  if (pageSize !== sz) {
                    const firstEp = (curPage - 1) * pageSize + 1;
                    const newPage = Math.max(1, Math.ceil(firstEp / sz));
                    void loadAlbumPage(newPage, { pageSize: sz });
                  }
                },
              }, sz + '集/页'))),
          ]),
          React.createElement('div', { key: 'right', className: 'xmly-ep-toolbar-right' }, [
            React.createElement('div', { key: 'jump', className: 'xmly-ep-jump' }, [
              React.createElement('input', {
                key: 'in', type: 'number', min: 1, max: total || undefined,
                className: 'xmly-ep-jump-input',
                placeholder: '跳至第几集 (1-' + total + ')',
                'aria-label': '输入集数直达',
                value: jumpInput,
                onChange: (ev) => setJumpInput(ev.target.value),
                onKeyDown: (ev) => {
                  if (ev.key === 'Enter') {
                    ev.preventDefault();
                    void jumpToEpisode(jumpInput, { autoPlay: false });
                  }
                },
              }),
              React.createElement('button', {
                key: 'go', type: 'button', className: 'xmly-btn xmly-btn-sm',
                disabled: s.albumMore || !String(jumpInput).trim(),
                title: '跳转到该集所在页并高亮定位',
                onClick: () => void jumpToEpisode(jumpInput, { autoPlay: false }),
              }, '定位'),
              React.createElement('button', {
                key: 'play', type: 'button', className: 'xmly-btn xmly-btn-sm xmly-btn-primary',
                disabled: s.albumMore || !String(jumpInput).trim(),
                title: '跳转到该集并立即播放',
                onClick: () => void jumpToEpisode(jumpInput, { autoPlay: true }),
              }, '▶ 直播'),
            ]),
            React.createElement('input', {
              key: 'filter', type: 'search',
              className: 'xmly-ep-filter-input',
              placeholder: '筛选本页标题/集号…',
              'aria-label': '筛选本页标题或集号',
              value: s.albumFilter || '',
              onChange: (ev) => set({ albumFilter: ev.target.value }),
            }),
          ]),
        ]),

        // ---- 两级分段选集器（千集大段 + 50/100集子区间，一键直达任意段） ----
        s.albumPickerOpen && maxPage > 1
          ? React.createElement('div', { key: 'picker', className: 'xmly-ep-picker' }, [
              groupCount > 1
                ? React.createElement('div', { key: 'groups', className: 'xmly-ep-groups', role: 'tablist', 'aria-label': '大区间分段' },
                    Array.from({ length: groupCount }, (_, gIdx) => {
                      const containsCurrent = curPage >= gIdx * PAGES_PER_GROUP + 1 && curPage <= (gIdx + 1) * PAGES_PER_GROUP;
                      return React.createElement('button', {
                        key: 'g-' + gIdx, type: 'button',
                        className: 'xmly-ep-group-tab' + (activeGroup === gIdx ? ' active' : '') + (containsCurrent ? ' current' : ''),
                        onClick: () => set({ albumGroupIdx: gIdx }),
                      }, groupRangeLabel(gIdx) + ' 集');
                    }))
                : null,
              React.createElement('div', { key: 'grid', className: 'xmly-ep-grid', role: 'group', 'aria-label': '选集区间' },
                pagesInGroup.map((p) => React.createElement('button', {
                  key: 'p-' + p, type: 'button',
                  className: 'xmly-ep-chip' + (p === curPage ? ' active' : ''),
                  disabled: s.albumMore,
                  onClick: () => { if (p !== curPage) void loadAlbumPage(p); },
                }, pageRangeLabel(p)))),
            ])
          : null,

        s.albumMore
          ? React.createElement('div', { key: 'loading-bar', className: 'xmly-ep-loading' }, '正在切换至第 ' + pageRangeLabel(curPage) + ' 集…')
          : null,

        React.createElement('div', { key: 'list', className: 'xmly-track-list' + (s.albumMore ? ' is-loading' : '') },
          visibleTracks.map((t, i) => {
            const active = s.current && Number(s.current.trackId) === Number(t.id);
            const highlighted = s.albumHighlightTrackId && Number(s.albumHighlightTrackId) === Number(t.id);
            const orderNum = t.orderNo || (s.albumAsc
              ? (curPage - 1) * pageSize + i + 1
              : Math.max(1, total - (curPage - 1) * pageSize - i));
            return React.createElement('div', {
              key: t.id,
              'data-track-id': t.id,
              'data-order-no': orderNum,
              className: 'xmly-track-row' + (active ? ' active' : '') + (highlighted ? ' highlight' : ''),
              role: 'button', tabIndex: 0,
              onKeyDown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); void playTrack(t, { id: a.id, title: a.title }); } },
              onClick: () => void playTrack(t, { id: a.id, title: a.title }),
            }, [
              React.createElement('span', { key: 'i', className: 'xmly-track-idx' }, active && s.playing ? '♪' : orderNum),
              React.createElement('span', { key: 't', className: 'xmly-track-title', title: t.title }, t.title),
              t.isPaid && !t.isFree ? React.createElement('span', { key: 'v', className: 'xmly-badge xmly-badge-vip' }, t.isAuthorized ? '可播' : 'VIP') : null,
              React.createElement('span', { key: 'd', className: 'xmly-track-dur xmly-muted' }, fmtTime(t.duration)),
            ]);
          })),
        visibleTracks.length === 0
          ? React.createElement('div', { key: 'empty', className: 'xmly-empty xmly-empty-thin' },
              filterKw ? '本页没有匹配「' + s.albumFilter + '」的曲目，可清空筛选或用上方「跳至第几集」跨页定位' : '该专辑暂无曲目')
          : null,

        // ---- 底部分页导航栏 ----
        maxPage > 1
          ? React.createElement('div', { key: 'pager', className: 'xmly-ep-pager' }, [
              React.createElement('button', {
                key: 'first', type: 'button', className: 'xmly-btn xmly-btn-sm',
                disabled: s.albumMore || curPage <= 1,
                onClick: () => void loadAlbumPage(1, { scrollToTop: true }),
              }, '« 首页'),
              React.createElement('button', {
                key: 'prev', type: 'button', className: 'xmly-btn xmly-btn-sm',
                disabled: s.albumMore || curPage <= 1,
                onClick: () => void loadAlbumPage(curPage - 1, { scrollToTop: true }),
              }, '‹ 上一页'),
              React.createElement('span', { key: 'info', className: 'xmly-ep-pager-info xmly-muted' },
                '第 ' + curPage + ' / ' + maxPage + ' 页（' + pageRangeLabel(curPage) + ' 集 · 共 ' + total + ' 集）'),
              React.createElement('button', {
                key: 'next', type: 'button', className: 'xmly-btn xmly-btn-sm',
                disabled: s.albumMore || curPage >= maxPage,
                onClick: () => void loadAlbumPage(curPage + 1, { scrollToTop: true }),
              }, '下一页 ›'),
              React.createElement('button', {
                key: 'last', type: 'button', className: 'xmly-btn xmly-btn-sm',
                disabled: s.albumMore || curPage >= maxPage,
                onClick: () => void loadAlbumPage(maxPage, { scrollToTop: true }),
              }, '末页 »'),
            ])
          : null,
      ]);
    }

    function MineTab() {
      const s = useStore();
      useEffect(() => {
        if (!s.loggedIn && s.qr === null && s.qrStatus !== 'loading' && s.qrStatus !== 'expired') {
          void startQrLogin();
        }
      }, [s.loggedIn]);
      useEffect(() => {
        if (!s.loggedIn && s.qr !== null) {
          const t = setInterval(() => { void pollQr(); }, 2500);
          return () => clearInterval(t);
        }
      }, [s.loggedIn, s.qr && s.qr.qrId]);
      // 登录后按当前分段懒加载（翻段/登录成功都会触发）。
      useEffect(() => {
        if (!s.loggedIn) return;
        if (s.mineSeg === 'likes' && !s.likesLoaded && !s.likes.loading) void loadLikes(1);
        if (s.mineSeg === 'subs' && !s.subsLoaded && !s.subs.loading) void loadSubs(1);
        if (s.mineSeg === 'anchors' && !s.followingLoaded && !s.following.loading) void loadFollowing(1);
      }, [s.loggedIn, s.mineSeg]);

      const loginHint = (what) => React.createElement('div', { className: 'xmly-empty xmly-empty-thin' },
        '扫码登录后即可查看' + what);

      // 分段内容
      let segBody = null;
      if (s.mineSeg === 'likes') {
        segBody = !s.loggedIn
          ? loginHint('收藏的声音')
          : React.createElement('div', { key: 'likes' }, [
              s.likes.error ? React.createElement('div', { key: 'err', className: 'xmly-error-text' }, s.likes.error) : null,
              s.likes.loading && s.likes.list.length === 0
                ? React.createElement('div', { key: 'ld', className: 'xmly-empty xmly-empty-thin' }, '加载中…')
                : null,
              !s.likes.loading && s.likes.list.length === 0 && !s.likes.error
                ? React.createElement('div', { key: 'e', className: 'xmly-empty xmly-empty-thin' }, '还没有收藏的声音：在播放页/声音页点 ♥ 即可收藏')
                : React.createElement('div', { key: 'list', className: 'xmly-like-list' },
                    s.likes.list.map((t) => {
                      const active = s.current && s.current.trackId === t.id;
                      return React.createElement('div', {
                        key: t.id, className: 'xmly-like-row' + (active ? ' active' : ''),
                        onClick: () => void playTrack(t, t.albumId ? { id: t.albumId, title: t.albumTitle } : null),
                        title: '点击播放：' + t.title,
                      }, [
                        t.cover
                          ? React.createElement('img', { key: 'c', className: 'xmly-like-cover', src: t.cover, loading: 'lazy', alt: '' })
                          : React.createElement('div', { key: 'c', className: 'xmly-like-cover xmly-album-cover-ph' }, '🎵'),
                        React.createElement('div', { key: 'm', className: 'xmly-like-meta' }, [
                          React.createElement('div', { key: 't', className: 'xmly-like-title' }, [
                            React.createElement('span', { key: 'n', className: 'xmly-like-title-text' }, t.title),
                            t.isPaid ? React.createElement('span', { key: 'p', className: 'xmly-badge xmly-badge-paid' }, '付费') : null,
                            t.isVideo ? React.createElement('span', { key: 'v', className: 'xmly-badge' }, '视频') : null,
                          ]),
                          React.createElement('div', { key: 'a', className: 'xmly-muted xmly-like-sub' },
                            (t.albumTitle || '未知专辑') + ' · ' + (t.anchorName || '')),
                          React.createElement('div', { key: 's', className: 'xmly-muted xmly-like-sub' },
                            (t.durationText || fmtTime(t.duration)) + (t.playCount ? ' · ' + fmtCount(t.playCount) + ' 次播放' : '') + (t.createdAtText ? ' · ' + t.createdAtText : '')),
                        ]),
                        React.createElement('span', { key: 'p', className: 'xmly-like-play' }, active && s.playing ? '♪' : '▶'),
                        React.createElement('button', {
                          key: 'x', className: 'xmly-bar-btn xmly-cloud-op', title: '取消收藏（云端同步，手机同步移除）',
                          onClick: (ev) => { ev.stopPropagation(); void unlikeTrack(t); },
                        }, '✕'),
                      ]);
                    })),
              s.likes.hasMore
                ? React.createElement('button', {
                    key: 'more', className: 'xmly-btn xmly-btn-block', disabled: s.likes.loading,
                    onClick: () => void loadLikes(s.likes.pageNum + 1),
                  }, s.likes.loading ? '加载中…' : '加载更多（共 ' + s.likes.total + ' 条）')
                : (s.likes.list.length > 0
                    ? React.createElement('div', { key: 'done', className: 'xmly-empty xmly-empty-thin' }, '共收藏 ' + s.likes.total + ' 条声音')
                    : null),
            ]);
      } else if (s.mineSeg === 'subs') {
        segBody = !s.loggedIn
          ? loginHint('订阅的专辑')
          : React.createElement('div', { key: 'subs' }, [
              s.subs.error ? React.createElement('div', { key: 'err', className: 'xmly-error-text' }, s.subs.error) : null,
              s.subs.loading && s.subs.list.length === 0
                ? React.createElement('div', { key: 'ld', className: 'xmly-empty xmly-empty-thin' }, '加载中…')
                : null,
              !s.subs.loading && s.subs.list.length === 0 && !s.subs.error
                ? React.createElement('div', { key: 'e', className: 'xmly-empty xmly-empty-thin' }, '还没有订阅专辑：在专辑页点「订阅」即可')
                : React.createElement('div', { key: 'list', className: 'xmly-album-list' },
                    s.subs.list.map((a) => React.createElement('div', {
                      key: a.id, className: 'xmly-album-card', role: 'button', tabIndex: 0,
                onKeyDown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); void openAlbum(a.id); } }, onClick: () => void openAlbum(a.id),
                      title: '打开专辑：' + a.title,
                    }, [
                      a.cover
                        ? React.createElement('img', { key: 'c', className: 'xmly-album-cover', src: a.cover, loading: 'lazy', alt: '' })
                        : React.createElement('div', { key: 'c', className: 'xmly-album-cover xmly-album-cover-ph' }, '🎧'),
                      React.createElement('div', { key: 'm', className: 'xmly-album-meta' }, [
                        React.createElement('div', { key: 't', className: 'xmly-album-title' },
                          a.title,
                          a.isPaid ? React.createElement('span', { key: 'p', className: 'xmly-badge xmly-badge-paid' }, '付费') : null),
                        React.createElement('div', { key: 'a', className: 'xmly-muted' },
                          (a.anchorName || '') + (a.category ? ' · ' + a.category : '') + ' · ' + a.trackCount + ' 集' + (a.isFinished ? ' · 完结' : '')),
                        a.lastTrackTitle
                          ? React.createElement('div', { key: 'u', className: 'xmly-muted xmly-like-sub', title: a.lastTrackTitle },
                              '最新：' + (a.lastUpdateText ? a.lastUpdateText + ' · ' : '') + a.lastTrackTitle)
                          : null,
                      ]),
                      React.createElement('button', {
                        key: 'x', className: 'xmly-bar-btn xmly-cloud-op', title: '退订（云端同步，手机同步移除）',
                        onClick: (ev) => { ev.stopPropagation(); void toggleSubscribe(a, a.trackCount); },
                      }, '退订'),
                    ]))),
              s.subs.hasMore
                ? React.createElement('button', {
                    key: 'more', className: 'xmly-btn xmly-btn-block', disabled: s.subs.loading,
                    onClick: () => void loadSubs(s.subs.page + 1),
                  }, s.subs.loading ? '加载中…' : '加载更多（共 ' + s.subs.total + ' 张）')
                : (s.subs.list.length > 0
                    ? React.createElement('div', { key: 'done', className: 'xmly-empty xmly-empty-thin' }, '共订阅 ' + s.subs.total + ' 张专辑')
                    : null),
            ]);
      } else if (s.mineSeg === 'anchors') {
        segBody = !s.loggedIn
          ? loginHint('已关注的主播')
          : React.createElement('div', { key: 'anchors' }, [
              s.following.error ? React.createElement('div', { key: 'err', className: 'xmly-error-text' }, s.following.error) : null,
              s.following.loading && s.following.list.length === 0
                ? React.createElement('div', { key: 'ld', className: 'xmly-empty xmly-empty-thin' }, '加载中…')
                : null,
              !s.following.loading && s.following.list.length === 0 && !s.following.error
                ? React.createElement('div', { key: 'e', className: 'xmly-empty xmly-empty-thin' }, '还没有关注任何主播：去主播页点「+ 关注」')
                : React.createElement('div', { key: 'list', className: 'xmly-anchor-list' },
                    s.following.list.map((a) => React.createElement('div', {
                      key: a.uid, className: 'xmly-anchor-card', onClick: () => void openAnchor(a),
                      title: '查看「' + a.nickname + '」的专辑',
                    }, [
                      a.cover
                        ? React.createElement('img', { key: 'c', className: 'xmly-anchor-avatar', src: a.cover, loading: 'lazy', alt: '' })
                        : React.createElement('div', { key: 'c', className: 'xmly-anchor-avatar xmly-album-cover-ph' }, (a.nickname || '主').slice(0, 1)),
                      React.createElement('div', { key: 'm', className: 'xmly-anchor-meta' }, [
                        React.createElement('div', { key: 'n', className: 'xmly-anchor-name' }, a.nickname || ('主播 #' + a.uid)),
                        React.createElement('div', { key: 'd', className: 'xmly-muted xmly-like-sub', title: a.description || a.ptitle }, a.description || a.ptitle || ''),
                        React.createElement('div', { key: 's', className: 'xmly-muted xmly-like-sub' },
                          fmtCount(a.fansCount) + ' 粉丝 · ' + a.albumCount + ' 专辑 · ' + fmtCount(a.trackCount) + ' 声音'),
                      ]),
                      React.createElement('span', { key: 'go', className: 'xmly-anchor-go' }, '›'),
                      React.createElement('button', {
                        key: 'x', className: 'xmly-bar-btn xmly-cloud-op', title: '取消关注（云端同步，手机同步移除）',
                        onClick: (ev) => { ev.stopPropagation(); void unfollowAnchor(a); },
                      }, '取关'),
                    ]))),
              s.following.hasMore
                ? React.createElement('button', {
                    key: 'more', className: 'xmly-btn xmly-btn-block', disabled: s.following.loading,
                    onClick: () => void loadFollowing(s.following.page + 1),
                  }, s.following.loading ? '加载中…' : '加载更多（共 ' + s.following.total + ' 位）')
                : (s.following.list.length > 0
                    ? React.createElement('div', { key: 'done', className: 'xmly-empty xmly-empty-thin' }, '共关注 ' + s.following.total + ' 位主播')
                    : null),
            ]);
      } else {
        segBody = React.createElement('div', { key: 'albums' }, [
          s.favs.length === 0
            ? React.createElement('div', { key: 'e', className: 'xmly-empty xmly-empty-thin' }, '在专辑详情里点「♡ 收藏」添加')
            : React.createElement('div', { key: 'list', className: 'xmly-album-list' },
                s.favs.map((f) => React.createElement('div', { key: f.id, className: 'xmly-album-card', onClick: () => void openAlbum(f.id) }, [
                  f.cover ? React.createElement('img', { key: 'c', className: 'xmly-album-cover', src: f.cover, loading: 'lazy', alt: '' }) : React.createElement('div', { key: 'c', className: 'xmly-album-cover xmly-album-cover-ph' }, '🎧'),
                  React.createElement('div', { key: 'm', className: 'xmly-album-meta' }, [
                    React.createElement('div', { key: 't', className: 'xmly-album-title' }, f.title),
                    React.createElement('div', { key: 'a', className: 'xmly-muted' }, (f.anchorName || '') + ' · ' + (f.trackCount || 0) + ' 集'),
                  ]),
                  React.createElement('button', {
                    key: 'x', className: 'xmly-bar-btn', title: '取消收藏',
                    onClick: (ev) => { ev.stopPropagation(); void toggleFav(f); },
                  }, '✕'),
                ]))),
        ]);
      }

      return React.createElement('div', { className: 'xmly-tab-body xmly-mine-body' }, [
        React.createElement('div', { key: 'login', className: 'xmly-login-box' },
          s.loggedIn
            ? React.createElement('div', { key: 'u', className: 'xmly-user-row' }, [
                React.createElement('span', { key: 'a', className: 'xmly-avatar' }, (s.user && s.user.nickname ? s.user.nickname.slice(0, 1) : '喜')),
                React.createElement('div', { key: 'm', className: 'xmly-user-meta' }, [
                  React.createElement('div', { key: 'n', className: 'xmly-user-name' }, (s.user && s.user.nickname) || '已登录',
                    s.user && s.user.isVip ? React.createElement('span', { key: 'v', className: 'xmly-badge xmly-badge-vip' }, 'VIP') : null),
                  React.createElement('div', { key: 'd', className: 'xmly-muted' }, s.user && s.user.isVip ? '会员生效中，可播会员免费内容' : '普通账号（VIP/已购内容可播）'),
                ]),
                React.createElement('button', {
                  key: 'out', className: 'xmly-btn xmly-btn-ghost',
                  onClick: async () => {
                    await jsonPost('/dsh-ximalaya/logout', {});
                    set({
                      loggedIn: false, user: null,
                      likes: { list: [], total: 0, pageNum: 1, hasMore: false, loading: false, error: '' }, likesLoaded: false,
                      subs: { list: [], total: 0, page: 1, hasMore: false, loading: false, error: '' }, subsLoaded: false,
                      following: { list: [], total: 0, page: 1, hasMore: false, loading: false, error: '' }, followingLoaded: false,
                      cloudSubs: {},
                    });
                    showToast('已退出登录');
                  },
                }, '退出'),
              ])
            : React.createElement('div', { key: 'q', className: 'xmly-qr-box' }, [
                s.qr !== null
                  ? React.createElement('img', { key: 'img', className: 'xmly-qr-img', src: s.qr.imageDataUrl, alt: '登录二维码' })
                  : React.createElement('div', { key: 'ph', className: 'xmly-qr-img xmly-qr-ph' }, s.qrStatus === 'loading' ? '生成中…' : '已过期'),
                React.createElement('div', { key: 'hint', className: 'xmly-muted' }, [
                  '打开喜马拉雅 App 扫码登录，解锁 VIP / 已购内容',
                  React.createElement('div', { key: 'st', className: 'xmly-qr-status' },
                    s.qrStatus === 'expired' ? '二维码已过期，' : (s.qrStatus === 'waiting' ? '等待扫码… ' : '')),
                  s.qrStatus === 'expired'
                    ? React.createElement('button', { key: 'r', className: 'xmly-btn xmly-btn-sm', onClick: () => void startQrLogin() }, '刷新二维码')
                    : null,
                ]),
              ]),
        ),
        React.createElement('div', { key: 'seg', className: 'xmly-seg-row' }, [
          React.createElement('button', {
            key: 'l', className: 'xmly-seg-btn' + (s.mineSeg === 'likes' ? ' active' : ''),
            onClick: () => set({ mineSeg: 'likes' }),
          }, '♥ 声音'),
          React.createElement('button', {
            key: 'sub', className: 'xmly-seg-btn' + (s.mineSeg === 'subs' ? ' active' : ''),
            onClick: () => set({ mineSeg: 'subs' }),
          }, '📻 订阅'),
          React.createElement('button', {
            key: 'a', className: 'xmly-seg-btn' + (s.mineSeg === 'anchors' ? ' active' : ''),
            onClick: () => set({ mineSeg: 'anchors' }),
          }, '👤 主播'),
          React.createElement('button', {
            key: 'b', className: 'xmly-seg-btn' + (s.mineSeg === 'albums' ? ' active' : ''),
            onClick: () => set({ mineSeg: 'albums' }),
          }, '★ 专辑'),
        ]),
        segBody,
      ]);
    }

    function AnchorTab() {
      const s = useStore();
      const a = s.anchorView;
      if (a === null) return React.createElement('div', { className: 'xmly-tab-body' },
        React.createElement('div', { className: 'xmly-empty' }, '还没有选择主播，去「我的 → 关注的主播」看看'));
      return React.createElement('div', { className: 'xmly-tab-body xmly-anchor-body' }, [
        React.createElement('div', { key: 'head', className: 'xmly-anchor-head' }, [
          a.cover
            ? React.createElement('img', { key: 'c', className: 'xmly-anchor-avatar-lg', src: a.cover, alt: '' })
            : React.createElement('div', { key: 'c', className: 'xmly-anchor-avatar-lg xmly-album-cover-ph' }, (a.nickname || '主').slice(0, 1)),
          React.createElement('div', { key: 'm', className: 'xmly-album-head-meta' }, [
            React.createElement('div', { key: 'n', className: 'xmly-anchor-name-lg' }, a.nickname || ('主播 #' + a.uid)),
            React.createElement('div', { key: 's', className: 'xmly-muted' },
              fmtCount(a.fansCount) + ' 粉丝 · ' + a.albumCount + ' 专辑 · ' + fmtCount(a.trackCount) + ' 声音'),
            React.createElement('button', {
              key: 'back', className: 'xmly-btn xmly-btn-sm xmly-btn-ghost',
              onClick: () => set({ tab: 'mine', mineSeg: 'anchors' }),
            }, '‹ 返回关注列表'),
          ]),
        ]),
        a.description ? React.createElement('div', { key: 'd', className: 'xmly-muted xmly-anchor-desc' }, a.description) : null,
        s.anchorError ? React.createElement('div', { key: 'err', className: 'xmly-error-text' }, s.anchorError) : null,
        s.anchorLoading
          ? React.createElement('div', { key: 'ld', className: 'xmly-empty' }, '主播专辑加载中…')
          : (s.anchorAlbums.length === 0
              ? React.createElement('div', { key: 'e', className: 'xmly-empty' }, '该主播暂无公开专辑')
              : React.createElement('div', { key: 'list', className: 'xmly-album-list' },
                  s.anchorAlbums.map((al) => React.createElement('div', {
                    key: al.id, className: 'xmly-album-card', onClick: () => void openAlbum(al.id),
                  }, [
                    al.cover ? React.createElement('img', { key: 'c', className: 'xmly-album-cover', src: al.cover, loading: 'lazy', alt: '' }) : React.createElement('div', { key: 'c', className: 'xmly-album-cover xmly-album-cover-ph' }, '🎧'),
                    React.createElement('div', { key: 'm', className: 'xmly-album-meta' }, [
                      React.createElement('div', { key: 't', className: 'xmly-album-title' },
                        al.title,
                        al.isPaid ? React.createElement('span', { key: 'p', className: 'xmly-badge xmly-badge-paid' }, '付费') : null),
                      React.createElement('div', { key: 'a', className: 'xmly-muted' },
                        (al.isFinished ? '完结' : '连载') + ' · ' + al.trackCount + ' 集' + (al.playCount ? ' · ' + fmtCount(al.playCount) + ' 次播放' : '')),
                    ]),
                  ])))),
        !s.anchorLoading && s.anchorTotal > s.anchorAlbums.length && s.anchorAlbums.length > 0
          ? React.createElement('div', { key: 'more', className: 'xmly-empty xmly-empty-thin' },
              '已显示 ' + s.anchorAlbums.length + ' / ' + s.anchorTotal + ' 个专辑（网页端查看更多）')
          : null,
      ]);
    }

    function playHistory(item) {
      if (item.albumId && store.album?.id !== item.albumId) void openAlbum(item.albumId, { silent: true });
      void playTrack({ id: item.trackId, title: item.title, cover: item.cover, anchorName: item.anchorName, duration: item.duration },
        { id: item.albumId, title: item.albumTitle }, { position: item.completed ? 0 : item.currentTime });
    }
    async function refreshListening() {
      set({ historyLoading: true, historyError: false });
      const start = historyRevision;
      try {
        const res = await jsonGet('/dsh-ximalaya/listening-history');
        if (!res.ok || !Array.isArray(res.items)) throw new Error('history unavailable');
        if (historyRevision === start) set({ listeningHistory: res.items });
      } catch {
        if (historyRevision === start) set({ historyError: true });
      } finally {
        set({ historyLoading: false });
      }
    }
    function HistoryTab() {
      const s = useStore();
      useEffect(() => { void refreshListening(); }, []);
      const date = new Intl.DateTimeFormat(document.documentElement.lang || 'zh-CN', { dateStyle: 'medium', timeStyle: 'short' });
      return h('section', { className: 'xmly-history-page', 'aria-label': t('history') },
        h('header', { className: 'xmly-section-heading' }, h('div', null,
          h('h2', null, t('history')), h('p', null, t('local'))), h('span', { className: 'xmly-history-count' }, s.listeningHistory.length)),
        s.historyError ? h('div', { className: 'xmly-error-text', role: 'status' }, t('offline'), ' ', h('button', { type: 'button', className: 'xmly-btn', onClick: refreshListening }, t('reload'))) : null,
        s.historyLoading && !s.listeningHistory.length ? h('div', { className: 'xmly-empty', role: 'status' }, t('waiting')) : null,
        !s.listeningHistory.length && !s.historyLoading && !s.historyError ? h('div', { className: 'xmly-history-empty' },
          icon('history', 32), h('h3', null, t('empty')), h('p', null, t('emptyHelp')),
          h('button', { type: 'button', className: 'xmly-btn xmly-btn-primary', onClick: () => set({ tab: 'search' }) }, t('discover'))) : null,
        h('ul', { className: 'xmly-history-list' }, ...s.listeningHistory.map((item) => {
          const active = s.current?.trackId === item.trackId;
          const progress = item.completed ? 100 : item.duration ? Math.min(100, item.currentTime / item.duration * 100) : 0;
          const label = active && s.playing ? 'pause' : item.completed ? 'replay' : item.currentTime > 0 ? 'resume' : 'play';
          return h('li', { className: 'xmly-history-item' + (active ? ' active' : ''), key: item.trackId },
            item.cover ? h('img', { src: item.cover, alt: '', loading: 'lazy', className: 'xmly-history-cover' }) : h('div', { className: 'xmly-history-cover xmly-cover-fallback' }, icon('wave', 22)),
            h('div', { className: 'xmly-history-info' },
              h('strong', { title: item.title }, item.title),
              h('span', { className: 'xmly-history-sub' }, [item.albumTitle, item.anchorName].filter(Boolean).join(' · ')),
              h('div', { className: 'xmly-history-progress' }, h('progress', { max: 100, value: progress, 'aria-label': t('progress') }),
                h('span', null, item.completed ? t('completed') : t('playedAt') + ' ' + fmtTime(item.currentTime) + (item.duration ? ' / ' + fmtTime(item.duration) : '')))),
            item.updatedAt ? h('time', { dateTime: new Date(item.updatedAt).toISOString(), className: 'xmly-history-date' }, date.format(item.updatedAt)) : null,
            h('button', { type: 'button', className: 'xmly-btn xmly-listen-button', onClick: () => {
              if (active && s.playing) audio.pause(); else playHistory(item);
            } }, icon(label === 'pause' ? 'pause' : 'play', 15), t(label)));
        })));
    }
    function DiscoverHero({ item }) {
      return h('section', { className: 'xmly-hero' },
        h('div', { className: 'xmly-hero-copy' }, h('span', { className: 'xmly-eyebrow' }, '01 / ' + t('listen')),
          h('h2', null, t('heading')), h('p', null, t('sub')),
          item ? h('button', { type: 'button', className: 'xmly-hero-resume', onClick: () => set({ tab: 'history' }) },
            icon('history', 16), h('span', null, t('latest') + ' · ' + item.title), icon('arrow', 16)) : null),
        h('svg', { viewBox: '0 0 364 215', className: 'xmly-hero-art', fill: 'none', 'aria-hidden': true },
          ...[44, 63, 82, 101, 120].map((r) => h('circle', { key: r, cx: 232, cy: 108, r, stroke: 'currentColor', opacity: r === 82 ? .6 : .25 })),
          h('path', { d: 'M40 108h72m239 0h13M232 0v38m0 140v37', stroke: 'currentColor', opacity: .34 }),
          h('path', { d: 'M160 108h12l8-16 12 32 13-55 13 78 16-105 15 114 14-79 12 50 11-35 9 16h14', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }),
          h('circle', { cx: 232, cy: 26, r: 4.5, fill: 'currentColor' }), h('circle', { cx: 294, cy: 161, r: 3, fill: 'currentColor' })));
    }
    function PlayerPage() {
      const s = useStore();
      const scroller = useRef(null);
      useEffect(() => { if (scroller.current) scroller.current.scrollTop = 0; }, [s.tab]);
      useEffect(() => {
        const hub = getAudioHub();
        if (!hub.musicPlaying && (store.current || store.pendingTrack) && hub.activeSource !== 'ximalaya') {
          hub.activeSource = 'ximalaya';
          notifyAudioHub();
        }
      }, []);
      const sections = ['search', 'history', 'mine', ...(s.album || s.tab === 'album' ? ['album'] : []), ...(s.anchorView ? ['anchor'] : [])];
      const views = { search: SearchTab, album: AlbumTab, history: HistoryTab, mine: MineTab, anchor: AnchorTab };
      const View = views[s.tab] || SearchTab;
      const latest = s.listeningHistory.find((item) => !item.completed);
      return h('div', { className: 'xmly-page', 'aria-label': t('name') },
        h('header', { className: 'xmly-page-header' }, h('div', { className: 'xmly-brand' },
          h('span', { className: 'xmly-brand-mark' }, icon('wave', 21)),
          h('div', null, h('span', { className: 'xmly-page-kicker' }, 'XIMALAYA FM'), h('h1', null, t('name')))),
          h('nav', { className: 'xmly-nav', 'aria-label': t('name') }, ...sections.map((id) => h('button', {
            type: 'button', key: id, 'aria-current': s.tab === id ? 'page' : undefined, onClick: () => set({ tab: id }),
          }, id === 'history' ? icon('history', 15) : null, t(id))))),
        h('div', { className: 'xmly-page-scroll', ref: scroller }, h('div', { className: 'xmly-page-inner' },
          s.tab === 'search' && !s.searchResults.length ? h(DiscoverHero, { item: latest }) : null,
          s.tab === 'mine' ? h('header', { className: 'xmly-section-heading' }, h('h2', null, t('account'))) : null,
          h(View, { key: s.tab }),
          s.toast ? h('p', { className: 'xmly-notice' + (s.toast.ok ? '' : ' xmly-error-text'), role: 'status' }, s.toast.text) : null)),
        h(Controls));
    }

    // ------------------------------------------------------------------
    // audio 事件绑定
    // ------------------------------------------------------------------
    function bindAudio() {
      const onTime = () => {
        if (pendingSeek === null && Math.abs(audio.currentTime - store.position) > .25) set({ position: audio.currentTime });
        if (started && !audio.paused && !completed && store.current) {
          const skip = getAlbumSkip(store.current.albumId);
          const dur = (Number.isFinite(audio.duration) && audio.duration > 0)
            ? audio.duration
            : (store.duration || store.current.duration || 0);
          if (skip.outro > 0 && dur > 0 && dur > skip.intro + skip.outro + 5 && audio.currentTime >= dur - skip.outro) {
            completed = true;
            try { audio.pause(); } catch {}
            set({ playing: false, buffering: false, position: dur });
            persistPlayback({ immediate: true });
            showToast('已跳过片尾 ' + skip.outro + ' 秒，切至下一集');
            step(1);
            return;
          }
        }
        if (started && !audio.paused && !completed && !saveTimer && Date.now() - lastSavedAt >= 5000) persistPlayback();
      };
      const onDur = () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) set({ duration: audio.duration });
      };
      const onMetadata = () => {
        onDur();
        if (pendingSeek !== null) {
          const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
          const safeTarget = dur > 0 && pendingSeek >= Math.max(1, dur - 3) ? 0 : pendingSeek;
          const pos = Math.max(0, dur > 0 ? Math.min(safeTarget, Math.max(0, dur - 1)) : safeTarget);
          pendingSeek = null;
          try { audio.currentTime = pos; } catch { /* Media not seekable */ }
          set({ position: pos });
        }
      };
      const onPause = () => {
        if (!audio.paused || !started) return;
        set({ playing: false, buffering: false });
        if (!audio.ended) persistPlayback({ immediate: true });
      };
      const onEnded = () => {
        if (!started) return;
        completed = true;
        set({ playing: false, buffering: false, position: audio.currentTime });
        persistPlayback({ immediate: true });
        step(1);
      };
      const onPlaying = () => {
        if (!store.current) return;
        const firstPlay = !started || completed;
        started = true;
        completed = false;
        set({ playing: true, buffering: false, error: '', restored: false });
        syncAudioHub({ claim: true });
        if (firstPlay) persistPlayback({ immediate: true });
      };
      const handlers = {
        timeupdate: onTime, durationchange: onDur, loadedmetadata: onMetadata, pause: onPause,
        ended: onEnded, waiting: () => { if (!audio.paused) set({ buffering: true }); }, playing: onPlaying,
        seeked: () => { if (started && !completed) persistPlayback(); },
        error: () => { if (store.current) set({ playing: false, buffering: false, error: '音频加载失败，请稍后重试' }); },
      };
      for (const [event, handler] of Object.entries(handlers)) audio.addEventListener(event, handler);
      return () => { for (const [event, handler] of Object.entries(handlers)) audio.removeEventListener(event, handler); };
    }
    const inject = ['slots', 'layout', 'locale'];
    function apply(ctx) {
      const slots = ctx.get('slots');
      layout = ctx.get('layout');
      const locale = ctx.get('locale');
      const namespace = 'ximalaya-listening';
      if (locale?.register) {
        ctx.effect(() => locale.register(namespace, copy), 'ximalaya: locale');
        translate = locale.bind(namespace);
      }
      ctx.effect(() => {
        const css = document.createElement('style');
        css.dataset.plugin = 'dsh-ximalaya';
        css.textContent = XMLY_CSS + PAGE_CSS;
        document.head.append(css);
        return () => css.remove();
      }, 'ximalaya: styles');
      ctx.effect(() => {
        audio.volume = store.volume;
        const unbind = bindAudio();
        const onHide = () => persistPlayback({ immediate: true, keepalive: true });
        const onVisibility = () => { if (document.visibilityState === 'hidden') onHide(); };
        const onAudioClaim = (ev) => {
          const source = ev?.detail?.source;
          if (source && source !== 'ximalaya') {
            const hub = getAudioHub();
            hub.activeSource = source;
            if (!audio.paused) audio.pause();
            notifyAudioHub();
          }
        };
        window.addEventListener('pagehide', onHide);
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('dsh:audio-claim', onAudioClaim);
        const intentTimer = setInterval(() => {
          jsonGet('/dsh-ximalaya/intent').then((res) => {
            if (res?.ok && res.intent) return handleIntent(res.intent);
          }).catch(() => {});
        }, 2000);
        void loadManifest();
        return () => {
          onHide();
          ++playSequence;
          clearInterval(intentTimer);
          clearTimeout(showToast._t);
          clearTimeout(saveTimer);
          window.removeEventListener('pagehide', onHide);
          document.removeEventListener('visibilitychange', onVisibility);
          window.removeEventListener('dsh:audio-claim', onAudioClaim);
          unbind();
          audio.pause();
          audio.removeAttribute('src');
          audio.load();
          if (unlockCtx && unlockCtx.state !== 'closed') void unlockCtx.close().catch(() => {});
          unlockCtx = null;
        };
      }, 'ximalaya: audio engine');
      const mount = (name, spec, component) => ctx.effect(() => slots.inject(name, () => slots.register(spec, component)), 'ximalaya: ' + name);
      mount('sidebar.panellist', { name: 'sidebar.panellist', id: PAGE, order: 21, label: () => t('name') }, (props) => h(XimalayaNavBadge, { size: props?.size || 18 }));
      mount('main', { name: 'main', key: PAGE }, () => h(PlayerPage));
      ctx.effect(() => slots.inject('conversation.session.header.utilities', () => slots.register(
        { name: 'conversation.session.header.utilities', id: 'ximalaya-header-pill', order: 5 },
        () => h(HeaderNowPlayingPill),
      )), 'ximalaya: conversation.session.header.utilities');
    }

    exports.apply = apply;
    exports.inject = inject;

    // ------------------------------------------------------------------
    // CSS
    // ------------------------------------------------------------------
    const XMLY_CSS = '' +
      'body { --xmly-accent: var(--dsw-alias-brand-primary, #2f9e6e); --xmly-accent-fg: var(--dsw-alias-label-primary-foreground, #fff); }\n' +
      '.xmly-bar-btn { display: inline-flex; align-items: center; justify-content: center; flex: none; height: 22px; min-width: 24px; background: transparent; border: none; color: var(--dsw-alias-label-secondary, #8a8f98); cursor: pointer; font-size: 12px; line-height: 1; padding: 0 4px; border-radius: 4px; }\n' +
      '.xmly-bar-btn:hover { color: var(--xmly-accent, #2f9e6e); background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,0.12)); }\n' +
      '.xmly-bar-btn.active { color: var(--xmly-accent, #2f9e6e); }\n' +
      '.xmly-chip.active { color: var(--xmly-accent, #2f9e6e); background: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 18%, transparent); }\n' +
      '.xmly-tab-body { display: flex; flex-direction: column; gap: 12px; }\n' +
      '.xmly-muted { color: var(--dsw-alias-label-secondary, #8a8f98); font-size: 12px; }\n' +
      '.xmly-empty { text-align: center; color: var(--dsw-alias-label-secondary, #8a8f98); font-size: 13px; padding: 32px 12px; }\n' +
      '.xmly-empty-thin { padding: 12px; }\n' +
      '.xmly-error-text { color: var(--dsw-alias-state-warn-primary, #d9a441); font-size: 12px; padding: 4px 0; }\n' +
      // ---- search ----
      '.xmly-search-row { display: flex; gap: 10px; }\n' +
      '.xmly-input { flex: 1; box-sizing: border-box; background: var(--dsw-alias-bg-layer-1, rgba(0,0,0,0.2)); border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.25)); border-radius: 10px; color: var(--dsw-alias-label-primary, #e6e6e6); font-size: 13px; padding: 9px 12px; outline: none; }\n' +
      '.xmly-input:focus { border-color: var(--xmly-accent, #2f9e6e); }\n' +
      '.xmly-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.15)); border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.25)); color: var(--dsw-alias-label-primary, #e6e6e6); font-size: 12px; border-radius: 9px; padding: 7px 14px; cursor: pointer; white-space: nowrap; }\n' +
      '.xmly-btn:hover { border-color: var(--xmly-accent, #2f9e6e); }\n' +
      '.xmly-btn:disabled { opacity: 0.55; cursor: default; }\n' +
      '.xmly-btn-primary { background: var(--xmly-accent, #2f9e6e); border-color: transparent; color: var(--xmly-accent-fg, #fff); font-weight: 600; }\n' +
      '.xmly-btn-primary:hover { filter: brightness(1.08); }\n' +
      '.xmly-btn-fav { color: #ff6b81; border-color: #ff6b81; }\n' +
      '.xmly-btn-subbed { color: var(--xmly-accent, #2f9e6e); border-color: var(--xmly-accent, #2f9e6e); }\n' +
      '.xmly-cloud-op { flex: none; font-size: 11px; height: 24px; padding: 0 8px; border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.25)); border-radius: 11px; background: transparent; }\n' +
      '.xmly-cloud-op:hover { color: var(--dsw-alias-state-warn-primary, #d9a441); border-color: var(--dsw-alias-state-warn-primary, #d9a441); background: transparent; }\n' +
      '.xmly-btn-ghost { background: transparent; }\n' +
      '.xmly-btn-sm { padding: 4px 10px; font-size: 11px; }\n' +
      '.xmly-btn-xs { padding: 3px 8px; font-size: 11px; border-radius: 7px; height: 24px; }\n' +
      '.xmly-btn-block { width: 100%; text-align: center; }\n' +
      // ---- per-album skip intro/outro ----
      '.xmly-skip-card { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.18)); background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,0.06)); }\n' +
      '.xmly-skip-card-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; }\n' +
      '.xmly-skip-card-title { font-size: 12.5px; font-weight: 600; color: var(--dsw-alias-label-primary, #e6e6e6); }\n' +
      '.xmly-skip-card-controls { display: flex; align-items: center; flex-wrap: wrap; gap: 14px; }\n' +
      '.xmly-skip-group { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }\n' +
      '.xmly-skip-input { width: 58px; height: 24px; box-sizing: border-box; text-align: center; background: var(--dsw-alias-bg-layer-1, rgba(0,0,0,0.22)); border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.28)); border-radius: 7px; color: var(--dsw-alias-label-primary, #e6e6e6); font-size: 12px; font-variant-numeric: tabular-nums; padding: 0 4px; outline: none; }\n' +
      '.xmly-skip-input:focus { border-color: var(--xmly-accent, #2f9e6e); }\n' +
      '.xmly-skip-toggle.active { border-color: var(--xmly-accent, #2f9e6e); color: var(--xmly-accent, #2f9e6e); background: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 14%, transparent); }\n' +
      '.xmly-skip-toggle.open { border-color: var(--xmly-accent, #2f9e6e); }\n' +
      '.xmly-player-skip-drawer { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; padding: 8px 12px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.2)); background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.1)); font-size: 12px; }\n' +
      '.xmly-skip-drawer-title { font-weight: 600; color: var(--dsw-alias-label-primary, #e6e6e6); white-space: nowrap; }\n' +
      '.xmly-history { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }\n' +
      '.xmly-chip { background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.14)); border: none; color: var(--dsw-alias-label-secondary, #8a8f98); font-size: 12px; border-radius: 999px; padding: 4px 12px; cursor: pointer; }\n' +
      '.xmly-chip:hover { color: var(--dsw-alias-label-primary, #e6e6e6); }\n' +
      // ---- album cards ----
      '.xmly-album-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 12px; }\n' +
      '.xmly-album-card { display: flex; gap: 12px; align-items: flex-start; padding: 12px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.16)); background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,0.06)); cursor: pointer; transition: border-color 0.15s ease, background 0.15s ease; }\n' +
      '.xmly-album-card:hover { border-color: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 38%, var(--dsw-alias-border-l1, rgba(128,128,128,0.25))); background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.12)); }\n' +
      '.xmly-album-cover { flex: none; width: 64px; height: 64px; border-radius: 10px; object-fit: cover; background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.15)); }\n' +
      '.xmly-album-cover-ph { display: flex; align-items: center; justify-content: center; font-size: 22px; }\n' +
      '.xmly-album-meta { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 4px; }\n' +
      '.xmly-album-title { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary, #e6e6e6); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: flex; align-items: center; gap: 6px; }\n' +
      '.xmly-album-intro { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }\n' +
      '.xmly-album-stat { display: flex; flex-wrap: wrap; gap: 8px; }\n' +
      '.xmly-badge { flex: none; font-size: 10px; border-radius: 4px; padding: 1px 5px; font-weight: 500; }\n' +
      '.xmly-badge-paid { background: rgba(217,164,65,0.18); color: var(--dsw-alias-state-warn-primary, #d9a441); }\n' +
      '.xmly-badge-vip { background: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 22%, transparent); color: var(--xmly-accent, #2f9e6e); }\n' +
      // ---- album detail ----
      '.xmly-album-head { display: flex; gap: 16px; align-items: flex-start; padding: 16px; border-radius: 14px; border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.18)); background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,0.06)); }\n' +
      '.xmly-album-cover-lg { flex: none; width: 96px; height: 96px; border-radius: 12px; object-fit: cover; background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.15)); }\n' +
      '.xmly-album-head-meta { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 6px; }\n' +
      '.xmly-album-title-lg { font-size: 16px; font-weight: 700; color: var(--dsw-alias-label-primary, #e6e6e6); line-height: 1.35; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }\n' +
      '.xmly-album-ops { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }\n' +
      '.xmly-album-intro-full { font-size: 12px; line-height: 1.6; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }\n' +
      // ---- episode picker & toolbar ----
      '.xmly-ep-toolbar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; padding: 10px 12px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.18)); background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,0.06)); }\n' +
      '.xmly-ep-toolbar-left, .xmly-ep-toolbar-right { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }\n' +
      '.xmly-ep-pill-group { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border-radius: 8px; background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.14)); border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.2)); }\n' +
      '.xmly-ep-pill-btn { border: none; background: transparent; color: var(--dsw-alias-label-secondary, #8a8f98); font-size: 11px; padding: 4px 9px; border-radius: 6px; cursor: pointer; white-space: nowrap; transition: background 0.15s ease, color 0.15s ease; }\n' +
      '.xmly-ep-pill-btn:hover:not(:disabled) { color: var(--dsw-alias-label-primary, #e6e6e6); }\n' +
      '.xmly-ep-pill-btn.active { background: var(--xmly-accent, #2f9e6e); color: var(--xmly-accent-fg, #fff); font-weight: 600; }\n' +
      '.xmly-ep-jump { display: inline-flex; align-items: center; gap: 6px; }\n' +
      '.xmly-ep-jump-input, .xmly-ep-filter-input { height: 28px; box-sizing: border-box; background: var(--dsw-alias-bg-layer-1, rgba(0,0,0,0.2)); border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.25)); border-radius: 8px; color: var(--dsw-alias-label-primary, #e6e6e6); font-size: 12px; padding: 0 10px; outline: none; font-variant-numeric: tabular-nums; }\n' +
      '.xmly-ep-jump-input { width: 138px; }\n' +
      '.xmly-ep-filter-input { width: 146px; }\n' +
      '.xmly-ep-jump-input:focus, .xmly-ep-filter-input:focus { border-color: var(--xmly-accent, #2f9e6e); }\n' +
      '.xmly-ep-picker { display: flex; flex-direction: column; gap: 10px; padding: 12px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.18)); background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,0.04)); }\n' +
      '.xmly-ep-groups { display: flex; align-items: center; gap: 6px; overflow-x: auto; padding-bottom: 6px; border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.14)); scrollbar-width: thin; }\n' +
      '.xmly-ep-group-tab { flex: none; border: 1px solid transparent; background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.12)); color: var(--dsw-alias-label-secondary, #8a8f98); font-size: 11.5px; font-variant-numeric: tabular-nums; padding: 5px 11px; border-radius: 999px; cursor: pointer; white-space: nowrap; transition: all 0.15s ease; }\n' +
      '.xmly-ep-group-tab:hover { color: var(--dsw-alias-label-primary, #e6e6e6); border-color: var(--dsw-alias-border-l1, rgba(128,128,128,0.3)); }\n' +
      '.xmly-ep-group-tab.current { border-color: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 45%, transparent); color: var(--dsw-alias-label-primary, #e6e6e6); }\n' +
      '.xmly-ep-group-tab.active { background: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 22%, transparent); border-color: var(--xmly-accent, #2f9e6e); color: var(--xmly-accent, #2f9e6e); font-weight: 600; }\n' +
      '.xmly-ep-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 7px; }\n' +
      '.xmly-ep-chip { border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.2)); background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.1)); color: var(--dsw-alias-label-primary, #e6e6e6); font-size: 12px; font-variant-numeric: tabular-nums; padding: 6px 8px; border-radius: 8px; cursor: pointer; text-align: center; white-space: nowrap; transition: all 0.15s ease; }\n' +
      '.xmly-ep-chip:hover:not(:disabled) { border-color: var(--xmly-accent, #2f9e6e); color: var(--xmly-accent, #2f9e6e); }\n' +
      '.xmly-ep-chip.active { background: var(--xmly-accent, #2f9e6e); border-color: transparent; color: var(--xmly-accent-fg, #fff); font-weight: 600; }\n' +
      '.xmly-ep-loading { text-align: center; font-size: 12px; color: var(--xmly-accent, #2f9e6e); padding: 4px 0; }\n' +
      '.xmly-ep-pager { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 8px; padding: 10px 4px 2px; }\n' +
      '.xmly-ep-pager-info { padding: 0 6px; font-variant-numeric: tabular-nums; }\n' +
      '.xmly-track-list { display: flex; flex-direction: column; gap: 2px; transition: opacity 0.15s ease; }\n' +
      '.xmly-track-list.is-loading { opacity: 0.55; pointer-events: none; }\n' +
      '.xmly-track-row { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 10px; cursor: pointer; border: 1px solid transparent; transition: background 0.15s ease, border-color 0.25s ease; }\n' +
      '.xmly-track-row:hover { background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.12)); }\n' +
      '.xmly-track-row.active { background: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 16%, transparent); }\n' +
      '.xmly-track-row.active .xmly-track-title { color: var(--xmly-accent, #2f9e6e); font-weight: 600; }\n' +
      '.xmly-track-row.highlight { border-color: var(--xmly-accent, #2f9e6e); background: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 22%, transparent); }\n' +
      '.xmly-track-idx { flex: none; min-width: 38px; text-align: right; font-size: 12px; color: var(--dsw-alias-label-secondary, #8a8f98); font-variant-numeric: tabular-nums; }\n' +
      '.xmly-track-title { flex: 1 1 auto; min-width: 0; font-size: 13px; color: var(--dsw-alias-label-primary, #e6e6e6); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n' +
      '.xmly-track-dur { flex: none; font-variant-numeric: tabular-nums; }\n' +
      // ---- mine ----
      '.xmly-login-box { border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.2)); border-radius: 12px; padding: 14px 16px; background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,0.06)); }\n' +
      '.xmly-user-row { display: flex; align-items: center; gap: 12px; }\n' +
      '.xmly-avatar { flex: none; width: 40px; height: 40px; border-radius: 50%; background: var(--xmly-accent, #2f9e6e); color: var(--xmly-accent-fg, #fff); display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 600; }\n' +
      '.xmly-user-meta { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }\n' +
      '.xmly-user-name { font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary, #e6e6e6); display: flex; align-items: center; gap: 6px; }\n' +
      '.xmly-qr-box { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 8px 0; }\n' +
      '.xmly-qr-img { width: 168px; height: 168px; border-radius: 10px; background: #fff; object-fit: contain; }\n' +
      '.xmly-qr-ph { display: flex; align-items: center; justify-content: center; color: #8a8f98; font-size: 13px; }\n' +
      '.xmly-qr-status { margin-top: 4px; color: var(--dsw-alias-label-secondary, #8a8f98); font-size: 12px; text-align: center; }\n' +
      '.xmly-section-title { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary, #e6e6e6); margin-top: 4px; }\n' +
      // ---- mine: segmented + likes + anchors ----
      '.xmly-seg-row { display: flex; gap: 4px; background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.12)); border-radius: 10px; padding: 4px; }\n' +
      '.xmly-seg-btn { flex: 1 1 0; background: transparent; border: none; color: var(--dsw-alias-label-secondary, #8a8f98); font-size: 12px; padding: 7px 6px; border-radius: 7px; cursor: pointer; white-space: nowrap; }\n' +
      '.xmly-seg-btn.active { background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,0.28)); color: var(--dsw-alias-label-primary, #e6e6e6); font-weight: 600; }\n' +
      '.xmly-like-list { display: flex; flex-direction: column; gap: 4px; }\n' +
      '.xmly-like-row { display: flex; align-items: center; gap: 12px; padding: 9px 10px; border-radius: 10px; cursor: pointer; }\n' +
      '.xmly-like-row:hover { background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.12)); }\n' +
      '.xmly-like-row.active { background: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 16%, transparent); }\n' +
      '.xmly-like-row.active .xmly-like-title-text { color: var(--xmly-accent, #2f9e6e); }\n' +
      '.xmly-like-cover { flex: none; width: 46px; height: 46px; border-radius: 8px; object-fit: cover; background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.15)); font-size: 16px; }\n' +
      '.xmly-like-meta { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }\n' +
      '.xmly-like-title { display: flex; align-items: center; gap: 6px; min-width: 0; }\n' +
      '.xmly-like-title-text { font-size: 13px; font-weight: 500; color: var(--dsw-alias-label-primary, #e6e6e6); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n' +
      '.xmly-like-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n' +
      '.xmly-like-play { flex: none; width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; background: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 18%, transparent); color: var(--xmly-accent, #2f9e6e); font-size: 11px; }\n' +
      '.xmly-anchor-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 10px; }\n' +
      '.xmly-anchor-card { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.16)); background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,0.06)); cursor: pointer; }\n' +
      '.xmly-anchor-card:hover { background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.12)); }\n' +
      '.xmly-anchor-avatar { flex: none; width: 46px; height: 46px; border-radius: 50%; object-fit: cover; background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.15)); font-size: 15px; }\n' +
      '.xmly-anchor-meta { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }\n' +
      '.xmly-anchor-name { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary, #e6e6e6); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n' +
      '.xmly-anchor-go { flex: none; color: var(--dsw-alias-label-secondary, #8a8f98); font-size: 16px; }\n' +
      '.xmly-anchor-head { display: flex; gap: 14px; align-items: center; }\n' +
      '.xmly-anchor-avatar-lg { flex: none; width: 68px; height: 68px; border-radius: 50%; object-fit: cover; background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.15)); font-size: 18px; }\n' +
      '.xmly-anchor-name-lg { font-size: 15px; font-weight: 700; color: var(--dsw-alias-label-primary, #e6e6e6); }\n' +
      '.xmly-anchor-desc { font-size: 12px; line-height: 1.5; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }\n';

    const PAGE_CSS = '' +
      '.xmly-page { box-sizing: border-box; height: 100%; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; overflow: hidden; background: var(--dsw-alias-bg-base, var(--dsw-alias-bg-layer-1, #141519)); color: var(--dsw-alias-label-primary, #e6e6e6); container: xmly-page / inline-size; }\n' +
      '.xmly-page-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; padding: calc(var(--dsh-frame-top-clearance, 0px) + 16px) 28px 14px calc(var(--dsh-frame-leading-clearance, 0px) + 28px); border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.18)); background: color-mix(in srgb, var(--dsw-alias-bg-layer-2, #1f2026) 84%, transparent); backdrop-filter: blur(14px); }\n' +
      '.xmly-brand { display: flex; align-items: center; gap: 12px; min-width: 0; }\n' +
      '.xmly-brand-mark { width: 38px; height: 38px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 18%, transparent); color: var(--xmly-accent, #2f9e6e); flex: none; }\n' +
      '.xmly-page-kicker { display: block; font-size: 10px; font-weight: 600; letter-spacing: 0.14em; color: var(--dsw-alias-label-secondary, #8a8f98); text-transform: uppercase; }\n' +
      '.xmly-brand h1 { margin: 0; font-size: 17px; font-weight: 700; line-height: 1.25; color: var(--dsw-alias-label-primary, #e6e6e6); }\n' +
      '.xmly-nav { display: flex; align-items: center; gap: 4px; overflow-x: auto; scrollbar-width: none; padding: 3px; border-radius: 10px; background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.12)); }\n' +
      '.xmly-nav::-webkit-scrollbar { display: none; }\n' +
      '.xmly-nav button { position: relative; flex: none; display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary, #8a8f98); font-size: 13px; font-weight: 500; cursor: pointer; transition: color 0.15s ease, background 0.15s ease, border-color 0.15s ease; }\n' +
      '.xmly-nav button:hover { color: var(--dsw-alias-label-primary, #e6e6e6); background: color-mix(in srgb, var(--dsw-alias-bg-layer-2, #2a2a30) 60%, transparent); }\n' +
      '.xmly-nav button[aria-current="page"] { color: var(--dsw-alias-label-primary, #e6e6e6); background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,0.24)); border-color: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 45%, var(--dsw-alias-border-l1, rgba(128,128,128,0.25))); }\n' +
      '.xmly-nav button[aria-current="page"]::after { content: ""; position: absolute; inset-inline: 10px; inset-block-end: 2px; border-block-end: 2px solid var(--xmly-accent, #2f9e6e); border-radius: 2px; }\n' +
      '.xmly-page-scroll { min-height: 0; overflow-y: auto; scrollbar-gutter: stable; overscroll-behavior: contain; }\n' +
      '.xmly-page-inner { box-sizing: border-box; width: 100%; max-width: 1040px; margin: 0 auto; padding: 24px 28px 36px; display: flex; flex-direction: column; gap: 20px; }\n' +
      // ---- discover hero ----
      '.xmly-hero { position: relative; display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(180px, 0.9fr); align-items: center; gap: 20px; padding: 24px 26px; border-radius: 16px; border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22)); background: radial-gradient(circle at 82% 45%, color-mix(in srgb, var(--xmly-accent, #2f9e6e) 18%, transparent), transparent 62%), var(--dsw-alias-bg-layer-2, rgba(128,128,128,0.08)); overflow: clip; }\n' +
      '.xmly-hero-copy { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; min-width: 0; }\n' +
      '.xmly-eyebrow { font-size: 11px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: var(--xmly-accent, #2f9e6e); }\n' +
      '.xmly-hero-copy h2 { margin: 0; font-size: clamp(19px, 2.5cqi, 25px); font-weight: 700; line-height: 1.25; color: var(--dsw-alias-label-primary, #e6e6e6); }\n' +
      '.xmly-hero-copy p { margin: 0; font-size: 13px; line-height: 1.6; color: var(--dsw-alias-label-secondary, #8a8f98); max-width: 48ch; }\n' +
      '.xmly-hero-resume { margin-top: 6px; display: inline-flex; align-items: center; gap: 8px; max-width: 100%; padding: 8px 14px; border-radius: 999px; border: 1px solid color-mix(in srgb, var(--xmly-accent, #2f9e6e) 40%, var(--dsw-alias-border-l1, rgba(128,128,128,0.25))); background: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 14%, transparent); color: var(--dsw-alias-label-primary, #e6e6e6); font-size: 12px; font-weight: 500; cursor: pointer; }\n' +
      '.xmly-hero-resume:hover { border-color: var(--xmly-accent, #2f9e6e); background: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 22%, transparent); }\n' +
      '.xmly-hero-resume span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n' +
      '.xmly-hero-art { width: 100%; max-height: 156px; color: var(--xmly-accent, #2f9e6e); justify-self: end; }\n' +
      // ---- history page ----
      '.xmly-history-page { display: flex; flex-direction: column; gap: 16px; }\n' +
      '.xmly-section-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.16)); }\n' +
      '.xmly-section-heading h2 { margin: 0; font-size: 16px; font-weight: 700; color: var(--dsw-alias-label-primary, #e6e6e6); }\n' +
      '.xmly-section-heading p { margin: 4px 0 0; font-size: 12px; color: var(--dsw-alias-label-secondary, #8a8f98); }\n' +
      '.xmly-history-count { flex: none; display: inline-flex; align-items: center; justify-content: center; min-width: 28px; height: 24px; padding: 0 8px; border-radius: 999px; background: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 16%, transparent); color: var(--xmly-accent, #2f9e6e); font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; }\n' +
      '.xmly-history-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 48px 20px; border-radius: 14px; border: 1px dashed var(--dsw-alias-border-l1, rgba(128,128,128,0.25)); text-align: center; color: var(--dsw-alias-label-secondary, #8a8f98); }\n' +
      '.xmly-history-empty h3 { margin: 4px 0 0; font-size: 15px; font-weight: 600; color: var(--dsw-alias-label-primary, #e6e6e6); }\n' +
      '.xmly-history-empty p { margin: 0 0 6px; font-size: 12px; }\n' +
      '.xmly-history-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }\n' +
      '.xmly-history-item { display: grid; grid-template-columns: 56px minmax(0, 1fr) auto auto; align-items: center; gap: 14px; padding: 12px 14px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.18)); background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,0.06)); transition: border-color 0.15s ease, background 0.15s ease; }\n' +
      '.xmly-history-item:hover, .xmly-history-item.active { border-color: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 42%, var(--dsw-alias-border-l1, rgba(128,128,128,0.25))); background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.12)); }\n' +
      '.xmly-history-cover { width: 56px; height: 56px; border-radius: 10px; object-fit: cover; background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.15)); }\n' +
      '.xmly-cover-fallback { display: inline-flex; align-items: center; justify-content: center; color: var(--xmly-accent, #2f9e6e); }\n' +
      '.xmly-history-info { min-width: 0; display: flex; flex-direction: column; gap: 4px; }\n' +
      '.xmly-history-info strong { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary, #e6e6e6); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n' +
      '.xmly-history-sub { font-size: 12px; color: var(--dsw-alias-label-secondary, #8a8f98); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n' +
      '.xmly-history-progress { display: flex; align-items: center; gap: 10px; font-size: 11px; color: var(--dsw-alias-label-secondary, #8a8f98); font-variant-numeric: tabular-nums; }\n' +
      '.xmly-history-progress progress { width: 110px; height: 6px; border-radius: 999px; accent-color: var(--xmly-accent, #2f9e6e); }\n' +
      '.xmly-history-date { font-size: 11px; color: var(--dsw-alias-label-secondary, #8a8f98); white-space: nowrap; font-variant-numeric: tabular-nums; }\n' +
      '.xmly-listen-button { display: inline-flex; align-items: center; gap: 6px; font-weight: 500; }\n' +
      // ---- bottom player & compact composer dock ----
      '.xmly-player { border-top: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.2)); background: color-mix(in srgb, var(--dsw-alias-bg-layer-2, #1f2026) 92%, transparent); backdrop-filter: blur(16px); padding: 12px 28px 14px; display: flex; flex-direction: column; gap: 10px; }\n' +
      '.xmly-player-alert { font-size: 12px; color: var(--dsw-alias-state-warn-primary, #d9a441); background: rgba(217,164,65,0.12); border: 1px solid rgba(217,164,65,0.28); border-radius: 8px; padding: 6px 10px; }\n' +
      '.xmly-player-top { display: grid; grid-template-columns: minmax(0, 1.2fr) auto minmax(0, 1fr); align-items: center; gap: 16px; }\n' +
      '.xmly-player-track { display: flex; align-items: center; gap: 12px; min-width: 0; }\n' +
      '.xmly-player-track > div { min-width: 0; display: flex; flex-direction: column; gap: 2px; }\n' +
      '.xmly-player-cover { width: 44px; height: 44px; border-radius: 10px; object-fit: cover; flex: none; background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.15)); }\n' +
      '.xmly-player-track-title { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary, #e6e6e6); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n' +
      '.xmly-text-link { align-self: flex-start; padding: 0; border: none; background: transparent; color: var(--dsw-alias-label-secondary, #8a8f98); font-size: 11px; cursor: pointer; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n' +
      '.xmly-text-link:hover { color: var(--xmly-accent, #2f9e6e); text-decoration: underline; }\n' +
      '.xmly-transport { display: flex; align-items: center; justify-content: center; gap: 8px; }\n' +
      '.xmly-player-icon { width: 34px; height: 34px; border-radius: 50%; border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22)); background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.1)); color: var(--dsw-alias-label-primary, #e6e6e6); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }\n' +
      '.xmly-player-icon:hover:not(:disabled) { border-color: var(--xmly-accent, #2f9e6e); color: var(--xmly-accent, #2f9e6e); }\n' +
      '.xmly-player-icon:disabled, .xmly-skip:disabled { opacity: 0.45; cursor: default; }\n' +
      '.xmly-player-primary { width: 40px; height: 40px; background: var(--xmly-accent, #2f9e6e); border-color: transparent; color: var(--xmly-accent-fg, #fff); }\n' +
      '.xmly-player-primary:hover:not(:disabled) { color: var(--xmly-accent-fg, #fff); filter: brightness(1.08); }\n' +
      '.xmly-skip { height: 30px; padding: 0 9px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22)); background: transparent; color: var(--dsw-alias-label-secondary, #8a8f98); font-size: 11px; font-weight: 600; font-variant-numeric: tabular-nums; cursor: pointer; }\n' +
      '.xmly-skip:hover:not(:disabled) { border-color: var(--xmly-accent, #2f9e6e); color: var(--dsw-alias-label-primary, #e6e6e6); }\n' +
      '.xmly-player-prefs { display: flex; align-items: center; justify-content: flex-end; gap: 10px; flex-wrap: wrap; }\n' +
      '.xmly-player-prefs select { height: 28px; padding: 0 8px; border-radius: 7px; border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22)); background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,0.12)); color: var(--dsw-alias-label-primary, #e6e6e6); font-size: 11px; cursor: pointer; }\n' +
      '.xmly-volume { display: inline-flex; align-items: center; gap: 6px; color: var(--dsw-alias-label-secondary, #8a8f98); }\n' +
      '.xmly-volume input[type="range"] { width: 84px; accent-color: var(--xmly-accent, #2f9e6e); cursor: pointer; }\n' +
      '.xmly-timeline { display: grid; grid-template-columns: 44px minmax(0, 1fr) 44px; align-items: center; gap: 10px; font-size: 11px; color: var(--dsw-alias-label-secondary, #8a8f98); font-variant-numeric: tabular-nums; }\n' +
      '.xmly-timeline span:last-child { text-align: right; }\n' +
      '.xmly-timeline input[type="range"] { width: 100%; accent-color: var(--xmly-accent, #2f9e6e); cursor: pointer; }\n' +
      // ---- sidebar nav badge & shared top-right header pill ----
      '.xmly-nav-icon-wrap { position: relative; display: inline-flex; align-items: center; justify-content: center; }\n' +
      '.xmly-nav-dot { position: absolute; right: -2px; top: -2px; width: 7px; height: 7px; border-radius: 50%; background: var(--xmly-accent, #2f9e6e); box-shadow: 0 0 0 2px var(--dsw-alias-bg-layer-1, #12151e); animation: xmlyNavPulse 1.8s ease-in-out infinite; }\n' +
      '@keyframes xmlyNavPulse { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.25); opacity: 0.72; } }\n' +
      '.xmly-header-pill { position: relative; display: inline-flex; align-items: center; gap: 8px; max-width: 340px; height: 36px; padding: 2px 10px 2px 6px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1, rgba(255,255,255,0.08)); background: var(--dsw-alias-bg-layer-1, rgba(22,25,36,0.72)); transition: border-color 0.15s ease, background 0.15s ease; overflow: hidden; box-sizing: border-box; }\n' +
      '.xmly-header-pill:hover { border-color: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 40%, var(--dsw-alias-border-l1, rgba(255,255,255,0.16))); background: var(--dsw-alias-bg-layer-2, rgba(30,34,48,0.85)); }\n' +
      '.xmly-header-pill-main { display: flex; align-items: center; gap: 8px; min-width: 0; text-align: left; background: transparent; border: none; padding: 0; color: inherit; cursor: pointer; }\n' +
      '.xmly-header-pill-cover { width: 24px; height: 24px; border-radius: 50%; object-fit: cover; flex: none; background: color-mix(in srgb, var(--xmly-accent, #2f9e6e) 18%, transparent); }\n' +
      '.xmly-header-lines { display: flex; flex-direction: column; min-width: 0; line-height: 1.2; }\n' +
      '.xmly-header-line-1 { font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-primary, #e6e6e6); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n' +
      '.xmly-header-line-2 { font-size: 10.5px; color: var(--dsw-alias-label-secondary, #8a8f98); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-variant-numeric: tabular-nums; }\n' +
      '.xmly-header-controls { display: inline-flex; align-items: center; gap: 2px; margin-left: 2px; flex: none; }\n' +
      '.xmly-header-ctrl-btn { width: 24px; height: 24px; border-radius: 50%; border: none; background: transparent; display: inline-flex; align-items: center; justify-content: center; color: var(--dsw-alias-label-secondary, #8a8f98); cursor: pointer; padding: 0; }\n' +
      '.xmly-header-ctrl-btn:hover { background: var(--dsw-alias-bg-layer-1, rgba(255,255,255,0.08)); color: var(--dsw-alias-label-primary, #e6e6e6); }\n' +
      '.xmly-notice { margin: 0; padding: 8px 12px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,0.16)); border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.25)); font-size: 12px; }\n' +
      '@container xmly-page (inline-size < 720px) {\n' +
      '  .xmly-page-header { padding-inline: 16px; }\n' +
      '  .xmly-page-inner { padding: 16px 16px 28px; }\n' +
      '  .xmly-hero { grid-template-columns: 1fr; padding: 18px; }\n' +
      '  .xmly-hero-art { display: none; }\n' +
      '  .xmly-history-item { grid-template-columns: 48px minmax(0, 1fr) auto; }\n' +
      '  .xmly-history-date { display: none; }\n' +
      '  .xmly-player { padding: 10px 16px 12px; }\n' +
      '  .xmly-player-top { grid-template-columns: 1fr; gap: 10px; }\n' +
      '  .xmly-player-prefs { justify-content: space-between; }\n' +
      '}\n';

    return module.exports;
  },
});
