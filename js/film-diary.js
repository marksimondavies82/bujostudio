window.BuJoFilmDiary = (function () {
          const DEFAULTS = {
            storageKey: 'bujo_films_v1',
            dismissedKey: 'bujo_film_dismissed_v1',
            tmdbApiKey: '',
            tmdbEnabled: true,
            tmdbRegion: 'GB',
            onSave: null,
          };

          let cfg = { ...DEFAULTS };
          let mountEl = null;
          let tmdbSearchTimeout = null;
          let deckSwipe = { startX: 0, startY: 0, tracking: false, locked: null };
          let rowDrag = null;

          function reorderFilmById(draggedId, targetId, targetStatus) {
            if (!draggedId || draggedId === targetId) return;
            const fromIdx = state.films.findIndex(f => String(f.id) === String(draggedId));
            if (fromIdx === -1) return;

            const [moved] = state.films.splice(fromIdx, 1);
            if (targetStatus === 'watchlist' || targetStatus === 'watched') {
              moved.status = targetStatus;
              if (targetStatus === 'watched' && !moved.watchDate) {
                moved.watchDate = todayIso();
              }
            }

            const toIdx = targetId
              ? state.films.findIndex(f => String(f.id) === String(targetId))
              : -1;

            if (toIdx >= 0) state.films.splice(toIdx, 0, moved);
            else state.films.unshift(moved);

            saveData();
            render();
          }

          function bindEntryDragHandles() {
            const handles = mountEl?.querySelectorAll('[data-fd-drag-id]');
            if (!handles || !handles.length) return;

            handles.forEach((handle) => {
              handle.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                e.preventDefault();
                e.stopPropagation();

                const id = handle.dataset.fdDragId;
                const status = handle.dataset.fdDragStatus || state.tab;
                const panel = handle.closest('.fd-entry-panel');
                if (!panel) return;

                const rect = panel.getBoundingClientRect();
                const ghost = panel.cloneNode(true);
                ghost.classList.add('fd-ghost-card');
                ghost.style.width = `${rect.width}px`;
                ghost.style.left = `${rect.left}px`;
                ghost.style.top = `${rect.top}px`;
                document.body.appendChild(ghost);

                panel.classList.add('is-dragging');
                rowDrag = {
                  id,
                  status,
                  offsetX: e.clientX - rect.left,
                  offsetY: e.clientY - rect.top,
                  ghost,
                  overId: null,
                };

                const onMove = (ev) => {
                  if (!rowDrag) return;
                  const x = ev.clientX - rowDrag.offsetX;
                  const y = ev.clientY - rowDrag.offsetY;
                  rowDrag.ghost.style.transform = `translate3d(${x - rect.left}px, ${y - rect.top}px, 0) scale(1.03)`;

                  mountEl.querySelectorAll('.fd-entry-panel.is-drag-over').forEach(n => n.classList.remove('is-drag-over'));
                  const hit = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.fd-entry-panel');
                  const overId = hit?.dataset.fdId || null;
                  rowDrag.overId = overId;
                  if (hit && overId !== rowDrag.id) hit.classList.add('is-drag-over');
                };

                const onUp = () => {
                  if (!rowDrag) return;
                  const { id: draggedId, status: targetStatus, overId, ghost: g } = rowDrag;
                  rowDrag = null;
                  window.removeEventListener('pointermove', onMove);
                  window.removeEventListener('pointerup', onUp);
                  window.removeEventListener('pointercancel', onUp);
                  g?.remove();
                  panel.classList.remove('is-dragging');
                  mountEl.querySelectorAll('.fd-entry-panel.is-drag-over').forEach(n => n.classList.remove('is-drag-over'));

                  if (overId && overId !== draggedId) {
                    reorderFilmById(draggedId, overId, targetStatus);
                  }
                };

                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
                window.addEventListener('pointercancel', onUp);
              });
            });
          }

          const CONTEXT_PILLS = ['Solo', 'With Partner', 'With Kids', 'Cinema', 'Cozy Night', 'Rewatch'];

          const FD_ICONS = {
            shuffle: '<svg class="fd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="m15 15 6 6"/><path d="M4 4l5 5"/></svg>',
            plus: '<svg class="fd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
            collapse: '<svg class="fd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m7 15 5-5 5 5"/></svg>',
            expand: '<svg class="fd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m7 9 5 5 5-5"/></svg>',
            spark: '<svg class="fd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>',
            check: '<svg class="fd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
            calendar: '<svg class="fd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
            trash: '<svg class="fd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
          };

          const state = {
            films: [],
            tab: 'watchlist',
            searchQuery: '',
            searchInputFocused: false,
            searchCursorPos: 0,
            expandedYears: {},
            expandedMonths: {},
            preSearchSnapshot: null,
            watchedFilter: 'all',
            addModalOpen: false,
            addDraft: {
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
            },
            tmdbSearchHits: [],
            tmdbSearching: false,
            logNowDraft: null,
            watchlistMenu: null,
            futureLogDraft: null,
            modalStack: [],
            slideAnimClass: '',
            tmdbCache: { person: {}, recs: {}, details: {} },
            suggestModalOpen: false,
            suggestFilters: { under2h: false, streamingOnly: false },
            currentSuggestion: null,
            dismissedIds: [],
            watchlistView: 'list',
          };

          function todayIso() {
            return new Date().toISOString().slice(0, 10);
          }

          function uid() {
            return 'fm_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36);
          }

          function escapeHtml(str) {
            return String(str || '')
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#039;');
          }

          function encodeJsonAttr(obj) {
            return encodeURIComponent(JSON.stringify(obj || {}));
          }

          function decodeJsonAttr(rawOrObj) {
            if (!rawOrObj) return null;
            if (typeof rawOrObj === 'object') return rawOrObj;
            try {
              return JSON.parse(decodeURIComponent(rawOrObj));
            } catch {
              try {
                return JSON.parse(rawOrObj);
              } catch {
                return null;
              }
            }
          }

          let candidateRegistry = {};

          function registerCandidate(item) {
            const id = 'cand_' + Math.random().toString(36).slice(2, 9);
            candidateRegistry[id] = item || {};
            return id;
          }

          function getRegisteredCandidate(idOrObj) {
            if (idOrObj && typeof idOrObj === 'object') return idOrObj;
            if (typeof idOrObj === 'string' && candidateRegistry[idOrObj]) {
              return candidateRegistry[idOrObj];
            }
            return decodeJsonAttr(idOrObj);
          }

          function formatMonthLabel(ym) {
            const parts = String(ym || '').split('-');
            const yr = Number(parts[0]);
            const mo = Number(parts[1]) - 1;
            if (!yr || mo < 0 || mo > 11) return ym || '';
            const dt = new Date(Date.UTC(yr, mo, 1));
            return dt.toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });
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
          }

          function formatShortScheduledDate(rawDate) {
            if (!rawDate) return '';
            const match = String(rawDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
            if (!match) return String(rawDate);

            const year = Number(match[1]);
            const monthIndex = Number(match[2]) - 1;
            const day = Number(match[3]);
            const date = new Date(year, monthIndex, day);

            if (Number.isNaN(date.getTime())) return String(rawDate);
            return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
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
                .sort((a, b) => String(b.watchDate).localeCompare(String(a.watchDate)))[0];
              if (latest) {
                state.expandedYears[latest.watchDate.slice(0, 4)] = true;
                state.expandedMonths[latest.watchDate.slice(0, 7)] = true;
              }
            }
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
              rating: Number(f.rating) || 0,
              liked: Boolean(f.liked),
              rewatch: Boolean(f.rewatch),
              context: f.context || f.notes || '',
              genres: Array.isArray(f.genres)
                ? f.genres
                : (f.genres ? String(f.genres).split(',').map(s => s.trim()).filter(Boolean) : []),
              cast: Array.isArray(f.cast)
                ? f.cast
                : (f.cast ? String(f.cast).split(',').map(s => s.trim()).filter(Boolean) : []),
              streaming: f.streaming || '',
              posterUrl: f.posterUrl || f.poster || '',
              collection: f.collection || null,
              tmdbId: f.tmdbId || null,
              overview: f.overview || f.synopsis || '',
              scheduledDate: f.scheduledDate || '',
              futureLogEntryId: f.futureLogEntryId || '',
            };
          }

          function saveData() {
            try {
              localStorage.setItem(cfg.storageKey, JSON.stringify(state.films));
            } catch {}
            if (typeof cfg.onSave === 'function') {
              try { cfg.onSave(state.films); } catch {}
            }
          }

          function saveDismissed() {
            try {
              localStorage.setItem(cfg.dismissedKey, JSON.stringify(state.dismissedIds));
            } catch {}
          }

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
              const opts = isBearer
                ? { headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' } }
                : undefined;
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
              const search = await tmdbFetch('/search/movie', {
                query: film.title,
                year: film.year || '',
                include_adult: 'false',
              });
              const hit = search && Array.isArray(search.results) && search.results[0];
              if (hit) tmdbId = hit.id;
            }

            if (!tmdbId) return film;

            const details = await tmdbFetch(`/movie/${tmdbId}`, { append_to_response: 'credits,watch/providers' });
            if (!details) return film;

            const dirs = ((details.credits && details.credits.crew) || [])
              .filter(c => c.job === 'Director')
              .map(c => c.name);
            const topCast = ((details.credits && details.credits.cast) || [])
              .slice(0, 6)
              .map(c => c.name);
            const gbProviders = details['watch/providers'] && details['watch/providers'].results &&
              details['watch/providers'].results[cfg.tmdbRegion || 'GB'];
            const flatrate = (gbProviders && gbProviders.flatrate) || [];

            const patch = {
              tmdbId,
              title: film.title || details.title || 'Untitled Film',
              director: film.director || dirs.join(', '),
              year: film.year || (details.release_date || '').slice(0, 4),
              runtime: film.runtime || Number(details.runtime) || 0,
              genres: (film.genres && film.genres.length)
                ? film.genres
                : (details.genres || []).map(g => g.name).slice(0, 3),
              cast: (film.cast && film.cast.length) ? film.cast : topCast,
              streaming: film.streaming || (flatrate[0] ? flatrate[0].provider_name : ''),
              posterUrl: film.posterUrl || (details.poster_path ? `https://image.tmdb.org/t/p/w500${details.poster_path}` : ''),
              overview: film.overview || details.overview || '',
              collection: film.collection || (details.belongs_to_collection
                ? { id: details.belongs_to_collection.id, name: details.belongs_to_collection.name }
                : null),
            };

            state.tmdbCache.details[film.id] = patch;
            Object.assign(film, patch);
            if (state.films.some(f => String(f.id) === String(film.id))) {
              saveData();
            }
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
                const gbProviders = details['watch/providers'] && details['watch/providers'].results &&
                  details['watch/providers'].results[cfg.tmdbRegion || 'GB'];
                const flatrate = (gbProviders && gbProviders.flatrate) || [];
                if (flatrate.length) state.addDraft.streaming = flatrate[0].provider_name;
                if (details.belongs_to_collection) {
                  state.addDraft.collection = {
                    id: details.belongs_to_collection.id,
                    name: details.belongs_to_collection.name,
                  };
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
                  const directed = (credits.crew || []).filter(c => c.job === 'Director');
                  const starred = credits.cast || [];
                  const merged = [...directed, ...starred];
                  const seen = new Set();
                  const tmdbList = merged.filter(m => {
                    if (!m.id || seen.has(m.id)) return false;
                    seen.add(m.id);
                    return true;
                  }).sort((a, b) => (b.popularity || 0) - (a.popularity || 0)).slice(0, 12).map(m => ({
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
                    seriesParts = colData.parts
                      .filter(p => p.id !== tmdbId)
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
                const matchTitle = String(f.title || '').toLowerCase().includes(q);
                const matchDir = String(f.director || '').toLowerCase().includes(q);
                const matchCast = Array.isArray(f.cast) && f.cast.some(c => String(c).toLowerCase().includes(q));
                return matchTitle || matchDir || matchCast;
              })
              .sort((a, b) => String(b.watchDate || '').localeCompare(String(a.watchDate || '')));
          }

          function getWatchlist() {
            return state.films.filter(f => f.status === 'watchlist');
          }

          function handleSearchInput(el) {
            const nextVal = el.value;
            state.searchCursorPos = el.selectionStart !== null ? el.selectionStart : nextVal.length;
            state.searchInputFocused = true;

            const wasEmpty = !state.searchQuery.trim();
            const isEmpty = !nextVal.trim();

            if (wasEmpty && !isEmpty) {
              state.preSearchSnapshot = {
                years: { ...state.expandedYears },
                months: { ...state.expandedMonths },
              };
            }

            state.searchQuery = nextVal;

            if (!isEmpty) {
              getFilteredWatched().forEach(f => {
                const d = f.watchDate || todayIso();
                state.expandedYears[d.slice(0, 4)] = true;
                state.expandedMonths[d.slice(0, 7)] = true;
              });
            } else if (state.preSearchSnapshot) {
              state.expandedYears = { ...state.preSearchSnapshot.years };
              state.expandedMonths = { ...state.preSearchSnapshot.months };
              state.preSearchSnapshot = null;
            }

            render();
          }

          function clearSearchQuery() {
            state.searchQuery = '';
            if (state.preSearchSnapshot) {
              state.expandedYears = { ...state.preSearchSnapshot.years };
              state.expandedMonths = { ...state.preSearchSnapshot.months };
              state.preSearchSnapshot = null;
            }
            render();
          }

          function toggleYear(yr) {
            state.expandedYears[yr] = !state.expandedYears[yr];
            render();
          }

          function toggleMonth(ym) {
            state.expandedMonths[ym] = !state.expandedMonths[ym];
            render();
          }

          function areAllYearsExpanded() {
            const years = [...new Set(getFilteredWatched().map(f => (f.watchDate || '').slice(0, 4)).filter(Boolean))];
            return years.length > 0 && years.every(y => Boolean(state.expandedYears[y]));
          }

          function toggleExpandAll() {
            const targetState = !areAllYearsExpanded();
            getFilteredWatched().forEach(f => {
              const d = f.watchDate || '';
              if (d.length >= 4) state.expandedYears[d.slice(0, 4)] = targetState;
              if (d.length >= 7) state.expandedMonths[d.slice(0, 7)] = targetState;
            });
            render();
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
                <span style="position:relative;display:inline-flex;width:28px;height:28px;cursor:pointer;user-select:none;">
                  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
                    <defs>
                      <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="50%" stop-color="#f59e0b"/>
                        <stop offset="50%" stop-color="rgba(148,163,184,0.35)"/>
                      </linearGradient>
                    </defs>
                    <path fill="${fill}" d="M12 2.2l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.2z"/>
                  </svg>
                  <span onclick="${clickCallPrefix}(${i - 0.5})" title="${i - 0.5} stars" style="position:absolute;left:0;top:0;width:50%;height:100%;"></span>
                  <span onclick="${clickCallPrefix}(${i})" title="${i} stars" style="position:absolute;right:0;top:0;width:50%;height:100%;"></span>
                </span>`;
            }
            html += `<span style="margin-left:8px;font-size:12px;font-weight:700;opacity:0.85;">${val.toFixed(1)} / 5</span></div>`;
            return html;
          }

          function renderContextPillsRow(currentContext, onSelectCallPrefix) {
            const curLower = String(currentContext || '').toLowerCase();
            return `
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
                ${CONTEXT_PILLS.map(pill => {
                  const active = curLower.includes(pill.toLowerCase());
                  return `
                    <button type="button" onclick="${onSelectCallPrefix}('${escapeHtml(pill)}')"
                      style="border:1px solid ${active ? '#0f172a' : 'rgba(15,23,42,0.12)'};border-radius:999px;padding:4px 10px;font-size:11px;font-weight:700;cursor:pointer;background:${active ? '#0f172a' : 'rgba(255,255,255,0.85)'};color:${active ? '#fff' : '#334155'};">
                      ${escapeHtml(pill)}
                    </button>`;
                }).join('')}
              </div>`;
          }

          function openAddModal() {
            state.addDraft = {
              title: '',
              director: '',
              year: '',
              runtime: '',
              status: state.tab === 'watchlist' ? 'watchlist' : 'watched',
              genres: '',
              cast: '',
              streaming: '',
              watchedDate: todayIso(),
              rating: 0,
              liked: false,
              rewatch: false,
              context: '',
              posterUrl: '',
              overview: '',
              tmdbId: null,
              collection: null,
            };
            state.tmdbSearchHits = [];
            state.tmdbSearching = false;
            state.addModalOpen = true;
            render();
            setTimeout(() => {
              const inp = document.getElementById('bujo-add-title-input');
              if (inp) inp.focus();
            }, 30);
          }

          function closeAddModal() {
            clearTimeout(tmdbSearchTimeout);
            state.addModalOpen = false;
            state.tmdbSearchHits = [];
            render();
          }

          function submitAddMovie() {
            const title = (state.addDraft.title || '').trim();
            if (!title) return;
            const isWatched = state.addDraft.status === 'watched';
            const newFilm = normalizeFilm({
              id: uid(),
              title,
              director: (state.addDraft.director || '').trim(),
              year: (state.addDraft.year || '').trim(),
              runtime: Number(state.addDraft.runtime) || 0,
              status: isWatched ? 'watched' : 'watchlist',
              watchDate: isWatched ? (state.addDraft.watchedDate || todayIso()) : '',
              rating: Number(state.addDraft.rating) || 0,
              liked: Boolean(state.addDraft.liked),
              rewatch: Boolean(state.addDraft.rewatch),
              context: (state.addDraft.context || '').trim(),
              genres: state.addDraft.genres,
              cast: state.addDraft.cast,
              streaming: (state.addDraft.streaming || '').trim(),
              posterUrl: (state.addDraft.posterUrl || '').trim(),
              overview: (state.addDraft.overview || '').trim(),
              tmdbId: state.addDraft.tmdbId || null,
              collection: state.addDraft.collection || null,
            });
            state.films.unshift(newFilm);
            if (isWatched) {
              const y = newFilm.watchDate.slice(0, 4);
              const ym = newFilm.watchDate.slice(0, 7);
              state.expandedYears[y] = true;
              state.expandedMonths[ym] = true;
              state.tab = 'watched';
            } else {
              state.tab = 'watchlist';
            }
            state.addModalOpen = false;
            saveData();
            render();
          }

          function openLogNowModal(filmId) {
            const film = state.films.find(f => String(f.id) === String(filmId));
            if (!film) return;
            state.logNowDraft = {
              filmId: film.id,
              title: film.title,
              watchDate: todayIso(),
              rating: Number(film.rating) || 0,
              liked: Boolean(film.liked),
              rewatch: Boolean(film.rewatch),
              context: film.context || '',
            };
            render();
          }

          function closeLogNowModal() {
            state.logNowDraft = null;
            render();
          }

          function toggleLogNowContextPill(pill) {
            if (!state.logNowDraft) return;
            const cur = String(state.logNowDraft.context || '').trim();
            const parts = cur ? cur.split(',').map(s => s.trim()).filter(Boolean) : [];
            const idx = parts.findIndex(p => p.toLowerCase() === pill.toLowerCase());
            if (idx >= 0) parts.splice(idx, 1);
            else parts.push(pill);
            state.logNowDraft.context = parts.join(', ');
            render();
          }

          function confirmLogNow() {
            if (!state.logNowDraft) return;
            const film = state.films.find(f => String(f.id) === String(state.logNowDraft.filmId));
            if (film) {
              const d = state.logNowDraft.watchDate || todayIso();
              film.status = 'watched';
              film.watchDate = d;
              film.rating = Number(state.logNowDraft.rating) || 0;
              film.liked = Boolean(state.logNowDraft.liked);
              film.rewatch = Boolean(state.logNowDraft.rewatch);
              film.context = state.logNowDraft.context || '';
              state.expandedYears[d.slice(0, 4)] = true;
              state.expandedMonths[d.slice(0, 7)] = true;
              saveData();
            }
            state.logNowDraft = null;
            render();
          }

          function setFilmRating(filmId, rating) {
            const film = state.films.find(f => String(f.id) === String(filmId));
            if (!film) return;
            film.rating = Number(rating) || 0;
            saveData();
            render();
          }

          function toggleFilmFlag(filmId, flag) {
            const film = state.films.find(f => String(f.id) === String(filmId));
            if (!film) return;
            film[flag] = !film[flag];
            saveData();
            render();
          }

          function setFilmContext(filmId, val) {
            const film = state.films.find(f => String(f.id) === String(filmId));
            if (!film) return;
            film.context = val;
            saveData();
          }

          function toggleFilmContextPill(filmId, pill) {
            const film = state.films.find(f => String(f.id) === String(filmId));
            if (!film) return;
            const cur = String(film.context || '').trim();
            const parts = cur ? cur.split(',').map(s => s.trim()).filter(Boolean) : [];
            const idx = parts.findIndex(p => p.toLowerCase() === pill.toLowerCase());
            if (idx >= 0) parts.splice(idx, 1);
            else parts.push(pill);
            film.context = parts.join(', ');
            saveData();
            render();
          }

          function markWatchedFromCardToday(filmId) {
            const film = state.films.find(f => String(f.id) === String(filmId));
            if (!film) return;
            const today = todayIso();
            film.status = 'watched';
            film.watchDate = today;
            state.expandedYears[today.slice(0, 4)] = true;
            state.expandedMonths[today.slice(0, 7)] = true;
            state.tab = 'watched';
            saveData();
            render();
          }

          function addCandidateToWatchlist(rawOrEncoded) {
            const candidate = getRegisteredCandidate(rawOrEncoded);
            if (!candidate || !candidate.title) return null;
            const existing = state.films.find(f => f.title.toLowerCase() === String(candidate.title).toLowerCase());
            if (existing) {
              existing.status = 'watchlist';
              saveData();
              render();
              return existing;
            }
            const created = normalizeFilm({
              id: uid(),
              title: candidate.title,
              director: candidate.director || '',
              year: candidate.year || '',
              runtime: candidate.runtime || 0,
              status: 'watchlist',
              genres: candidate.genres || [],
              cast: candidate.cast || [],
              streaming: candidate.streaming || '',
              posterUrl: candidate.posterUrl || '',
              overview: candidate.overview || '',
              tmdbId: candidate.tmdbId || null,
              collection: candidate.collection || null,
            });
            state.films.unshift(created);
            saveData();
            render();
            return created;
          }

          async function openFilmModal(filmId) {
            const film = state.films.find(f => String(f.id) === String(filmId));
            if (!film) return;
            state.modalStack = [{ type: 'film', filmId: film.id, isSaved: true }];
            state.slideAnimClass = 'bujo-slide-in';
            render();
            if (tmdbActive() && (!film.director || !(film.cast && film.cast.length) || !film.overview)) {
              await enrichFilmFromTmdb(film);
              if (state.modalStack.length && state.modalStack[0].filmId === film.id) {
                render();
              }
            }
          }

          function openExternalCandidateInModal(rawOrEncoded) {
            const candidate = getRegisteredCandidate(rawOrEncoded);
            if (!candidate || !candidate.title) return;
            const existing = state.films.find(f => f.title.toLowerCase() === String(candidate.title).toLowerCase());
            if (existing) {
              state.modalStack.push({ type: 'film', filmId: existing.id, isSaved: true });
              state.slideAnimClass = 'bujo-slide-right';
              render();
              return;
            }

            const previewFilm = normalizeFilm({
              id: `preview_${uid()}`,
              title: candidate.title,
              director: candidate.director || '',
              year: candidate.year || '',
              runtime: candidate.runtime || 0,
              status: 'watchlist',
              genres: candidate.genres || [],
              cast: candidate.cast || [],
              streaming: candidate.streaming || '',
              posterUrl: candidate.posterUrl || '',
              overview: candidate.overview || '',
              tmdbId: candidate.tmdbId || null,
              collection: candidate.collection || null,
            });

            state.modalStack.push({ type: 'film', filmId: previewFilm.id, film: previewFilm, isSaved: false });
            state.slideAnimClass = 'bujo-slide-right';
            render();

            if (tmdbActive()) {
              enrichFilmFromTmdb(previewFilm).then(() => {
                const top = state.modalStack[state.modalStack.length - 1];
                if (top && top.filmId === previewFilm.id) render();
              });
            }
          }

          async function pushPersonView(name, role) {
            if (!name || !state.modalStack.length) return;
            state.modalStack.push({ type: 'person', name, role, loading: true, data: null });
            state.slideAnimClass = 'bujo-slide-right';
            render();
            const data = await fetchPersonCreditsData(name);
            const top = state.modalStack[state.modalStack.length - 1];
            if (top && top.type === 'person' && top.name === name) {
              top.loading = false;
              top.data = data;
              render();
            }
          }

          async function pushMoreLikeThisView(filmId) {
            const top = state.modalStack[state.modalStack.length - 1];
            const film = (top && top.film && String(top.film.id) === String(filmId))
              ? top.film
              : state.films.find(f => String(f.id) === String(filmId));
            if (!film || !state.modalStack.length) return;
            state.modalStack.push({ type: 'moreLikeThis', filmId: film.id, filmTitle: film.title, loading: true, data: null });
            state.slideAnimClass = 'bujo-slide-right';
            render();
            const data = await fetchMoreLikeThisData(film);
            const curTop = state.modalStack[state.modalStack.length - 1];
            if (curTop && curTop.type === 'moreLikeThis' && String(curTop.filmId) === String(film.id)) {
              curTop.loading = false;
              curTop.data = data;
              render();
            }
          }

          function popModalView() {
            if (state.modalStack.length > 1) {
              state.modalStack.pop();
              state.slideAnimClass = 'bujo-slide-left';
              render();
            }
          }

          function closeFilmModal() {
            closeWatchlistMenu();
            state.modalStack = [];
            state.slideAnimClass = '';
            render();
          }

          function shuffleWatchlist() {
            const wl = getWatchlist();
            if (!wl.length) return;
            const pick = wl[Math.floor(Math.random() * wl.length)];
            openFilmModal(pick.id);
          }

          function openSmartSuggest() {
            state.suggestModalOpen = true;
            pickNextSuggestion();
          }

          function toggleSuggestFilter(key) {
            state.suggestFilters[key] = !state.suggestFilters[key];
            pickNextSuggestion();
          }

          function pickNextSuggestion() {
            const watched = state.films.filter(f => f.status === 'watched');
            const highRated = watched.filter(f => Number(f.rating) >= 4 || f.liked);
            const seedPool = highRated.length ? highRated : watched;
            const seed = seedPool.length ? seedPool[Math.floor(Math.random() * seedPool.length)] : null;

            const watchedTitles = new Set(watched.map(f => f.title.toLowerCase()));
            const watchlistTitles = new Set(getWatchlist().map(f => f.title.toLowerCase()));

            const candidates = [];
            getWatchlist().forEach(f => {
              if (!state.dismissedIds.includes(String(f.id))) {
                candidates.push({ ...f, _fromWatchlist: true });
              }
            });

            Object.values(state.tmdbCache.recs).forEach(pack => {
              const list = [...(pack.seriesParts || []), ...(pack.recommendations || [])];
              list.forEach(item => {
                const key = String(item.tmdbId || item.title);
                if (state.dismissedIds.includes(key)) return;
                if (watchedTitles.has(item.title.toLowerCase()) || watchlistTitles.has(item.title.toLowerCase())) return;
                candidates.push({ ...item, _fromWatchlist: false });
              });
            });

            const filtered = candidates.filter(c => {
              if (state.suggestFilters.under2h && Number(c.runtime || 0) > 0 && Number(c.runtime) >= 120) return false;
              if (state.suggestFilters.streamingOnly && !c.streaming) return false;
              return true;
            });

            const chosen = filtered.length ? filtered[Math.floor(Math.random() * filtered.length)] : null;
            const reason = seed
              ? `Because you loved "${seed.title}"${seed.rating ? ` (${Number(seed.rating).toFixed(1)}★)` : ''}`
              : 'Tailored from your film history';

            state.currentSuggestion = { film: chosen, reason };
            render();
          }

          function dismissCurrentSuggestion() {
            const cur = state.currentSuggestion && state.currentSuggestion.film;
            if (cur) {
              state.dismissedIds.push(String(cur.id || cur.tmdbId || cur.title));
              saveDismissed();
            }
            pickNextSuggestion();
          }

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
              track.classList.remove('is-dragging');
              track.style.transition = '';
              track.style.transform = `translate3d(${basePct()}%, 0, 0)`;
            };

            const commitTab = (nextTab) => {
              if (nextTab === state.tab) {
                resetTrack();
                return;
              }
              state.tab = nextTab;
              state.searchInputFocused = false;
              if (nextTab === 'watched') ensureCurrentMonthExpanded();
              render();
            };

            resetTrack();

            deck.addEventListener('pointerdown', (e) => {
              if (e.pointerType === 'mouse' && e.button !== 0) return;
              if (e.target.closest('input, textarea, select, button, [data-no-swipe]')) return;

              window.clearTimeout(settleTimer);
              activePointerId = e.pointerId;
              startX = e.clientX;
              startY = e.clientY;
              dragging = true;
              lockedHorizontal = false;
            });

            deck.addEventListener('pointermove', (e) => {
              if (!dragging || e.pointerId !== activePointerId) return;

              const dx = e.clientX - startX;
              const dy = e.clientY - startY;

              if (!lockedHorizontal) {
                if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
                if (Math.abs(dy) > Math.abs(dx) * 1.15) {
                  dragging = false;
                  activePointerId = null;
                  return;
                }
                lockedHorizontal = true;
                track.classList.add('is-dragging');
                deck.setPointerCapture?.(activePointerId);
              }

              if (e.cancelable) e.preventDefault();

              const width = viewport.clientWidth || 1;
              const isEdgeBounce =
                (state.tab === 'watchlist' && dx > 0) || (state.tab === 'watched' && dx < 0);
              const dampedDx = isEdgeBounce ? dx * 0.3 : dx;
              const deltaPct = (dampedDx / width) * 50;
              const nextPct = Math.max(-56, Math.min(6, basePct() + deltaPct));

              track.style.transform = `translate3d(${nextPct}%, 0, 0)`;
            });

            const finishSwipe = (e) => {
              if (!dragging || e.pointerId !== activePointerId) return;

              const dx = e.clientX - startX;
              dragging = false;
              if (deck.hasPointerCapture?.(activePointerId)) {
                try { deck.releasePointerCapture(activePointerId); } catch {}
              }
              activePointerId = null;

              if (!lockedHorizontal) {
                resetTrack();
                return;
              }

              track.classList.remove('is-dragging');

              const width = viewport.clientWidth || 1;
              const threshold = Math.min(72, width * 0.18);

              let targetTab = state.tab;
              if (state.tab === 'watchlist' && dx < -threshold) targetTab = 'watched';
              if (state.tab === 'watched' && dx > threshold) targetTab = 'watchlist';
              const targetPct = targetTab === 'watched' ? -50 : 0;
              track.style.transition = 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)';
              track.style.transform = `translate3d(${targetPct}%, 0, 0)`;

              if (targetTab === state.tab) return;

              settleTimer = window.setTimeout(() => commitTab(targetTab), 245);
            };

            deck.addEventListener('pointerup', finishSwipe);
            deck.addEventListener('pointercancel', finishSwipe);
          }

          let cleanupCardHeaderFade = null;

          function bindCardHeaderScrollFade(scrollRoot = window) {
            const isWin = scrollRoot === window;
            const scope = isWin ? document : scrollRoot;
            const headers = Array.from(scope.querySelectorAll('[data-scroll-fade]'));
            if (!headers.length) return () => {};

            let ticking = false;

            const update = () => {
              ticking = false;
              const topEdge = isWin ? 0 : scrollRoot.getBoundingClientRect().top;
              const fadeDistance = 64;

              for (const el of headers) {
                const rect = el.getBoundingClientRect();
                const offset = rect.top - topEdge;
                const raw = offset < 0 ? 1 - Math.min(1, Math.abs(offset) / fadeDistance) : 1;
                const eased = raw * raw * (3 - 2 * raw);
                const shift = offset < 0 ? Math.max(-14, offset * 0.25) : 0;

                el.style.setProperty('--fade', eased.toFixed(3));
                el.style.setProperty('--shift', `${shift.toFixed(1)}px`);
              }
            };

            const onScroll = () => {
              if (!ticking) {
                ticking = true;
                requestAnimationFrame(update);
              }
            };

            update();
            scrollRoot.addEventListener('scroll', onScroll, { passive: true });
            return () => scrollRoot.removeEventListener('scroll', onScroll);
          }

          let modalPortalEl = null;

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
              document.documentElement.style.overflow = 'hidden';
              document.body.style.overflow = 'hidden';
            } else {
              if (modalPortalEl) {
                modalPortalEl.innerHTML = '';
                modalPortalEl.style.cssText = '';
              }
              document.documentElement.style.overflow = '';
              document.body.style.overflow = '';
            }
          }

          function encodeJsSingleQuoteAttr(value) {
            const json = typeof value === 'string' ? value : JSON.stringify(value || {});
            const jsSafe = json
              .replace(/\\/g, '\\\\')
              .replace(/'/g, "\\'")
              .replace(/\r/g, '\\r')
              .replace(/\n/g, '\\n')
              .replace(/</g, '\\u003c');
            return escapeHtml(jsSafe);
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
                <button type="button" onclick="${safeHandler}"
                  style="border:1px solid rgba(255,255,255,0.24);border-radius:999px;padding:5px 10px;background:rgba(15,23,42,0.74);color:#f8fafc;font-size:11px;font-weight:700;cursor:pointer;flex-shrink:0;">
                  ${escapeHtml(actionLabel || '+ Watchlist')}
                </button>
              </div>`;
          }

          function closeWatchlistMenu() {
            if (!state.watchlistMenu) return;
            state.watchlistMenu = null;
            renderWatchlistMenuPortal();
          }

          function toggleWatchlistMenu(filmId, triggerEl) {
            if (state.watchlistMenu && String(state.watchlistMenu.filmId) === String(filmId)) {
              closeWatchlistMenu();
              return;
            }
            const rect = triggerEl ? triggerEl.getBoundingClientRect() : null;
            state.watchlistMenu = {
              filmId,
              top: rect ? Math.min(window.innerHeight - 160, rect.bottom + 6) : 120,
              right: rect ? Math.max(12, window.innerWidth - rect.right) : 16,
            };
            renderWatchlistMenuPortal();
          }

          function renderWatchlistMenuPortal() {
            const existing = document.getElementById('bujo-watchlist-menu-portal');
            if (!state.watchlistMenu) {
              if (existing) existing.remove();
              renderWatchlistMenuPortal._el = null;
              return;
            }
            if (!document.body) return;

            let el = renderWatchlistMenuPortal._el || existing;
            if (!el || !el.isConnected) {
              el = document.createElement('div');
              el.id = 'bujo-watchlist-menu-portal';
              document.body.appendChild(el);
              renderWatchlistMenuPortal._el = el;
            }

            const { filmId, top, right } = state.watchlistMenu;
            const safeId = escapeHtml(filmId);

            el.innerHTML = `
              <div onclick="BuJoFilmDiary.closeWatchlistMenu()" style="position:fixed;inset:0;z-index:2147482900;"></div>
              <div class="fd-menu-glass" style="position:fixed;top:${top}px;right:${right}px;z-index:2147482901;">
                <button type="button" class="fd-menu-item"
                  onclick="BuJoFilmDiary.closeWatchlistMenu(); BuJoFilmDiary.openLogNowModal('${safeId}');">
                  ${FD_ICONS.check}
                  <span>Mark as Watched</span>
                </button>
                <button type="button" class="fd-menu-item"
                  onclick="BuJoFilmDiary.closeWatchlistMenu(); BuJoFilmDiary.scheduleWatchlistFilmToFutureLog('${safeId}');">
                  ${FD_ICONS.calendar}
                  <span>Schedule to Future Log</span>
                </button>
                <button type="button" class="fd-menu-item is-danger"
                  onclick="BuJoFilmDiary.closeWatchlistMenu(); BuJoFilmDiary.removeWatchlistFilm('${safeId}');">
                  ${FD_ICONS.trash}
                  <span>Remove from Watchlist</span>
                </button>
              </div>`;
          }

          function removeWatchlistFilm(filmId) {
            if (!filmId) return;
            const targetId = String(filmId);

            const currentFilms = Array.isArray(state.films) ? state.films : [];
            const nextFilms = currentFilms.filter(f => f && String(f.id) !== targetId);

            if (nextFilms.length === currentFilms.length) return;

            state.films = nextFilms;
            if (typeof closeWatchlistMenu === 'function') closeWatchlistMenu();

            try {
              const rawFilms = localStorage.getItem('bujo_films_v1');
              let parsedFilms = null;
              try { parsedFilms = rawFilms ? JSON.parse(rawFilms) : null; } catch {}

              if (Array.isArray(parsedFilms)) {
                localStorage.setItem('bujo_films_v1', JSON.stringify(nextFilms));
              } else {
                const nextPayload = {
                  watchlist: nextFilms.filter(f => (f.status || 'watchlist') !== 'watched'),
                  watched: nextFilms.filter(f => f.status === 'watched'),
                };
                localStorage.setItem('bujo_films_v1', JSON.stringify(nextPayload));
              }
            } catch (err) {
              console.error('[Watchlist delete bujo_films_v1 save failed]', err);
            }

            try {
              const rawStudio = localStorage.getItem('bujo_studio_v4_state');
              if (rawStudio) {
                const studioState = JSON.parse(rawStudio);
                if (Array.isArray(studioState.films)) {
                  studioState.films = studioState.films.filter(f => f && String(f.id) !== targetId);
                }
                if (Array.isArray(studioState.filmDiary)) {
                  studioState.filmDiary = studioState.filmDiary.filter(f => f && String(f.id) !== targetId);
                }
                studioState.updatedAt = Date.now();
                localStorage.setItem('bujo_studio_v4_state', JSON.stringify(studioState));
              }
            } catch (err) {
              console.error('[Watchlist delete studio sync failed]', err);
            }

            if (typeof render === 'function') render();
          }

          function openScheduleFutureLogModal(filmId) {
            const film = state.films.find(f => String(f.id) === String(filmId));
            if (!film) return;
            closeWatchlistMenu();
            state.futureLogDraft = {
              filmId: film.id,
              title: film.title,
              year: film.year || '',
              date: film.scheduledDate || todayIso(),
            };
            render();
          }

          function closeScheduleFutureLogModal() {
            state.futureLogDraft = null;
            render();
          }

          function scheduleWatchlistFilmToFutureLog(filmId) {
            openScheduleFutureLogModal(filmId);
          }

          function upsertByFilmOrId(list, entry, filmId, entryId) {
            const arr = Array.isArray(list) ? list.slice() : [];
            const idx = arr.findIndex(
              item => item && (String(item.filmId) === String(filmId) || (entryId && item.id === entryId))
            );
            if (idx >= 0) arr[idx] = { ...arr[idx], ...entry };
            else arr.unshift(entry);
            return arr;
          }

          function confirmScheduleFutureLog() {
            const draft = state.futureLogDraft;
            if (!draft) return;

            const inputEl = document.getElementById('bujo-futurelog-date-input');
            const dateStr = (inputEl ? inputEl.value : draft.date || '').trim();
            if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
              window.alert('Please choose a valid date.');
              return;
            }

            const film = state.films.find(f => String(f.id) === String(draft.filmId));
            if (!film) {
              closeScheduleFutureLogModal();
              return;
            }

            const entryId = film.futureLogEntryId || `fl_film_${film.id}_${Date.now()}`;
            const label = `Watch: ${film.title}${film.year ? ` (${film.year})` : ''}`;
            const monthYm = dateStr.slice(0, 7);

            film.scheduledDate = dateStr;
            film.futureLogEntryId = entryId;
            saveData();

            try {
              const raw = localStorage.getItem('bujo_studio_v4_state');
              const studioState = raw ? JSON.parse(raw) : {};

              const futureLogsEntry = {
                id: entryId,
                type: 'event',
                text: label,
                date: dateStr,
                month: monthYm,
                source: 'Watchlist',
                filmId: film.id,
                status: 'open',
                prepSteps: [],
              };

              const futureLogMonthEntry = {
                id: entryId,
                month: monthYm,
                type: 'event',
                text: label,
                date: dateStr,
                filmId: film.id,
              };

              studioState.futureLogs = upsertByFilmOrId(studioState.futureLogs, futureLogsEntry, film.id, entryId);
              studioState.futureLog = upsertByFilmOrId(studioState.futureLog, futureLogMonthEntry, film.id, entryId);

              if (Array.isArray(studioState.films)) {
                studioState.films = studioState.films.map(f =>
                  f && (String(f.id) === String(film.id) || f.title === film.title)
                    ? { ...f, scheduledDate: dateStr, futureLogEntryId: entryId }
                    : f
                );
              }
              if (Array.isArray(studioState.filmDiary)) {
                studioState.filmDiary = studioState.filmDiary.map(f =>
                  f && (String(f.id) === String(film.id) || f.title === film.title)
                    ? { ...f, scheduledDate: dateStr, futureLogEntryId: entryId }
                    : f
                );
              }

              studioState.updatedAt = Date.now();
              localStorage.setItem('bujo_studio_v4_state', JSON.stringify(studioState));
            } catch {}

            window.dispatchEvent(new CustomEvent('bujo:film-scheduled', {
              detail: { filmId: film.id, title: film.title, year: film.year || '', date: dateStr, entryId }
            }));

            state.futureLogDraft = null;
            render();
          }

          function openFutureLogEntry(entryId) {
            closeWatchlistMenu();
            if (window.FutureLogModule && typeof window.FutureLogModule.jumpToEntry === 'function') {
              window.FutureLogModule.jumpToEntry(entryId);
            }
          }

          function clearWatchlistSchedule(filmId, entryId) {
            const list = typeof getWatchlist === 'function' ? getWatchlist() : (state.films || []);
            const film = list.find((f) => String(f.id) === String(filmId));
            if (!film) return;
            if (entryId && film.futureLogEntryId && String(film.futureLogEntryId) !== String(entryId)) return;

            delete film.scheduledDate;
            delete film.futureLogEntryId;

            if (typeof saveState === 'function') saveState();
            else if (typeof persist === 'function') persist();
            render();
          }

          function render() {
            if (!mountEl) return;

            closeWatchlistMenu();
            const watchedAll = state.films.filter(f => f.status === 'watched');
            const watched = getFilteredWatched();
            const watchlist = getWatchlist();
            const allExpanded = areAllYearsExpanded();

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
                const filmCardsHtml = monthFilms.map((f) => `
                  <div class="bujo-checklist-row fd-entry-panel" data-fd-id="${escapeHtml(f.id)}">
                    <button type="button"
                      class="fd-drag-handle"
                      data-fd-drag-id="${escapeHtml(f.id)}"
                      data-fd-drag-status="watched"
                      aria-label="Drag film"
                      onclick="event.stopPropagation();">⋮⋮</button>
                    <div onclick="BuJoFilmDiary.openFilmModal('${escapeHtml(f.id)}')" style="display:flex;align-items:center;gap:12px;flex:1;min-width:0;cursor:pointer;">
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
                    </div>
                  </div>`).join('');

                return `
                  <div style="${mIdx > 0 ? 'margin-top:8px;padding-top:8px;border-top:1px solid rgba(15,23,42,0.10);' : ''}">
                    <button type="button" onclick="BuJoFilmDiary.toggleMonth('${ym}')"
                      style="width:100%;display:flex;align-items:center;justify-content:space-between;background:none;border:none;cursor:pointer;padding:2px 0;color:inherit;">
                      <span style="font-size:13px;font-weight:700;">${ym} <span style="opacity:0.65;font-weight:600;">(${monthFilms.length})</span></span>
                      <span style="width:30px;height:30px;border-radius:999px;background:var(--surface-pill);border:1px solid var(--surface-pill-border);color:var(--text-primary);display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;transform:rotate(${mExpanded ? 180 : 0}deg);transition:transform 0.22s ease;">▾</span>
                    </button>
                    ${mExpanded ? `<div class="fd-panel-list" style="margin-top:6px;">${filmCardsHtml}</div>` : ''}
                  </div>`;
              }).join('');

              return `
                <div style="padding:12px 2px;border-top:1px solid rgba(15,23,42,0.12);">
                  <button type="button" onclick="BuJoFilmDiary.toggleYear('${yr}')"
                    style="width:100%;display:flex;align-items:center;justify-content:space-between;background:none;border:none;cursor:pointer;padding:2px 0;color:inherit;">
                    <span style="font-size:16px;font-weight:800;">${yr}</span>
                    <span style="width:32px;height:32px;border-radius:999px;background:var(--surface-pill);border:1px solid var(--surface-pill-border);color:var(--text-primary);display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;transform:rotate(${yExpanded ? 180 : 0}deg);transition:transform 0.22s ease;">▾</span>
                  </button>
                  ${yExpanded ? `<div style="margin-top:6px;">${monthsHtml}</div>` : ''}
                </div>`;
            }).join('');

            const watchlistCardsHtml = watchlist.map((f) => `
              <div class="bujo-checklist-row fd-entry-panel" data-fd-id="${escapeHtml(f.id)}">
                <button type="button"
                  class="fd-drag-handle"
                  data-fd-drag-id="${escapeHtml(f.id)}"
                  data-fd-drag-status="watchlist"
                  aria-label="Drag film"
                  onclick="event.stopPropagation();">⋮⋮</button>
                <div onclick="BuJoFilmDiary.openFilmModal('${escapeHtml(f.id)}')" style="display:flex;align-items:center;gap:12px;flex:1;min-width:0;cursor:pointer;">
                  ${f.posterUrl
                    ? `<img src="${escapeHtml(f.posterUrl)}" alt="" style="width:44px;height:62px;object-fit:cover;border-radius:10px;flex-shrink:0;">`
                    : `<div style="width:44px;height:62px;border-radius:10px;background:var(--surface-pill);border:1px solid var(--surface-pill-border);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:18px;">🎞️</div>`}
                  <div style="flex:1;min-width:0;">
                    <div style="font-weight:700;font-size:14px;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(f.title)}</div>
                    <div style="font-size:12px;color:var(--text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                      ${escapeHtml(f.director || '')}${f.year ? ` • ${escapeHtml(f.year)}` : ''}${f.runtime ? ` • ${f.runtime}m` : ''}
                    </div>
                  </div>
                </div>

                ${f.scheduledDate ? `
                  <button type="button"
                    title="Scheduled for ${escapeHtml(f.scheduledDate)}"
                    onclick="event.stopPropagation(); BuJoFilmDiary.openFutureLogEntry('${escapeHtml(f.futureLogEntryId || '')}');"
                    class="fd-sched-pill">
                    ${FD_ICONS.calendar}
                    <span>${escapeHtml(formatShortScheduledDate(f.scheduledDate))}</span>
                  </button>
                ` : ''}

                <button type="button"
                  aria-label="More options for ${escapeHtml(f.title)}"
                  onclick="event.stopPropagation(); BuJoFilmDiary.toggleWatchlistMenu('${escapeHtml(f.id)}', this)"
                  style="width:34px;height:34px;border-radius:999px;border:1px solid var(--surface-pill-border);background:var(--surface-pill);color:var(--text-primary);font-size:14px;font-weight:800;cursor:pointer;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;">
                  •••
                </button>
              </div>`).join('');

            let detailModalHtml = '';
            const topView = state.modalStack[state.modalStack.length - 1];
            if (topView) {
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
                            ? `<button type="button" onclick="BuJoFilmDiary.pushPersonView('${escapeHtml(activeFilm.director)}','Director')" style="background:rgba(15,23,42,0.72);border:1px solid rgba(255,255,255,0.24);border-radius:999px;padding:2px 9px;font-weight:700;cursor:pointer;color:#f8fafc;text-shadow:none;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);">${escapeHtml(activeFilm.director)}</button>`
                            : ''}
                          ${activeFilm.year ? `<span> • ${escapeHtml(activeFilm.year)}</span>` : ''}
                          ${activeFilm.runtime ? `<span> • ${escapeHtml(activeFilm.runtime)}m</span>` : ''}
                        </div>
                        ${(activeFilm.genres && activeFilm.genres.length)
                          ? `<div style="margin-top:6px;font-size:11px;color:rgba(226,232,240,0.82);">${activeFilm.genres.map(g => escapeHtml(g)).join(' • ')}</div>`
                          : ''}
                        ${activeFilm.streaming
                          ? `<div style="margin-top:5px;font-size:11px;font-weight:700;color:#38bdf8;">▶ ${escapeHtml(activeFilm.streaming)}</div>`
                          : ''}
                        ${!isAlreadySaved
                          ? `<button type="button" onclick="BuJoFilmDiary.addCandidateToWatchlist('${activeCandId}')" style="margin-top:8px;border:1px solid rgba(255,255,255,0.28);border-radius:999px;padding:6px 12px;background:rgba(15,23,42,0.72);color:#f8fafc;font-size:11px;font-weight:700;cursor:pointer;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);">+ Add to Watchlist</button>`
                          : ''}
                      </div>
                    </div>

                    ${isAlreadySaved ? `
                      <div style="padding:12px 2px;border-top:1px solid rgba(255,255,255,0.16);border-bottom:1px solid rgba(255,255,255,0.16);margin-bottom:14px;">
                        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                          <span style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:rgba(226,232,240,0.82);">Your Rating</span>
                          <div style="display:flex;gap:6px;">
                            <button type="button" onclick="BuJoFilmDiary.toggleFilmFlag('${escapeHtml(activeFilm.id)}','liked')"
                              style="border:1px solid ${activeFilm.liked ? 'rgba(251,113,133,0.6)' : 'rgba(255,255,255,0.24)'};border-radius:999px;padding:4px 10px;font-size:11px;font-weight:700;cursor:pointer;background:${activeFilm.liked ? 'rgba(225,29,72,0.38)' : 'rgba(15,23,42,0.68)'};color:${activeFilm.liked ? '#ffe4e6' : '#f8fafc'};text-shadow:none;">♥ Like</button>
                            <button type="button" onclick="BuJoFilmDiary.toggleFilmFlag('${escapeHtml(activeFilm.id)}','rewatch')"
                              style="border:1px solid ${activeFilm.rewatch ? 'rgba(56,189,248,0.6)' : 'rgba(255,255,255,0.24)'};border-radius:999px;padding:4px 10px;font-size:11px;font-weight:700;cursor:pointer;background:${activeFilm.rewatch ? 'rgba(2,132,199,0.38)' : 'rgba(15,23,42,0.68)'};color:${activeFilm.rewatch ? '#e0f2fe' : '#f8fafc'};text-shadow:none;">↻ Rewatch</button>
                          </div>
                        </div>
                        ${renderHalfStarPicker(activeFilm.rating, `BuJoFilmDiary.setFilmRating.bind(null,'${escapeHtml(activeFilm.id)}')`, `detail_${activeFilm.id}`)}
                        <input type="text" value="${escapeHtml(activeFilm.context || '')}" placeholder="Watch context or note..."
                          onchange="BuJoFilmDiary.setFilmContext('${escapeHtml(activeFilm.id)}', this.value)"
                          style="width:100%;margin-top:10px;padding:8px 12px;border-radius:12px;border:1px solid rgba(255,255,255,0.24);background:rgba(15,23,42,0.56);color:#f8fafc;font-size:12px;box-sizing:border-box;" />
                        ${activeFilm.status === 'watchlist'
                          ? `<button type="button" onclick="BuJoFilmDiary.markWatchedFromCardToday('${escapeHtml(activeFilm.id)}')"
                              style="width:100%;margin-top:10px;border:1px solid rgba(52,211,153,0.45);border-radius:14px;padding:10px;background:rgba(5,150,105,0.88);color:#fff;font-size:13px;font-weight:700;cursor:pointer;">✓ Mark as Watched (Today)</button>`
                          : ''}
                      </div>` : ''}

                    ${(activeFilm.cast && activeFilm.cast.length) ? `
                      <div style="margin-bottom:12px;">
                        <div style="font-size:11px;font-weight:700;color:rgba(226,232,240,0.82);margin-bottom:6px;">Cast</div>
                        <div style="display:flex;flex-wrap:wrap;gap:6px;">
                          ${activeFilm.cast.map(actor => `
                            <button type="button" onclick="BuJoFilmDiary.pushPersonView('${escapeHtml(actor)}','Actor')"
                              style="border:1px solid rgba(255,255,255,0.24);border-radius:999px;padding:5px 11px;background:rgba(15,23,42,0.72);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font-size:12px;font-weight:600;cursor:pointer;color:#f8fafc;text-shadow:none;">
                              ${escapeHtml(actor)}
                            </button>`).join('')}
                        </div>
                      </div>` : ''}

                    ${activeFilm.overview ? `<p style="font-size:12px;line-height:1.55;color:rgba(241,245,249,0.9);margin:0 0 12px;">${escapeHtml(activeFilm.overview)}</p>` : ''}

                    <button type="button" onclick="BuJoFilmDiary.pushMoreLikeThisView('${escapeHtml(activeFilm.id)}')"
                      style="width:100%;border:1px solid rgba(255,255,255,0.24);border-radius:16px;padding:11px 14px;background:rgba(15,23,42,0.76);color:#f8fafc;font-size:13px;font-weight:700;cursor:pointer;">
                      ✦ More Like This &amp; Series
                    </button>
                  </div>`;
              } else if (topView.type === 'person') {
                const d = topView.data;
                const renderPersonRows = (list) => (list || []).map(m => {
                  const cid = registerCandidate(m);
                  return renderArtworkItemRow(
                    m,
                    '+ Watchlist',
                    `BuJoFilmDiary.addCandidateToWatchlist('${cid}')`
                  );
                }).join('');

                innerViewHtml = `
                  <div style="padding-top:36px;text-shadow:0 1px 2px rgba(0,0,0,0.45);">
                    <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:rgba(226,232,240,0.75);">${escapeHtml(topView.role)}</div>
                    <h3 style="margin:2px 0 12px;font-size:20px;font-weight:800;color:#f8fafc;">${escapeHtml(topView.name)}</h3>
                    ${topView.loading
                      ? `<div style="padding:20px;text-align:center;font-size:13px;color:rgba(241,245,249,0.82);">Loading filmography...</div>`
                      : `
                        <div>
                          <div style="font-size:11px;font-weight:800;color:rgba(226,232,240,0.78);margin-bottom:6px;">${tmdbActive() ? 'Notable Credits (TMDb)' : 'Connect TMDb in Settings for Full Filmography'}</div>
                          ${(d && d.tmdbList && d.tmdbList.length)
                            ? renderPersonRows(d.tmdbList)
                            : `<div style="font-size:12px;color:rgba(226,232,240,0.8);">${tmdbActive() ? 'No extra credits returned.' : 'No TMDb credits available.'}</div>`}
                        </div>`}
                  </div>`;
              } else if (topView.type === 'moreLikeThis') {
                const d = topView.data;
                const renderRelatedRows = (list) => (list || []).map(m => {
                  const cid = registerCandidate(m);
                  return renderArtworkItemRow(
                    m,
                    '+ Watchlist',
                    `BuJoFilmDiary.addCandidateToWatchlist('${cid}')`
                  );
                }).join('');

                innerViewHtml = `
                  <div style="padding-top:36px;text-shadow:0 1px 2px rgba(0,0,0,0.45);">
                    <h3 style="margin:0 0 12px;font-size:19px;font-weight:800;color:#f8fafc;">More Like "${escapeHtml(topView.filmTitle || (rootFilm && rootFilm.title) || '')}"</h3>
                    ${topView.loading
                      ? `<div style="padding:20px;text-align:center;font-size:13px;color:rgba(241,245,249,0.82);">Finding series &amp; similar films...</div>`
                      : `
                        ${(d && d.seriesParts && d.seriesParts.length) ? `
                          <div style="margin-bottom:14px;">
                            <div style="font-size:11px;font-weight:800;color:rgba(226,232,240,0.78);margin-bottom:6px;">In This Series</div>
                            ${renderRelatedRows(d.seriesParts)}
                          </div>` : ''}
                        ${(d && d.recommendations && d.recommendations.length) ? `
                          <div style="margin-bottom:14px;">
                            <div style="font-size:11px;font-weight:800;color:rgba(226,232,240,0.78);margin-bottom:6px;">Recommended</div>
                            ${renderRelatedRows(d.recommendations)}
                          </div>` : ''}
                        ${(d && d.localSimilar && d.localSimilar.length) ? `
                          <div>
                            <div style="font-size:11px;font-weight:800;color:rgba(226,232,240,0.78);margin-bottom:6px;">From Your Library</div>
                            ${renderRelatedRows(d.localSimilar)}
                          </div>` : ''}
                        ${(!d || (!(d.seriesParts && d.seriesParts.length) && !(d.recommendations && d.recommendations.length) && !(d.localSimilar && d.localSimilar.length)))
                          ? `<div style="padding:14px;border-radius:14px;background:rgba(15,23,42,0.56);border:1px solid rgba(255,255,255,0.22);font-size:12px;color:rgba(241,245,249,0.82);">No related titles found yet.</div>`
                          : ''}
                      `}
                  </div>`;
              }

              detailModalHtml = `
                <div onclick="if(event.target===this) BuJoFilmDiary.closeFilmModal()"
                  style="position:fixed;inset:0;z-index:2147483000;overflow:hidden;overscroll-behavior:none;touch-action:none;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;">
                  ${bgPoster ? `
                    <img src="${escapeHtml(bgPoster)}" alt=""
                      style="position:fixed;inset:0;width:100vw;height:100dvh;object-fit:cover;object-position:center;pointer-events:none;z-index:0;" />
                  ` : `
                    <div style="position:fixed;inset:0;background:rgba(2,6,23,0.72);pointer-events:none;z-index:0;"></div>
                  `}
                  <div style="position:fixed;inset:0;background:linear-gradient(rgba(2,6,23,0.34),rgba(2,6,23,0.58));pointer-events:none;z-index:1;"></div>

                  <div onclick="event.stopPropagation()"
                    style="position:relative;z-index:2;display:flex;flex-direction:column;width:100%;max-width:460px;max-height:86dvh;border-radius:30px;padding:18px 20px 22px;background:rgba(15,23,42,0.52);backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);border:1px solid rgba(255,255,255,0.22);box-shadow:0 24px 60px rgba(0,0,0,0.45);color:#f8fafc;box-sizing:border-box;overflow:hidden;">
                    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;flex-shrink:0;">
                      ${state.modalStack.length > 1
                        ? `<button type="button" onclick="BuJoFilmDiary.popModalView()" style="border:1px solid rgba(255,255,255,0.22);border-radius:999px;padding:6px 12px;background:rgba(15,23,42,0.58);color:#f8fafc;font-size:12px;font-weight:700;cursor:pointer;">‹ Back</button>`
                        : '<span></span>'}
                      <button type="button" onclick="BuJoFilmDiary.closeFilmModal()" aria-label="Close"
                        style="border:1px solid rgba(255,255,255,0.22);border-radius:999px;width:32px;height:32px;background:rgba(15,23,42,0.58);color:#f8fafc;font-size:14px;font-weight:800;cursor:pointer;">✕</button>
                    </div>
                    <div style="flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;padding-right:2px;">
                      <div class="${state.slideAnimClass}">${innerViewHtml}</div>
                    </div>
                  </div>
                </div>`;
            }

            let logNowModalHtml = '';
            if (state.logNowDraft) {
              const ln = state.logNowDraft;
              logNowModalHtml = `
                <div onclick="if(event.target===this) BuJoFilmDiary.closeLogNowModal()"
                  style="position:fixed;inset:0;z-index:2147483040;background:rgba(15,23,42,0.16);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;">
                  <div onclick="event.stopPropagation()"
                    style="width:100%;max-width:400px;min-width:0;box-sizing:border-box;overflow:hidden;border-radius:26px;padding:22px;background:linear-gradient(155deg,rgba(255,255,255,0.48) 0%,rgba(255,255,255,0.26) 100%);-webkit-backdrop-filter:blur(28px) saturate(185%);backdrop-filter:blur(28px) saturate(185%);border:1px solid rgba(255,255,255,0.72);box-shadow:0 24px 60px rgba(15,23,42,0.18),inset 0 1px 0 rgba(255,255,255,0.88);color:#0f172a;">
                    <h3 style="margin:0 0 4px;font-size:18px;font-weight:800;letter-spacing:-0.01em;">Log "${escapeHtml(ln.title)}"</h3>
                    <div style="font-size:12px;color:rgba(15,23,42,0.72);margin-bottom:12px;">Move to Watched diary</div>

                    <label style="display:block;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:rgba(15,23,42,0.72);margin-bottom:6px;">Watch Date</label>
                    <div style="width:100%;min-width:0;box-sizing:border-box;overflow:hidden;border-radius:14px;background:rgba(255,255,255,0.38);border:1px solid rgba(255,255,255,0.74);box-shadow:inset 0 1px 2px rgba(15,23,42,0.06);margin-bottom:12px;">
                      <input type="date" value="${escapeHtml(ln.watchDate || '')}"
                        onchange="BuJoFilmDiary.setLogNowField('watchDate', this.value)"
                        style="display:block;width:100%;min-width:0;max-width:100%;padding:9px 12px;border:none;background:transparent;color:#0f172a;font-size:14px;font-weight:600;box-sizing:border-box;-webkit-appearance:none;appearance:none;" />
                    </div>

                    <div style="margin-bottom:12px;">
                      <div style="font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:rgba(15,23,42,0.72);margin-bottom:4px;">Rating</div>
                      ${renderHalfStarPicker(ln.rating, 'BuJoFilmDiary.setLogNowRating', 'lognow_picker')}
                    </div>

                    <div style="display:flex;gap:8px;margin-bottom:10px;">
                      <button type="button" onclick="BuJoFilmDiary.toggleLogNowFlag('liked')"
                        style="flex:1;border:1px solid ${ln.liked ? 'rgba(225,29,72,0.35)' : 'rgba(255,255,255,0.68)'};border-radius:14px;padding:8px;font-size:12px;font-weight:700;cursor:pointer;background:${ln.liked ? 'rgba(255,228,230,0.72)' : 'rgba(255,255,255,0.34)'};color:${ln.liked ? '#e11d48' : '#0f172a'};">♥ Like</button>
                      <button type="button" onclick="BuJoFilmDiary.toggleLogNowFlag('rewatch')"
                        style="flex:1;border:1px solid ${ln.rewatch ? 'rgba(2,132,199,0.35)' : 'rgba(255,255,255,0.68)'};border-radius:14px;padding:8px;font-size:12px;font-weight:700;cursor:pointer;background:${ln.rewatch ? 'rgba(224,242,254,0.72)' : 'rgba(255,255,255,0.34)'};color:${ln.rewatch ? '#0284c7' : '#0f172a'};">↻ Rewatch</button>
                    </div>

                    ${renderContextPillsRow(ln.context, 'BuJoFilmDiary.toggleLogNowContextPill')}

                    <div style="width:100%;min-width:0;box-sizing:border-box;overflow:hidden;border-radius:14px;background:rgba(255,255,255,0.38);border:1px solid rgba(255,255,255,0.74);margin-top:8px;margin-bottom:14px;">
                      <input type="text" value="${escapeHtml(ln.context || '')}" placeholder="Context or note..."
                        oninput="BuJoFilmDiary.setLogNowField('context', this.value)"
                        style="display:block;width:100%;min-width:0;max-width:100%;padding:9px 12px;border:none;background:transparent;color:#0f172a;font-size:12px;box-sizing:border-box;" />
                    </div>

                    <div style="display:flex;justify-content:flex-end;gap:8px;">
                      <button type="button" onclick="BuJoFilmDiary.closeLogNowModal()" style="border:1px solid rgba(255,255,255,0.68);border-radius:999px;padding:8px 14px;background:rgba(255,255,255,0.34);color:#0f172a;font-size:12px;font-weight:700;cursor:pointer;">Cancel</button>
                      <button type="button" onclick="BuJoFilmDiary.confirmLogNow()" style="border:none;border-radius:999px;padding:8px 16px;background:rgba(15,23,42,0.88);color:#fff;font-size:12px;font-weight:700;cursor:pointer;box-shadow:0 8px 20px rgba(15,23,42,0.18);">Save Watched</button>
                    </div>
                  </div>
                </div>`;
            }

            let futureLogModalHtml = '';
            if (state.futureLogDraft) {
              const fl = state.futureLogDraft;
              futureLogModalHtml = `
                <div onclick="if(event.target===this) BuJoFilmDiary.closeScheduleFutureLogModal()"
                  style="position:fixed;inset:0;z-index:2147483050;background:rgba(15,23,42,0.16);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;">
                  <div onclick="event.stopPropagation()"
                    style="width:100%;max-width:360px;min-width:0;box-sizing:border-box;overflow:hidden;border-radius:26px;padding:20px;background:linear-gradient(155deg,rgba(255,255,255,0.48) 0%,rgba(255,255,255,0.26) 100%);-webkit-backdrop-filter:blur(28px) saturate(185%);backdrop-filter:blur(28px) saturate(185%);border:1px solid rgba(255,255,255,0.72);box-shadow:0 24px 60px rgba(15,23,42,0.18),inset 0 1px 0 rgba(255,255,255,0.88);color:#0f172a;">
                    <h3 style="margin:0 0 4px;font-size:17px;font-weight:800;letter-spacing:-0.01em;">Schedule in Future Log</h3>
                    <div style="font-size:12px;color:rgba(15,23,42,0.72);margin-bottom:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(fl.title)}${fl.year ? ` (${escapeHtml(fl.year)})` : ''}</div>
                    <label for="bujo-futurelog-date-input" style="display:block;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:rgba(15,23,42,0.72);margin-bottom:6px;">Pick a date</label>
                    <div style="width:100%;min-width:0;box-sizing:border-box;overflow:hidden;border-radius:14px;background:rgba(255,255,255,0.38);border:1px solid rgba(255,255,255,0.74);box-shadow:inset 0 1px 2px rgba(15,23,42,0.06);margin-bottom:16px;">
                      <input id="bujo-futurelog-date-input" type="date" value="${escapeHtml(fl.date)}"
                        onchange="BuJoFilmDiary.setFutureLogDraftDate(this.value)"
                        style="display:block;width:100%;min-width:0;max-width:100%;padding:10px 12px;border:none;background:transparent;color:#0f172a;font-size:14px;font-weight:600;box-sizing:border-box;-webkit-appearance:none;appearance:none;" />
                    </div>
                    <div style="display:flex;justify-content:flex-end;gap:8px;">
                      <button type="button" onclick="BuJoFilmDiary.closeScheduleFutureLogModal()" style="border:1px solid rgba(255,255,255,0.68);border-radius:999px;padding:8px 14px;background:rgba(255,255,255,0.34);color:#0f172a;font-size:12px;font-weight:700;cursor:pointer;">Cancel</button>
                      <button type="button" onclick="BuJoFilmDiary.confirmScheduleFutureLog()" style="border:none;border-radius:999px;padding:8px 16px;background:rgba(15,23,42,0.88);color:#fff;font-size:12px;font-weight:700;cursor:pointer;box-shadow:0 8px 20px rgba(15,23,42,0.18);">Add to Future Log</button>
                    </div>
                  </div>
                </div>`;
            }

            let addModalHtml = '';
            if (state.addModalOpen) {
              const ad = state.addDraft;
              addModalHtml = `
                <div onclick="if(event.target===this) BuJoFilmDiary.closeAddModal()"
                  style="position:fixed;inset:0;z-index:2147483045;background:rgba(15,23,42,0.16);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto;box-sizing:border-box;">
                  <div onclick="event.stopPropagation()"
                    style="width:100%;max-width:440px;max-height:86vh;overflow-y:auto;min-width:0;box-sizing:border-box;border-radius:26px;padding:22px;background:linear-gradient(155deg,rgba(255,255,255,0.48) 0%,rgba(255,255,255,0.26) 100%);-webkit-backdrop-filter:blur(28px) saturate(185%);backdrop-filter:blur(28px) saturate(185%);border:1px solid rgba(255,255,255,0.72);box-shadow:0 24px 60px rgba(15,23,42,0.18),inset 0 1px 0 rgba(255,255,255,0.88);color:#0f172a;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                      <h3 style="margin:0;font-size:18px;font-weight:800;letter-spacing:-0.01em;">+ Add Movie</h3>
                      <button type="button" onclick="BuJoFilmDiary.closeAddModal()" style="border:1px solid rgba(255,255,255,0.68);border-radius:999px;width:30px;height:30px;background:rgba(255,255,255,0.34);color:#0f172a;font-weight:800;cursor:pointer;">✕</button>
                    </div>

                    <label style="display:block;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:rgba(15,23,42,0.72);margin-bottom:4px;">Title</label>
                    <div style="width:100%;min-width:0;box-sizing:border-box;overflow:hidden;border-radius:14px;background:rgba(255,255,255,0.38);border:1px solid rgba(255,255,255,0.74);box-shadow:inset 0 1px 2px rgba(15,23,42,0.06);margin-bottom:6px;">
                      <input id="bujo-add-title-input" type="text" value="${escapeHtml(ad.title)}" placeholder="Type movie title..."
                        oninput="BuJoFilmDiary.scheduleTmdbAddSearch(this.value)"
                        style="display:block;width:100%;min-width:0;max-width:100%;padding:9px 12px;border:none;background:transparent;color:#0f172a;font-size:13px;box-sizing:border-box;" />
                    </div>
                    <div id="bujo-add-tmdb-dropdown" style="display:none;margin-bottom:10px;border-radius:14px;border:1px solid rgba(255,255,255,0.72);background:rgba(255,255,255,0.42);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);overflow:hidden;"></div>

                    <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin-bottom:8px;">
                      <div style="min-width:0;">
                        <label style="display:block;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:rgba(15,23,42,0.72);margin-bottom:3px;">Director</label>
                        <div style="width:100%;min-width:0;overflow:hidden;border-radius:14px;background:rgba(255,255,255,0.38);border:1px solid rgba(255,255,255,0.74);box-shadow:inset 0 1px 2px rgba(15,23,42,0.06);">
                          <input type="text" value="${escapeHtml(ad.director)}" oninput="BuJoFilmDiary.setAddField('director', this.value, false)" style="display:block;width:100%;min-width:0;max-width:100%;padding:8px 10px;border:none;background:transparent;color:#0f172a;font-size:12px;box-sizing:border-box;" />
                        </div>
                      </div>
                      <div style="min-width:0;">
                        <label style="display:block;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:rgba(15,23,42,0.72);margin-bottom:3px;">Year</label>
                        <div style="width:100%;min-width:0;overflow:hidden;border-radius:14px;background:rgba(255,255,255,0.38);border:1px solid rgba(255,255,255,0.74);box-shadow:inset 0 1px 2px rgba(15,23,42,0.06);">
                          <input type="text" value="${escapeHtml(ad.year)}" oninput="BuJoFilmDiary.setAddField('year', this.value, false)" style="display:block;width:100%;min-width:0;max-width:100%;padding:8px 10px;border:none;background:transparent;color:#0f172a;font-size:12px;box-sizing:border-box;" />
                        </div>
                      </div>
                    </div>

                    <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin-bottom:8px;">
                      <div style="min-width:0;">
                        <label style="display:block;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:rgba(15,23,42,0.72);margin-bottom:3px;">Add To</label>
                        <div style="width:100%;min-width:0;overflow:hidden;border-radius:14px;background:rgba(255,255,255,0.38);border:1px solid rgba(255,255,255,0.74);box-shadow:inset 0 1px 2px rgba(15,23,42,0.06);">
                          <select onchange="BuJoFilmDiary.setAddField('status', this.value, true)" style="display:block;width:100%;min-width:0;max-width:100%;padding:8px 10px;border:none;background:transparent;color:#0f172a;font-size:12px;font-weight:600;box-sizing:border-box;">
                            <option value="watchlist" ${ad.status === 'watchlist' ? 'selected' : ''}>Watchlist</option>
                            <option value="watched" ${ad.status === 'watched' ? 'selected' : ''}>Watched</option>
                          </select>
                        </div>
                      </div>
                      <div style="min-width:0;">
                        <label style="display:block;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:rgba(15,23,42,0.72);margin-bottom:3px;">Runtime (mins)</label>
                        <div style="width:100%;min-width:0;overflow:hidden;border-radius:14px;background:rgba(255,255,255,0.38);border:1px solid rgba(255,255,255,0.74);box-shadow:inset 0 1px 2px rgba(15,23,42,0.06);">
                          <input type="number" value="${escapeHtml(ad.runtime)}" oninput="BuJoFilmDiary.setAddField('runtime', this.value, false)" style="display:block;width:100%;min-width:0;max-width:100%;padding:8px 10px;border:none;background:transparent;color:#0f172a;font-size:12px;box-sizing:border-box;" />
                        </div>
                      </div>
                    </div>

                    <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin-bottom:8px;">
                      <div style="min-width:0;">
                        <label style="display:block;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:rgba(15,23,42,0.72);margin-bottom:3px;">Genres (comma-sep)</label>
                        <div style="width:100%;min-width:0;overflow:hidden;border-radius:14px;background:rgba(255,255,255,0.38);border:1px solid rgba(255,255,255,0.74);box-shadow:inset 0 1px 2px rgba(15,23,42,0.06);">
                          <input type="text" value="${escapeHtml(ad.genres)}" oninput="BuJoFilmDiary.setAddField('genres', this.value, false)" style="display:block;width:100%;min-width:0;max-width:100%;padding:8px 10px;border:none;background:transparent;color:#0f172a;font-size:12px;box-sizing:border-box;" />
                        </div>
                      </div>
                      <div style="min-width:0;">
                        <label style="display:block;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:rgba(15,23,42,0.72);margin-bottom:3px;">Streaming (UK)</label>
                        <div style="width:100%;min-width:0;overflow:hidden;border-radius:14px;background:rgba(255,255,255,0.38);border:1px solid rgba(255,255,255,0.74);box-shadow:inset 0 1px 2px rgba(15,23,42,0.06);">
                          <input type="text" value="${escapeHtml(ad.streaming)}" oninput="BuJoFilmDiary.setAddField('streaming', this.value, false)" style="display:block;width:100%;min-width:0;max-width:100%;padding:8px 10px;border:none;background:transparent;color:#0f172a;font-size:12px;box-sizing:border-box;" />
                        </div>
                      </div>
                    </div>

                    <label style="display:block;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:rgba(15,23,42,0.72);margin-bottom:3px;">Cast (comma-separated)</label>
                    <div style="width:100%;min-width:0;box-sizing:border-box;overflow:hidden;border-radius:14px;background:rgba(255,255,255,0.38);border:1px solid rgba(255,255,255,0.74);box-shadow:inset 0 1px 2px rgba(15,23,42,0.06);margin-bottom:10px;">
                      <input type="text" value="${escapeHtml(ad.cast)}" oninput="BuJoFilmDiary.setAddField('cast', this.value, false)" style="display:block;width:100%;min-width:0;max-width:100%;padding:8px 10px;border:none;background:transparent;color:#0f172a;font-size:12px;box-sizing:border-box;" />
                    </div>

                    ${ad.status === 'watched' ? `
                      <div style="margin-bottom:10px;">
                        <label style="display:block;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:rgba(15,23,42,0.72);margin-bottom:3px;">Watch Date</label>
                        <div style="width:100%;min-width:0;box-sizing:border-box;overflow:hidden;border-radius:14px;background:rgba(255,255,255,0.38);border:1px solid rgba(255,255,255,0.74);box-shadow:inset 0 1px 2px rgba(15,23,42,0.06);">
                          <input type="date" value="${escapeHtml(ad.watchedDate || todayIso())}" onchange="BuJoFilmDiary.setAddField('watchedDate', this.value, false)" style="display:block;width:100%;min-width:0;max-width:100%;padding:8px 10px;border:none;background:transparent;color:#0f172a;font-size:12px;font-weight:600;box-sizing:border-box;-webkit-appearance:none;appearance:none;" />
                        </div>
                      </div>
                      <div style="margin-bottom:12px;">
                        ${renderHalfStarPicker(ad.rating, 'BuJoFilmDiary.setAddRating', 'add_picker')}
                      </div>` : ''}

                    <div style="display:flex;justify-content:flex-end;gap:8px;">
                      <button type="button" onclick="BuJoFilmDiary.closeAddModal()" style="border:1px solid rgba(255,255,255,0.68);border-radius:999px;padding:8px 14px;background:rgba(255,255,255,0.34);color:#0f172a;font-size:12px;font-weight:700;cursor:pointer;">Cancel</button>
                      <button type="button" onclick="BuJoFilmDiary.submitAddMovie()" style="border:none;border-radius:999px;padding:8px 16px;background:rgba(15,23,42,0.88);color:#fff;font-size:12px;font-weight:700;cursor:pointer;box-shadow:0 8px 20px rgba(15,23,42,0.18);">Save Movie</button>
                    </div>
                  </div>
                </div>`;
            }

            let suggestModalHtml = '';
            if (state.suggestModalOpen) {
              const sug = state.currentSuggestion;
              const item = sug && sug.film;
              const sugCandId = item ? registerCandidate(item) : '';
              suggestModalHtml = `
                <div onclick="if(event.target===this) BuJoFilmDiary.closeSuggestModal()"
                  style="position:fixed;inset:0;z-index:1150;background:rgba(15,23,42,0.5);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;">
                  <div onclick="event.stopPropagation()"
                    style="width:100%;max-width:410px;border-radius:28px;padding:22px;background:rgba(255,255,255,0.95);backdrop-filter:blur(28px);border:1px solid rgba(255,255,255,0.98);box-shadow:0 24px 60px rgba(0,0,0,0.25);color:#0f172a;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                      <span style="font-size:14px;font-weight:800;">✦ Smart Suggestion</span>
                      <button type="button" onclick="BuJoFilmDiary.closeSuggestModal()" style="border:none;border-radius:999px;width:30px;height:30px;background:#e2e8f0;font-weight:800;cursor:pointer;">✕</button>
                    </div>
                    <div style="display:flex;gap:8px;margin-bottom:14px;">
                      <button type="button" onclick="BuJoFilmDiary.toggleSuggestFilter('under2h')"
                        style="border:none;border-radius:999px;padding:5px 11px;font-size:11px;font-weight:700;cursor:pointer;background:${state.suggestFilters.under2h ? '#0f172a' : '#e2e8f0'};color:${state.suggestFilters.under2h ? '#fff' : '#0f172a'};">Under 2h</button>
                      <button type="button" onclick="BuJoFilmDiary.toggleSuggestFilter('streamingOnly')"
                        style="border:none;border-radius:999px;padding:5px 11px;font-size:11px;font-weight:700;cursor:pointer;background:${state.suggestFilters.streamingOnly ? '#0f172a' : '#e2e8f0'};color:${state.suggestFilters.streamingOnly ? '#fff' : '#0f172a'};">UK Streaming</button>
                    </div>
                    ${item ? `
                      <div style="padding:14px;border-radius:20px;background:rgba(241,245,249,0.9);margin-bottom:14px;">
                        <div style="font-size:11px;font-weight:700;color:#0284c7;margin-bottom:4px;">${escapeHtml(sug.reason)}</div>
                        <div style="font-size:17px;font-weight:800;">${escapeHtml(item.title)} ${item.year ? `<span style="font-weight:600;opacity:0.65;">(${escapeHtml(item.year)})</span>` : ''}</div>
                        <div style="font-size:12px;opacity:0.75;margin-top:2px;">
                          ${item.director ? escapeHtml(item.director) : ''}${item.runtime ? ` • ${item.runtime}m` : ''}${item.streaming ? ` • ▶ ${escapeHtml(item.streaming)}` : ''}
                        </div>
                      </div>
                      <div style="display:flex;flex-wrap:wrap;gap:8px;">
                        ${!item._fromWatchlist
                          ? `<button type="button" onclick="BuJoFilmDiary.addCandidateToWatchlist('${sugCandId}'); BuJoFilmDiary.closeSuggestModal();" style="flex:1;border:none;border-radius:14px;padding:9px;background:#059669;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">+ Add to Watchlist</button>`
                          : `<button type="button" onclick="BuJoFilmDiary.openFilmModal('${escapeHtml(item.id)}'); BuJoFilmDiary.closeSuggestModal();" style="flex:1;border:none;border-radius:14px;padding:9px;background:#0f172a;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">Open Card ›</button>`}
                        <button type="button" onclick="BuJoFilmDiary.pickNextSuggestion()" style="border:none;border-radius:14px;padding:9px 12px;background:#e2e8f0;font-size:12px;font-weight:700;cursor:pointer;">Next Pick ↻</button>
                        <button type="button" onclick="BuJoFilmDiary.dismissCurrentSuggestion()" style="border:none;border-radius:14px;padding:9px 12px;background:#fee2e2;color:#b91c1c;font-size:12px;font-weight:700;cursor:pointer;">Not My Vibe</button>
                      </div>`
                      : `<div style="padding:18px;text-align:center;font-size:13px;opacity:0.75;">No matching picks right now — try toggling filters or adding more films.</div>`}
                  </div>
                </div>`;
            }

            const carouselOffsetPct = state.tab === 'watched' ? -50 : 0;

            const watchlistBodyHtml = (() => {
              const isGrid = state.watchlistView === 'grid';
              const toggleHtml = `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;">
                  <span style="font-size:12px;font-weight:700;color:var(--text-secondary);">${watchlist.length} in Watchlist</span>
                  <div style="display:inline-flex;padding:3px;border-radius:999px;background:rgba(15,23,42,0.12);border:1px solid rgba(255,255,255,0.85);">
                    <button type="button" onclick="BuJoFilmDiary.setWatchlistView('list')"
                      style="border:none;border-radius:999px;padding:5px 11px;font-size:11px;font-weight:700;cursor:pointer;background:${!isGrid ? '#0f172a' : 'transparent'};color:${!isGrid ? '#fff' : '#0f172a'};">
                      ☰ List
                    </button>
                    <button type="button" onclick="BuJoFilmDiary.setWatchlistView('grid')"
                      style="border:none;border-radius:999px;padding:5px 11px;font-size:11px;font-weight:700;cursor:pointer;background:${isGrid ? '#0f172a' : 'transparent'};color:${isGrid ? '#fff' : '#0f172a'};">
                      ⊞ Grid
                    </button>
                  </div>
                </div>
              `;
              const gridHtml = watchlist.length
                ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px;">
                    ${watchlist.map(f => `
                      <div onclick="BuJoFilmDiary.openFilmModal('${escapeHtml(String(f.id))}')"
                        style="position:relative;border-radius:14px;overflow:hidden;cursor:pointer;aspect-ratio:2 / 3;">
                        ${f.posterUrl
                          ? `<img src="${escapeHtml(f.posterUrl)}" alt="${escapeHtml(f.title)}" style="width:100%;height:100%;object-fit:cover;display:block;">`
                          : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:24px;color:rgba(15,23,42,0.55);">🎬</div>`}
                        <div style="position:absolute;inset:auto 0 0 0;padding:18px 8px 7px;background:linear-gradient(to top,rgba(2,6,23,0.78),rgba(2,6,23,0));">
                          <div style="font-size:11px;font-weight:700;line-height:1.2;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                            ${escapeHtml(f.title)}
                          </div>
                        </div>
                      </div>
                    `).join('')}
                  </div>`
                : '';
              const listHtml = watchlistCardsHtml ? `<div class="fd-panel-list">${watchlistCardsHtml}</div>` : '';
              return toggleHtml + ((isGrid ? gridHtml : listHtml)
                || `<div style="padding:28px;text-align:center;font-size:13px;opacity:0.7;">Your Watchlist is empty — tap + Add Movie to queue one up.</div>`);
            })();

            mountEl.innerHTML = `
              <div class="bujo-card-header" data-scroll-fade>
                <div class="bujo-card-title-row">
                  <h2 class="bujo-card-title">Film Diary</h2>
                  ${tmdbActive()
                    ? `<img class="bujo-tmdb-logo" src="blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" alt="TMDB">`
                    : ''}
                </div>
                <div class="bujo-card-subtitle">${state.tab === 'watched' ? 'Watched' : 'Watchlist'}</div>
              </div>
              <div class="fd-tabs" role="tablist" style="margin-bottom:12px;">
                <button type="button" role="tab" aria-selected="${state.tab === 'watchlist'}"
                  onclick="BuJoFilmDiary.setTab('watchlist')"
                  class="fd-tab ${state.tab === 'watchlist' ? 'is-active' : ''}">
                  Watchlist (${watchlist.length})
                </button>
                <button type="button" role="tab" aria-selected="${state.tab === 'watched'}"
                  onclick="BuJoFilmDiary.setTab('watched')"
                  class="fd-tab ${state.tab === 'watched' ? 'is-active' : ''}">
                  Watched (${watchedAll.length})
                </button>
              </div>

              <div id="bujo-film-deck-swipe" style="touch-action:pan-y;">
                <div id="bujo-carousel-viewport" class="bujo-carousel-viewport">
                  <div id="bujo-carousel-track" class="bujo-carousel-track" style="transform:translate3d(${carouselOffsetPct}%,0,0);">
                    <section class="bujo-carousel-panel" data-tab="watchlist">
                      <div class="liquid-glass rounded-3xl p-4 sm:p-6 space-y-3.5">
                        <div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-bottom:14px;flex-wrap:wrap;">
                          <button type="button" onclick="BuJoFilmDiary.openAddModal()" class="fd-btn-glass fd-btn-primary">
                            ${FD_ICONS.plus}
                            <span>Add Movie</span>
                          </button>
                        </div>
                        <div style="display:flex;gap:8px;margin-bottom:14px;">
                          <button type="button" onclick="BuJoFilmDiary.shuffleWatchlist()" class="fd-btn-glass" style="flex:1;justify-content:center;">
                            ${FD_ICONS.shuffle}
                            <span>Shuffle</span>
                          </button>
                          <button type="button" onclick="BuJoFilmDiary.openSmartSuggest()" class="fd-btn-glass" style="flex:1;justify-content:center;">
                            ${FD_ICONS.spark}
                            <span>Suggest Something</span>
                          </button>
                        </div>
                        ${watchlistBodyHtml}
                      </div>
                    </section>

                    <section class="bujo-carousel-panel" data-tab="watched">
                      <div class="liquid-glass rounded-3xl p-4 sm:p-6 space-y-3.5">
                        <div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-bottom:14px;flex-wrap:wrap;">
                          <button type="button" onclick="BuJoFilmDiary.openAddModal()" class="fd-btn-glass fd-btn-primary">
                            ${FD_ICONS.plus}
                            <span>Add Movie</span>
                          </button>
                          <button type="button" onclick="BuJoFilmDiary.toggleExpandAll()" class="fd-btn-glass">
                            ${allExpanded ? FD_ICONS.collapse : FD_ICONS.expand}
                            <span>${allExpanded ? 'Collapse All' : 'Expand All'}</span>
                          </button>
                        </div>
                        <div style="display:flex;gap:8px;margin-bottom:14px;">
                          <input id="bujo-film-search-input" type="text" value="${escapeHtml(state.searchQuery)}"
                            placeholder="Search title, director, or cast..."
                            oninput="BuJoFilmDiary.handleSearchInput(this)"
                            onfocus="BuJoFilmDiary.setSearchFocus(true)"
                            style="flex:1;padding:10px 14px;border-radius:999px;border:1px solid var(--surface-pill-border);background:var(--surface-input);font-size:13px;outline:none;color:var(--text-primary);box-sizing:border-box;" />
                          ${state.searchQuery
                            ? `<button type="button" onclick="BuJoFilmDiary.clearSearchQuery()" style="border:none;border-radius:999px;padding:0 14px;background:rgba(255,255,255,0.85);font-size:12px;font-weight:700;cursor:pointer;">Clear</button>`
                            : ''}
                        </div>
                        ${watchedSectionsHtml || `<div style="padding:28px;text-align:center;font-size:13px;opacity:0.7;">No watched films match your search.</div>`}
                      </div>
                    </section>
                  </div>
                </div>
              </div>

              ${logNowModalHtml}
              ${futureLogModalHtml}
              ${addModalHtml}
              ${suggestModalHtml}
            `;

            syncModalPortal(detailModalHtml);
            bindDeckSwipe();
            bindEntryDragHandles();

            if (typeof cleanupCardHeaderFade === 'function') cleanupCardHeaderFade();
            cleanupCardHeaderFade = bindCardHeaderScrollFade(window);

            if (state.searchInputFocused && state.tab === 'watched') {
              const inp = document.getElementById('bujo-film-search-input');
              if (inp) {
                inp.focus();
                const pos = Math.min(state.searchCursorPos, inp.value.length);
                try { inp.setSelectionRange(pos, pos); } catch {}
              }
            }
          }

          return {
            mount(selector, options = {}) {
              cfg = { ...DEFAULTS, ...options };
              mountEl = typeof selector === 'string' ? document.querySelector(selector) : selector;
              loadData();
              ensureCurrentMonthExpanded();
              state.watchlistView = state.watchlistView === 'grid' ? 'grid' : 'list';
              render();
            },
            setTab(tabName) {
              closeWatchlistMenu();
              state.tab = tabName === 'watched' ? 'watched' : 'watchlist';
              state.searchInputFocused = false;
              if (state.tab === 'watched') ensureCurrentMonthExpanded();
              render();
            },
            setWatchedFilter(f) { state.watchedFilter = f || 'all'; render(); },
            setWatchlistView(mode) { state.watchlistView = mode === 'grid' ? 'grid' : 'list'; render(); },
            setSearchFocus(f) { state.searchInputFocused = Boolean(f); },
            handleSearchInput,
            clearSearchQuery,
            toggleYear,
            toggleMonth,
            toggleExpandAll,
            openAddModal,
            closeAddModal,
            setAddField(k, v, shouldRender = false) {
              state.addDraft[k] = v;
              if (shouldRender) render();
            },
            setAddRating(r) { state.addDraft.rating = r; render(); },
            scheduleTmdbAddSearch,
            selectTmdbSearchHit,
            submitAddMovie,
            openLogNowModal,
            toggleWatchlistMenu,
            closeWatchlistMenu,
            removeWatchlistFilm,
            scheduleWatchlistFilmToFutureLog,
            openScheduleFutureLogModal,
            closeScheduleFutureLogModal,
            setFutureLogDraftDate(v) { if (state.futureLogDraft) state.futureLogDraft.date = v; },
            confirmScheduleFutureLog,
            openFutureLogEntry,
            clearWatchlistSchedule,
            closeLogNowModal,
            setLogNowField(k, v) { if (state.logNowDraft) state.logNowDraft[k] = v; },
            setLogNowRating(r) { if (state.logNowDraft) { state.logNowDraft.rating = r; render(); } },
            toggleLogNowFlag(f) { if (state.logNowDraft) { state.logNowDraft[f] = !state.logNowDraft[f]; render(); } },
            toggleLogNowContextPill,
            confirmLogNow,
            openFilmModal,
            openExternalCandidateInModal,
            pushPersonView,
            pushMoreLikeThisView,
            popModalView,
            closeFilmModal,
            setFilmRating,
            toggleFilmFlag,
            setFilmContext,
            toggleFilmContextPill,
            markWatchedFromCardToday,
            shuffleWatchlist,
            openSmartSuggest,
            closeSuggestModal() { state.suggestModalOpen = false; render(); },
            toggleSuggestFilter,
            pickNextSuggestion,
            dismissCurrentSuggestion,
            addCandidateToWatchlist,
          };
        })();
