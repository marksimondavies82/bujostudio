window.BuJoFilmDiary = (function () {
  const DEFAULTS = {
    storageKey: 'bujo_films_v1',
    dismissedKey: 'bujo_film_dismissed_v1',
    collectionsKey: 'bujo_film_collections_v1',
    tmdbApiKey: '',
    tmdbEnabled: true,
    tmdbRegion: 'GB',
    onSave: null,
  };

  const EDGE_PX = 48;
  const EDGE_DWELL_MS = 220;
  const WATCHED_OVERLAY_DELAY_MS = 320;
  const TRAY_DWELL_MS = 420;
  const SCOOP_SETTLE_MS = 180;
  const SCOOP_DWELL_MS = 550;
  const CONTEXT_PILLS = ['Solo', 'With Partner', 'With Kids', 'Cinema', 'Cozy Night', 'Rewatch'];

  const FD_ICONS = {
    shuffle: '<svg class="fd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="m15 15 6 6"/><path d="M4 4l5 5"/></svg>',
    plus: '<svg class="fd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
    collapse: '<svg class="fd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m7 15 5-5 5 5"/></svg>',
    expand: '<svg class="fd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m7 9 5 5 5-5"/></svg>',
    spark: '<svg class="fd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>',
    check: '<svg class="fd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    calendar: '<svg class="fd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    trash: '<svg class="fd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  };

  let cfg = { ...DEFAULTS };
  let mountEl = null;
  let tmdbSearchTimeout = null;
  let candidateRegistry = {};
  let modalPortalEl = null;
  let cleanupCardHeaderFade = null;

  // Drag / scoop / edge-tray state
  let dragSession = null;
  let scoopSettleTimer = null;
  let scoopTimer = null;
  let scoopRaf = null;
  let scoopHoverId = null;
  let scoopHoverStart = 0;
  let edgeRightTimer = null;
  let leftTrayTimer = null;
  let leftReturnCooldownUntil = 0;
  let watchedOverlayTimer = null;
  let trayOpen = false;
  let trayHoverAction = null;
  let trayFilmIds = [];
  let trayScheduleDate = todayIso();
  let trayCollectionName = '';
  let queuePhase = 'idle'; // 'idle' | 'collapsing' | 'dropping'
  let queueTimerA = null;
  let queueTimerB = null;

  const state = {
    films: [],
    collections: [],
    collectionsDrawerOpen: false,
    expandedCollections: {},
    selectedIds: [],
    tab: 'watchlist',
    watchlistView: 'list',
    searchQuery: '',
    searchInputFocused: false,
    searchCursorPos: 0,
    expandedYears: {},
    expandedMonths: {},
    preSearchSnapshot: null,
    watchedFilter: 'all',
    addModalOpen: false,
    addDraft: emptyAddDraft(),
    tmdbSearchHits: [],
    tmdbSearching: false,
    logQueue: [],
    logQueueIndex: 0,
    logDraft: null,
    collectionDraft: null,
    futureLogDraft: null,
    watchlistMenu: null,
    modalStack: [],
    slideAnimClass: '',
    tmdbCache: { person: {}, recs: {}, details: {} },
    suggestModalOpen: false,
    suggestFilters: { under2h: false, streamingOnly: false },
    currentSuggestion: null,
    dismissedIds: [],
    pendingInsertAnim: null,
  };

  function emptyAddDraft() {
    return {
      title: '',
      director: '',
      year: '',
      runtime: '',
      status: 'watchlist',
      genres: '',
      cast: '',
      streaming: '',
      watchedDate: '',
      rating: 0,
      liked: false,
      rewatch: false,
      context: '',
      posterUrl: '',
      overview: '',
      tmdbId: null,
      collection: null,
    };
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function uid(prefix = 'fm_') {
    return prefix + Math.random().toString(36).slice(2, 8) + Date.now().toString(36);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function registerCandidate(item) {
    const id = 'cand_' + Math.random().toString(36).slice(2, 9);
    candidateRegistry[id] = item || {};
    return id;
  }

  function getRegisteredCandidate(idOrObj) {
    if (idOrObj && typeof idOrObj === 'object') return idOrObj;
    if (typeof idOrObj === 'string' && candidateRegistry[idOrObj]) return candidateRegistry[idOrObj];
    try { return JSON.parse(decodeURIComponent(idOrObj)); } catch { return null; }
  }

  function formatShortScheduledDate(rawDate) {
    if (!rawDate) return '';
    const match = String(rawDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return String(rawDate);
    const dt = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    if (Number.isNaN(dt.getTime())) return String(rawDate);
    return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  }

  function normalizeFilm(f) {
    const watchDate = f.watchDate || f.watchedDate || '';
    const status = f.status === 'watchlist' ? 'watchlist' : (watchDate ? 'watched' : (f.status || 'watched'));
    return {
      id: f.id || uid(),
      title: f.title || 'Untitled Film',
      director: f.director || '',
      year: f.year ? String(f.year) : '',
      runtime: Number(f.runtime) || 0,
      status,
      watchDate: status === 'watched' ? (watchDate || todayIso()) : '',
      loggedAt: Number(f.loggedAt) || 0,
      rating: Number(f.rating) || 0,
      liked: Boolean(f.liked),
      rewatch: Boolean(f.rewatch),
      context: f.context || f.notes || '',
      genres: Array.isArray(f.genres) ? f.genres : (f.genres ? String(f.genres).split(',').map(s => s.trim()).filter(Boolean) : []),
      cast: Array.isArray(f.cast) ? f.cast : (f.cast ? String(f.cast).split(',').map(s => s.trim()).filter(Boolean) : []),
      streaming: f.streaming || '',
      posterUrl: f.posterUrl || f.poster || '',
      collection: f.collection || null,
      tmdbId: f.tmdbId || null,
      overview: f.overview || f.synopsis || '',
      scheduledDate: f.scheduledDate || '',
      futureLogEntryId: f.futureLogEntryId || '',
    };
  }

  function sortWatchedDesc(a, b) {
    const byDate = String(b.watchDate || '').localeCompare(String(a.watchDate || ''));
    if (byDate !== 0) return byDate;
    return (Number(b.loggedAt) || 0) - (Number(a.loggedAt) || 0);
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(cfg.storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      state.films = Array.isArray(parsed) ? parsed.map(normalizeFilm) : [];
    } catch {
      state.films = [];
    }
    try {
      const dRaw = localStorage.getItem(cfg.dismissedKey);
      const dParsed = dRaw ? JSON.parse(dRaw) : [];
      state.dismissedIds = Array.isArray(dParsed) ? dParsed.map(String) : [];
    } catch {
      state.dismissedIds = [];
    }
    try {
      const cRaw = localStorage.getItem(cfg.collectionsKey);
      const cParsed = cRaw ? JSON.parse(cRaw) : [];
      state.collections = Array.isArray(cParsed) ? cParsed.filter(c => c && c.id && c.name) : [];
    } catch {
      state.collections = [];
    }
    pruneEmptyCollections();
  }

  function saveData() {
    try { localStorage.setItem(cfg.storageKey, JSON.stringify(state.films)); } catch {}
    if (typeof cfg.onSave === 'function') {
      try { cfg.onSave(state.films); } catch {}
    }
  }

  function saveCollections() {
    try { localStorage.setItem(cfg.collectionsKey, JSON.stringify(state.collections)); } catch {}
  }

  function saveDismissed() {
    try { localStorage.setItem(cfg.dismissedKey, JSON.stringify(state.dismissedIds)); } catch {}
  }

  function ensureCurrentMonthExpanded() {
    const nowYm = todayIso().slice(0, 7);
    const nowYr = nowYm.slice(0, 4);
    const hasCurrentMonthFilms = state.films.some(
      f => f.status === 'watched' && String(f.watchDate || '').startsWith(nowYm)
    );
    if (hasCurrentMonthFilms) {
      state.expandedYears[nowYr] = true;
      state.expandedMonths[nowYm] = true;
    } else {
      const latest = state.films
        .filter(f => f.status === 'watched' && f.watchDate)
        .sort(sortWatchedDesc)[0];
      if (latest) {
        state.expandedYears[latest.watchDate.slice(0, 4)] = true;
        state.expandedMonths[latest.watchDate.slice(0, 7)] = true;
      }
    }
  }

  function areAllYearsExpanded() {
    const years = [...new Set(getFilteredWatched().map(f => (f.watchDate || '').slice(0, 4)).filter(Boolean))];
    return years.length > 0 && years.every(y => Boolean(state.expandedYears[y]));
  }

  // TMDb helpers
  function tmdbActive() {
    return Boolean(cfg.tmdbEnabled && cfg.tmdbApiKey && String(cfg.tmdbApiKey).trim().length > 0);
  }

  async function tmdbFetch(path, params = {}) {
    if (!tmdbActive()) return null;
    const key = String(cfg.tmdbApiKey).trim();
    const isBearer = key.length > 45;
    const url = new URL(`https://api.themoviedb.org/3${path}`);
    if (!isBearer) url.searchParams.set('api_key', key);
    url.searchParams.set('language', 'en-GB');
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    });
    try {
      const opts = isBearer ? { headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' } } : undefined;
      const res = await fetch(url.toString(), opts);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  async function enrichFilmFromTmdb(film) {
    if (!film || !tmdbActive()) return film;
    if (state.tmdbCache.details[film.id]) {
      Object.assign(film, state.tmdbCache.details[film.id]);
      return film;
    }
    let tmdbId = film.tmdbId;
    if (!tmdbId && film.title) {
      const search = await tmdbFetch('/search/movie', { query: film.title, year: film.year || '', include_adult: 'false' });
      const hit = search && Array.isArray(search.results) && search.results[0];
      if (hit) tmdbId = hit.id;
    }
    if (!tmdbId) return film;
    const details = await tmdbFetch(`/movie/${tmdbId}`, { append_to_response: 'credits,watch/providers' });
    if (!details) return film;
    const dirs = ((details.credits && details.credits.crew) || []).filter(c => c.job === 'Director').map(c => c.name);
    const topCast = ((details.credits && details.credits.cast) || []).slice(0, 6).map(c => c.name);
    const gbProviders = details['watch/providers'] && details['watch/providers'].results && details['watch/providers'].results[cfg.tmdbRegion || 'GB'];
    const flatrate = (gbProviders && gbProviders.flatrate) || [];
    const patch = {
      tmdbId,
      title: film.title || details.title || 'Untitled Film',
      director: film.director || dirs.join(', '),
      year: film.year || (details.release_date || '').slice(0, 4),
      runtime: film.runtime || Number(details.runtime) || 0,
      genres: (film.genres && film.genres.length) ? film.genres : (details.genres || []).map(g => g.name).slice(0, 3),
      cast: (film.cast && film.cast.length) ? film.cast : topCast,
      streaming: film.streaming || (flatrate[0] ? flatrate[0].provider_name : ''),
      posterUrl: film.posterUrl || (details.poster_path ? `https://image.tmdb.org/t/p/w500${details.poster_path}` : ''),
      overview: film.overview || details.overview || '',
      collection: film.collection || (details.belongs_to_collection ? { id: details.belongs_to_collection.id, name: details.belongs_to_collection.name } : null),
    };
    state.tmdbCache.details[film.id] = patch;
    Object.assign(film, patch);
    if (state.films.some(f => String(f.id) === String(film.id))) saveData();
    return film;
  }

  function scheduleTmdbAddSearch(val) {
    state.addDraft.title = val;
    clearTimeout(tmdbSearchTimeout);
    const q = (val || '').trim();
    if (!tmdbActive() || q.length < 2) {
      state.tmdbSearchHits = [];
      state.tmdbSearching = false;
      renderTmdbDropdownOnly();
      return;
    }
    state.tmdbSearching = true;
    renderTmdbDropdownOnly();
    tmdbSearchTimeout = setTimeout(async () => {
      const data = await tmdbFetch('/search/movie', { query: q, include_adult: 'false' });
      state.tmdbSearching = false;
      state.tmdbSearchHits = (data && Array.isArray(data.results) ? data.results : []).slice(0, 6).map(m => ({
        tmdbId: m.id,
        title: m.title || '',
        year: (m.release_date || '').slice(0, 4),
        posterUrl: m.poster_path ? `https://image.tmdb.org/t/p/w342${m.poster_path}` : '',
        overview: m.overview || '',
      }));
      renderTmdbDropdownOnly();
    }, 320);
  }

  function renderTmdbDropdownOnly() {
    const box = document.getElementById('bujo-add-tmdb-dropdown');
    if (!box) return;
    if (state.tmdbSearching) {
      box.style.display = 'block';
      box.innerHTML = `<div style="padding:8px 12px;font-size:12px;opacity:0.7;">Searching TMDb...</div>`;
      return;
    }
    if (!state.tmdbSearchHits.length) {
      box.style.display = 'none';
      box.innerHTML = '';
      return;
    }
    box.style.display = 'block';
    box.innerHTML = state.tmdbSearchHits.map((h, idx) => `
      <button type="button" onclick="BuJoFilmDiary.selectTmdbSearchHit(${idx})"
        style="width:100%;text-align:left;padding:8px 12px;border:none;border-bottom:1px solid rgba(15,23,42,0.08);background:transparent;cursor:pointer;font-size:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;color:#0f172a;">
        <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
          <strong>${escapeHtml(h.title)}</strong> ${h.year ? `<span style="opacity:0.65;">(${escapeHtml(h.year)})</span>` : ''}
        </span>
        <span style="color:#0284c7;font-weight:700;flex-shrink:0;">Select</span>
      </button>`).join('');
  }

  async function selectTmdbSearchHit(index) {
    const hit = state.tmdbSearchHits[index];
    if (!hit) return;
    state.addDraft.title = hit.title;
    state.addDraft.year = hit.year;
    state.addDraft.posterUrl = hit.posterUrl;
    state.addDraft.overview = hit.overview;
    state.addDraft.tmdbId = hit.tmdbId;
    state.tmdbSearchHits = [];
    if (tmdbActive() && hit.tmdbId) {
      const details = await tmdbFetch(`/movie/${hit.tmdbId}`, { append_to_response: 'credits,watch/providers' });
      if (details) {
        state.addDraft.runtime = details.runtime || '';
        state.addDraft.genres = (details.genres || []).map(g => g.name).slice(0, 3).join(', ');
        const dirs = ((details.credits && details.credits.crew) || []).filter(c => c.job === 'Director').map(c => c.name);
        state.addDraft.director = dirs.join(', ');
        state.addDraft.cast = (((details.credits && details.credits.cast) || []).slice(0, 6).map(c => c.name)).join(', ');
        const gbProviders = details['watch/providers'] && details['watch/providers'].results && details['watch/providers'].results[cfg.tmdbRegion || 'GB'];
        const flatrate = (gbProviders && gbProviders.flatrate) || [];
        if (flatrate.length) state.addDraft.streaming = flatrate[0].provider_name;
        if (details.belongs_to_collection) {
          state.addDraft.collection = { id: details.belongs_to_collection.id, name: details.belongs_to_collection.name };
        }
      }
    }
    render();
  }

  async function fetchPersonCreditsData(personName) {
    if (state.tmdbCache.person[personName]) return state.tmdbCache.person[personName];
    const localMatches = state.films.filter(f =>
      String(f.director || '').toLowerCase().includes(personName.toLowerCase()) ||
      (Array.isArray(f.cast) && f.cast.some(c => String(c).toLowerCase().includes(personName.toLowerCase())))
    );
    if (tmdbActive()) {
      const searchRes = await tmdbFetch('/search/person', { query: personName });
      const personId = searchRes && searchRes.results && searchRes.results[0] ? searchRes.results[0].id : null;
      if (personId) {
        const credits = await tmdbFetch(`/person/${personId}/movie_credits`);
        if (credits) {
          const merged = [...(credits.crew || []).filter(c => c.job === 'Director'), ...(credits.cast || [])];
          const seen = new Set();
          const tmdbList = merged.filter(m => !m.id || seen.has(m.id) ? false : (seen.add(m.id), true))
            .sort((a, b) => (b.popularity || 0) - (a.popularity || 0)).slice(0, 12)
            .map(m => ({
              tmdbId: m.id,
              title: m.title,
              year: (m.release_date || '').slice(0, 4),
              posterUrl: m.poster_path ? `https://image.tmdb.org/t/p/w342${m.poster_path}` : '',
              overview: m.overview || '',
            }));
          const payload = { localMatches, tmdbList };
          state.tmdbCache.person[personName] = payload;
          return payload;
        }
      }
    }
    const payload = { localMatches, tmdbList: [] };
    state.tmdbCache.person[personName] = payload;
    return payload;
  }

  async function fetchMoreLikeThisData(film) {
    const cacheKey = film.id;
    if (state.tmdbCache.recs[cacheKey]) return state.tmdbCache.recs[cacheKey];
    const localSimilar = state.films.filter(other => {
      if (other.id === film.id) return false;
      const sameDir = film.director && other.director && other.director.toLowerCase() === film.director.toLowerCase();
      const sharedGenre = Array.isArray(film.genres) && Array.isArray(other.genres) &&
        film.genres.some(g => other.genres.some(og => og.toLowerCase() === g.toLowerCase()));
      return sameDir || sharedGenre;
    }).slice(0, 6);
    let seriesParts = [];
    let recommendations = [];
    if (tmdbActive()) {
      let tmdbId = film.tmdbId;
      if (!tmdbId && film.title) {
        const s = await tmdbFetch('/search/movie', { query: film.title, year: film.year || '', include_adult: 'false' });
        if (s && s.results && s.results[0]) tmdbId = s.results[0].id;
      }
      if (tmdbId) {
        const details = await tmdbFetch(`/movie/${tmdbId}`);
        const colObj = film.collection || (details && details.belongs_to_collection);
        if (colObj && colObj.id) {
          const colData = await tmdbFetch(`/collection/${colObj.id}`);
          if (colData && Array.isArray(colData.parts)) {
            seriesParts = colData.parts.filter(p => p.id !== tmdbId)
              .sort((a, b) => String(a.release_date || '').localeCompare(String(b.release_date || '')))
              .map(p => ({
                tmdbId: p.id,
                title: p.title,
                year: (p.release_date || '').slice(0, 4),
                posterUrl: p.poster_path ? `https://image.tmdb.org/t/p/w342${p.poster_path}` : '',
                overview: p.overview || '',
              }));
          }
        }
        const recData = await tmdbFetch(`/movie/${tmdbId}/recommendations`);
        if (recData && Array.isArray(recData.results)) {
          recommendations = recData.results.slice(0, 10).map(m => ({
            tmdbId: m.id,
            title: m.title,
            year: (m.release_date || '').slice(0, 4),
            posterUrl: m.poster_path ? `https://image.tmdb.org/t/p/w342${m.poster_path}` : '',
            overview: m.overview || '',
          }));
        }
      }
    }
    const payload = { localSimilar, seriesParts, recommendations };
    state.tmdbCache.recs[cacheKey] = payload;
    return payload;
  }

  // Queries & selection
  function getFilteredWatched() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.films
      .filter(f => f.status === 'watched')
      .filter(f => {
        if (state.watchedFilter === 'liked' && !f.liked) return false;
        if (state.watchedFilter === 'rewatch' && !f.rewatch) return false;
        if (state.watchedFilter === 'rated4plus' && Number(f.rating || 0) < 4) return false;
        return true;
      })
      .filter(f => {
        if (!q) return true;
        return String(f.title || '').toLowerCase().includes(q)
          || String(f.director || '').toLowerCase().includes(q)
          || (Array.isArray(f.cast) && f.cast.some(c => String(c).toLowerCase().includes(q)));
      })
      .sort(sortWatchedDesc);
  }

  function getWatchlist() {
    const collectedIds = new Set(
      state.collections.flatMap(col => (col.filmIds || []).map(String))
    );
    return state.films.filter(
      f => f.status === 'watchlist' && !collectedIds.has(String(f.id))
    );
  }

  function toggleSelectFilm(filmId) {
    const id = String(filmId);
    const idx = state.selectedIds.indexOf(id);
    if (idx >= 0) state.selectedIds.splice(idx, 1);
    else state.selectedIds.push(id);
    render();
  }

  function clearSelection() {
    state.selectedIds = [];
    render();
  }

  // Collections
  function pruneEmptyCollections() {
    const before = state.collections.length;
    state.collections = state.collections.filter((col) => {
      const unwatchedIds = (col.filmIds || []).filter((id) => {
        const f = state.films.find((film) => String(film.id) === String(id));
        return f && f.status === 'watchlist';
      });
      col.filmIds = [...new Set(unwatchedIds.map(String))];
      return col.filmIds.length > 0;
    });
    if (state.collections.length !== before) {
      saveCollections();
    }
  }

  function addFilmsToCollection(colId, filmIds) {
    const col = state.collections.find((c) => String(c.id) === String(colId));
    if (!col) return;
    const ids = (filmIds || [])
      .map(String)
      .filter((id) => state.films.some((f) => String(f.id) === id && f.status === 'watchlist'));
    if (!ids.length) return;
    col.filmIds = [...new Set([...(col.filmIds || []).map(String), ...ids])];
    state.selectedIds = state.selectedIds.filter((id) => !ids.includes(id));
    saveCollections();
    render();
  }

  function toggleCollectionsDrawer() {
    state.collectionsDrawerOpen = !state.collectionsDrawerOpen;
    render();
  }

  function toggleCollectionExpand(colId) {
    state.expandedCollections[colId] = !state.expandedCollections[colId];
    render();
  }

  function createCollectionWithIds(name, filmIds) {
    const trimmed = String(name || '').trim();
    const ids = [...new Set((filmIds || []).map(String))];
    if (!trimmed || !ids.length) return;
    const col = { id: uid('col_'), name: trimmed, filmIds: ids };
    state.collections.unshift(col);
    state.collectionsDrawerOpen = true;
    state.expandedCollections[col.id] = true;
    state.selectedIds = state.selectedIds.filter(id => !ids.includes(id));
    trayCollectionName = '';
    closeMigrationTray();
    saveCollections();
    render();
  }

  // Sequential log queue
  function startLogQueue(filmIds) {
    clearTimeout(queueTimerA);
    clearTimeout(queueTimerB);
    queuePhase = 'idle';
    const uniqueIds = [...new Set((filmIds || []).map(String))];
    const films = uniqueIds
      .map(id => state.films.find(f => String(f.id) === id))
      .filter(Boolean);
    if (!films.length) return;
    state.tab = 'watched';
    state.logQueue = films.map(f => ({
      filmId: f.id,
      title: f.title,
      posterUrl: f.posterUrl || '',
      year: f.year || '',
      director: f.director || '',
      watchDate: todayIso(),
      rating: Number(f.rating) || 0,
      liked: Boolean(f.liked),
      rewatch: Boolean(f.rewatch),
      context: f.context || '',
    }));
    state.logQueueIndex = 0;
    state.logDraft = { ...state.logQueue[0] };
    state.selectedIds = state.selectedIds.filter(id => !uniqueIds.includes(id));
    render();
  }

  function advanceLogQueue() {
    state.logQueue.splice(state.logQueueIndex, 1);
    if (!state.logQueue.length) {
      state.logQueueIndex = 0;
      state.logDraft = null;
      queuePhase = 'idle';
      render();
      return;
    }
    if (state.logQueueIndex >= state.logQueue.length) state.logQueueIndex = 0;
    state.logDraft = { ...state.logQueue[state.logQueueIndex] };
    queuePhase = 'idle';
    render();
  }

  function confirmCurrentLogItem() {
    if (queuePhase !== 'idle') return;
    const draft = state.logDraft;
    if (!draft) return;
    const film = state.films.find(f => String(f.id) === String(draft.filmId));
    if (film) {
      const watchDate = /^\d{4}-\d{2}-\d{2}$/.test(draft.watchDate || '') ? draft.watchDate : todayIso();
      const yr = watchDate.slice(0, 4);
      const ym = watchDate.slice(0, 7);

      film.status = 'watched';
      film.watchDate = watchDate;
      film.loggedAt = Date.now();
      film.rating = Number(draft.rating) || 0;
      film.liked = Boolean(draft.liked);
      film.rewatch = Boolean(draft.rewatch);
      film.context = String(draft.context || '').trim();

      state.expandedYears[yr] = true;
      state.expandedMonths[ym] = true;

      state.collections.forEach(c => {
        c.filmIds = c.filmIds.filter(id => String(id) !== String(film.id));
      });
      pruneEmptyCollections();
      saveCollections();

      const monthFilms = state.films
        .filter(f => f.status === 'watched' && String(f.watchDate || '').startsWith(ym))
        .sort(sortWatchedDesc);
      const idx = monthFilms.findIndex(f => String(f.id) === String(film.id));
      const neighbor = monthFilms[idx + 1] || monthFilms[idx - 1] || null;
      state.pendingInsertAnim = {
        filmId: String(film.id),
        neighborId: neighbor ? String(neighbor.id) : null,
        yr,
        ym,
      };
      saveData();
    }

    queuePhase = 'collapsing';
    render();

    queueTimerA = window.setTimeout(() => {
      queuePhase = 'dropping';
      render();
    }, 220);

    queueTimerB = window.setTimeout(() => {
      advanceLogQueue();
      window.setTimeout(() => {
        if (state.pendingInsertAnim && state.pendingInsertAnim.filmId === String(draft.filmId)) {
          state.pendingInsertAnim = null;
          render();
        }
      }, 620);
    }, 620);
  }

  function cancelCurrentLogItem() {
    if (queuePhase !== 'idle') return;
    const draft = state.logDraft;
    if (draft) {
      const film = state.films.find(f => String(f.id) === String(draft.filmId));
      if (film) {
        film.status = 'watchlist';
        film.watchDate = '';
        saveData();
      }
    }
    advanceLogQueue();
  }

  // Left-edge migration tray actions
  function applyScheduleToIds(ids, dateStr) {
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(dateStr || '') ? dateStr : todayIso();
    const idSet = new Set((ids || []).map(String));
    state.films.forEach(f => {
      if (idSet.has(String(f.id))) {
        f.scheduledDate = validDate;
        f.futureLogEntryId = f.futureLogEntryId || uid('fl_');
      }
    });
    saveData();
    closeMigrationTray();
    render();
  }

  function executeTrayAction(action) {
    const ids = [...trayFilmIds];
    if (!ids.length) {
      closeMigrationTray();
      return;
    }

    if (action === 'create-collection') {
      trayHoverAction = 'create-collection';
      renderMigrationTrayPortal();
      setTimeout(() => document.getElementById('fd-tray-collection-input')?.focus(), 20);
      return;
    }
    if (action === 'schedule') {
      trayHoverAction = 'schedule';
      renderMigrationTrayPortal();
      return;
    }
    if (action === 'move-top') {
      closeMigrationTray();
      const idSet = new Set(ids);
      const picked = state.films.filter(f => idSet.has(String(f.id)));
      const rest = state.films.filter(f => !idSet.has(String(f.id)));
      state.films = [...picked, ...rest];
      saveData();
      render();
    } else if (action === 'remove') {
      closeMigrationTray();
      const idSet = new Set(ids);
      state.films = state.films.filter(f => !idSet.has(String(f.id)));
      state.collections.forEach(c => {
        c.filmIds = c.filmIds.filter(id => !idSet.has(String(id)));
      });
      state.selectedIds = state.selectedIds.filter(id => !idSet.has(String(id)));
      pruneEmptyCollections();
      saveData();
      saveCollections();
      render();
    }
  }

  function closeMigrationTray() {
    trayOpen = false;
    trayHoverAction = null;
    trayFilmIds = [];
    trayCollectionName = '';
    renderMigrationTrayPortal();
  }

  function renderMigrationTrayPortal() {
    const existing = document.getElementById('fd-migrate-tray-portal');
    if (!trayOpen || !trayFilmIds.length) {
      if (existing) existing.remove();
      return;
    }

    if (state.watchlistMenu) {
      state.watchlistMenu = null;
      const menuEl = document.getElementById('bujo-watchlist-menu-portal');
      if (menuEl) menuEl.remove();
    }

    const el = existing || document.createElement('div');
    el.id = 'fd-migrate-tray-portal';
    const count = trayFilmIds.length;
    const showCollectionInput = trayHoverAction === 'create-collection';
    const showScheduleInput = trayHoverAction === 'schedule';

    el.innerHTML = `
      <div class="fd-migrate-backdrop" onclick="BuJoFilmDiary.closeMigrationTray()"></div>
      <div class="fd-migrate-tray" role="menu">
        <div class="fd-migrate-tray-header">${count} ${count === 1 ? 'Film' : 'Films'}</div>

        <div data-tray-action="create-collection" class="fd-migrate-slot ${showCollectionInput ? 'is-hover' : ''}" onclick="BuJoFilmDiary.executeTrayAction('create-collection')">
          <span>📁</span><span>${count > 1 ? 'Create Stack' : 'Create Collection'}</span>
          ${showCollectionInput ? `
            <div class="fd-migrate-inline-panel" onclick="event.stopPropagation()">
              <input id="fd-tray-collection-input" class="fd-migrate-inline-input" type="text" value="${escapeHtml(trayCollectionName)}" placeholder="Stack name..." oninput="BuJoFilmDiary.setTrayCollectionName(this.value)" />
              <div class="fd-migrate-inline-actions">
                <button type="button" class="fd-migrate-inline-btn is-cancel" onclick="BuJoFilmDiary.clearTrayInline()">Cancel</button>
                <button type="button" class="fd-migrate-inline-btn is-confirm" onclick="BuJoFilmDiary.confirmTrayCollection()">OK</button>
              </div>
            </div>` : ''}
        </div>

        <div data-tray-action="schedule" class="fd-migrate-slot ${showScheduleInput ? 'is-hover' : ''}" onclick="BuJoFilmDiary.executeTrayAction('schedule')">
          <span>📅</span><span>Schedule</span>
          ${showScheduleInput ? `
            <div class="fd-migrate-inline-panel" onclick="event.stopPropagation()">
              <input id="fd-tray-schedule-input" class="fd-migrate-inline-input" type="date" value="${escapeHtml(trayScheduleDate)}" onchange="BuJoFilmDiary.setTrayScheduleDate(this.value)" />
              <div class="fd-migrate-inline-actions">
                <button type="button" class="fd-migrate-inline-btn is-cancel" onclick="BuJoFilmDiary.clearTrayInline()">Cancel</button>
                <button type="button" class="fd-migrate-inline-btn is-confirm" onclick="BuJoFilmDiary.confirmTraySchedule()">Set</button>
              </div>
            </div>` : ''}
        </div>

        <button type="button" data-tray-action="move-top" class="fd-migrate-slot ${trayHoverAction === 'move-top' ? 'is-hover' : ''}" onclick="BuJoFilmDiary.executeTrayAction('move-top')">
          <span>⬆</span><span>Move to Top</span>
        </button>

        <button type="button" data-tray-action="remove" class="fd-migrate-slot is-danger ${trayHoverAction === 'remove' ? 'is-hover' : ''}" onclick="BuJoFilmDiary.executeTrayAction('remove')">
          <span>🗑</span><span>Remove</span>
        </button>

        <div class="fd-migrate-footer">
          <button type="button" class="fd-migrate-cancel" onclick="BuJoFilmDiary.closeMigrationTray()">Cancel</button>
        </div>
      </div>
    `;
    if (!existing) document.body.appendChild(el);
  }

  function clearWatchedDropOverlay() {
    clearTimeout(watchedOverlayTimer);
    watchedOverlayTimer = null;
    document.getElementById('fd-watched-drop-portal')?.remove();
  }

  function renderWatchedDropOverlayPortal(armed = false) {
    const show = Boolean(dragSession && dragSession.enteredWatchedDuringDrag && !trayOpen);
    if (!show) {
      clearWatchedDropOverlay();
      return;
    }
    const count = getSessionFilmIds().length;
    let el = document.getElementById('fd-watched-drop-portal');
    if (!el) {
      el = document.createElement('div');
      el.id = 'fd-watched-drop-portal';
      el.innerHTML = `
        <div class="fd-watched-drop-overlay">
          <div class="fd-watched-drop-square">
            <span style="font-size:26px;">✓</span>
            <span>Move to Watched</span>
            <span class="fd-watched-drop-count" style="font-size:11px;font-weight:700;opacity:0.7;"></span>
          </div>
        </div>
      `;
      document.body.appendChild(el);
    }
    const square = el.querySelector('.fd-watched-drop-square');
    const countEl = el.querySelector('.fd-watched-drop-count');
    if (square) square.classList.toggle('is-armed', Boolean(armed));
    if (countEl) countEl.textContent = `${count} ${count === 1 ? 'film' : 'films'}`;
  }

  // Scoop & drag-to-edge engine
  function stopScoopDwell() {
    clearTimeout(scoopSettleTimer);
    clearTimeout(scoopTimer);
    cancelAnimationFrame(scoopRaf);
    scoopSettleTimer = null;
    scoopTimer = null;
    scoopRaf = null;
    if (mountEl) {
      mountEl.querySelectorAll('.is-scoop-hover').forEach((node) => {
        node.classList.remove('is-scoop-hover');
        node.style.removeProperty('--scoop-progress');
      });
    }
    scoopHoverId = null;
    scoopHoverStart = 0;
  }

  function updateHoverScoop(clientX, clientY) {
    if (!dragSession || trayOpen || dragSession.enteredWatchedDuringDrag || state.tab === 'watched') {
      stopScoopDwell();
      return;
    }
    const targetEl = document.elementFromPoint(clientX, clientY)?.closest('[data-fd-id]');
    const candidateId = targetEl?.dataset.fdId || null;
    if (!candidateId || candidateId === dragSession.primaryId || dragSession.scoopedIds.includes(candidateId)) {
      stopScoopDwell();
      return;
    }
    if (scoopHoverId !== candidateId) {
      stopScoopDwell();
      scoopHoverId = candidateId;
      scoopSettleTimer = setTimeout(() => {
        if (!dragSession || scoopHoverId !== candidateId || !targetEl.isConnected) return;
        scoopHoverStart = performance.now();
        targetEl.classList.add('is-scoop-hover');
        const tick = (now) => {
          if (!dragSession || scoopHoverId !== candidateId || !scoopHoverStart) return;
          const pct = Math.min(100, ((now - scoopHoverStart) / SCOOP_DWELL_MS) * 100);
          targetEl.style.setProperty('--scoop-progress', `${pct.toFixed(1)}%`);
          if (pct < 100) scoopRaf = requestAnimationFrame(tick);
        };
        scoopRaf = requestAnimationFrame(tick);
        scoopTimer = setTimeout(() => {
          if (!dragSession || scoopHoverId !== candidateId) return;
          dragSession.scoopedIds.push(candidateId);
          targetEl.classList.remove('is-scoop-hover');
          targetEl.classList.add('is-scooped');
          updateGhostBadge();
          stopScoopDwell();
        }, SCOOP_DWELL_MS);
      }, SCOOP_SETTLE_MS);
    }
  }

  function getSessionFilmIds() {
    if (!dragSession) return [];
    return [...new Set([dragSession.primaryId, ...dragSession.selectedIds, ...dragSession.scoopedIds].map(String))];
  }

  function updateGhostBadge() {
    if (!dragSession?.ghost) return;
    const count = getSessionFilmIds().length;
    const badge = dragSession.ghost.querySelector('.fd-ghost-badge');
    if (badge) badge.textContent = count > 1 ? `→ Watched · ${count}` : '→ Watched';
    dragSession.ghost.classList.toggle('is-stacked', count > 1);
    dragSession.ghost.style.setProperty('--stack-extra', count >= 3 ? '1' : '0.45');
  }

  function ensureEdgeGlows() {
    let left = document.getElementById('fd-edge-left');
    let right = document.getElementById('fd-edge-right');
    if (!left) {
      left = document.createElement('div');
      left.id = 'fd-edge-left';
      left.className = 'fd-edge-glow is-left';
      document.body.appendChild(left);
    }
    if (!right) {
      right = document.createElement('div');
      right.id = 'fd-edge-right';
      right.className = 'fd-edge-glow is-right';
      document.body.appendChild(right);
    }
    return { left, right };
  }

  function bindWatchlistDragTriggers() {
    if (!mountEl) return;
    const triggers = mountEl.querySelectorAll('[data-fd-drag-id]');
    triggers.forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();

        const primaryId = String(btn.dataset.fdDragId);
        const film = state.films.find(f => String(f.id) === primaryId);
        if (!film) return;

        const sourceCard = btn.closest('.fd-entry-panel, .fd-grid-tile');
        const rect = sourceCard ? sourceCard.getBoundingClientRect() : btn.getBoundingClientRect();
        const metaLine = [film.director, film.year, film.runtime ? `${film.runtime}m` : ''].filter(Boolean).join(' • ');

        const ghost = document.createElement('div');
        ghost.className = 'fd-ghost-card';
        ghost.style.width = `${Math.min(340, Math.max(220, rect.width))}px`;
        ghost.style.transform = `translate3d(${e.clientX - 28}px, ${e.clientY - 22}px, 0) scale(1.03)`;
        ghost.innerHTML = `
          ${film.posterUrl
            ? `<img src="${escapeHtml(film.posterUrl)}" alt="" style="width:32px;height:46px;object-fit:cover;border-radius:8px;flex-shrink:0;">`
            : `<span style="font-size:18px;flex-shrink:0;">🎬</span>`}
          <div style="min-width:0;flex:1;">
            <div style="font-size:13px;font-weight:800;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(film.title)}</div>
            ${metaLine ? `<div style="font-size:11px;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(metaLine)}</div>` : ''}
          </div>
          <span class="fd-ghost-badge">→ Watched</span>
        `;
        document.body.appendChild(ghost);
        sourceCard?.classList.add('is-dragging');

        const selectedIds = state.selectedIds.includes(primaryId) ? [...state.selectedIds] : [];
        dragSession = {
          primaryId,
          selectedIds,
          scoopedIds: [],
          ghost,
          sourceCard,
          offsetX: 28,
          offsetY: 22,
          overRightEdge: false,
          enteredWatchedDuringDrag: false,
          returningToWatchlist: false,
          hoverSlotRect: null,
          hoverCollectionId: null,
        };
        updateGhostBadge();

        const { left: leftGlow, right: rightGlow } = ensureEdgeGlows();

        const onMove = (ev) => {
          if (!dragSession) return;
          const x = ev.clientX - dragSession.offsetX;
          const y = ev.clientY - dragSession.offsetY;

          const w = window.innerWidth;
          const inLeft = ev.clientX <= EDGE_PX;
          const inRight = ev.clientX >= w - EDGE_PX;
          const allowRightEdge = state.tab !== 'watched' || dragSession.enteredWatchedDuringDrag;

          leftGlow.classList.toggle('is-active', inLeft);
          rightGlow.classList.toggle('is-active', inRight && allowRightEdge);

          if (trayOpen) {
            const slots = document.querySelectorAll('[data-tray-action]');
            let matched = null;
            let hitRect = null;
            slots.forEach((slot) => {
              const r = slot.getBoundingClientRect();
              const hit = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
              slot.classList.toggle('is-hover', hit);
              if (hit) { matched = slot.dataset.trayAction; hitRect = r; }
            });
            trayHoverAction = matched;
            dragSession.hoverSlotRect = hitRect;
            dragSession.ghost.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1.03)`;
            return;
          }

          dragSession.ghost.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1.03)`;

          if (inLeft) {
            clearTimeout(edgeRightTimer);
            edgeRightTimer = null;

            if (dragSession.enteredWatchedDuringDrag || state.tab === 'watched') {
              clearTimeout(leftTrayTimer);
              leftTrayTimer = null;
              clearWatchedDropOverlay();
              dragSession.enteredWatchedDuringDrag = false;
              dragSession.overRightEdge = false;
              leftReturnCooldownUntil = Date.now() + 550;
              if (!dragSession.returningToWatchlist) {
                dragSession.returningToWatchlist = true;
                state.tab = 'watchlist';
                render();
              }
              return;
            }

            if (Date.now() < leftReturnCooldownUntil) return;
            if (!leftTrayTimer) {
              leftTrayTimer = setTimeout(() => {
                leftTrayTimer = null;
                if (!dragSession || trayOpen || state.tab === 'watched') return;
                trayFilmIds = getSessionFilmIds();
                trayScheduleDate = todayIso();
                trayCollectionName = '';
                trayOpen = true;
                renderMigrationTrayPortal();
              }, TRAY_DWELL_MS);
            }
            return;
          }

          clearTimeout(leftTrayTimer);
          leftTrayTimer = null;

          const squareEl = document.querySelector('#fd-watched-drop-portal .fd-watched-drop-square');
          let overWatchedSquare = false;
          if (dragSession.enteredWatchedDuringDrag && squareEl) {
            const sr = squareEl.getBoundingClientRect();
            const pad = 16;
            overWatchedSquare =
              ev.clientX >= sr.left - pad &&
              ev.clientX <= sr.right + pad &&
              ev.clientY >= sr.top - pad &&
              ev.clientY <= sr.bottom + pad;
          }

          if (inRight && allowRightEdge) {
            dragSession.overRightEdge = true;
            dragSession.returningToWatchlist = false;
            if (!edgeRightTimer && state.tab !== 'watched') {
              edgeRightTimer = setTimeout(() => {
                edgeRightTimer = null;
                if (!dragSession || trayOpen) return;
                state.tab = 'watched';
                dragSession.enteredWatchedDuringDrag = true;
                stopScoopDwell();
                render();
                renderWatchedDropOverlayPortal(overWatchedSquare);
              }, EDGE_DWELL_MS);
            } else if (dragSession.enteredWatchedDuringDrag) {
              renderWatchedDropOverlayPortal(overWatchedSquare);
            }
          } else {
            dragSession.overRightEdge = false;
            clearTimeout(edgeRightTimer);
            edgeRightTimer = null;
            if (dragSession.enteredWatchedDuringDrag) {
              renderWatchedDropOverlayPortal(overWatchedSquare);
            }
          }

          const colTarget = (!dragSession.enteredWatchedDuringDrag && state.tab === 'watchlist')
            ? document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-collection-id]')
            : null;
          document.querySelectorAll('[data-collection-id].is-drop-target').forEach((el) => {
            el.classList.toggle('is-drop-target', el === colTarget);
          });
          dragSession.hoverCollectionId = colTarget?.dataset.collectionId || null;

          updateHoverScoop(ev.clientX, ev.clientY);
        };

        const onUp = (ev) => {
          if (!dragSession) return;
          clearTimeout(leftTrayTimer);
          leftTrayTimer = null;
          clearTimeout(edgeRightTimer);
          edgeRightTimer = null;
          clearWatchedDropOverlay();
          stopScoopDwell();
          leftGlow.classList.remove('is-active');
          rightGlow.classList.remove('is-active');

          const ids = getSessionFilmIds();
          const sessionGhost = dragSession.ghost;
          const sessionSource = dragSession.sourceCard;
          const hitRect = dragSession.hoverSlotRect;
          const sessionEnteredWatched = dragSession.enteredWatchedDuringDrag;
          const targetColId = dragSession.hoverCollectionId;
          const dropOnRight =
            Boolean(sessionEnteredWatched) ||
            (state.tab !== 'watched' && ev.clientX >= window.innerWidth - EDGE_PX);

          dragSession = null;

          document.querySelectorAll('[data-collection-id].is-drop-target').forEach((el) => {
            el.classList.remove('is-drop-target');
          });

          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);

          const finishCleanup = () => {
            sessionGhost?.remove();
            sessionSource?.classList.remove('is-dragging');
          };

          if (trayOpen) {
            if (trayHoverAction && hitRect) {
              const cx = hitRect.left + hitRect.width / 2 - rect.width / 2;
              const cy = hitRect.top + hitRect.height / 2 - 26;
              sessionGhost.style.setProperty('--drop-transform', `translate3d(${cx}px, ${cy}px, 0) scale(0.55)`);
              sessionGhost.classList.add('is-sinking-drop');
              window.setTimeout(() => {
                finishCleanup();
                trayFilmIds = ids;
                if (trayHoverAction === 'create-collection' || trayHoverAction === 'schedule') {
                  renderMigrationTrayPortal();
                } else {
                  executeTrayAction(trayHoverAction);
                }
              }, 230);
            } else {
              finishCleanup();
            }
            return;
          }

          finishCleanup();
          if (targetColId && !sessionEnteredWatched && state.tab === 'watchlist') {
            addFilmsToCollection(targetColId, ids);
            return;
          }
          if (dropOnRight) {
            startLogQueue(ids);
          }
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      });
    });
  }

  // Deck swipe (Watchlist = 0% left, Watched = -50% right)
  function bindDeckSwipe() {
    const deck = document.getElementById('bujo-film-deck-swipe');
    const viewport = document.getElementById('bujo-carousel-viewport');
    const track = document.getElementById('bujo-carousel-track');
    if (!deck || !viewport || !track) return;

    let startX = 0;
    let startY = 0;
    let activePointerId = null;
    let dragging = false;
    let lockedHorizontal = false;
    let settleTimer = null;

    const basePct = () => (state.tab === 'watched' ? -50 : 0);

    const resetTrack = () => {
      window.clearTimeout(settleTimer);
      settleTimer = null;
      track.classList.remove('is-dragging');
      track.style.transition = '';
      track.style.transform = `translate3d(${basePct()}%, 0, 0)`;
    };

    const commitTab = (nextTab) => {
      settleTimer = null;
      if (nextTab === state.tab) { resetTrack(); return; }
      state.tab = nextTab;
      state.searchInputFocused = false;
      if (nextTab === 'watched') ensureCurrentMonthExpanded();
      render();
    };

    resetTrack();

    const onWindowMove = (e) => {
      if (!dragging || e.pointerId !== activePointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!lockedHorizontal) {
        if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
        if (Math.abs(dy) > Math.abs(dx) * 1.15) {
          cleanupListeners();
          dragging = false;
          activePointerId = null;
          return;
        }
        lockedHorizontal = true;
        window.clearTimeout(settleTimer);
        settleTimer = null;
        track.classList.add('is-dragging');
      }
      if (e.cancelable) e.preventDefault();
      const width = viewport.clientWidth || 1;
      const isEdgeBounce = (state.tab === 'watchlist' && dx > 0) || (state.tab === 'watched' && dx < 0);
      const deltaPct = ((isEdgeBounce ? dx * 0.3 : dx) / width) * 50;
      track.style.transform = `translate3d(${Math.max(-56, Math.min(6, basePct() + deltaPct))}%, 0, 0)`;
    };

    const onWindowUp = (e) => {
      if (!dragging || e.pointerId !== activePointerId) return;
      const dx = e.clientX - startX;
      dragging = false;
      activePointerId = null;
      cleanupListeners();
      if (!lockedHorizontal) { resetTrack(); return; }
      track.classList.remove('is-dragging');
      const threshold = Math.min(72, (viewport.clientWidth || 1) * 0.18);
      let targetTab = state.tab;
      if (state.tab === 'watchlist' && dx < -threshold) targetTab = 'watched';
      if (state.tab === 'watched' && dx > threshold) targetTab = 'watchlist';
      track.style.transition = 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)';
      track.style.transform = `translate3d(${targetTab === 'watched' ? -50 : 0}%, 0, 0)`;
      if (targetTab !== state.tab) {
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(() => commitTab(targetTab), 245);
      }
    };

    function cleanupListeners() {
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('pointercancel', onWindowUp);
    }

    deck.addEventListener('pointerdown', (e) => {
      if (trayOpen) return;
      if (dragSession && !document.querySelector('.fd-ghost-card')) {
        dragSession = null;
      }
      if (dragSession) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target.closest('input, textarea, select, button, [data-no-swipe], [data-fd-drag-id]')) return;
      cleanupListeners();
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      dragging = true;
      lockedHorizontal = false;
      window.addEventListener('pointermove', onWindowMove, { passive: false });
      window.addEventListener('pointerup', onWindowUp);
      window.addEventListener('pointercancel', onWindowUp);
    });
  }

  function bindCardHeaderScrollFade(scrollRoot = window) {
    const headers = Array.from(document.querySelectorAll('[data-scroll-fade]'));
    if (!headers.length) return () => {};
    let ticking = false;
    const update = () => {
      ticking = false;
      for (const el of headers) {
        const offset = el.getBoundingClientRect().top;
        const raw = offset < 0 ? 1 - Math.min(1, Math.abs(offset) / 64) : 1;
        el.style.setProperty('--fade', (raw * raw * (3 - 2 * raw)).toFixed(3));
        el.style.setProperty('--shift', `${offset < 0 ? Math.max(-14, offset * 0.25) : 0}px`);
      }
    };
    const onScroll = () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };
    update();
    scrollRoot.addEventListener('scroll', onScroll, { passive: true });
    return () => scrollRoot.removeEventListener('scroll', onScroll);
  }

  function syncModalPortal(html) {
    const isOpen = Boolean(html && html.trim());
    if (isOpen) {
      if (!modalPortalEl) {
        modalPortalEl = document.createElement('div');
        modalPortalEl.id = 'bujo-film-modal-portal';
        document.body.appendChild(modalPortalEl);
      }
      modalPortalEl.style.cssText = 'position:fixed;inset:0;width:100vw;height:100dvh;z-index:2147483000;overflow:hidden;';
      modalPortalEl.innerHTML = html;
    } else if (modalPortalEl) {
      modalPortalEl.innerHTML = '';
      modalPortalEl.style.cssText = '';
    }
  }

  function renderHalfStarPicker(rating, clickCallPrefix, uniquePrefix) {
    const val = Number(rating || 0);
    let html = '<div style="display:flex;align-items:center;gap:4px;">';
    for (let i = 1; i <= 5; i++) {
      const gradId = `${uniquePrefix}_grad_${i}`;
      let fill = 'rgba(148,163,184,0.35)';
      if (val >= i) fill = '#f59e0b';
      else if (val >= i - 0.5) fill = `url(#${gradId})`;
      html += `
        <span style="position:relative;display:inline-flex;width:26px;height:26px;cursor:pointer;user-select:none;">
          <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
            <defs><linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="50%" stop-color="#f59e0b"/><stop offset="50%" stop-color="rgba(148,163,184,0.35)"/></linearGradient></defs>
            <path fill="${fill}" d="M12 2.2l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.2z"/>
          </svg>
          <span onclick="${clickCallPrefix}(${i - 0.5})" style="position:absolute;left:0;top:0;width:50%;height:100%;"></span>
          <span onclick="${clickCallPrefix}(${i})" style="position:absolute;right:0;top:0;width:50%;height:100%;"></span>
        </span>`;
    }
    return html + `<span style="margin-left:6px;font-size:12px;font-weight:700;opacity:0.85;">${val.toFixed(1)}</span></div>`;
  }

  function renderContextPillsRow(currentContext, onSelectCallPrefix) {
    const curLower = String(currentContext || '').toLowerCase();
    return `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;">${
      CONTEXT_PILLS.map(pill => {
        const active = curLower.includes(pill.toLowerCase());
        return `<button type="button" onclick="${onSelectCallPrefix}('${escapeHtml(pill)}')" style="border:1px solid ${active ? '#0f172a' : 'rgba(15,23,42,0.12)'};border-radius:999px;padding:3px 9px;font-size:11px;font-weight:700;cursor:pointer;background:${active ? '#0f172a' : 'rgba(255,255,255,0.85)'};color:${active ? '#fff' : '#334155'};">${escapeHtml(pill)}</button>`;
      }).join('')
    }</div>`;
  }

  function renderArtworkItemRow(item, actionLabel, actionOnClick) {
    const title = escapeHtml(item && item.title ? item.title : 'Untitled');
    const year = item && item.year ? ` (${escapeHtml(String(item.year))})` : '';
    const meta = [
      item && item.director ? item.director : '',
      item && item.releaseDate ? String(item.releaseDate).slice(0, 4) : '',
    ].filter(Boolean).map(escapeHtml).join(' • ');

    const poster = item && item.posterUrl
      ? `<img src="${escapeHtml(item.posterUrl)}" alt="" loading="lazy" style="width:38px;height:56px;object-fit:cover;border-radius:8px;flex-shrink:0;">`
      : `<div style="width:38px;height:56px;border-radius:8px;background:rgba(15,23,42,0.52);border:1px solid rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:15px;">🎬</div>`;

    const candidateId = registerCandidate(item || {});
    const safeHandler = actionOnClick
      ? String(actionOnClick).replace(/"/g, '&quot;')
      : `BuJoFilmDiary.addCandidateToWatchlist('${candidateId}')`;

    return `
      <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid rgba(255,255,255,0.14);">
        <div onclick="BuJoFilmDiary.openExternalCandidateInModal('${candidateId}')" style="display:flex;align-items:center;gap:10px;flex:1;min-width:0;cursor:pointer;">
          ${poster}
          <div style="min-width:0;flex:1;">
            <div style="font-size:13px;font-weight:700;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${title}${year}</div>
            ${meta ? `<div style="font-size:11px;color:rgba(226,232,240,0.78);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${meta}</div>` : ''}
          </div>
        </div>
        <button type="button" onclick="${safeHandler}" style="border:1px solid rgba(255,255,255,0.24);border-radius:999px;padding:5px 10px;background:rgba(15,23,42,0.74);color:#f8fafc;font-size:11px;font-weight:700;cursor:pointer;flex-shrink:0;">
          ${escapeHtml(actionLabel || '+ Watchlist')}
        </button>
      </div>`;
  }

  function saveAddDraft() {
    const title = String(state.addDraft.title || '').trim();
    if (!title) return;
    const status = state.addDraft.status === 'watched' ? 'watched' : 'watchlist';
    const watchDate = status === 'watched'
      ? (/^\d{4}-\d{2}-\d{2}$/.test(state.addDraft.watchedDate || '') ? state.addDraft.watchedDate : todayIso())
      : '';
    const film = normalizeFilm({
      id: uid(),
      title,
      director: state.addDraft.director,
      year: state.addDraft.year,
      runtime: state.addDraft.runtime,
      status,
      watchDate,
      loggedAt: status === 'watched' ? Date.now() : 0,
      rating: state.addDraft.rating,
      liked: state.addDraft.liked,
      rewatch: state.addDraft.rewatch,
      context: state.addDraft.context,
      genres: state.addDraft.genres,
      cast: state.addDraft.cast,
      streaming: state.addDraft.streaming,
      posterUrl: state.addDraft.posterUrl,
      overview: state.addDraft.overview,
      tmdbId: state.addDraft.tmdbId,
      collection: state.addDraft.collection,
    });
    state.films.unshift(film);
    if (status === 'watched') {
      state.expandedYears[watchDate.slice(0, 4)] = true;
      state.expandedMonths[watchDate.slice(0, 7)] = true;
      state.tab = 'watched';
    } else {
      state.tab = 'watchlist';
    }
    state.addModalOpen = false;
    state.addDraft = emptyAddDraft();
    state.tmdbSearchHits = [];
    saveData();
    render();
  }

  function renderAddMovieModalHtml() {
    if (!state.addModalOpen) return '';
    const d = state.addDraft;
    return `
      <div onclick="if(event.target===this) BuJoFilmDiary.closeAddModal()" style="position:fixed;inset:0;z-index:2147483070;background:rgba(2,6,23,0.55);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;">
        <div onclick="event.stopPropagation()" style="width:100%;max-width:430px;max-height:85dvh;overflow-y:auto;border-radius:26px;padding:18px;background:rgba(255,255,255,0.96);color:#0f172a;box-shadow:0 24px 60px rgba(0,0,0,0.35);box-sizing:border-box;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
            <h3 style="margin:0;font-size:17px;font-weight:800;">Add Movie</h3>
            <button type="button" onclick="BuJoFilmDiary.closeAddModal()" style="border:none;border-radius:999px;width:30px;height:30px;background:rgba(15,23,42,0.08);font-weight:800;cursor:pointer;">✕</button>
          </div>
          <div style="position:relative;margin-bottom:10px;">
            <input type="text" value="${escapeHtml(d.title)}" placeholder="Movie title..." oninput="BuJoFilmDiary.scheduleTmdbAddSearch(this.value)" style="width:100%;padding:10px 12px;border-radius:12px;border:1px solid rgba(15,23,42,0.16);font-size:13px;box-sizing:border-box;" />
            <div id="bujo-add-tmdb-dropdown" style="display:none;position:relative;margin-top:4px;border-radius:12px;border:1px solid rgba(15,23,42,0.12);background:#fff;overflow:hidden;"></div>
          </div>
       <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
            <input type="text" value="${escapeHtml(d.director)}" placeholder="Director" oninput="BuJoFilmDiary.setAddDraftField('director', this.value)" style="width:100%;padding:9px 11px;border-radius:12px;border:1px solid rgba(15,23,42,0.16);font-size:12px;box-sizing:border-box;" />
            <input type="text" value="${escapeHtml(d.year)}" placeholder="Year" oninput="BuJoFilmDiary.setAddDraftField('year', this.value)" style="width:100%;padding:9px 11px;border-radius:12px;border:1px solid rgba(15,23,42,0.16);font-size:12px;box-sizing:border-box;" />
          </div>
          <div style="display:flex;gap:8px;margin-bottom:14px;">
            <button type="button" onclick="BuJoFilmDiary.setAddDraftField('status','watchlist'); BuJoFilmDiary.renderNow();" style="flex:1;padding:8px;border-radius:12px;border:1px solid rgba(15,23,42,0.16);font-weight:700;font-size:12px;cursor:pointer;background:${d.status === 'watchlist' ? '#0f172a' : '#fff'};color:${d.status === 'watchlist' ? '#fff' : '#0f172a'};">Watchlist</button>
            <button type="button" onclick="BuJoFilmDiary.setAddDraftField('status','watched'); BuJoFilmDiary.renderNow();" style="flex:1;padding:8px;border-radius:12px;border:1px solid rgba(15,23,42,0.16);font-weight:700;font-size:12px;cursor:pointer;background:${d.status === 'watched' ? '#0f172a' : '#fff'};color:${d.status === 'watched' ? '#fff' : '#0f172a'};">Watched</button>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" onclick="BuJoFilmDiary.closeAddModal()" style="border:1px solid rgba(15,23,42,0.16);border-radius:999px;padding:8px 14px;background:#fff;font-size:12px;font-weight:700;cursor:pointer;">Cancel</button>
            <button type="button" onclick="BuJoFilmDiary.saveAddDraft()" style="border:none;border-radius:999px;padding:8px 18px;background:#0284c7;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Save</button>
          </div>
        </div>
      </div>`;
  }

  function renderDetailModalHtml() {
    const topView = state.modalStack[state.modalStack.length - 1];
    if (!topView) return '';

    const rootFilm = topView.film || state.films.find(f => String(f.id) === String(state.modalStack[0].filmId));
    const activeFilm = topView.film || state.films.find(f => String(f.id) === String(topView.filmId)) || rootFilm;
    const bgPoster = (activeFilm && activeFilm.posterUrl) || (rootFilm && rootFilm.posterUrl) || '';
    let innerViewHtml = '';

    if (topView.type === 'film' && activeFilm) {
      const isAlreadySaved = Boolean(
        topView.isSaved || state.films.some(f => String(f.id) === String(activeFilm.id) || f.title.toLowerCase() === activeFilm.title.toLowerCase())
      );
      const activeCandId = registerCandidate(activeFilm);
      innerViewHtml = `
        <div style="padding-top:44px;text-shadow:0 1px 2px rgba(0,0,0,0.45);">
          <div style="display:flex;gap:14px;align-items:flex-start;margin-bottom:14px;">
            ${activeFilm.posterUrl
              ? `<img src="${escapeHtml(activeFilm.posterUrl)}" alt="" style="width:76px;height:110px;object-fit:cover;border-radius:14px;border:1px solid rgba(255,255,255,0.28);box-shadow:0 10px 24px rgba(0,0,0,0.38);flex-shrink:0;">`
              : `<div style="width:76px;height:110px;border-radius:14px;background:rgba(15,23,42,0.52);border:1px solid rgba(255,255,255,0.22);display:flex;align-items:center;justify-content:center;font-size:26px;flex-shrink:0;">🎬</div>`}
            <div style="flex:1;min-width:0;">
              <h3 style="margin:0 0 4px;font-size:20px;font-weight:800;line-height:1.2;color:#f8fafc;">${escapeHtml(activeFilm.title)}</h3>
              <div style="font-size:12px;color:rgba(241,245,249,0.86);">
                ${activeFilm.director
                  ? `<button type="button" onclick="BuJoFilmDiary.pushPersonView('${escapeHtml(activeFilm.director)}','Director')" style="background:rgba(15,23,42,0.72);border:1px solid rgba(255,255,255,0.24);border-radius:999px;padding:2px 9px;font-weight:700;cursor:pointer;color:#f8fafc;text-shadow:none;">${escapeHtml(activeFilm.director)}</button>`
                  : ''}
                ${activeFilm.year ? `<span> • ${escapeHtml(activeFilm.year)}</span>` : ''}
                ${activeFilm.runtime ? `<span> • ${escapeHtml(activeFilm.runtime)}m</span>` : ''}
              </div>
              ${(activeFilm.genres && activeFilm.genres.length) ? `<div style="margin-top:6px;font-size:11px;color:rgba(226,232,240,0.82);">${activeFilm.genres.map(g => escapeHtml(g)).join(' • ')}</div>` : ''}
              ${activeFilm.streaming ? `<div style="margin-top:5px;font-size:11px;font-weight:700;color:#38bdf8;">▶ ${escapeHtml(activeFilm.streaming)}</div>` : ''}
              ${!isAlreadySaved ? `<button type="button" onclick="BuJoFilmDiary.addCandidateToWatchlist('${activeCandId}')" style="margin-top:8px;border:1px solid rgba(255,255,255,0.28);border-radius:999px;padding:6px 12px;background:rgba(15,23,42,0.72);color:#f8fafc;font-size:11px;font-weight:700;cursor:pointer;">+ Add to Watchlist</button>` : ''}
            </div>
          </div>

          ${isAlreadySaved ? `
            <div style="padding:12px 2px;border-top:1px solid rgba(255,255,255,0.16);border-bottom:1px solid rgba(255,255,255,0.16);margin-bottom:14px;">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                <span style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:rgba(226,232,240,0.82);">Your Rating</span>
                <div style="display:flex;gap:6px;">
                  <button type="button" onclick="BuJoFilmDiary.toggleFilmFlag('${escapeHtml(activeFilm.id)}','liked')" style="border:1px solid ${activeFilm.liked ? 'rgba(251,113,133,0.6)' : 'rgba(255,255,255,0.24)'};border-radius:999px;padding:4px 10px;font-size:11px;font-weight:700;cursor:pointer;background:${activeFilm.liked ? 'rgba(225,29,72,0.38)' : 'rgba(15,23,42,0.68)'};color:#f8fafc;">♥ Like</button>
                  <button type="button" onclick="BuJoFilmDiary.toggleFilmFlag('${escapeHtml(activeFilm.id)}','rewatch')" style="border:1px solid ${activeFilm.rewatch ? 'rgba(56,189,248,0.6)' : 'rgba(255,255,255,0.24)'};border-radius:999px;padding:4px 10px;font-size:11px;font-weight:700;cursor:pointer;background:${activeFilm.rewatch ? 'rgba(2,132,199,0.38)' : 'rgba(15,23,42,0.68)'};color:#f8fafc;">↻ Rewatch</button>
                </div>
              </div>
              ${renderHalfStarPicker(activeFilm.rating, `BuJoFilmDiary.setFilmRating.bind(null,'${escapeHtml(activeFilm.id)}')`, `detail_${activeFilm.id}`)}
              <input type="text" value="${escapeHtml(activeFilm.context || '')}" placeholder="Watch context or note..." onchange="BuJoFilmDiary.setFilmContext('${escapeHtml(activeFilm.id)}', this.value)" style="width:100%;margin-top:10px;padding:8px 12px;border-radius:12px;border:1px solid rgba(255,255,255,0.24);background:rgba(15,23,42,0.56);color:#f8fafc;font-size:12px;box-sizing:border-box;" />
              ${activeFilm.status === 'watchlist' ? `<button type="button" onclick="BuJoFilmDiary.markWatchedFromCardToday('${escapeHtml(activeFilm.id)}')" style="width:100%;margin-top:10px;border:1px solid rgba(52,211,153,0.45);border-radius:14px;padding:10px;background:rgba(5,150,105,0.88);color:#fff;font-size:13px;font-weight:700;cursor:pointer;">✓ Mark as Watched (Today)</button>` : ''}
            </div>` : ''}

          ${(activeFilm.cast && activeFilm.cast.length) ? `
            <div style="margin-bottom:12px;">
              <div style="font-size:11px;font-weight:700;color:rgba(226,232,240,0.82);margin-bottom:6px;">Cast</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${activeFilm.cast.map(actor => `<button type="button" onclick="BuJoFilmDiary.pushPersonView('${escapeHtml(actor)}','Actor')" style="border:1px solid rgba(255,255,255,0.24);border-radius:999px;padding:5px 11px;background:rgba(15,23,42,0.72);font-size:12px;font-weight:600;cursor:pointer;color:#f8fafc;">${escapeHtml(actor)}</button>`).join('')}
              </div>
            </div>` : ''}

          ${activeFilm.overview ? `<p style="font-size:12px;line-height:1.55;color:rgba(241,245,249,0.9);margin:0 0 12px;">${escapeHtml(activeFilm.overview)}</p>` : ''}

          <button type="button" onclick="BuJoFilmDiary.pushMoreLikeThisView('${escapeHtml(activeFilm.id)}')" style="width:100%;border:1px solid rgba(255,255,255,0.24);border-radius:16px;padding:11px 14px;background:rgba(15,23,42,0.76);color:#f8fafc;font-size:13px;font-weight:700;cursor:pointer;">✦ More Like This &amp; Series</button>
        </div>`;
    } else if (topView.type === 'person') {
      const d = topView.data;
      const rows = (list) => (list || []).map(m => renderArtworkItemRow(m, '+ Watchlist', `BuJoFilmDiary.addCandidateToWatchlist('${registerCandidate(m)}')`)).join('');
      innerViewHtml = `
        <div style="padding-top:36px;text-shadow:0 1px 2px rgba(0,0,0,0.45);">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:rgba(226,232,240,0.75);">${escapeHtml(topView.role)}</div>
          <h3 style="margin:2px 0 12px;font-size:20px;font-weight:800;color:#f8fafc;">${escapeHtml(topView.name)}</h3>
          ${topView.loading
            ? `<div style="padding:20px;text-align:center;font-size:13px;color:rgba(241,245,249,0.82);">Loading filmography...</div>`
            : `<div><div style="font-size:11px;font-weight:800;color:rgba(226,232,240,0.78);margin-bottom:6px;">${tmdbActive() ? 'Notable Credits (TMDb)' : 'Connect TMDb in Settings for Full Filmography'}</div>${(d && d.tmdbList && d.tmdbList.length) ? rows(d.tmdbList) : `<div style="font-size:12px;color:rgba(226,232,240,0.8);">No extra credits returned.</div>`}</div>`}
        </div>`;
    } else if (topView.type === 'moreLikeThis') {
      const d = topView.data;
      const rows = (list) => (list || []).map(m => renderArtworkItemRow(m, '+ Watchlist', `BuJoFilmDiary.addCandidateToWatchlist('${registerCandidate(m)}')`)).join('');
      innerViewHtml = `
        <div style="padding-top:36px;text-shadow:0 1px 2px rgba(0,0,0,0.45);">
          <h3 style="margin:0 0 12px;font-size:19px;font-weight:800;color:#f8fafc;">More Like "${escapeHtml(topView.filmTitle || (rootFilm && rootFilm.title) || '')}"</h3>
          ${topView.loading
            ? `<div style="padding:20px;text-align:center;font-size:13px;color:rgba(241,245,249,0.82);">Finding series &amp; similar films...</div>`
            : `
              ${(d && d.seriesParts && d.seriesParts.length) ? `<div style="margin-bottom:14px;"><div style="font-size:11px;font-weight:800;color:rgba(226,232,240,0.78);margin-bottom:6px;">In This Series</div>${rows(d.seriesParts)}</div>` : ''}
              ${(d && d.recommendations && d.recommendations.length) ? `<div style="margin-bottom:14px;"><div style="font-size:11px;font-weight:800;color:rgba(226,232,240,0.78);margin-bottom:6px;">Recommended</div>${rows(d.recommendations)}</div>` : ''}
              ${(d && d.localSimilar && d.localSimilar.length) ? `<div><div style="font-size:11px;font-weight:800;color:rgba(226,232,240,0.78);margin-bottom:6px;">From Your Library</div>${rows(d.localSimilar)}</div>` : ''}
              ${(!d || (!(d.seriesParts && d.seriesParts.length) && !(d.recommendations && d.recommendations.length) && !(d.localSimilar && d.localSimilar.length))) ? `<div style="padding:14px;border-radius:14px;background:rgba(15,23,42,0.56);border:1px solid rgba(255,255,255,0.22);font-size:12px;">No related titles found yet.</div>` : ''}
            `}
        </div>`;
    }

    return `
      <div onclick="if(event.target===this) BuJoFilmDiary.closeFilmModal()" style="position:fixed;inset:0;z-index:2147483000;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;">
        ${bgPoster
          ? `<img src="${escapeHtml(bgPoster)}" alt="" style="position:fixed;inset:0;width:100vw;height:100dvh;object-fit:cover;object-position:center;pointer-events:none;z-index:0;" />`
          : `<div style="position:fixed;inset:0;background:rgba(2,6,23,0.72);pointer-events:none;z-index:0;"></div>`}
        <div style="position:fixed;inset:0;background:linear-gradient(rgba(2,6,23,0.34),rgba(2,6,23,0.58));pointer-events:none;z-index:1;"></div>
        <div onclick="event.stopPropagation()" style="position:relative;z-index:2;display:flex;flex-direction:column;width:100%;max-width:460px;max-height:86dvh;border-radius:30px;padding:18px 20px 22px;background:rgba(15,23,42,0.52);backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);border:1px solid rgba(255,255,255,0.22);box-shadow:0 24px 60px rgba(0,0,0,0.45);color:#f8fafc;box-sizing:border-box;overflow:hidden;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;flex-shrink:0;">
            ${state.modalStack.length > 1
              ? `<button type="button" onclick="BuJoFilmDiary.popModalView()" style="border:1px solid rgba(255,255,255,0.22);border-radius:999px;padding:6px 12px;background:rgba(15,23,42,0.58);color:#f8fafc;font-size:12px;font-weight:700;cursor:pointer;">‹ Back</button>`
              : '<span></span>'}
            <button type="button" onclick="BuJoFilmDiary.closeFilmModal()" aria-label="Close" style="border:1px solid rgba(255,255,255,0.22);border-radius:999px;width:32px;height:32px;background:rgba(15,23,42,0.58);color:#f8fafc;font-size:14px;font-weight:800;cursor:pointer;">✕</button>
          </div>
          <div style="flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding-right:2px;">
            <div class="${state.slideAnimClass}">${innerViewHtml}</div>
          </div>
        </div>
      </div>`;
  }

  function renderWatchlistRow(f) {
    const id = String(f.id);
    const isSelected = state.selectedIds.includes(id);
    return `
      <div class="fd-entry-panel ${isSelected ? 'is-selected' : ''}" data-fd-id="${escapeHtml(id)}">
        <button type="button" class="fd-drag-handle" data-fd-drag-id="${escapeHtml(id)}" data-fd-drag-status="watchlist" aria-label="Drag film">⋮⋮</button>
        <button type="button" class="fd-select-btn ${isSelected ? 'is-selected' : ''}" aria-pressed="${isSelected}" onclick="event.stopPropagation(); BuJoFilmDiary.toggleSelectFilm('${escapeHtml(id)}')">${isSelected ? '✓' : ''}</button>
        <div onclick="BuJoFilmDiary.openFilmModal('${escapeHtml(id)}')" style="display:flex;align-items:center;gap:12px;flex:1;min-width:0;cursor:pointer;">
          ${f.posterUrl
            ? `<img src="${escapeHtml(f.posterUrl)}" alt="" style="width:42px;height:60px;object-fit:cover;border-radius:10px;flex-shrink:0;">`
            : `<div style="width:42px;height:60px;border-radius:10px;background:var(--surface-pill);border:1px solid var(--surface-pill-border);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:17px;">🎞️</div>`}
          <div style="flex:1;min-width:0;">
            <div style="font-weight:700;font-size:14px;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(f.title)}</div>
            <div style="font-size:12px;color:var(--text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${escapeHtml(f.director || '')}${f.year ? ` • ${escapeHtml(f.year)}` : ''}${f.runtime ? ` • ${f.runtime}m` : ''}
            </div>
          </div>
        </div>
        ${f.scheduledDate ? `<button type="button" onclick="event.stopPropagation(); BuJoFilmDiary.openFutureLogEntry('${escapeHtml(f.futureLogEntryId || '')}');" class="fd-sched-pill">${FD_ICONS.calendar}<span>${escapeHtml(formatShortScheduledDate(f.scheduledDate))}</span></button>` : ''}
        <button type="button" aria-label="More options" onclick="event.stopPropagation(); BuJoFilmDiary.toggleWatchlistMenu('${escapeHtml(id)}', this)" style="width:32px;height:32px;border-radius:999px;border:1px solid var(--surface-pill-border);background:var(--surface-pill);color:var(--text-primary);font-size:13px;font-weight:800;cursor:pointer;flex-shrink:0;">•••</button>
      </div>`;
  }

  function renderCollectionsDrawerHtml() {
    pruneEmptyCollections();
    if (!state.collections.length) return '';
    const expanded = state.collectionsDrawerOpen;
    const rowsHtml = state.collections.map((col) => {
      const isOpen = Boolean(state.expandedCollections[col.id]);
      const members = col.filmIds
        .map(id => state.films.find(f => String(f.id) === String(id)))
        .filter(f => f && f.status === 'watchlist');
      const stripHtml = members.map(m => m.posterUrl
        ? `<img class="fd-collection-poster" src="${escapeHtml(m.posterUrl)}" alt="">`
        : `<span class="fd-collection-poster-fallback">🎬</span>`
      ).join('');
      return `
        <div class="fd-collection-row" data-collection-id="${escapeHtml(col.id)}">
          <button type="button" class="fd-collection-summary" onclick="BuJoFilmDiary.toggleCollectionExpand('${escapeHtml(col.id)}')">
            <div class="fd-collection-head">
              <span style="font-size:13px;font-weight:800;">${escapeHtml(col.name)} <span style="opacity:0.65;font-weight:600;">(${members.length})</span></span>
              <span style="font-size:12px;transform:rotate(${isOpen ? 180 : 0}deg);transition:transform 180ms ease;">▾</span>
            </div>
            <div class="fd-collection-posters">${stripHtml || '<span style="font-size:11px;opacity:0.7;">No unwatched films in collection</span>'}</div>
          </button>
          ${isOpen ? `<div class="fd-collection-items">${members.map(renderWatchlistRow).join('')}</div>` : ''}
        </div>`;
    }).join('');
    return `
      <div class="fd-collections-box">
        <button type="button" class="fd-collections-toggle" onclick="BuJoFilmDiary.toggleCollectionsDrawer()">
          <span>Collections (${state.collections.length})</span>
          <span style="transform:rotate(${expanded ? 180 : 0}deg);transition:transform 180ms ease;">▾</span>
        </button>
        ${expanded ? `<div class="fd-collections-body">${rowsHtml}</div>` : ''}
      </div>`;
  }

  function render() {
    if (!mountEl) return;
    closeWatchlistMenu();

    const watchedAll = state.films.filter(f => f.status === 'watched');
    const watched = getFilteredWatched();
    const watchlist = getWatchlist();
    const allExpanded = areAllYearsExpanded();
    const anim = state.pendingInsertAnim;

    const grouped = {};
    watched.forEach(f => {
      const d = f.watchDate || todayIso();
      const yr = d.slice(0, 4);
      const ym = d.slice(0, 7);
      grouped[yr] = grouped[yr] || {};
      grouped[yr][ym] = grouped[yr][ym] || [];
      grouped[yr][ym].push(f);
    });

    const yearsSorted = Object.keys(grouped).sort((a, b) => b.localeCompare(a));
    const watchedSectionsHtml = yearsSorted.map(yr => {
      const yExpanded = Boolean(state.expandedYears[yr]);
      const monthsSorted = Object.keys(grouped[yr]).sort((a, b) => b.localeCompare(a));
      const monthsHtml = monthsSorted.map((ym, mIdx) => {
        const mExpanded = Boolean(state.expandedMonths[ym]);
        const monthFilms = grouped[yr][ym];
        const filmCardsHtml = monthFilms.map(f => {
          const animClass = anim && anim.filmId === String(f.id)
            ? 'fd-anim-arrive'
            : (anim && anim.neighborId === String(f.id) ? 'fd-anim-part' : '');
          return `
            <div onclick="BuJoFilmDiary.openFilmModal('${escapeHtml(f.id)}')" class="fd-entry-panel ${animClass}" style="cursor:pointer;">
              ${f.posterUrl
                ? `<img src="${escapeHtml(f.posterUrl)}" alt="" style="width:42px;height:60px;object-fit:cover;border-radius:10px;flex-shrink:0;">`
                : `<div style="width:42px;height:60px;border-radius:10px;background:var(--surface-pill);border:1px solid var(--surface-pill-border);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:18px;">🎬</div>`}
              <div style="flex:1;min-width:0;">
                <div style="font-weight:700;font-size:14px;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(f.title)}</div>
                <div style="font-size:12px;color:var(--text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                  ${escapeHtml(f.director || 'Unknown Director')}${f.year ? ` (${escapeHtml(f.year)})` : ''} • ${escapeHtml(f.watchDate || '')}
                </div>
              </div>
              <div style="font-size:12px;font-weight:800;color:#d97706;flex-shrink:0;">★ ${Number(f.rating || 0).toFixed(1)}</div>
            </div>`;
        }).join('');
        return `
          <div style="${mIdx > 0 ? 'margin-top:8px;padding-top:8px;border-top:1px solid rgba(15,23,42,0.10);' : ''}">
            <button type="button" onclick="BuJoFilmDiary.toggleMonth('${ym}')" style="width:100%;display:flex;align-items:center;justify-content:space-between;background:none;border:none;cursor:pointer;padding:2px 0;color:inherit;">
              <span style="font-size:13px;font-weight:700;">${ym} <span style="opacity:0.65;font-weight:600;">(${monthFilms.length})</span></span>
              <span style="width:30px;height:30px;border-radius:999px;background:var(--surface-pill);border:1px solid var(--surface-pill-border);display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;transform:rotate(${mExpanded ? 180 : 0}deg);transition:transform 0.22s ease;">▾</span>
            </button>
            ${mExpanded ? `<div class="fd-panel-list" style="margin-top:6px;">${filmCardsHtml}</div>` : ''}
          </div>`;
      }).join('');
      return `
        <div style="padding:12px 2px;border-top:1px solid rgba(15,23,42,0.12);">
          <button type="button" onclick="BuJoFilmDiary.toggleYear('${yr}')" style="width:100%;display:flex;align-items:center;justify-content:space-between;background:none;border:none;cursor:pointer;padding:2px 0;color:inherit;">
            <span style="font-size:16px;font-weight:800;">${yr}</span>
            <span style="width:32px;height:32px;border-radius:999px;background:var(--surface-pill);border:1px solid var(--surface-pill-border);display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;transform:rotate(${yExpanded ? 180 : 0}deg);transition:transform 0.22s ease;">▾</span>
          </button>
          ${yExpanded ? `<div style="margin-top:6px;">${monthsHtml}</div>` : ''}
        </div>`;
    }).join('');

    const watchlistBodyHtml = (() => {
      const isGrid = state.watchlistView === 'grid';
      const toggleHtml = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
          <span style="font-size:12px;font-weight:700;color:var(--text-secondary);">
            ${state.selectedIds.length ? `${state.selectedIds.length} selected` : `${watchlist.length} in Watchlist`}
          </span>
          <div style="display:flex;align-items:center;gap:6px;">
            ${state.selectedIds.length ? `<button type="button" onclick="BuJoFilmDiary.clearSelection()" style="border:none;border-radius:999px;padding:4px 9px;font-size:11px;font-weight:700;cursor:pointer;background:var(--surface-pill);color:var(--text-primary);">Clear</button>` : ''}
            <div style="display:inline-flex;padding:3px;border-radius:999px;background:rgba(15,23,42,0.12);border:1px solid rgba(255,255,255,0.85);">
              <button type="button" onclick="BuJoFilmDiary.setWatchlistView('list')" style="border:none;border-radius:999px;padding:5px 11px;font-size:11px;font-weight:700;cursor:pointer;background:${!isGrid ? '#0f172a' : 'transparent'};color:${!isGrid ? '#fff' : '#0f172a'};">☰ List</button>
              <button type="button" onclick="BuJoFilmDiary.setWatchlistView('grid')" style="border:none;border-radius:999px;padding:5px 11px;font-size:11px;font-weight:700;cursor:pointer;background:${isGrid ? '#0f172a' : 'transparent'};color:${isGrid ? '#fff' : '#0f172a'};">⊞ Grid</button>
            </div>
          </div>
        </div>`;

      const collectionsHtml = renderCollectionsDrawerHtml();

      if (!watchlist.length && !state.collections.length) {
        return toggleHtml + `<div style="padding:28px;text-align:center;font-size:13px;opacity:0.7;">Your Watchlist is empty — tap + in the top right to queue one up.</div>`;
      }

      if (isGrid) {
        const gridHtml = watchlist.length
          ? `<div class="fd-grid-wrap">${watchlist.map(f => {
              const id = String(f.id);
              const isSelected = state.selectedIds.includes(id);
              return `
                <div class="fd-grid-tile ${isSelected ? 'is-selected' : ''}" data-fd-id="${escapeHtml(id)}" onclick="BuJoFilmDiary.openFilmModal('${escapeHtml(id)}')">
                  <button type="button" class="fd-grid-drag-btn" data-fd-drag-id="${escapeHtml(id)}" data-fd-drag-status="watchlist" aria-label="Drag film">⋮⋮</button>
                  <button type="button" class="fd-grid-select-btn ${isSelected ? 'is-selected' : ''}" onclick="event.stopPropagation(); BuJoFilmDiary.toggleSelectFilm('${escapeHtml(id)}')">${isSelected ? '✓' : ''}</button>
                  ${f.posterUrl
                    ? `<img src="${escapeHtml(f.posterUrl)}" alt="${escapeHtml(f.title)}" style="width:100%;height:100%;object-fit:cover;display:block;">`
                    : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:24px;">🎬</div>`}
                  <div style="position:absolute;inset:auto 0 0 0;padding:18px 8px 7px;background:linear-gradient(to top,rgba(2,6,23,0.82),rgba(2,6,23,0));">
                    <div style="font-size:11px;font-weight:700;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(f.title)}</div>
                  </div>
                </div>`;
            }).join('')}</div>`
          : '';
        return collectionsHtml + toggleHtml + gridHtml;
      }

      return collectionsHtml + toggleHtml + (watchlist.length ? `<div class="fd-panel-list">${watchlist.map(renderWatchlistRow).join('')}</div>` : '');
    })();

    let logQueueModalHtml = '';
    if (state.logDraft && state.logQueue.length) {
      const ld = state.logDraft;
      const total = state.logQueue.length;
      const pos = state.logQueueIndex + 1;
      const nextItem = state.logQueue[(state.logQueueIndex + 1) % total];
      const hasUnderCard = total > 1 && nextItem && nextItem.filmId !== ld.filmId;
      const morphClass = queuePhase === 'collapsing'
        ? 'is-collapsing'
        : (queuePhase === 'dropping' ? 'is-collapsing is-dropping' : '');

      logQueueModalHtml = `
        <div onclick="if(event.target===this) BuJoFilmDiary.cancelCurrentLogItem()" style="position:fixed;inset:0;z-index:2147483060;background:rgba(241,245,249,0.28);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;">
          <div class="fd-stack-stage" onclick="event.stopPropagation()">
            ${hasUnderCard ? `
              <div class="fd-stack-underlay">
                <div style="display:flex;align-items:center;gap:10px;">
                  ${nextItem.posterUrl
                    ? `<img src="${escapeHtml(nextItem.posterUrl)}" alt="" style="width:28px;height:40px;object-fit:cover;border-radius:7px;flex-shrink:0;">`
                    : `<span style="font-size:16px;">🎬</span>`}
                  <div style="min-width:0;flex:1;">
                    <div style="font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(nextItem.title)}</div>
                    <div style="font-size:10px;opacity:0.65;">Up next in stack</div>
                  </div>
                </div>
              </div>` : ''}

            <div class="fd-rating-morph-card ${morphClass}">
              <div style="display:flex;align-items:center;gap:10px;">
                ${ld.posterUrl
                  ? `<img src="${escapeHtml(ld.posterUrl)}" alt="" style="width:34px;height:48px;object-fit:cover;border-radius:9px;flex-shrink:0;">`
                  : `<span style="font-size:19px;flex-shrink:0;">🎬</span>`}
                <div style="min-width:0;flex:1;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <span style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#0284c7;">Log ${pos}/${total}</span>
                    <span style="font-size:10px;font-weight:700;opacity:0.65;">${total > 1 ? `${total - 1} left` : 'Last'}</span>
                  </div>
                  <div style="font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(ld.title)}</div>
                  <div style="font-size:11px;opacity:0.68;">${[ld.director, ld.year].filter(Boolean).map(escapeHtml).join(' • ') || 'Ready to log'}</div>
                </div>
              </div>

              <div class="fd-rating-drawer" style="margin-top:10px;">
                <input type="date" value="${escapeHtml(ld.watchDate || todayIso())}" onchange="BuJoFilmDiary.setLogDraftField('watchDate', this.value)" style="width:100%;padding:7px 10px;border-radius:12px;border:1px solid rgba(15,23,42,0.14);background:#fff;color:#0f172a;font-size:13px;font-weight:600;box-sizing:border-box;margin-bottom:8px;" />
                <div style="margin-bottom:8px;">${renderHalfStarPicker(ld.rating, 'BuJoFilmDiary.setLogDraftRating', 'queue_picker')}</div>
                <div style="display:flex;gap:6px;margin-bottom:6px;">
                  <button type="button" onclick="BuJoFilmDiary.toggleLogDraftFlag('liked')" style="flex:1;border:1px solid rgba(15,23,42,0.14);border-radius:12px;padding:6px;font-size:11px;font-weight:700;cursor:pointer;background:${ld.liked ? '#ffe4e6' : '#fff'};color:${ld.liked ? '#e11d48' : '#0f172a'};">♥ Like</button>
                  <button type="button" onclick="BuJoFilmDiary.toggleLogDraftFlag('rewatch')" style="flex:1;border:1px solid rgba(15,23,42,0.14);border-radius:12px;padding:6px;font-size:11px;font-weight:700;cursor:pointer;background:${ld.rewatch ? '#e0f2fe' : '#fff'};color:${ld.rewatch ? '#0284c7' : '#0f172a'};">↻ Rewatch</button>
                </div>
                ${renderContextPillsRow(ld.context, 'BuJoFilmDiary.toggleLogDraftContextPill')}
                <input type="text" value="${escapeHtml(ld.context || '')}" placeholder="Quick note..." oninput="BuJoFilmDiary.setLogDraftField('context', this.value)" style="width:100%;margin-top:8px;margin-bottom:12px;padding:7px 10px;border-radius:12px;border:1px solid rgba(15,23,42,0.14);background:#fff;color:#0f172a;font-size:12px;box-sizing:border-box;" />
                <div style="display:flex;justify-content:flex-end;gap:8px;">
                  <button type="button" onclick="BuJoFilmDiary.cancelCurrentLogItem()" style="border:1px solid rgba(15,23,42,0.18);border-radius:999px;padding:7px 13px;background:#fff;color:#0f172a;font-size:12px;font-weight:700;cursor:pointer;">Cancel</button>
                  <button type="button" onclick="BuJoFilmDiary.confirmCurrentLogItem()" style="border:none;border-radius:999px;padding:7px 16px;background:#0f172a;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Add to Watched</button>
                </div>
              </div>
            </div>
          </div>
        </div>`;
    }

    const carouselOffsetPct = state.tab === 'watched' ? -50 : 0;

    mountEl.innerHTML = `
      <div class="bujo-card-header" data-scroll-fade>
        <button type="button" onclick="BuJoFilmDiary.openAddModal()" class="fd-orb-plus-btn" aria-label="Add Movie" title="Add Movie" data-no-swipe>${FD_ICONS.plus}</button>
      </div>

      <div class="fd-tabs-wrap">
        <div class="fd-tabs" role="tablist">
          <button type="button" role="tab" aria-selected="${state.tab === 'watchlist'}" onclick="BuJoFilmDiary.setTab('watchlist')" class="fd-tab ${state.tab === 'watchlist' ? 'is-active' : ''}">Watchlist (${watchlist.length})</button>
          <button type="button" role="tab" aria-selected="${state.tab === 'watched'}" onclick="BuJoFilmDiary.setTab('watched')" class="fd-tab ${state.tab === 'watched' ? 'is-active' : ''}">Watched (${watchedAll.length})</button>
        </div>
      </div>

      <div id="bujo-film-deck-swipe" style="touch-action:pan-y;">
        <div id="bujo-carousel-viewport" class="bujo-carousel-viewport">
          <div id="bujo-carousel-track" class="bujo-carousel-track" style="transform:translate3d(${carouselOffsetPct}%,0,0);">
            <section class="bujo-carousel-panel" data-tab="watchlist">
              <div class="liquid-glass rounded-3xl p-4 sm:p-6 space-y-3.5">
                <div style="display:flex;gap:8px;margin-bottom:12px;">
                  <button type="button" onclick="BuJoFilmDiary.shuffleWatchlist()" class="fd-btn-glass" style="flex:1;justify-content:center;">${FD_ICONS.shuffle}<span>Shuffle</span></button>
                  <button type="button" onclick="BuJoFilmDiary.openSmartSuggest()" class="fd-btn-glass" style="flex:1;justify-content:center;">${FD_ICONS.spark}<span>Suggest Something</span></button>
                </div>
                ${watchlistBodyHtml}
              </div>
            </section>

            <section class="bujo-carousel-panel" data-tab="watched">
              <div class="liquid-glass rounded-3xl p-4 sm:p-6 space-y-3.5">
                <div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
                  <button type="button" onclick="BuJoFilmDiary.toggleExpandAll()" class="fd-btn-glass">${allExpanded ? FD_ICONS.collapse : FD_ICONS.expand}<span>${allExpanded ? 'Collapse All' : 'Expand All'}</span></button>
                </div>
                <div style="display:flex;gap:8px;margin-bottom:12px;">
                  <input id="bujo-film-search-input" type="text" value="${escapeHtml(state.searchQuery)}" placeholder="Search title, director, or cast..." oninput="BuJoFilmDiary.handleSearchInput(this)" onfocus="BuJoFilmDiary.setSearchFocus(true)" style="flex:1;padding:10px 14px;border-radius:999px;border:1px solid var(--surface-pill-border);background:var(--surface-input);font-size:13px;outline:none;color:var(--text-primary);box-sizing:border-box;" />
                  ${state.searchQuery ? `<button type="button" onclick="BuJoFilmDiary.clearSearchQuery()" style="border:none;border-radius:999px;padding:0 14px;background:var(--surface-pill);color:var(--text-primary);font-size:12px;font-weight:700;cursor:pointer;">Clear</button>` : ''}
                </div>
                ${watchedSectionsHtml || `<div style="padding:28px;text-align:center;font-size:13px;opacity:0.7;">No watched films match your search.</div>`}
              </div>
            </section>
          </div>
        </div>
      </div>
    `;

syncModalPortal(renderAddMovieModalHtml() + renderDetailModalHtml() + logQueueModalHtml);
    bindDeckSwipe();
    bindWatchlistDragTriggers();

    if (typeof cleanupCardHeaderFade === 'function') cleanupCardHeaderFade();
    cleanupCardHeaderFade = bindCardHeaderScrollFade(window);
  }

  function closeWatchlistMenu() {
    state.watchlistMenu = null;
    renderWatchlistMenuPortal();
  }

  function renderWatchlistMenuPortal() {
    const existing = document.getElementById('bujo-watchlist-menu-portal');
    if (!state.watchlistMenu) { existing?.remove(); return; }
    const el = existing || document.createElement('div');
    el.id = 'bujo-watchlist-menu-portal';
    const { filmId, top, right } = state.watchlistMenu;
    const safeId = escapeHtml(filmId);
    el.innerHTML = `
      <div onclick="BuJoFilmDiary.closeWatchlistMenu()" style="position:fixed;inset:0;z-index:2147482900;"></div>
      <div class="fd-menu-glass" style="position:fixed;top:${top}px;right:${right}px;z-index:2147482901;">
        <button type="button" class="fd-menu-item" onclick="BuJoFilmDiary.closeWatchlistMenu(); BuJoFilmDiary.startLogQueue(['${safeId}']);">${FD_ICONS.check}<span>Mark as Watched</span></button>
        <button type="button" class="fd-menu-item" onclick="BuJoFilmDiary.closeWatchlistMenu(); BuJoFilmDiary.openScheduleFutureLogModal('${safeId}');">${FD_ICONS.calendar}<span>Schedule to Future Log</span></button>
        <button type="button" class="fd-menu-item is-danger" onclick="BuJoFilmDiary.closeWatchlistMenu(); BuJoFilmDiary.executeTrayActionFromId('${safeId}', 'remove');">${FD_ICONS.trash}<span>Remove from Watchlist</span></button>
      </div>`;
    if (!existing) document.body.appendChild(el);
  }


   return {
    mount(selector, options = {}) {
      cfg = { ...DEFAULTS, ...options };
      mountEl = typeof selector === 'string' ? document.querySelector(selector) : selector;
      loadData();
      ensureCurrentMonthExpanded();
      render();
    },
    setTab(tabName) {
      closeWatchlistMenu();
      state.tab = tabName === 'watched' ? 'watched' : 'watchlist';
      state.searchInputFocused = false;
      if (state.tab === 'watched') ensureCurrentMonthExpanded();
      render();
    },
    setWatchlistView(mode) { state.watchlistView = mode === 'grid' ? 'grid' : 'list'; render(); },
    toggleSelectFilm,
    clearSelection,
    toggleCollectionsDrawer,
    toggleCollectionExpand,
    setTrayCollectionName(v) { trayCollectionName = v; },
    setTrayScheduleDate(v) { trayScheduleDate = v; },
    clearTrayInline() { trayHoverAction = null; renderMigrationTrayPortal(); },
    confirmTrayCollection() { createCollectionWithIds(trayCollectionName, trayFilmIds); },
    confirmTraySchedule() { applyScheduleToIds(trayFilmIds, trayScheduleDate); },
    executeTrayAction,
    executeTrayActionFromId(id, action) { trayFilmIds = [String(id)]; executeTrayAction(action); },
    closeMigrationTray,
    startLogQueue,
    setLogDraftField(k, v) { if (state.logDraft) state.logDraft[k] = v; },
    setLogDraftRating(r) { if (state.logDraft) { state.logDraft.rating = r; render(); } },
    toggleLogDraftFlag(p) {
      if (!state.logDraft) return;
      const parts = String(state.logDraft.context || '').split(',').map(s => s.trim()).filter(Boolean);
      const idx = parts.findIndex(x => x.toLowerCase() === p.toLowerCase());
      if (idx >= 0) parts.splice(idx, 1); else parts.push(p);
      state.logDraft.context = parts.join(', ');
      render();
    },
    toggleLogDraftContextPill(p) {
      this.toggleLogDraftFlag(p);
    },
    confirmCurrentLogItem,
    cancelCurrentLogItem,
    openAddModal() { state.addDraft = { ...emptyAddDraft(), status: state.tab === 'watchlist' ? 'watchlist' : 'watched', watchedDate: todayIso() }; state.addModalOpen = true; render(); },
    closeAddModal() { state.addModalOpen = false; render(); },
    setAddDraftField(k, v) { state.addDraft[k] = v; },
    saveAddDraft,
    renderNow: render,
    scheduleTmdbAddSearch,
    selectTmdbSearchHit,
    handleSearchInput(el) { state.searchQuery = el.value; render(); },
    clearSearchQuery() { state.searchQuery = ''; render(); },
    setSearchFocus(f) { state.searchInputFocused = Boolean(f); },
    toggleYear(yr) { state.expandedYears[yr] = !state.expandedYears[yr]; render(); },
    toggleMonth(ym) { state.expandedMonths[ym] = !state.expandedMonths[ym]; render(); },
    toggleExpandAll() {
      const next = !areAllYearsExpanded();
      getFilteredWatched().forEach(f => {
        const d = f.watchDate || '';
        if (d.length >= 4) state.expandedYears[d.slice(0, 4)] = next;
        if (d.length >= 7) state.expandedMonths[d.slice(0, 7)] = next;
      });
      render();
    },
    shuffleWatchlist() { const wl = getWatchlist(); if (wl.length) this.openFilmModal(wl[Math.floor(Math.random() * wl.length)].id); },
    openSmartSuggest() { state.suggestModalOpen = true; render(); },
    async openFilmModal(filmId) {
      const film = state.films.find(f => String(f.id) === String(filmId));
      if (!film) return;
      state.modalStack = [{ type: 'film', filmId: film.id, isSaved: true }];
      state.slideAnimClass = 'bujo-slide-in';
      render();
      if (tmdbActive() && (!film.director || !(film.cast && film.cast.length) || !film.overview)) {
        await enrichFilmFromTmdb(film);
        if (state.modalStack.length && state.modalStack[0].filmId === film.id) render();
      }
    },
    openExternalCandidateInModal(rawOrEncoded) {
      const candidate = getRegisteredCandidate(rawOrEncoded);
      if (!candidate || !candidate.title) return;
      const existing = state.films.find(f => f.title.toLowerCase() === String(candidate.title).toLowerCase());
      if (existing) {
        state.modalStack.push({ type: 'film', filmId: existing.id, isSaved: true });
        state.slideAnimClass = 'bujo-slide-right';
        render();
        return;
      }
      const previewFilm = normalizeFilm({ id: `preview_${uid()}`, ...candidate, status: 'watchlist' });
      state.modalStack.push({ type: 'film', filmId: previewFilm.id, film: previewFilm, isSaved: false });
      state.slideAnimClass = 'bujo-slide-right';
      render();
      if (tmdbActive()) {
        enrichFilmFromTmdb(previewFilm).then(() => {
          const top = state.modalStack[state.modalStack.length - 1];
          if (top && top.filmId === previewFilm.id) render();
        });
      }
    },
    async pushPersonView(name, role) {
      if (!name || !state.modalStack.length) return;
      state.modalStack.push({ type: 'person', name, role, loading: true, data: null });
      state.slideAnimClass = 'bujo-slide-right';
      render();
      const data = await fetchPersonCreditsData(name);
      const top = state.modalStack[state.modalStack.length - 1];
      if (top && top.type === 'person' && top.name === name) { top.loading = false; top.data = data; render(); }
    },
    async pushMoreLikeThisView(filmId) {
      const top = state.modalStack[state.modalStack.length - 1];
      const film = (top && top.film && String(top.film.id) === String(filmId)) ? top.film : state.films.find(f => String(f.id) === String(filmId));
      if (!film || !state.modalStack.length) return;
      state.modalStack.push({ type: 'moreLikeThis', filmId: film.id, filmTitle: film.title, loading: true, data: null });
      state.slideAnimClass = 'bujo-slide-right';
      render();
      const data = await fetchMoreLikeThisData(film);
      const curTop = state.modalStack[state.modalStack.length - 1];
      if (curTop && curTop.type === 'moreLikeThis' && String(curTop.filmId) === String(film.id)) { curTop.loading = false; curTop.data = data; render(); }
    },
    popModalView() {
      if (state.modalStack.length > 1) { state.modalStack.pop(); state.slideAnimClass = 'bujo-slide-left'; render(); }
    },
    closeFilmModal() { closeWatchlistMenu(); state.modalStack = []; state.slideAnimClass = ''; render(); },
    setFilmRating(filmId, rating) {
      const f = state.films.find(x => String(x.id) === String(filmId));
      if (!f) return;
      f.rating = Number(rating) || 0;
      saveData();
      render();
    },
    toggleFilmFlag(filmId, flag) {
      const f = state.films.find(x => String(x.id) === String(filmId));
      if (!f) return;
      f[flag] = !f[flag];
      saveData();
      render();
    },
    setFilmContext(filmId, val) {
      const f = state.films.find(x => String(x.id) === String(filmId));
      if (!f) return;
      f.context = val;
      saveData();
    },
    markWatchedFromCardToday(filmId) {
      const f = state.films.find(x => String(f.id) === String(filmId));
      if (!f) return;
      const d = todayIso();
      f.status = 'watched';
      f.watchDate = d;
      f.loggedAt = Date.now();
      state.expandedYears[d.slice(0, 4)] = true;
      state.expandedMonths[d.slice(0, 7)] = true;
      state.tab = 'watched';
      saveData();
      render();
    },
    addCandidateToWatchlist(rawOrEncoded) {
      const c = getRegisteredCandidate(rawOrEncoded);
      if (!c || !c.title) return null;
      const existing = state.films.find(f => f.title.toLowerCase() === String(c.title).toLowerCase());
      if (existing) { existing.status = 'watchlist'; saveData(); render(); return existing; }
      const created = normalizeFilm({ id: uid(), ...c, status: 'watchlist' });
      state.films.unshift(created);
      saveData();
      render();
      return created;
    },
    toggleWatchlistMenu(filmId, el) {
      const r = el?.getBoundingClientRect();
      state.watchlistMenu = { filmId, top: r ? r.bottom + 6 : 120, right: r ? Math.max(12, window.innerWidth - r.right) : 16 };
      renderWatchlistMenuPortal();
    },
    closeWatchlistMenu() { state.watchlistMenu = null; renderWatchlistMenuPortal(); },
    openScheduleFutureLogModal(filmId) {
      trayFilmIds = [String(filmId)];
      trayScheduleDate = todayIso();
      trayHoverAction = 'schedule';
      trayOpen = true;
      renderMigrationTrayPortal();
    },
    openFutureLogEntry(entryId) {
      if (window.FutureLogModule?.jumpToEntry) window.FutureLogModule.jumpToEntry(entryId);
    },
  };
})();
