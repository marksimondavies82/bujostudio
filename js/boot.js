const app = {
            STORAGE_KEY: 'bujo_studio_v4_state',
            state: null,
            activeDockPopup: null,

            DOCK_CATALOG: {
                daily: { id: 'daily', label: 'Today' },
                focus: { id: 'focus', label: 'Focus Tunnel' },
                capture: { id: 'capture', label: 'New Entry' },
                projects: { id: 'projects', label: 'Projects' },
                voice: { id: 'voice', label: 'Gemini Voice' },
            },

            googleAccessToken: '',
            googleSyncBusy: false,
            googleSyncStatus: '',
            gistSyncBusy: false,
            gistSyncTimer: null,
            gistLastSyncedAt: '',
            gistSyncError: '',
            storagePersisted: false,

            smartAssistCache: {},
            smartAssistLoading: false,
            smartAssistGranularity: 'standard',
            smartProjectLoading: false,
            dailyBriefingData: null,
            dailyBriefingLoading: false,
            createModalMode: 'single',
            brainDumpText: '',
            brainDumpLoading: false,
            brainDumpItems: [],
            oracleData: null,
            oracleLoading: false,

            activeInsightsCardIndex: 0,
            pulseTimeframe: '30d',
            wrappedMonth: '',
            wrappedSlideIndex: 0,
            wrappedAiCache: {},
            wrappedLoading: false,

            eveningSweepState: {
                stepIndex: 0,
                decisions: {},
                reflection: '',
                mood: 'Calm & Focused',
                energy: 4,
                saving: false,
                completedSummary: null,
            },

            momentDraft: {
                valence: 'happy',
                reason: '',
                isPrivate: false,
                listening: false,
                joyJarItem: null,
            },
            momentSpeechRec: null,

            activeHabitCardIndex: 0,
            moodDraft: {
                mood: '🙂 Calm & Focused',
                energy: 4,
                useCustomTime: false,
                customTime: '',
                note: ''
            },

            triageImageScanning: false,
            triageImageStatus: '',
            activeFocusTaskId: null,
            focusTimerSeconds: 1500,
            focusTimerInitial: 1500,
            focusTimerRunning: false,
            focusTimerInterval: null,

            activeRoutineTunnelId: null,
            activeRoutineStepId: null,
            routineTimerSeconds: 300,
            routineTimerInitial: 300,
            routineTimerRunning: false,
            routineTimerExpired: false,
            routineTimerInterval: null,
            routineChimeInterval: null,
            routineTunnelLastOrigin: null,
            newStackFormOpen: false,
            newStepMinutes: {},

            expandedBulletIds: {},
            activeFloatingMenu: null,

            createDraft: {
                type: 'task',
                dest: 'daily',
                futureMonth: 'Next Month',
                futureDate: '',
                projectId: '',
                energy: 'med',
                pinned: false,
                showMore: false,
            },

            liveStatusText: 'Ready for two-way voice conversation',
            liveTranscripts: [],
            liveSessionActive: false,
            liveWs: null,
            liveAudioCtx: null,
            liveMediaStream: null,
            liveProcessor: null,
            livePlaybackCtx: null,
            liveNextPlayTime: 0,
            liveSpeechRec: null,

            filmSearchResults: [],
            filmSearchTimer: null,
            filmSearchLoading: false,
            filmSearchError: '',
            filmAddExpanded: false,

            bookSearchResults: [],
            bookSearchTimer: null,
            bookSearchLoading: false,
            bookSearchError: '',
            bookAddExpanded: false,

            editingJournalId: null,
            activeTodayCardIndex: 0,
            activeProjectCardIndex: 0,
            activeFutureCardIndex: 0,
            activeCollectionCardIndex: 0,
            activeFilmCardIndex: 0,
            activeBookCardIndex: 0,
            carouselSwipes: {},
            todayDeckSwipe: { startX: 0, startY: 0, deltaX: 0, tracking: false, lockedAxis: null },

            generateAppleTouchIcon() {
                try {
                    const link = document.getElementById('ios-touch-icon');
                    if (!link) return;
                    const canvas = document.createElement('canvas');
                    canvas.width = 180;
                    canvas.height = 180;
                    const ctx = canvas.getContext('2d');
                    if (!ctx) return;
                    const grad = ctx.createLinearGradient(0, 0, 180, 180);
                    grad.addColorStop(0, '#0A84FF');
                    grad.addColorStop(1, '#5856D6');
                    ctx.fillStyle = grad;
                    ctx.fillRect(0, 0, 180, 180);
                    ctx.fillStyle = '#FFFFFF';
                    ctx.font = 'bold 76px -apple-system, BlinkMacSystemFont, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('B', 90, 95);
                    link.href = canvas.toDataURL('image/png');
                } catch (e) {}
            },

init() {
                try {
                    this.generateAppleTouchIcon();
                    this.loadState();
                    this.applyAppearancePreferences();
                    this.applyLandingViewPreference();
                    this.ensurePersistentStorage();
                    this.handleUrlShortcuts();
                    this.bindGlobalShortcuts();
                    this.bindDailyBannerScroll();
                    this.render();
                    this.initDynamicIslandCaptureHooks?.();
                    if (this.getSavedGithubToken()) {
                        this.syncWithGithubGist('pull');
                    }
                    document.addEventListener('visibilitychange', () => {
                        if (document.visibilityState === 'visible' && this.getSavedGithubToken()) {
                            this.syncWithGithubGist('pull');
                        }
                    });
                    if (window.matchMedia) {
                        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
                            if ((this.getPreferences().theme || 'light') === 'auto') {
                                this.applyAppearancePreferences();
                            }
                        });
                    }
                } catch (err) {
                    const main = document.getElementById('main-view');
                    if (main) {
                        main.innerHTML = `<div class="liquid-glass rounded-3xl p-6 text-sm text-rose-700">Unable to initialize workspace: ${this.escapeHtml(err.message)}</div>`;
                    }
                }
            },

            bindDailyBannerScroll() {
                if (this._dailyScrollBound) return;
                this._dailyScrollBound = true;
                window.addEventListener('scroll', () => {
                    const banner = document.getElementById('daily-fading-banner');
                    if (!banner) return;
                    const y = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
                    const progress = Math.min(1, y / 110);
                    banner.style.opacity = String(Math.max(0, 1 - progress));
                    banner.style.transform = `translateY(-${Math.round(progress * 18)}px)`;
                    banner.style.pointerEvents = progress > 0.7 ? 'none' : 'auto';
                }, { passive: true });
            },

            openDailyDatePicker() {
                const inp = document.getElementById('daily-date-picker-input');
                if (!inp) return;
                try {
                    if (typeof inp.showPicker === 'function') {
                        inp.showPicker();
                    } else {
                        inp.focus();
                        inp.click();
                    }
                } catch (e) {
                    inp.focus();
                    inp.click();
                }
            },

      getDefaultPreferences() {
                return {
                    theme: 'light',
                    themePreset: 'alabaster',
                    highContrast: false,
                    wallpaper: 'sky',
                    dayStartHour: 7,
                    dayEndHour: 21,
                    defaultFocusMinutes: 25,
                    landingView: 'daily-anchors',
                    location: 'Nuneaton, UK',
                    currency: 'GBP £',
                    eveningHour: 20,
                    weekStartsOn: 'monday',
                    autoCarryOverBanner: true,
                    momentQuickChips: ['Missing the kids', 'Family moment', 'Good focus session', 'Little win', 'Tired / low sleep', 'Grateful today']
                };
            },

            getPreferences() {
                const defaults = this.getDefaultPreferences();
                const saved = (this.state && this.state.preferences && typeof this.state.preferences === 'object')
                    ? this.state.preferences
                    : {};
                return {
                    ...defaults,
                    ...saved,
                    momentQuickChips: Array.isArray(saved.momentQuickChips) && saved.momentQuickChips.length
                        ? saved.momentQuickChips
                        : defaults.momentQuickChips
                };
            },

     applyAppearancePreferences() {
                const prefs = this.getPreferences();
                const html = document.documentElement;
                const body = document.body;
                if (!html || !body) return;

                const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
                const useDark = prefs.theme === 'dark' || (prefs.theme === 'auto' && prefersDark);
                html.classList.toggle('dark-theme', useDark);

                const rawPreset = prefs.themePreset || prefs.wallpaper || 'alabaster';
                const validIds = (window.BuJoTheme?.THEME_PRESETS || []).map(p => p.id);
                const resolvedPreset = validIds.includes(rawPreset) ? rawPreset : 'alabaster';
                html.dataset.themePreset = resolvedPreset;

                if (window.BuJoTheme?.applyThemeSettings) {
                    window.BuJoTheme.applyThemeSettings({ preset: resolvedPreset, dark: useDark });
                }

                body.classList.toggle('high-contrast', !!prefs.highContrast);
                body.classList.remove('wallpaper-sand', 'wallpaper-lavender', 'wallpaper-slate');
                if (prefs.wallpaper === 'sand') body.classList.add('wallpaper-sand');
                else if (prefs.wallpaper === 'lavender') body.classList.add('wallpaper-lavender');
                else if (prefs.wallpaper === 'slate') body.classList.add('wallpaper-slate');

                const metaTheme = document.querySelector('meta[name="theme-color"]');
                if (metaTheme) metaTheme.setAttribute('content', useDark ? '#0B1120' : '#E6E9EF');
            },

            applyLandingViewPreference() {
                const prefs = this.getPreferences();
                const defaultSecs = Math.max(5, Number(prefs.defaultFocusMinutes) || 25) * 60;
                this.focusTimerInitial = defaultSecs;
                this.focusTimerSeconds = defaultSecs;

                if (prefs.landingView === 'daily-rapid') {
                    this.state.currentView = 'daily';
                    this.activeTodayCardIndex = 1;
                } else if (prefs.landingView === 'triage') {
                    this.state.currentView = 'triage';
                } else if (prefs.landingView === 'insights') {
                    this.state.currentView = 'insights';
                }
            },

            openPreferencesModal() {
                const prefs = this.getPreferences();
                const chipsText = (prefs.momentQuickChips || []).join(', ');
                this.openModal(`
                    <div class="space-y-4">
                        <div class="flex items-center justify-between gap-2">
                            <div>
                                <h2 class="text-lg font-bold text-slate-900">🎨 Appearance &amp; Preferences</h2>
                                <p class="text-xs text-slate-600">Personalize themes, waking hours, focus timer, location &amp; quick chips</p>
                            </div>
                            <button type="button" onclick="app.closeModal()" class="w-8 h-8 rounded-full liquid-pill text-slate-600 flex items-center justify-center">✕</button>
                        </div>
                        <form onsubmit="app.savePreferencesForm(event)" class="space-y-3.5 text-xs">
                            <div class="liquid-panel rounded-2xl p-3.5 space-y-2.5">
                                <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">🌓 Appearance &amp; Readability</span>
                                <div class="grid grid-cols-3 gap-1.5">
                                    ${[
                                        { id: 'light', label: '☀️ Light Frost' },
                                        { id: 'dark', label: '🌙 Dark Glass' },
                                        { id: 'auto', label: '⚙️ Auto System' }
                                    ].map(t => `
                                        <button type="button" onclick="app.updatePreferenceInstant('theme', '${t.id}')"
                                            class="py-2 px-2 rounded-xl font-semibold transition ${prefs.theme === t.id ? 'bg-slate-900 text-white' : 'liquid-pill text-slate-800'}">
                                            ${t.label}
                                        </button>`).join('')}
                                </div>
                   <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-0.5">
                                    ${(window.BuJoTheme?.THEME_PRESETS || [
                                        { id: 'alabaster', label: 'Alabaster', swatch: '#F6F5F2', accent: '#E11D48' },
                                        { id: 'sky-frost', label: 'Sky Frost', swatch: '#F0F5FA', accent: '#0284C7' },
                                        { id: 'sand-linen', label: 'Sand Linen', swatch: '#F5EFE6', accent: '#D97706' },
                                        { id: 'sage', label: 'Sage', swatch: '#EEF3EE', accent: '#059669' },
                                        { id: 'high-contrast', label: 'High Contrast', swatch: '#FFFFFF', accent: '#09090B' },
                                        { id: 'aurora', label: 'Aurora Drift', swatch: '#090E1A', accent: '#4BA5FF' }
                                    ]).map(p => {
                                        const active = (prefs.themePreset || prefs.wallpaper || 'alabaster') === p.id;
                                        return `
                                            <button type="button" onclick="app.updatePreferenceInstant('themePreset', '${p.id}')"
                                                class="py-1.5 px-2.5 rounded-xl font-semibold transition flex items-center gap-2 ${active ? 'liquid-accent text-white' : 'liquid-pill text-slate-700'}">
                                                <span class="w-3 h-3 rounded-full shrink-0 border border-white/50" style="background: linear-gradient(135deg, ${p.swatch}, ${p.accent});"></span>
                                                <span class="truncate">${p.label}</span>
                                            </button>`;
                                    }).join('')}
                                </div>
                                <label class="flex items-center justify-between pt-1 cursor-pointer">
                                    <span class="font-semibold text-slate-800">High Legibility / Contrast Boost</span>
                                    <input id="pref-high-contrast" type="checkbox" ${prefs.highContrast ? 'checked' : ''}
                                        onchange="app.updatePreferenceInstant('highContrast', this.checked)"
                                        class="rounded text-sky-600 w-4 h-4">
                                </label>
                            </div>
                            <div class="liquid-panel rounded-2xl p-3.5 space-y-2.5">
                                <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">⏰ Daily Schedule &amp; Focus Defaults</span>
                                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                    <div>
                                        <label class="block text-[10px] font-semibold text-slate-500 mb-1">Day Start</label>
                                        <select id="pref-day-start" class="w-full px-2.5 py-2 liquid-input rounded-xl font-semibold">
                                            ${Array.from({ length: 12 }, (_, i) => i + 4).map(h =>
                                                `<option value="${h}" ${Number(prefs.dayStartHour) === h ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('')}
                                        </select>
                                    </div>
                                    <div>
                                        <label class="block text-[10px] font-semibold text-slate-500 mb-1">Day End</label>
                                        <select id="pref-day-end" class="w-full px-2.5 py-2 liquid-input rounded-xl font-semibold">
                                            ${Array.from({ length: 8 }, (_, i) => i + 17).map(h =>
                                                `<option value="${h}" ${Number(prefs.dayEndHour) === h ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('')}
                                        </select>
                                    </div>
                                    <div>
                                        <label class="block text-[10px] font-semibold text-slate-500 mb-1">Focus Sprint</label>
                                        <select id="pref-focus-mins" class="w-full px-2.5 py-2 liquid-input rounded-xl font-semibold">
                                            ${[10, 15, 25, 45].map(m =>
                                                `<option value="${m}" ${Number(prefs.defaultFocusMinutes) === m ? 'selected' : ''}>${m} mins</option>`).join('')}
                                        </select>
                                    </div>
                                    <div>
                                        <label class="block text-[10px] font-semibold text-slate-500 mb-1">Evening Sweep</label>
                                        <select id="pref-evening-hour" class="w-full px-2.5 py-2 liquid-input rounded-xl font-semibold">
                                            ${[18, 19, 20, 21, 22].map(h =>
                                                `<option value="${h}" ${Number(prefs.eveningHour) === h ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('')}
                                        </select>
                                    </div>
                                </div>
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                                    <div>
                                        <label class="block text-[10px] font-semibold text-slate-500 mb-1">Landing Spread on Open</label>
                                        <select id="pref-landing-view" class="w-full px-3 py-2 liquid-input rounded-xl font-semibold">
                                            <option value="daily-anchors" ${prefs.landingView === 'daily-anchors' ? 'selected' : ''}>☀️ Today — Top 3 Anchors</option>
                                            <option value="daily-rapid" ${prefs.landingView === 'daily-rapid' ? 'selected' : ''}>📝 Today — Rapid Log</option>
                                            <option value="triage" ${prefs.landingView === 'triage' ? 'selected' : ''}>📥 Inbox Triage</option>
                                            <option value="insights" ${prefs.landingView === 'insights' ? 'selected' : ''}>📊 Review &amp; Insights</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label class="block text-[10px] font-semibold text-slate-500 mb-1">Week Starts On</label>
                                        <select id="pref-week-start" class="w-full px-3 py-2 liquid-input rounded-xl font-semibold">
                                            <option value="monday" ${prefs.weekStartsOn === 'monday' ? 'selected' : ''}>Monday</option>
                                            <option value="sunday" ${prefs.weekStartsOn === 'sunday' ? 'selected' : ''}>Sunday</option>
                                        </select>
                                    </div>
                                </div>
                                <label class="flex items-center justify-between pt-1 cursor-pointer">
                                    <span class="font-semibold text-slate-800">Show Morning Carry-Over Banner for Yesterday’s Tasks</span>
                                    <input id="pref-carry-over" type="checkbox" ${prefs.autoCarryOverBanner ? 'checked' : ''} class="rounded text-sky-600 w-4 h-4">
                                </label>
                            </div>
                            <div class="liquid-panel rounded-2xl p-3.5 space-y-2.5">
                                <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">📍 Personal Context &amp; Quick Moment Chips</span>
                                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                    <div class="sm:col-span-2">
                                        <label class="block text-[10px] font-semibold text-slate-500 mb-1">Home Location (for Briefing &amp; Maps)</label>
                                        <input id="pref-location" type="text" value="${this.escapeHtml(prefs.location)}" placeholder="e.g. Nuneaton, UK"
                                            class="w-full px-3 py-2 liquid-input rounded-xl font-medium">
                                    </div>
                                    <div>
                                        <label class="block text-[10px] font-semibold text-slate-500 mb-1">Currency</label>
                                        <input id="pref-currency" type="text" value="${this.escapeHtml(prefs.currency)}" placeholder="GBP £"
                                            class="w-full px-3 py-2 liquid-input rounded-xl font-medium">
                                    </div>
                                </div>
                                <div>
                                    <label class="block text-[10px] font-semibold text-slate-500 mb-1">😊 / 😢 Quick-Tap Reason Chips (comma-separated)</label>
                                    <input id="pref-moment-chips" type="text" value="${this.escapeHtml(chipsText)}"
                                        placeholder="Missing the kids, Family moment, Good focus session, Little win"
                                        class="w-full px-3 py-2 liquid-input rounded-xl font-medium">
                                </div>
                            </div>
                            <div class="flex items-center justify-between gap-2 pt-1">
                                <button type="button" onclick="app.resetPreferencesDefaults()" class="px-3.5 py-2 rounded-2xl liquid-pill font-semibold text-slate-700">Reset Defaults</button>
                                <button type="submit" class="px-5 py-2.5 rounded-2xl liquid-accent text-white font-semibold">✓ Save Preferences</button>
                            </div>
                        </form>
                    </div>
                `);
            },

updatePreferenceInstant(key, value) {
                if (!this.state.preferences) this.state.preferences = this.getDefaultPreferences();
                this.state.preferences[key] = value;
                if (key === 'themePreset') {
                    this.state.preferences.wallpaper = value;
                }
                this.applyAppearancePreferences();
                this.saveState();
                this.openPreferencesModal();
            },

            savePreferencesForm(e) {
                e.preventDefault();
                const current = this.getPreferences();
                const startH = Number(document.getElementById('pref-day-start')?.value) || 7;
                const endH = Math.max(startH + 2, Number(document.getElementById('pref-day-end')?.value) || 21);
                const focusMins = Number(document.getElementById('pref-focus-mins')?.value) || 25;
                const eveningHour = Number(document.getElementById('pref-evening-hour')?.value) || 20;
                const landingView = document.getElementById('pref-landing-view')?.value || 'daily-anchors';
                const weekStartsOn = document.getElementById('pref-week-start')?.value || 'monday';
                const autoCarryOverBanner = !!document.getElementById('pref-carry-over')?.checked;
                const location = document.getElementById('pref-location')?.value.trim() || 'Nuneaton, UK';
                const currency = document.getElementById('pref-currency')?.value.trim() || 'GBP £';
                const chipsRaw = document.getElementById('pref-moment-chips')?.value || '';
                const momentQuickChips = chipsRaw.split(',').map(s => s.trim()).filter(Boolean).slice(0, 8);

                this.state.preferences = {
                    ...current,
                    dayStartHour: startH,
                    dayEndHour: endH,
                    defaultFocusMinutes: focusMins,
                    eveningHour,
                    landingView,
                    weekStartsOn,
                    autoCarryOverBanner,
                    location,
                    currency,
                    momentQuickChips: momentQuickChips.length ? momentQuickChips : this.getDefaultPreferences().momentQuickChips
                };

                this.focusTimerInitial = focusMins * 60;
                this.focusTimerSeconds = focusMins * 60;
                this.applyAppearancePreferences();
                this.saveState();
                this.closeModal();
                this.render();
                this.showToast('Preferences saved');
            },

            resetPreferencesDefaults() {
                this.state.preferences = this.getDefaultPreferences();
                this.applyAppearancePreferences();
                this.saveState();
                this.openPreferencesModal();
                this.showToast('Preferences reset to defaults');
            },

            carryOverYesterdayTasks() {
                const yesterday = this.getOffsetISO(-1);
                const today = this.getTodayISO();
                const stale = (this.state.bullets || []).filter(b => b.date === yesterday && b.status === 'open' && b.type === 'task');
                if (!stale.length) return;
                stale.forEach(t => {
                    t.status = 'migrated';
                    this.state.bullets.unshift({
                        ...t,
                        id: this.uid(),
                        date: today,
                        status: 'open',
                        blockTime: '',
                        endTime: ''
                    });
                });
                this.saveState();
                this.render();
                this.showToast(`Migrated ${stale.length} task(s) from yesterday to Today`);
            },

            async ensurePersistentStorage() {
                try {
                    if (navigator.storage && typeof navigator.storage.persist === 'function') {
                        const already = await navigator.storage.persisted();
                        this.storagePersisted = already ? true : await navigator.storage.persist();
                    }
                } catch (e) {}
            },

            getSavedGithubToken() { try { return localStorage.getItem('bujo_github_gist_token') || ''; } catch (e) { return ''; } },
            getSavedGithubGistId() { try { return localStorage.getItem('bujo_github_gist_id') || ''; } catch (e) { return ''; } },
            getSavedGoogleClientId() { try { return localStorage.getItem('bujo_google_client_id') || ''; } catch (e) { return ''; } },
            getSavedTmdbKey() { try { return localStorage.getItem('bujo_tmdb_api_key') || ''; } catch (e) { return ''; } },
            getSavedGeminiKey() { try { return localStorage.getItem('bujo_gemini_api_key') || ''; } catch (e) { return ''; } },
            getLastBackupDate() { try { return localStorage.getItem('bujo_last_backup_date') || ''; } catch (e) { return ''; } },

            getTmdbLogoSvg() {
                return `<svg class="h-3.5 sm:h-4 w-auto shrink-0" viewBox="0 0 273.42 35.52" aria-label="The Movie Database (TMDb)" role="img">
                    <defs>
                        <linearGradient id="tmdbBlueShortGrad" x1="0" y1="17.76" x2="273.42" y2="17.76" gradientUnits="userSpaceOnUse">
                            <stop offset="0" stop-color="#90cea1"/>
                            <stop offset="0.56" stop-color="#3cbec9"/>
                            <stop offset="1" stop-color="#00b3e5"/>
                        </linearGradient>
                    </defs>
                    <path fill="url(#tmdbBlueShortGrad)" d="M191.85,35.37h63.9A17.67,17.67,0,0,0,273.42,17.7h0A17.67,17.67,0,0,0,255.75,0h-63.9A17.67,17.67,0,0,0,174.18,17.7h0A17.67,17.67,0,0,0,191.85,35.37ZM10.1,35.42h7.8V6.92H28V0H0v6.9H10.1Zm28.1,0H46V8.25h.1L55.05,35.4h6L70,8.25h.1V35.4h7.8V0H66.15l-8.2,23h-.1L49.65,0H38.2ZM89.37.12V35.4h12.7c12.3,0,21.2-6.22,21.2-17.9,0-10.3-8.4-17.37-20.5-17.37Zm7.9,6.78h4.6c7.6,0,13.2,3.7,13.2,10.9,0,6.6-5.6,10.7-13.2,10.7H97.27Zm34.09,28.5h15.1c6,0,12.2-2.5,12.2-9.2,0-5.2-3.6-8.4-8.4-9.3v-.1c3.5-1.2,5.6-3.7,5.6-7.6,0-6.8-5.8-9.1-11.6-9.1H131.36Zm7.9-21.3V6.5h4.3c2.5,0,4.8.7,4.8,3.6,0,3.1-2.5,4-5.2,4Zm0,15V20.4h5.3c3.2,0,6.1.9,6.1,4.6s-3.6,4.1-6.5,4.1Z"/>
                </svg>`;
            },

            getBackupAgeDays() {
                const last = this.getLastBackupDate();
                if (!last) return null;
                const [y, m, d] = last.split('-').map(Number);
                if (!y || !m || !d) return null;
                const ms = new Date(y, m - 1, d).getTime();
                return Math.max(0, Math.floor((Date.now() - ms) / 86400000));
            },

            mergeStateSafely(localSt, remoteSt) {
                if (!remoteSt || typeof remoteSt !== 'object') return localSt;
                if (!localSt || typeof localSt !== 'object') return remoteSt;
                const localTime = Number(localSt.updatedAt) || 0;
                const remoteTime = Number(remoteSt.updatedAt) || 0;
                const newer = remoteTime >= localTime ? remoteSt : localSt;
                const older = remoteTime >= localTime ? localSt : remoteSt;

                const mergeById = (newerArr = [], olderArr = []) => {
                    const map = new Map();
                    (olderArr || []).forEach(item => { if (item && item.id) map.set(item.id, item); });
                    (newerArr || []).forEach(item => { if (item && item.id) map.set(item.id, item); });
                    return Array.from(map.values());
                };

                const habitMap = new Map();
                (older.habits || []).forEach(h => { if (h && h.id) habitMap.set(h.id, { ...h, checks: { ...(h.checks || {}) } }); });
                (newer.habits || []).forEach(h => {
                    if (!h || !h.id) return;
                    const prev = habitMap.get(h.id);
                    habitMap.set(h.id, { ...(prev || {}), ...h, checks: { ...(prev?.checks || {}), ...(h.checks || {}) } });
                });

                const mergedMoods = {};
                const allMoodDates = new Set([...Object.keys(older.moods || {}), ...Object.keys(newer.moods || {})]);
                allMoodDates.forEach(dt => {
                    const oldList = Array.isArray(older.moods?.[dt]) ? older.moods[dt] : [];
                    const newList = Array.isArray(newer.moods?.[dt]) ? newer.moods[dt] : [];
                    const combined = mergeById(newList, oldList);
                    combined.sort((a, b) => (a.time || '00:00').localeCompare(b.time || '00:00'));
                    if (combined.length) mergedMoods[dt] = combined;
                });

                return {
                    ...older,
                    ...newer,
                    currentView: localSt.currentView || newer.currentView || 'daily',
                    selectedDate: localSt.selectedDate || newer.selectedDate || this.getTodayISO(),
                    journalUnlocked: !!localSt.journalUnlocked,
                    bullets: mergeById(newer.bullets, older.bullets),
                    projects: mergeById(newer.projects, older.projects),
                    routines: mergeById(newer.routines, older.routines),
                    futureLogs: mergeById(newer.futureLogs, older.futureLogs),
                    habits: Array.from(habitMap.values()),
                    moods: mergedMoods,
                    moments: mergeById(newer.moments, older.moments),
                    joyJar: mergeById(newer.joyJar, older.joyJar),
                    journalEntries: mergeById(newer.journalEntries, older.journalEntries),
                    films: mergeById(newer.films, older.films),
                    books: mergeById(newer.books, older.books),
                    collections: mergeById(newer.collections, older.collections),
                    inboxItems: mergeById(newer.inboxItems, older.inboxItems),
                    updatedAt: Math.max(localTime, remoteTime)
                };
            },

            scheduleGithubGistPush() {
                if (!this.getSavedGithubToken()) return;
                clearTimeout(this.gistSyncTimer);
                this.gistSyncTimer = setTimeout(() => { this.syncWithGithubGist('push'); }, 2200);
            },

            async syncWithGithubGist(mode = 'pull', manualToast = false) {
                const token = this.getSavedGithubToken().trim();
                if (!token || this.gistSyncBusy) return;
                this.gistSyncBusy = true;
                this.gistSyncError = '';
                this.updateCloudPill();

                const headers = {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/vnd.github+json',
                    'Content-Type': 'application/json'
                };
                const FILE_NAME = 'bujo-studio-notebook.json';

                try {
                    let gistId = this.getSavedGithubGistId().trim();
                    if (!gistId) {
                        const listRes = await fetch('https://api.github.com/gists?per_page=30', { headers });
                        if (!listRes.ok) throw new Error(`GitHub auth failed (${listRes.status})`);
                        const gists = await listRes.json();
                        const found = (gists || []).find(g => g.files && g.files[FILE_NAME]);
                        if (found) {
                            gistId = found.id;
                            localStorage.setItem('bujo_github_gist_id', gistId);
                        }
                    }

                    if (gistId) {
                        const getRes = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, { headers });
                        if (getRes.ok) {
                            const gistData = await getRes.json();
                            const rawContent = gistData?.files?.[FILE_NAME]?.content;
                            if (rawContent) {
                                const remoteState = JSON.parse(rawContent);
                                this.state = this.mergeStateSafely(this.state, remoteState);
                                localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.state));
                                this.render();
                            }
                        } else if (getRes.status === 404) {
                            gistId = '';
                            localStorage.removeItem('bujo_github_gist_id');
                        } else {
                            throw new Error(`Sync read failed (${getRes.status})`);
                        }
                    }

                    const payloadBody = {
                        description: 'BuJo Studio — Private Encrypted-in-Transit Notebook Sync',
                        public: false,
                        files: { [FILE_NAME]: { content: JSON.stringify(this.state, null, 2) } }
                    };

                    if (gistId) {
                        const patchRes = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
                            method: 'PATCH', headers, body: JSON.stringify(payloadBody)
                        });
                        if (!patchRes.ok) throw new Error(`Sync save failed (${patchRes.status})`);
                    } else {
                        const createRes = await fetch('https://api.github.com/gists', {
                            method: 'POST', headers, body: JSON.stringify(payloadBody)
                        });
                        if (!createRes.ok) throw new Error(`Could not create private Gist (${createRes.status})`);
                        const created = await createRes.json();
                        if (created?.id) localStorage.setItem('bujo_github_gist_id', created.id);
                    }

                    this.gistLastSyncedAt = this.getNowTimeHHMM();
                    if (manualToast) this.showToast('Synced & merged with Private GitHub Gist');
                } catch (err) {
                    this.gistSyncError = err.message || 'GitHub Gist sync error';
                    if (manualToast) this.showToast(`Sync issue: ${this.gistSyncError}`);
                } finally {
                    this.gistSyncBusy = false;
                    this.updateCloudPill();
                    if (!document.getElementById('modal-backdrop')?.classList.contains('hidden') && document.getElementById('gist-sync-modal-root')) {
                        this.openCloudSyncModal();
                    }
                }
            },

            openCloudSyncModal() {
                const token = this.getSavedGithubToken();
                const gistId = this.getSavedGithubGistId();
                const backupDays = this.getBackupAgeDays();
                const lastBackup = this.getLastBackupDate();
                this.openModal(`
                    <div id="gist-sync-modal-root" class="space-y-4">
                        <div class="flex items-center justify-between gap-2">
                            <div>
                                <h2 class="text-lg font-bold text-slate-900">☁️ Cross-Device Sync &amp; Data Protection</h2>
                                <p class="text-xs text-slate-600">Private GitHub Gist auto-sync + browser storage hardening</p>
                            </div>
                            <button type="button" onclick="app.closeModal()" class="w-8 h-8 rounded-full liquid-pill text-slate-600 flex items-center justify-center">✕</button>
                        </div>
                        <div class="liquid-panel rounded-2xl p-3.5 space-y-2 text-xs">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <span class="font-bold text-slate-900">🛡️ Device Storage Guardrails</span>
                                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${this.storagePersisted ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800'}">
                                    ${this.storagePersisted ? '✓ Persistent Storage Locked' : 'Local Storage Active'}
                                </span>
                            </div>
                            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                                <span class="text-slate-600">
                                    ${lastBackup
                                        ? `Last JSON file backup: <strong>${this.escapeHtml(lastBackup)}</strong> (${backupDays === 0 ? 'today' : `${backupDays}d ago`})`
                                        : 'No local JSON file downloaded yet on this device'}
                                </span>
                                <button type="button" onclick="app.exportJSON()" class="px-3 py-1.5 rounded-xl liquid-pill font-semibold text-slate-900">⬇️ Download .json Backup</button>
                            </div>
                        </div>
                        <form onsubmit="app.saveGithubSyncSettings(event)" class="liquid-panel rounded-2xl p-4 space-y-3">
                            <div class="flex items-center justify-between gap-2">
                                <span class="text-xs font-bold text-slate-900">🐙 Private GitHub Gist Auto-Sync</span>
                                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                    this.gistSyncError ? 'bg-rose-100 text-rose-700' : (token ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600')
                                }">
                                    ${this.gistSyncBusy ? '↻ Syncing...' : (this.gistSyncError ? 'Sync Error' : (token ? (this.gistLastSyncedAt ? `✓ Synced ${this.gistLastSyncedAt}` : '● Connected') : 'Not Configured'))}
                                </span>
                            </div>
                            <p class="text-[11px] text-slate-600 leading-relaxed">
                                Create a GitHub Personal Access Token (classic) with only the <strong><code>gist</code></strong> scope to automatically sync and merge across devices.
                            </p>
                            <div class="space-y-2">
                                <input id="settings-github-token" type="password" value="${this.escapeHtml(token)}" placeholder="ghp_... or github_pat_..." class="w-full px-3.5 py-2 text-xs liquid-input rounded-xl">
                                <input id="settings-github-gist-id" type="text" value="${this.escapeHtml(gistId)}" placeholder="Gist ID (leave blank to auto-detect or create automatically)" class="w-full px-3.5 py-2 text-xs font-mono liquid-input rounded-xl">
                            </div>
                            ${this.gistSyncError ? `<p class="text-[11px] font-medium text-rose-700 bg-rose-50 px-3 py-2 rounded-xl">${this.escapeHtml(this.gistSyncError)}</p>` : ''}
                            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                                <div class="flex items-center gap-1.5">
                                    ${token ? `
                                        <button type="button" onclick="app.syncWithGithubGist('pull', true)" ${this.gistSyncBusy ? 'disabled' : ''} class="px-3.5 py-2 rounded-2xl liquid-pill text-xs font-semibold text-sky-700 disabled:opacity-50">↻ Sync &amp; Merge Now</button>
                                        <button type="button" onclick="app.disconnectGithubSync()" class="px-3 py-2 rounded-2xl liquid-pill text-xs font-semibold text-rose-600">Disconnect</button>
                                    ` : ''}
                                </div>
                                <button type="submit" class="px-5 py-2 rounded-2xl liquid-accent text-white text-xs font-semibold ml-auto">Save &amp; Sync</button>
                            </div>
                        </form>
                    </div>
                `);
            },

            saveGithubSyncSettings(e) {
                e.preventDefault();
                const tok = document.getElementById('settings-github-token')?.value.trim() || '';
                const gid = document.getElementById('settings-github-gist-id')?.value.trim() || '';
                try {
                    localStorage.setItem('bujo_github_gist_token', tok);
                    if (gid) localStorage.setItem('bujo_github_gist_id', gid);
                    else localStorage.removeItem('bujo_github_gist_id');
                } catch (err) {}
                if (tok) this.syncWithGithubGist('pull', true);
                else {
                    this.updateCloudPill();
                    this.openCloudSyncModal();
                }
            },

            disconnectGithubSync() {
                try {
                    localStorage.removeItem('bujo_github_gist_token');
                    localStorage.removeItem('bujo_github_gist_id');
                } catch (err) {}
                this.gistLastSyncedAt = '';
                this.gistSyncError = '';
                this.updateCloudPill();
                this.openCloudSyncModal();
                this.showToast('GitHub Gist sync disconnected');
            },

            openApiSettingsModal() {
                const gemKey = this.getSavedGeminiKey();
                const tmdbKey = this.getSavedTmdbKey();
                const googleClientId = this.getSavedGoogleClientId();
                this.openModal(`
                    <div class="space-y-4">
                        <div class="flex items-center justify-between gap-2">
                            <div>
                                <h2 class="text-lg font-bold text-slate-900">🔑 API Keys &amp; Integrations</h2>
                                <p class="text-xs text-slate-600">Stored locally in your browser only — never sent to third-party servers</p>
                            </div>
                            <button type="button" onclick="app.closeModal()" class="w-8 h-8 rounded-full liquid-pill text-slate-600 flex items-center justify-center">✕</button>
                        </div>
                        <form onsubmit="app.saveApiSettingsForm(event)" class="space-y-3.5 text-xs">
                            <div class="liquid-panel rounded-2xl p-3.5 space-y-2">
                                <label class="block font-bold text-slate-900">✨ Google Gemini API Key</label>
                                <p class="text-[11px] text-slate-600">Enables AI Smart Assist, Pattern Oracle, Daily Briefing, Photo OCR &amp; Gemini Live Voice.</p>
                                <input id="api-gemini-key" type="password" value="${this.escapeHtml(gemKey)}" placeholder="AIzaSy..." class="w-full px-3.5 py-2 liquid-input rounded-xl font-mono">
                            </div>
                            <div class="liquid-panel rounded-2xl p-3.5 space-y-2">
                                <div class="flex items-center justify-between gap-2">
                                    <label class="block font-bold text-slate-900">🎬 TMDb API Key / Read Access Token</label>
                                    ${tmdbKey ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">✓ Active</span>` : ''}
                                </div>
                                <p class="text-[11px] text-slate-600">Connects Film Diary search to The Movie Database for posters, directors, release years, and synopses.</p>
                                <input id="api-tmdb-key" type="password" value="${this.escapeHtml(tmdbKey)}" placeholder="TMDb v3 API Key or v4 Bearer Token..." class="w-full px-3.5 py-2 liquid-input rounded-xl font-mono">
                            </div>
                            <div class="liquid-panel rounded-2xl p-3.5 space-y-2">
                                <label class="block font-bold text-slate-900">📅 Google OAuth Client ID (Optional)</label>
                                <p class="text-[11px] text-slate-600">For one-tap Google Calendar &amp; Gmail read-only import.</p>
                                <input id="api-google-client-id" type="text" value="${this.escapeHtml(googleClientId)}" placeholder="123456789-abc.apps.googleusercontent.com" class="w-full px-3.5 py-2 liquid-input rounded-xl font-mono">
                            </div>
                            <div class="flex justify-end gap-2 pt-1">
                                <button type="button" onclick="app.closeModal()" class="px-4 py-2 rounded-2xl liquid-pill font-semibold text-slate-700">Cancel</button>
                                <button type="submit" class="px-5 py-2.5 rounded-2xl liquid-accent text-white font-semibold">✓ Save Keys</button>
                            </div>
                        </form>
                    </div>
                `);
            },

            saveApiSettingsForm(e) {
                e.preventDefault();
                const gem = document.getElementById('api-gemini-key')?.value.trim() || '';
                const tmdb = document.getElementById('api-tmdb-key')?.value.trim() || '';
                const gClient = document.getElementById('api-google-client-id')?.value.trim() || '';
                try {
                    if (gem) localStorage.setItem('bujo_gemini_api_key', gem);
                    else localStorage.removeItem('bujo_gemini_api_key');
                    if (tmdb) localStorage.setItem('bujo_tmdb_api_key', tmdb);
                    else localStorage.removeItem('bujo_tmdb_api_key');
                    if (gClient) localStorage.setItem('bujo_google_client_id', gClient);
                    else localStorage.removeItem('bujo_google_client_id');
                } catch (err) {}
                this.closeModal();
                this.render();
                this.showToast('API settings saved');
            },

            openGoogleSyncModal() {
                const today = this.state.selectedDate || this.getTodayISO();
                const dayEvents = this.getCombinedBulletsForDate(today).filter(b => b.status === 'open');
                this.openModal(`
                    <div class="space-y-4">
                        <div class="flex items-center justify-between gap-2">
                            <div>
                                <h2 class="text-lg font-bold text-slate-900">📅 Google Calendar &amp; Gmail Sync</h2>
                                <p class="text-xs text-slate-600">Export/import .ics calendar files or send tasks straight to Google Calendar</p>
                            </div>
                            <button type="button" onclick="app.closeModal()" class="w-8 h-8 rounded-full liquid-pill text-slate-600 flex items-center justify-center">✕</button>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                            <button type="button" onclick="app.exportICSFile()" class="liquid-panel rounded-2xl p-3.5 text-left hover:bg-white/80 space-y-1">
                                <span class="font-bold text-slate-900 block">📤 Export Day to .ics</span>
                                <span class="text-slate-600">Download standard .ics file for Apple or Google Calendar</span>
                            </button>
                            <button type="button" onclick="document.getElementById('import-ics-input').click()" class="liquid-panel rounded-2xl p-3.5 text-left hover:bg-white/80 space-y-1">
                                <span class="font-bold text-slate-900 block">📥 Import .ics Calendar</span>
                                <span class="text-slate-600">Import events into your Daily Log</span>
                            </button>
                        </div>
                        <div class="space-y-2">
                            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1">Quick Add to Google Calendar (${today})</span>
                            <div class="space-y-1.5 max-h-48 overflow-y-auto pr-1 text-xs">
                                ${dayEvents.length ? dayEvents.map(ev => `
                                    <div class="liquid-panel rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                                        <span class="font-medium text-slate-800 truncate">${this.escapeHtml(ev.text)}</span>
                                        <a href="${this.escapeHtml(this.buildGoogleCalendarLink(ev))}" target="_blank" rel="noopener"
                                            class="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-800 font-semibold shrink-0 hover:bg-sky-200">+ GCal ↗</a>
                                    </div>`).join('') : `<p class="text-xs text-slate-500 px-1">No open entries on ${today}.</p>`}
                            </div>
                        </div>
                    </div>
                `);
            },

            exportICSFile() {
                const today = this.state.selectedDate || this.getTodayISO();
                const items = this.getCombinedBulletsForDate(today).filter(b => b.status === 'open');
                const dtClean = today.replace(/-/g, '');
                const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BuJo Studio//EN'];
                items.forEach(it => {
                    const start = it.blockTime ? it.blockTime.replace(':', '') + '00' : '090000';
                    lines.push('BEGIN:VEVENT', `UID:${it.id}@bujostudio`, `DTSTART:${dtClean}T${start}`, `SUMMARY:${it.text.replace(/[,;]/g, ' ')}`, 'END:VEVENT');
                });
                lines.push('END:VCALENDAR');
                const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `bujo-${today}.ics`;
                a.click();
                URL.revokeObjectURL(url);
                this.showToast('Exported .ics calendar file');
            },

            importICSFile(event) {
                const file = event.target?.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (e) => {
                    const txt = String(e.target.result || '');
                    const summaries = [...txt.matchAll(/SUMMARY:(.+)/g)].map(m => m[1].trim());
                    summaries.forEach(s => this.addBulletItem(s, 'event', this.state.selectedDate));
                    this.closeModal();
                    this.showToast(`Imported ${summaries.length} calendar event(s)`);
                };
                reader.readAsText(file);
                event.target.value = '';
            },

            async extractActionFromEmailContent(title, dateHint = '', rawBody = '') {
                const cleanTitle = (title || rawBody || '').trim();
                if (!cleanTitle) return null;
                const isEvent = /\b(appointment|meeting|sync|call|dinner|lunch|flight|train|clinic|dentist|doctor|at \d{1,2}[:.]\d{2})\b/i.test(cleanTitle);
                const timeMatch = cleanTitle.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/);
                const isoMatch = cleanTitle.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
                const placeMatch = cleanTitle.match(/\b(?:at|to|near)\s+([A-Z][a-zA-Z0-9'&\s-]{2,28})/);
                return {
                    type: isEvent ? 'event' : 'task',
                    title: cleanTitle,
                    date: dateHint || (isoMatch ? isoMatch[1] : ''),
                    time: timeMatch ? `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}` : '',
                    location: placeMatch ? placeMatch[1].trim() : ''
                };
            },

            openCreateEntryModal() {
                const d = this.createDraft;
                const projects = this.state.projects || [];
                const isDump = this.createModalMode === 'dump';
                this.openModal(`
                    <div class="space-y-4">
                        <div class="flex items-center justify-between gap-2">
                            <div>
                                <h2 class="text-lg font-bold text-slate-900">${isDump ? '🧠 Brain-Dump Chaos-to-Structure' : '+ New Bullet Entry'}</h2>
                                <p class="text-xs text-slate-600">${isDump ? 'Paste messy thoughts, messages, or multi-line tasks to split & log' : 'Rapid log a task, event, or note with optional time & project'}</p>
                            </div>
                            <button type="button" onclick="app.closeModal()" class="w-8 h-8 rounded-full liquid-pill text-slate-600 flex items-center justify-center">✕</button>
                        </div>
                        <div class="inline-flex rounded-full bg-white/75 p-1 border border-white text-xs font-bold">
                            <button type="button" onclick="app.createModalMode='single'; app.openCreateEntryModal();"
                                class="px-3.5 py-1.5 rounded-full transition ${!isDump ? 'bg-slate-900 text-white' : 'text-slate-600'}">• Single Entry</button>
                            <button type="button" onclick="app.createModalMode='dump'; app.openCreateEntryModal();"
                                class="px-3.5 py-1.5 rounded-full transition ${isDump ? 'bg-slate-900 text-white' : 'text-slate-600'}">🧠 Brain-Dump Split</button>
                        </div>
                        ${isDump ? `
                            <div class="space-y-3 text-xs">
                                <textarea id="brain-dump-modal-text" rows="5" oninput="app.brainDumpText=this.value"
                                    placeholder="Dump everything on your mind — one per line or separated by commas (e.g. 'Dentist at High Street Clinic at 14:30, Email Alex about Q2 launch, Order water filters')..."
                                    class="w-full px-3.5 py-3 liquid-input rounded-2xl text-xs sm:text-sm">${this.escapeHtml(this.brainDumpText)}</textarea>
                                <div class="flex justify-end gap-2">
                                    <button type="button" onclick="app.closeModal()" class="px-4 py-2 rounded-2xl liquid-pill font-semibold">Cancel</button>
                                    <button type="button" onclick="app.processBrainDumpModal()" class="px-5 py-2.5 rounded-2xl liquid-accent text-white font-semibold">✦ Structure &amp; Add to Today</button>
                                </div>
                            </div>
                        ` : `
                            <form onsubmit="app.submitCreateEntryForm(event)" class="space-y-3 text-xs">
                                <div class="grid grid-cols-3 gap-1.5">
                                    ${[{ id: 'task', label: '• Task' }, { id: 'event', label: 'o Event' }, { id: 'note', label: '– Note' }].map(t => `
                                        <button type="button" onclick="app.createDraft.type='${t.id}'; app.openCreateEntryModal();"
                                            class="py-2 rounded-xl font-bold ${d.type === t.id ? 'bg-slate-900 text-white' : 'liquid-pill text-slate-700'}">${t.label}</button>`).join('')}
                                </div>
                                <input id="create-entry-text" type="text" required placeholder="What needs doing or remembering? (e.g. 'Team sync 2pm to 3:30pm')"
                                    class="w-full px-3.5 py-2.5 text-sm liquid-input rounded-2xl">
                                <div class="grid grid-cols-3 gap-1.5">
                                    ${[{ id: 'high', label: '🔴 High Priority' }, { id: 'med', label: '🟡 Steady' }, { id: 'low', label: '🟢 Low Lift' }].map(en => `
                                        <button type="button" onclick="app.createDraft.energy='${en.id}'; app.openCreateEntryModal();"
                                            class="py-2 rounded-xl font-semibold ${d.energy === en.id ? 'liquid-accent text-white' : 'liquid-pill text-slate-700'}">${en.label}</button>`).join('')}
                                </div>
                                <div class="grid grid-cols-2 gap-2">
                                    <input id="create-entry-time" type="time" class="px-3 py-2 liquid-input rounded-xl">
                                    <input id="create-entry-location" type="text" placeholder="📍 Place (optional)" class="px-3 py-2 liquid-input rounded-xl">
                                </div>
                                ${projects.length ? `
                                    <select id="create-entry-project" class="w-full px-3 py-2 liquid-input rounded-xl">
                                        <option value="">Link to Project (optional)...</option>
                                        ${projects.map(p => `<option value="${p.id}">${p.icon} ${this.escapeHtml(p.title)}</option>`).join('')}
                                    </select>` : ''}
                                <label class="flex items-center gap-2 px-1 cursor-pointer">
                                    <input type="checkbox" ${d.pinned ? 'checked' : ''} onchange="app.createDraft.pinned=this.checked" class="rounded text-sky-600">
                                    <span class="font-semibold text-slate-800">📌 Pin to Top 3 Daily Anchors</span>
                                </label>
                                <div class="flex justify-end gap-2 pt-1">
                                    <button type="button" onclick="app.closeModal()" class="px-4 py-2 rounded-2xl liquid-pill font-semibold">Cancel</button>
                                    <button type="submit" class="px-5 py-2.5 rounded-2xl liquid-accent text-white font-semibold">Save Entry</button>
                                </div>
                            </form>
                        `}
                    </div>
                `);
                setTimeout(() => {
                    const el = document.getElementById(isDump ? 'brain-dump-modal-text' : 'create-entry-text');
                    if (el) el.focus();
                }, 40);
            },

            submitCreateEntryForm(e) {
                e.preventDefault();
                const rawText = document.getElementById('create-entry-text')?.value.trim() || '';
                if (!rawText) return;
                const parsed = this.parseNaturalTimeRange(rawText);
                const manualTime = document.getElementById('create-entry-time')?.value || '';
                this.addBulletItem(parsed.text, this.createDraft.type, this.state.selectedDate, {
                    energy: this.createDraft.energy,
                    pinned: this.createDraft.pinned,
                    blockTime: manualTime || parsed.blockTime,
                    endTime: parsed.endTime,
                    location: document.getElementById('create-entry-location')?.value.trim() || '',
                    projectId: document.getElementById('create-entry-project')?.value || ''
                });
                this.closeModal();
                this.showToast('Added to Daily Log');
            },

            processBrainDumpModal() {
                const raw = (document.getElementById('brain-dump-modal-text')?.value || this.brainDumpText || '').trim();
                if (!raw) {
                    this.showToast('Enter some notes or tasks first');
                    return;
                }
                const lines = raw.split(/\r?\n|,\s+/).map(l => l.replace(/^[-*•\d.)\s]+/, '').trim()).filter(Boolean);
                lines.forEach(line => {
                    const parsed = this.parseNaturalTimeRange(line);
                    const isEvent = /\b(appointment|meeting|sync|call|dinner|lunch|flight|train|clinic|dentist|doctor)\b/i.test(line);
                    this.addBulletItem(parsed.text, isEvent ? 'event' : 'task', this.state.selectedDate, {
                        blockTime: parsed.blockTime,
                        endTime: parsed.endTime
                    });
                });
                this.brainDumpText = '';
                this.createModalMode = 'single';
                this.closeModal();
                this.showToast(`Added ${lines.length} structured item(s) to Today`);
            },

            async openDailyBriefingModal(forceRefresh = false) {
                const date = this.state.selectedDate || this.getTodayISO();
                const openItems = this.getCombinedBulletsForDate(date).filter(b => b.status === 'open');
                const latestMood = this.getLatestMoodForDate(date);
                const loc = this.getPreferences().location || 'Nuneaton, UK';

                const prefs = this.getPreferences();
                const startH = Number(prefs.dayStartHour) || 7;
                const slots = [
                    `${String(Math.max(8, startH + 1)).padStart(2, '0')}:00`,
                    `${String(Math.max(10, startH + 3)).padStart(2, '0')}:00`,
                    '13:30',
                    '15:30',
                    '17:00'
                ];
                const sorted = [...openItems].sort((a, b) => {
                    const rank = { high: 0, med: 1, low: 2 };
                    return (rank[a.energy] ?? 1) - (rank[b.energy] ?? 1);
                });
                const baseline = {
                    date,
                    weatherHeadline: `${loc} • Calm Planning Window`,
                    strategy: latestMood
                        ? `Current check-in: ${latestMood.mood} (Energy ${latestMood.energy}/5). Tackle high-priority (red band) anchors first, then batch low-lift tasks.`
                        : `Start with your highest-priority (red band) item during peak morning focus, then flow into steady and low-lift tasks.`,
                    schedule: sorted.slice(0, slots.length).map((item, idx) => ({
                        id: item.id,
                        time: item.blockTime || slots[idx],
                        title: item.text,
                        reason: item.energy === 'high' ? 'Peak focus block' : (item.energy === 'low' ? 'Low-lift slot' : 'Steady momentum')
                    })),
                    grounded: false
                };

                if (!forceRefresh && this.dailyBriefingData && this.dailyBriefingData.date === date) {
                    this.renderDailyBriefingModal(this.dailyBriefingData);
                    return;
                }

                this.dailyBriefingData = baseline;
                const apiKey = this.getSavedGeminiKey();
                this.dailyBriefingLoading = !!apiKey;
                this.renderDailyBriefingModal(baseline);

                if (!apiKey) return;

                try {
                    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${encodeURIComponent(apiKey)}`;
                    const prompt = `Today is ${date} in ${loc}. Current user energy: ${latestMood ? `${latestMood.mood} (${latestMood.energy}/5)` : 'not logged yet'}.
Open items: ${JSON.stringify(openItems.map(i => ({ id: i.id, title: i.text, energy: i.energy, existingTime: i.blockTime })))}.
Check live weather in ${loc} using Google Search and create an energy-matched daily schedule.
Return ONLY valid JSON:
{"weatherHeadline": "short weather + temperature summary", "strategy": "2 crisp sentences matching tasks to energy & weather", "schedule": [{"id": "task id", "time": "HH:MM", "title": "task title", "reason": "short 3-word reason"}]}`;

                    const res = await fetch(apiUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{ parts: [{ text: prompt }] }],
                            tools: [{ google_search: {} }],
                            generationConfig: { responseMimeType: 'application/json' }
                        })
                    });

                    if (res.ok) {
                        const data = await res.json();
                        const parsed = JSON.parse(data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
                        this.dailyBriefingData = {
                            date,
                            weatherHeadline: parsed.weatherHeadline || baseline.weatherHeadline,
                            strategy: parsed.strategy || baseline.strategy,
                            schedule: Array.isArray(parsed.schedule) && parsed.schedule.length ? parsed.schedule : baseline.schedule,
                            grounded: true
                        };
                    }
                } catch (e) {
                } finally {
                    this.dailyBriefingLoading = false;
                    if (!document.getElementById('modal-backdrop')?.classList.contains('hidden')) {
                        this.renderDailyBriefingModal(this.dailyBriefingData);
                    }
                }
            },

            handleUrlShortcuts() {
                try {
                    const params = new URLSearchParams(window.location.search);
                    const view = params.get('view');
                    if (view && SPREAD_REGISTRY[view]) {
                        this.state.currentView = view;
                    }
                    const action = params.get('action');
                    if (action === 'capture') setTimeout(() => this.openCreateEntryModal(), 80);
                    else if (action === 'focus') setTimeout(() => this.openFocusTunnel(), 80);
                } catch (e) {}
            },

            bindGlobalShortcuts() {
                if (this._shortcutsBound) return;
                this._shortcutsBound = true;

                document.addEventListener('keydown', (e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                        e.preventDefault();
                        if (this.activeDockPopup !== 'index') {
                            this.toggleDockPopup('index');
                        }
                        setTimeout(() => {
                            const gs = document.getElementById('global-search');
                            if (gs) {
                                gs.focus();
                                gs.select();
                            }
                        }, 120);
                    } else if (e.key === 'Escape') {
                        this.collapseAllBullets();
                        this.closeFloatingMenu();
                        this.closeAllDockPopups();
                        const modal = document.getElementById('modal-backdrop');
                        if (modal && !modal.classList.contains('hidden')) {
                            this.closeModal();
                        }
                    }
                });

                document.addEventListener('click', (e) => {
                    if (!e.target.closest('[data-popover-root="true"]') && !e.target.closest('#floating-popover-layer > div')) {
                        this.closeFloatingMenu();
                    }
                });

                document.addEventListener('paste', (e) => {
                    const items = e.clipboardData?.items;
                    if (!items) return;
                    for (let i = 0; i < items.length; i++) {
                        if (items[i].type && items[i].type.startsWith('image/')) {
                            const file = items[i].getAsFile();
                            if (file) {
                                e.preventDefault();
                                this.handleTriageImageFile(file);
                                break;
                            }
                        }
                    }
                });
            },

    animateOrbEl(el) {
              if (!el) return;
              if (el.classList.contains('dock-slot-v26')) {
                  el.classList.remove('is-bouncing');
                  void el.offsetWidth;
                  el.classList.add('is-bouncing');
                  clearTimeout(el._dropletTimer);
                  el._dropletTimer = setTimeout(() => el.classList.remove('is-bouncing'), 500);
                  return;
              }
              const orb = el.classList.contains('round-glass-orb') ? el : el.querySelector('.round-glass-orb');
              if (!orb) return;
              orb.classList.remove('animate-spring-pop');
              void orb.offsetWidth;
              orb.classList.add('animate-spring-pop');
              const ripple = document.createElement('span');
              ripple.className = 'press-ripple';
              orb.appendChild(ripple);
              ripple.addEventListener('animationend', () => ripple.remove());
          },

            toggleDockPopup(id, btnEl = null) {
                if (btnEl) this.animateOrbEl(btnEl);
                this.closeFloatingMenu();
                const nextId = this.activeDockPopup === id ? null : id;
                this.activeDockPopup = nextId;
                ['index', 'focus', 'capture', 'tools', 'voice'].forEach(pid => {
                    const el = document.getElementById(`popup-${pid}`);
                    if (!el) return;
                    const isOpen = pid === this.activeDockPopup;
                    el.classList.toggle('morph-popup-open', isOpen);
                    el.classList.toggle('morph-popup-base', !isOpen);
                });
                const bd = document.getElementById('dock-more-backdrop');
                if (bd) bd.classList.toggle('hidden', !this.activeDockPopup);
                this.renderDock();
                if (this.activeDockPopup === 'capture') setTimeout(() => document.getElementById('dock-quick-add-input')?.focus(), 160);
                else if (this.activeDockPopup === 'index') this.renderIndexPopupSpreads();
            },

            closeAllDockPopups() {
                if (!this.activeDockPopup) return;
                this.toggleDockPopup(this.activeDockPopup);
            },

            closeFloatingMenu() {
                this.activeFloatingMenu = null;
                const layer = document.getElementById('floating-popover-layer');
                if (layer) {
                    layer.innerHTML = '';
                    layer.classList.add('pointer-events-none');
                }
            },

            openFloatingBulletMenu(bulletId, triggerEl) {
                if (this.activeFloatingMenu && this.activeFloatingMenu.type === 'bullet' && this.activeFloatingMenu.id === bulletId) {
                    this.closeFloatingMenu();
                    return;
                }
                this.activeFloatingMenu = { type: 'bullet', id: bulletId };
                const layer = document.getElementById('floating-popover-layer');
                if (!layer || !triggerEl) return;
                const rect = triggerEl.getBoundingClientRect();
                const top = Math.min(window.innerHeight - 230, Math.max(24, rect.bottom + 8));
                const left = Math.min(window.innerWidth - 220, Math.max(12, rect.left));
                layer.classList.remove('pointer-events-none');
                layer.innerHTML = `
                    <div onclick="event.stopPropagation()" style="top: ${top}px; left: ${left}px;"
                        class="fixed w-52 rounded-2xl liquid-modal p-1.5 shadow-2xl text-xs space-y-0.5 pointer-events-auto border border-white">
                        <button type="button" onclick="app.setBulletStatusDirect('${bulletId}', 'open')" class="liquid-menu-item w-full text-left px-3 py-2 flex items-center gap-2.5 font-medium text-slate-800"><span class="w-5 text-center font-bold">•</span> Open Task</button>
                        <button type="button" onclick="app.setBulletStatusDirect('${bulletId}', 'done')" class="liquid-menu-item w-full text-left px-3 py-2 flex items-center gap-2.5 font-medium text-emerald-700"><span class="w-5 text-center font-bold">✕</span> Mark Complete</button>
                        <button type="button" onclick="app.setBulletStatusDirect('${bulletId}', 'migrated')" class="liquid-menu-item w-full text-left px-3 py-2 flex items-center gap-2.5 font-medium text-sky-700"><span class="w-5 text-center font-bold">›</span> Migrate to Tomorrow</button>
                        <button type="button" onclick="app.setBulletStatusDirect('${bulletId}', 'scheduled')" class="liquid-menu-item w-full text-left px-3 py-2 flex items-center gap-2.5 font-medium text-indigo-700"><span class="w-5 text-center font-bold">‹</span> Schedule to Future Log</button>
                    </div>
                `;
            },

            openFloatingContextMenu(bulletId, triggerEl) {
                if (this.activeFloatingMenu && this.activeFloatingMenu.type === 'context' && this.activeFloatingMenu.id === bulletId) {
                    this.closeFloatingMenu();
                    return;
                }
                this.activeFloatingMenu = { type: 'context', id: bulletId };
                const layer = document.getElementById('floating-popover-layer');
                if (!layer || !triggerEl) return;
                const isFuture = (this.state.futureLogs || []).some(x => x.id === bulletId);
                const b = isFuture ? (this.state.futureLogs || []).find(x => x.id === bulletId) : (this.state.bullets || []).find(x => x.id === bulletId);
                if (!b) return;
                const rect = triggerEl.getBoundingClientRect();
                const top = Math.min(window.innerHeight - 270, Math.max(24, rect.bottom + 8));
                const left = Math.min(window.innerWidth - 236, Math.max(12, rect.right - 224));
                layer.classList.remove('pointer-events-none');
                layer.innerHTML = `
                    <div onclick="event.stopPropagation()" style="top: ${top}px; left: ${left}px;"
                        class="fixed w-56 rounded-2xl liquid-modal p-1.5 shadow-2xl text-xs space-y-0.5 pointer-events-auto border border-white">
                        <button type="button" onclick="app.openSmartAssistModal('${bulletId}')" class="liquid-menu-item w-full text-left px-3 py-2 flex items-center gap-2.5 font-semibold text-sky-700"><span>✦</span> Smart Assist (AI &amp; Links)</button>
                        <button type="button" onclick="app.lockInBulletFocus('${bulletId}')" class="liquid-menu-item w-full text-left px-3 py-2 flex items-center gap-2.5 font-medium text-rose-600"><span>🎯</span> Lock into Focus Tunnel</button>
                        <button type="button" onclick="app.togglePinBullet('${bulletId}')" class="liquid-menu-item w-full text-left px-3 py-2 flex items-center gap-2.5 font-medium text-slate-800"><span>📌</span> ${b.pinned ? 'Unpin from Top 3' : 'Pin to Top 3 Anchors'}</button>
                        ${!isFuture ? `<button type="button" onclick="app.togglePriorityBullet('${bulletId}')" class="liquid-menu-item w-full text-left px-3 py-2 flex items-center gap-2.5 font-medium text-amber-700"><span>★</span> ${b.priority ? 'Remove Priority Star' : 'Mark High Priority'}</button>` : ''}
                        <div class="border-t border-white/60 my-1"></div>
                        <button type="button" onclick="app.deleteBullet('${bulletId}')" class="liquid-menu-item w-full text-left px-3 py-2 flex items-center gap-2.5 font-medium text-rose-600"><span>🗑</span> Delete Entry</button>
                    </div>
                `;
            },

            renderDock() {
                const bar = document.getElementById('bottom-dock-bar');
                if (!bar) return;
                const dockOrbs = [
                    { id: 'index', label: 'Index & Spreads', glow: 'rgba(14, 165, 233, 0.32)', bg: 'linear-gradient(155deg, rgba(255,255,255,0.9) 0%, rgba(224,242,254,0.68) 60%, rgba(56,189,248,0.44) 100%)', svg: '<svg class="orb-icon-glyph w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/></svg>' },
                    { id: 'focus', label: 'Focus & Routines', glow: 'rgba(244, 63, 94, 0.32)', bg: 'linear-gradient(155deg, rgba(255,255,255,0.9) 0%, rgba(255,228,230,0.68) 60%, rgba(251,113,133,0.44) 100%)', svg: '<svg class="orb-icon-glyph w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity="0.12"/><circle cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/></svg>' },
                    { id: 'capture', label: 'Quick Add', glow: 'rgba(15, 23, 42, 0.24)', bg: 'linear-gradient(155deg, rgba(255,255,255,0.94) 0%, rgba(226,232,240,0.72) 60%, rgba(148,163,184,0.44) 100%)', svg: '<svg class="orb-icon-glyph w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.65" viewBox="0 0 24 24"><path stroke-linecap="round" d="M12 5v14M5 12h14"/></svg>' },
                    { id: 'tools', label: 'Tools', glow: 'rgba(245, 158, 11, 0.32)', bg: 'linear-gradient(155deg, rgba(255,255,255,0.9) 0%, rgba(254,243,199,0.68) 60%, rgba(251,191,36,0.44) 100%)', svg: '<svg class="orb-icon-glyph w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.35" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z"/><path stroke-linecap="round" stroke-linejoin="round" d="M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z"/></svg>' },
                    { id: 'voice', label: 'Microphone', glow: 'rgba(99, 102, 241, 0.34)', bg: 'linear-gradient(155deg, rgba(255,255,255,0.9) 0%, rgba(224,231,255,0.68) 60%, rgba(129,140,248,0.45) 100%)', svg: '<svg class="orb-icon-glyph w-6 h-6" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" fill="currentColor" fill-opacity="0.14" d="M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3z"/><path stroke-linecap="round" stroke-linejoin="round" d="M19 10v2a7 7 0 01-14 0v-2m7 9v4m-4 0h8"/></svg>' }
                ];
            bar.innerHTML = dockOrbs.map(orb => {
                  const isOpen = this.activeDockPopup === orb.id;
                  return `
                      <button type="button" data-dock-id="${orb.id}"
                          onclick="app.toggleDockPopup('${orb.id}', this)"
                          aria-label="${orb.label}" title="${orb.label}"
                          class="dock-slot-v26 ${isOpen ? 'is-open' : ''} focus:outline-none">
                          <span class="dock-droplet-pill" aria-hidden="true"></span>
                          ${orb.svg}
                      </button>
                  `;
              }).join('');
                this.renderIndexPopupSpreads();
                this.renderFocusAndToolsPopups();
                this.renderDockQuickAddControls();
                this.renderDockVoicePreview();
            },

            renderIndexPopupSpreads() {
                const container = document.getElementById('spreads-list-container');
                if (!container) return;
                const groupOrder = ['Core Planning', 'Reflection & Habits', 'Media & Collections'];
                const allSpreads = Object.values(SPREAD_REGISTRY);
                const groups = groupOrder.map(title => ({
                    title,
                    items: allSpreads.filter(sp => sp.group === title)
                }));
                container.innerHTML = groups.map((group, gIdx) => `
                    <div class="space-y-1">
                        <div class="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">${group.title}</div>
                        ${group.items.map(item => {
                            const isAct = item.id === this.state.currentView;
                            const badgeVal = typeof item.getBadge === 'function' ? item.getBadge(this) : '';
                            return `
                                <button type="button" onclick="app.animateOrbEl(this); app.setView('${item.id}');"
                                    class="spread-pill-row ${isAct ? 'is-active' : ''} w-full p-1.5 flex items-center justify-between gap-2.5 text-left focus:outline-none">
                                    <div class="flex items-center gap-2.5 min-w-0">
                                        <div style="--orb-glow: ${item.glow}; background: ${item.bg};"
                                            class="round-glass-orb w-9 h-9 flex items-center justify-center">
                                            ${item.svg}
                                        </div>
                                        <span class="text-xs sm:text-[13px] ${isAct ? 'font-bold text-slate-900' : 'font-medium text-slate-800'} truncate">${item.label}</span>
                                    </div>
                                    <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 mr-1 ${isAct ? 'bg-slate-900 text-white' : 'bg-white/75 text-slate-900'}">
                                        ${badgeVal}
                                    </span>
                                </button>
                            `;
                        }).join('')}
                        ${gIdx < groups.length - 1 ? '<div class="border-t border-white/40 my-1.5 mx-2"></div>' : ''}
                    </div>
                `).join('');
            },

            renderFocusAndToolsPopups() {
                const focusBox = document.getElementById('focus-menu-container');
                if (focusBox) {
                    const presets = [
                        { label: '10m Quick Start', mins: 10, badge: '10m', glow: 'rgba(16, 185, 129, 0.30)', bg: 'linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(209,250,229,0.70) 100%)' },
                        { label: '15m Momentum Sprint', mins: 15, badge: '15m', glow: 'rgba(14, 165, 233, 0.30)', bg: 'linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(224,242,254,0.70) 100%)' },
                        { label: '25m Deep Focus', mins: 25, badge: '25m', glow: 'rgba(244, 63, 94, 0.32)', bg: 'linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(255,228,230,0.72) 100%)' },
                        { label: '45m Flow Block', mins: 45, badge: '45m', glow: 'rgba(99, 102, 241, 0.32)', bg: 'linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(224,231,255,0.72) 100%)' }
                    ];
                    const routines = this.state.routines || [];
                    focusBox.innerHTML = `
                        <div class="space-y-1">
                            <div class="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">Preset Focus Timers</div>
                            ${presets.map(p => `
                                <button type="button" onclick="app.animateOrbEl(this); app.closeAllDockPopups(); app.openFocusTunnel(${p.mins * 60});"
                                    class="spread-pill-row w-full p-1.5 flex items-center justify-between gap-2.5 text-left focus:outline-none">
                                    <div class="flex items-center gap-2.5 min-w-0">
                                        <div style="--orb-glow: ${p.glow}; background: ${p.bg};" class="round-glass-orb w-9 h-9 flex items-center justify-center">
                                            <svg class="orb-icon-glyph w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path stroke-linecap="round" d="M12 9v4l2.5 1.5M9.5 2.5h5"/></svg>
                                        </div>
                                        <span class="text-xs sm:text-[13px] font-medium text-slate-900 truncate">${p.label}</span>
                                    </div>
                                    <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 mr-1 bg-white/75 text-slate-900">${p.badge}</span>
                                </button>
                            `).join('')}
                        </div>
                        <div class="border-t border-white/40 my-1.5 mx-2"></div>
                        <div class="space-y-1">
                            <div class="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">Routine Stacks</div>
                            ${routines.map(rt => {
                                const totalMins = (rt.steps || []).reduce((acc, s) => acc + (Number(s.minutes) || 3), 0);
                                const vis = this.getRoutineVisualMeta(rt);
                                return `
                                    <button type="button" onclick="app.animateOrbEl(this); app.closeAllDockPopups(); app.openRoutineTunnel('${rt.id}', this);"
                                        class="spread-pill-row w-full p-1.5 flex items-center justify-between gap-2.5 text-left focus:outline-none">
                                        <div class="flex items-center gap-2.5 min-w-0">
                                            <div style="--orb-glow: ${vis.orbGlow}; background: ${vis.orbBg};" class="round-glass-orb w-9 h-9 flex items-center justify-center">
                                                ${vis.glyphSvg}
                                            </div>
                                            <span class="text-xs sm:text-[13px] font-medium text-slate-900 truncate">${this.escapeHtml(rt.title)}</span>
                                        </div>
                                        <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 mr-1 bg-white/75 text-slate-900">${totalMins}m</span>
                                    </button>`;
                            }).join('')}
                        </div>
                    `;
                }

                const toolsBox = document.getElementById('tools-menu-container');
                if (toolsBox) {
                    const toolGroups = [
                        {
                            title: 'Daily Rituals',
                            items: [
                                { label: 'Moment Log (Joy Jar)', badge: '😊 / 😢', action: 'app.openMomentLogModal()', glow: 'rgba(245, 158, 11, 0.32)', bg: 'linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(254,243,199,0.72) 100%)', svg: '<span class="orb-icon-glyph text-base leading-none">😊</span>' },
                                { label: 'Energy Day Briefing', badge: 'Plan', action: 'app.openDailyBriefingModal()', glow: 'rgba(14, 165, 233, 0.32)', bg: 'linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(224,242,254,0.72) 100%)', svg: '<svg class="orb-icon-glyph w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path stroke-linecap="round" stroke-linejoin="round" d="M14.5 9.5l-2 5-5 2 2-5 5-2z"/></svg>' },
                                { label: 'Guided Evening Sweep', badge: 'Reflect', action: 'app.openEveningSweepModal()', glow: 'rgba(99, 102, 241, 0.32)', bg: 'linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(224,231,255,0.72) 100%)', svg: '<svg class="orb-icon-glyph w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>' }
                            ]
                        },
                        {
                            title: 'Capture & Sync',
                            items: [
                                { label: 'Scan Photo / Screenshot', badge: 'OCR', action: "document.getElementById('triage-image-input').click()", glow: 'rgba(20, 184, 166, 0.32)', bg: 'linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(204,251,241,0.72) 100%)', svg: '<svg class="orb-icon-glyph w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 8V6a2 2 0 012-2h2M16 4h2a2 2 0 012 2v2M20 16v2a2 2 0 01-2 2h-2M8 20H6a2 2 0 01-2-2v-2"/><circle cx="12" cy="12" r="3"/></svg>' },
                                { label: 'Google Calendar & Gmail', badge: 'Sync', action: 'app.openGoogleSyncModal()', glow: 'rgba(34, 197, 94, 0.32)', bg: 'linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(187,247,208,0.72) 100%)', svg: '<svg class="orb-icon-glyph w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10 14a4 4 0 005.66 0l3-3a4 4 0 00-5.66-5.66l-1.5 1.5"/><path stroke-linecap="round" stroke-linejoin="round" d="M14 10a4 4 0 00-5.66 0l-3 3a4 4 0 005.66 5.66l1.5-1.5"/></svg>' },
                                { label: 'BuJo Key & Signifiers', badge: 'Guide', action: 'app.openKeyModal()', glow: 'rgba(100, 116, 139, 0.30)', bg: 'linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(203,213,225,0.70) 100%)', svg: '<svg class="orb-icon-glyph w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path stroke-linecap="round" d="M12 16v-4m0-4h.01"/></svg>' }
                            ]
                        }
                    ];
                    toolsBox.innerHTML = toolGroups.map((group, gIdx) => `
                        <div class="space-y-1">
                            <div class="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">${group.title}</div>
                            ${group.items.map(item => `
                                <button type="button" onclick="app.animateOrbEl(this); app.closeAllDockPopups(); ${item.action};"
                                    class="spread-pill-row w-full p-1.5 flex items-center justify-between gap-2.5 text-left focus:outline-none">
                                    <div class="flex items-center gap-2.5 min-w-0">
                                        <div style="--orb-glow: ${item.glow}; background: ${item.bg};" class="round-glass-orb w-9 h-9 flex items-center justify-center">${item.svg}</div>
                                        <span class="text-xs sm:text-[13px] font-medium text-slate-900 truncate">${item.label}</span>
                                    </div>
                                    <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 mr-1 bg-white/75 text-slate-900">${item.badge}</span>
                                </button>
                            `).join('')}
                            ${gIdx < toolGroups.length - 1 ? '<div class="border-t border-white/40 my-1.5 mx-2"></div>' : ''}
                        </div>
                    `).join('');
                }
            },

            renderDockQuickAddControls() {
                const typeRow = document.getElementById('dock-quick-type-row');
                const energyRow = document.getElementById('dock-quick-energy-row');
                const pinBtn = document.getElementById('dock-quick-pin-btn');
                if (!typeRow || !energyRow) return;
                const d = this.createDraft;
                typeRow.innerHTML = [{ id: 'task', label: '• Task' }, { id: 'event', label: 'o Event' }, { id: 'note', label: '– Note' }].map(t => `
                    <button type="button" onclick="app.createDraft.type='${t.id}'; app.renderDockQuickAddControls();"
                        class="py-1.5 rounded-full text-xs font-bold transition ${d.type === t.id ? 'bg-slate-900 text-white shadow-xs' : 'bg-white/70 text-slate-900 hover:bg-white'}">
                        ${t.label}
                    </button>
                `).join('');
                energyRow.innerHTML = [{ id: 'high', label: '🔴 High' }, { id: 'med', label: '🟡 Steady' }, { id: 'low', label: '🟢 Low' }].map(en => `
                    <button type="button" onclick="app.createDraft.energy='${en.id}'; app.renderDockQuickAddControls();"
                        class="py-1.5 rounded-full text-[11px] font-semibold transition ${d.energy === en.id ? 'liquid-accent text-white shadow-xs' : 'bg-white/70 text-slate-900 hover:bg-white'}">
                        ${en.label}
                    </button>
                `).join('');
                if (pinBtn) {
                    pinBtn.className = d.pinned
                        ? 'px-3 py-2 rounded-full bg-amber-400 text-slate-950 text-[11px] font-bold shadow-xs transition'
                        : 'px-3 py-2 rounded-full bg-white/70 hover:bg-white/95 text-[11px] font-semibold text-slate-900 border border-white transition';
                }
            },

            toggleDockQuickPin() {
                this.createDraft.pinned = !this.createDraft.pinned;
                this.renderDockQuickAddControls();
            },

            submitDockQuickAdd(e) {
                e.preventDefault();
                const inp = document.getElementById('dock-quick-add-input');
                const rawText = inp ? inp.value.trim() : '';
                if (!rawText) return;
                const parsed = this.parseNaturalTimeRange(rawText);
                this.addBulletItem(parsed.text, this.createDraft.type, this.state.selectedDate, {
                    energy: this.createDraft.energy,
                    pinned: this.createDraft.pinned,
                    blockTime: parsed.blockTime,
                    endTime: parsed.endTime
                });
                inp.value = '';
                this.closeAllDockPopups();
                this.showToast('Added to Daily Log');
            },

            renderDockVoicePreview() {
                const box = document.getElementById('dock-voice-transcript');
                const lbl = document.getElementById('dock-voice-btn-label');
                const st = document.getElementById('dock-voice-status');
                if (st) st.textContent = this.liveStatusText;
                if (lbl) lbl.textContent = this.liveSessionActive ? '⏹ Stop Listening' : '🎙️ Start Two-Way Voice';
                if (!box) return;
                const recent = (this.liveTranscripts || []).slice(-3);
                box.innerHTML = recent.length
                    ? recent.map(t => `<p class="${t.role === 'user' ? 'font-semibold text-sky-900' : 'text-slate-800'}"><strong>${t.role === 'user' ? 'You:' : 'Co-Pilot:'}</strong> ${this.escapeHtml(t.text)}</p>`).join('')
                    : `<p class="text-slate-600">“Speak naturally to add tasks, time-blocks, or ask about your day.”</p>`;
            },

            bindHorizontalCarousel() {},

            renderCarouselNav() {
                return '';
            },

            openSettingsHubModal() {
                const syncLbl = this.getSavedGithubToken() ? (this.gistLastSyncedAt ? `✓ ${this.gistLastSyncedAt}` : 'Connected') : 'Setup';
                const age = this.getBackupAgeDays();
                const backupLbl = age === null ? '.json' : (age === 0 ? 'Today' : `${age}d ago`);
                this.openModal(`
                    <div class="space-y-4">
                        <div class="flex items-center justify-between">
                            <div>
                                <h2 class="text-lg font-bold text-slate-900">⚙️ Settings</h2>
                                <p class="text-xs text-slate-600">BuJo Studio Workspace &amp; Backup</p>
                            </div>
                            <button type="button" onclick="app.closeModal()" class="w-8 h-8 rounded-full liquid-pill text-slate-600 flex items-center justify-center">✕</button>
                        </div>
                        <div class="rounded-[22px] bg-white/70 border border-white/90 divide-y divide-slate-200/60 overflow-hidden text-xs sm:text-sm">
                            <button type="button" onclick="app.openPreferencesModal()" class="w-full text-left px-4 py-3 flex items-center justify-between hover:bg-white/80">
                                <span class="font-medium text-slate-900">Appearance &amp; Preferences</span>
                                <span class="text-xs text-slate-500">Theme &amp; Day ›</span>
                            </button>
                            <button type="button" onclick="app.openApiSettingsModal()" class="w-full text-left px-4 py-3 flex items-center justify-between hover:bg-white/80">
                                <span class="font-medium text-slate-900">API Keys &amp; Integrations</span>
                                <span class="text-xs text-slate-500">Gemini &amp; TMDb ›</span>
                            </button>
                            <button type="button" onclick="app.openGoogleSyncModal()" class="w-full text-left px-4 py-3 flex items-center justify-between hover:bg-white/80">
                                <span class="font-medium text-slate-900">Google Calendar &amp; Gmail</span>
                                <span class="text-xs text-slate-500">Sync ›</span>
                            </button>
                        </div>
                        <div class="rounded-[22px] bg-white/70 border border-white/90 divide-y divide-slate-200/60 overflow-hidden text-xs sm:text-sm">
                            <button type="button" onclick="app.openCloudSyncModal()" class="w-full text-left px-4 py-3 flex items-center justify-between hover:bg-white/80">
                                <span class="font-medium text-slate-900">GitHub Gist Cloud Sync</span>
                                <span class="text-xs text-slate-500">${this.escapeHtml(syncLbl)} ›</span>
                            </button>
                            <button type="button" onclick="app.exportJSON(); app.closeModal();" class="w-full text-left px-4 py-3 flex items-center justify-between hover:bg-white/80">
                                <span class="font-medium text-slate-900">Backup Notebook</span>
                                <span class="text-xs text-slate-500">${this.escapeHtml(backupLbl)} ›</span>
                            </button>
                            <button type="button" onclick="document.getElementById('import-json-input').click(); app.closeModal();" class="w-full text-left px-4 py-3 flex items-center justify-between hover:bg-white/80">
                                <span class="font-medium text-slate-900">Restore Backup</span>
                                <span class="text-xs text-slate-500">.json ›</span>
                            </button>
                            <button type="button" onclick="app.requestResetDemo()" class="w-full text-left px-4 py-3 flex items-center justify-between hover:bg-rose-500/10">
                                <span class="font-medium text-rose-600">Reset Sample Data</span>
                                <span class="text-xs text-rose-400">›</span>
                            </button>
                        </div>
                    </div>
                `);
            },

            getTodayISO() {
                const d = new Date();
                return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            },

            getOffsetISO(days) {
                const d = new Date();
                d.setDate(d.getDate() + days);
                return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            },

            formatNiceDate(iso) {
                if (!iso) return '';
                const [y, m, d] = iso.split('-').map(Number);
                const date = new Date(y, m - 1, d);
                return date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
            },

            escapeHtml(str) {
                if (str === null || str === undefined) return '';
                return String(str)
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#039;');
            },

            uid() {
                return 'id_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
            },

            showToast(msg) {
                const el = document.getElementById('toast-banner');
                if (!el) return;
                el.textContent = msg;
                el.classList.remove('opacity-0');
                el.classList.add('opacity-100');
                clearTimeout(this._toastTimer);
                this._toastTimer = setTimeout(() => {
                    el.classList.remove('opacity-100');
                    el.classList.add('opacity-0');
                }, 2800);
            },

            playRoutineChime() {
                try {
                    const AudioCtx = window.AudioContext || window.webkitAudioContext;
                    if (!AudioCtx) return;
                    const ctx = new AudioCtx();
                    [587.33, 739.99, 880].forEach((freq, idx) => {
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'sine';
                        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.16);
                        gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.16);
                        gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + idx * 0.16 + 0.04);
                        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.45);
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start(ctx.currentTime + idx * 0.16);
                        osc.stop(ctx.currentTime + idx * 0.16 + 0.48);
                    });
                } catch (e) {}
            },

            getRoutineVisualMeta(rt) {
                let key = rt.glyphKey;
                if (!key) {
                    const title = String(rt.title || '');
                    if (/morning/i.test(title) || rt.icon === '🌅') key = 'morning';
                    else if (/focus|deep|work/i.test(title) || rt.icon === '🎯') key = 'focus';
                    else if (/evening|shutdown|night/i.test(title) || rt.icon === '🌙') key = 'evening';
                    else key = 'cycle';
                }
                const theme = STACK_THEMES[key] || STACK_THEMES.cycle;
                return {
                    glyphKey: key,
                    glyphSvg: STACK_GLYPHS[key] || STACK_GLYPHS.cycle,
                    orbBg: rt.orbBg || theme.orbBg,
                    orbGlow: rt.orbGlow || theme.orbGlow,
                    accent: rt.accent || theme.accent
                };
            },

            getDefaultState() {
                const today = this.getTodayISO();
                const tomorrow = this.getOffsetISO(1);
                const nextWeek = this.getOffsetISO(5);
                return {
                    currentView: 'daily',
                    selectedDate: today,
                    searchQuery: '',
                    filterMode: 'all',
                    showFullDay: false,
                    dockItems: ['daily', 'focus', 'capture', 'projects', 'voice'],
                    updatedAt: Date.now(),
                    inboxItems: [
                        {
                            id: 'inb_1',
                            text: 'Confirm dentist appointment at High Street Dental on Friday at 14:30',
                            extractedType: 'event',
                            extractedDate: nextWeek,
                            extractedTime: '14:30',
                            extractedLocation: 'High Street Dental',
                            source: 'Gmail Smart Extract',
                            gmailUrl: 'https://mail.google.com/mail/u/0/#search/dentist',
                            createdAt: today
                        },
                        {
                            id: 'inb_2',
                            text: 'Reply to Sarah re: Q2 product launch timeline',
                            extractedType: 'task',
                            extractedDate: tomorrow,
                            extractedTime: '',
                            extractedLocation: '',
                            source: 'Gmail Smart Extract',
                            gmailUrl: 'https://mail.google.com/mail/u/0/#search/Q2+product+launch',
                            createdAt: today
                        }
                    ],
                    projects: [
                        {
                            id: 'prj_1',
                            title: 'Home Office Refresh',
                            icon: '🪴',
                            status: 'active',
                            targetDate: this.getOffsetISO(14),
                            description: 'Declutter desk, upgrade lighting, and set up cable management.',
                            milestones: [
                                { id: 'ms_1', text: 'Measure desk & order monitor arm', done: true },
                                { id: 'ms_2', text: 'Sort stationery & archive old paperwork', done: false },
                                { id: 'ms_3', text: 'Mount warm bias LED strip behind monitor', done: false }
                            ],
                            resources: [
                                { label: 'Ergonomic Desk Setup Checklist', url: 'https://www.google.com/search?q=ergonomic+desk+setup+guide' },
                                { label: 'Cable Management Ideas (YouTube)', url: 'https://www.youtube.com/results?search_query=desk+cable+management+ideas' }
                            ]
                        },
                        {
                            id: 'prj_2',
                            title: 'Q2 Product Launch',
                            icon: '🚀',
                            status: 'active',
                            targetDate: this.getOffsetISO(30),
                            description: 'Finalize roadmap, onboarding walkthrough, and release notes.',
                            milestones: [
                                { id: 'ms_4', text: 'Outline Q2 project milestones', done: false },
                                { id: 'ms_5', text: 'Review beta user feedback summary', done: false }
                            ],
                            resources: []
                        }
                    ],
                    bullets: [
                        {
                            id: 'b_1',
                            date: today,
                            type: 'task',
                            status: 'open',
                            text: 'Outline Q2 project milestones',
                            priority: true,
                            pinned: true,
                            energy: 'high',
                            blockTime: '09:00',
                            endTime: '',
                            duration: 60,
                            projectId: 'prj_2',
                            location: '',
                            url: '',
                            notes: 'Focus on top 3 deliverables before noon.',
                            subtasks: [
                                { id: 'sub_1', text: 'Review Q1 metrics', done: true },
                                { id: 'sub_2', text: 'Draft milestone dates', done: false }
                            ]
                        },
                        {
                            id: 'b_2',
                            date: today,
                            type: 'task',
                            status: 'open',
                            text: 'Pick up potting soil at Nuneaton Garden Centre',
                            priority: false,
                            pinned: true,
                            energy: 'low',
                            blockTime: '11:00',
                            endTime: '',
                            duration: 30,
                            projectId: 'prj_1',
                            location: 'Nuneaton Garden Centre',
                            url: '',
                            notes: '',
                            subtasks: []
                        },
                        {
                            id: 'b_3',
                            date: today,
                            type: 'event',
                            status: 'open',
                            text: 'Design sync with product team',
                            priority: false,
                            pinned: false,
                            energy: 'med',
                            blockTime: '14:00',
                            endTime: '15:30',
                            duration: 90,
                            projectId: 'prj_2',
                            location: '',
                            url: 'https://meet.google.com',
                            notes: 'Bring updated Liquid Glass prototype.',
                            subtasks: []
                        },
                        {
                            id: 'b_4',
                            date: today,
                            type: 'note',
                            status: 'open',
                            text: 'Batch errands into one trip to save transition energy',
                            priority: false,
                            pinned: false,
                            energy: 'low',
                            blockTime: '',
                            endTime: '',
                            duration: 30,
                            projectId: '',
                            location: '',
                            url: '',
                            notes: '',
                            subtasks: []
                        },
                        {
                            id: 'b_5',
                            date: tomorrow,
                            type: 'task',
                            status: 'open',
                            text: 'Review monthly budget & subscriptions',
                            priority: true,
                            pinned: false,
                            energy: 'med',
                            blockTime: '10:00',
                            endTime: '',
                            duration: 45,
                            projectId: '',
                            location: '',
                            url: '',
                            notes: '',
                            subtasks: []
                        }
                    ],
                    routines: [
                        {
                            id: 'rt_am',
                            title: 'Morning Launch Stack',
                            glyphKey: 'morning',
                            accent: 'from-amber-400 to-orange-500',
                            orbBg: 'linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(254,243,199,0.72) 100%)',
                            orbGlow: 'rgba(245, 158, 11, 0.34)',
                            expanded: false,
                            steps: [
                                { id: 's_1', label: 'Drink a full glass of water', minutes: 2, done: true },
                                { id: 's_2', label: 'Review Top 3 anchors for today', minutes: 5, done: false },
                                { id: 's_3', label: '2-minute desk clear before opening inbox', minutes: 2, done: false }
                            ]
                        },
                        {
                            id: 'rt_focus',
                            title: 'Deep Work Ignition',
                            glyphKey: 'focus',
                            accent: 'from-sky-500 to-indigo-600',
                            orbBg: 'linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(224,242,254,0.72) 100%)',
                            orbGlow: 'rgba(14, 165, 233, 0.34)',
                            expanded: false,
                            steps: [
                                { id: 's_6', label: 'Put phone in another room or Do Not Disturb', minutes: 1, done: false },
                                { id: 's_7', label: 'Close unrelated browser tabs & open single doc', minutes: 2, done: false },
                                { id: 's_8', label: 'Write down the exact finish line for this sprint', minutes: 2, done: false }
                            ]
                        },
                        {
                            id: 'rt_pm',
                            title: 'Evening Shutdown Stack',
                            glyphKey: 'evening',
                            accent: 'from-indigo-500 to-purple-600',
                            orbBg: 'linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(237,233,254,0.72) 100%)',
                            orbGlow: 'rgba(139, 92, 246, 0.34)',
                            expanded: false,
                            steps: [
                                { id: 's_4', label: 'Migrate unfinished tasks to tomorrow', minutes: 5, done: false },
                                { id: 's_5', label: 'Set out tomorrow morning essentials', minutes: 5, done: false }
                            ]
                        }
                    ],
                    futureLogs: [
                        { id: 'fl_today_demo', month: 'This Month', date: today, blockTime: '17:30', endTime: '18:15', type: 'event', source: 'Google Calendar', text: 'Quarterly Strategy Check-In (Auto-surfaced from Future Log)', status: 'open' },
                        { id: 'fl_1', month: 'Next Month', date: this.getOffsetISO(21), blockTime: '10:00', endTime: '', type: 'task', source: 'Future Log', text: 'Book summer train tickets & accommodation', status: 'open' },
                        { id: 'fl_2', month: 'Q2 / Later', date: '', blockTime: '', endTime: '', type: 'task', source: 'Future Log', text: 'Annual car service & MOT check', status: 'open' },
                        { id: 'fl_3', month: 'Someday', date: '', blockTime: '', endTime: '', type: 'task', source: 'Someday', text: 'Learn sourdough baking from scratch', status: 'open' }
                    ],
                    habits: [
                        { id: 'hb_1', name: 'Hydration (2L)', icon: '💧', checks: { [today]: true, [this.getOffsetISO(-1)]: true, [this.getOffsetISO(-2)]: true } },
                        { id: 'hb_2', name: '20m Movement / Walk', icon: '🚶', checks: { [this.getOffsetISO(-1)]: true } },
                        { id: 'hb_3', name: 'Read 15 Pages', icon: '📖', checks: { [today]: true } },
                        { id: 'hb_4', name: 'Screen-Free Wind Down', icon: '🕯️', checks: {} }
                    ],
                    moods: {
                        [today]: [
                            { id: 'md_1', time: '08:45', mood: '🙂 Calm & Focused', energy: 4, note: 'Steady morning momentum.' }
                        ],
                        [this.getOffsetISO(-1)]: [
                            { id: 'md_2', time: '09:15', mood: '😄 Energized', energy: 5, note: 'Great deep work session in the morning.' },
                            { id: 'md_3', time: '19:30', mood: '🙂 Calm & Focused', energy: 4, note: 'Good walk & tidy shutdown.' }
                        ],
                        [this.getOffsetISO(-2)]: [
                            { id: 'md_4', time: '10:00', mood: '😐 Steady', energy: 3, note: 'Quiet admin & catch-up day.' }
                        ]
                    },
                    moments: [
                        { id: 'mm_1', date: today, time: '12:30', valence: 'happy', emoji: '😊', label: 'Happy Moment', reason: 'Good focus session' }
                    ],
                    joyJar: [
                        { id: 'jj_1', date: this.getOffsetISO(-3), time: '16:20', reason: 'Laughing together at the park after school' }
                    ],
                    journalPin: '1234',
                    journalUnlocked: false,
                    journalEntries: [
                        { id: 'jn_1', date: today, title: 'Brain Dump & Clarity Check', body: 'Keeping today anchored around just three meaningful priorities makes everything feel much lighter and more achievable.' }
                    ],
                    films: [
                        {
                            id: 'fm_1',
                            title: 'Anatomy of a Fall',
                            director: 'Justine Triet',
                            year: '2023',
                            poster: '',
                            synopsis: 'A woman is suspected of her husband’s murder after he falls from their isolated chalet, and their blind son faces a moral dilemma as the sole witness.',
                            watchedDate: today,
                            rating: 5,
                            status: 'watched',
                            notes: 'Razor-sharp courtroom tension and unforgettable sound design.'
                        },
                        {
                            id: 'fm_2',
                            title: 'Past Lives',
                            director: 'Celine Song',
                            year: '2023',
                            poster: '',
                            synopsis: 'Nora and Hae Sung, two deeply connected childhood friends, are wrest apart after Nora’s family emigrates from South Korea, reuniting decades later in New York.',
                            watchedDate: this.getOffsetISO(-35),
                            rating: 5,
                            status: 'watched',
                            notes: 'Quiet, deeply moving reflection on memory and timing.'
                        },
                        {
                            id: 'fm_3',
                            title: 'Dune: Part Two',
                            director: 'Denis Villeneuve',
                            year: '2024',
                            poster: '',
                            synopsis: 'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.',
                            watchedDate: '',
                            rating: 0,
                            status: 'watchlist',
                            notes: 'Save for a cinema-quality evening watch.'
                        }
                    ],
                    books: [
                        {
                            id: 'bk_1',
                            title: 'The Bullet Journal Method',
                            author: 'Ryder Carroll',
                            year: '2018',
                            cover: '',
                            synopsis: 'A practical guide to tracking the past, ordering the present, and designing the future through intentional analog and digital note-taking.',
                            startedDate: this.getOffsetISO(-10),
                            finishedDate: today,
                            format: 'book',
                            rating: 5,
                            status: 'read',
                            notes: 'Great reminder to keep daily capture light and purposeful.'
                        },
                        {
                            id: 'bk_2',
                            title: 'Atomic Habits',
                            author: 'James Clear',
                            year: '2018',
                            cover: '',
                            synopsis: 'An easy and proven way to build good habits and break bad ones through small, repeatable daily adjustments.',
                            startedDate: '',
                            finishedDate: '',
                            format: 'kindle',
                            rating: 0,
                            status: 'toread',
                            notes: 'Good companion to the Habit & Routine spreads.'
                        }
                    ],
                    collections: [
                        {
                            id: 'col_1',
                            title: 'Books & Articles to Read',
                            icon: '📚',
                            items: [
                                { id: 'ci_1', text: 'The Bullet Journal Method — Ryder Carroll', done: true },
                                { id: 'ci_2', text: 'How to Keep House While Drowning — KC Davis', done: false }
                            ]
                        },
                        {
                            id: 'col_2',
                            title: 'Gift & Meal Ideas',
                            icon: '🎁',
                            items: [
                                { id: 'ci_3', text: 'Roasted halloumi & Mediterranean veg traybake', done: false },
                                { id: 'ci_4', text: 'Pour-over coffee dripper set', done: false }
                            ]
                        }
                    ]
                };
            },

            loadState() {
                try {
                    const raw = localStorage.getItem(this.STORAGE_KEY);
                    if (raw) {
                        const parsed = JSON.parse(raw);
                        const def = this.getDefaultState();
                        this.state = { ...def, ...parsed };
                        if (!Array.isArray(this.state.bullets)) this.state.bullets = def.bullets;
                        if (!Array.isArray(this.state.projects)) this.state.projects = def.projects;
                        this.state.projects.forEach(p => {
                            if (!Array.isArray(p.milestones)) p.milestones = [];
                            if (!Array.isArray(p.resources)) p.resources = [];
                        });
                        if (!Array.isArray(this.state.routines)) this.state.routines = def.routines;
                        this.state.routines.forEach(rt => {
                            if (!rt.title) rt.title = 'Routine Stack';
                            const vis = this.getRoutineVisualMeta(rt);
                            rt.glyphKey = vis.glyphKey;
                            rt.orbBg = vis.orbBg;
                            rt.orbGlow = vis.orbGlow;
                            rt.accent = vis.accent;
                            if (typeof rt.expanded !== 'boolean') rt.expanded = false;
                            if (Array.isArray(rt.steps)) {
                                rt.steps.forEach((st, idx) => {
                                    if (typeof st.minutes !== 'number' || st.minutes < 1) st.minutes = 3;
                                    const rawLabel = st.label ?? st.text ?? st.title ?? st.name ?? '';
                                    st.label = String(rawLabel).trim() || `Routine step ${idx + 1}`;
                                });
                            }
                        });
                        if (!Array.isArray(this.state.habits)) this.state.habits = def.habits;
                        if (!Array.isArray(this.state.films)) this.state.films = def.films;
                        if (!Array.isArray(this.state.books)) this.state.books = def.books;
                        if (!Array.isArray(this.state.collections)) this.state.collections = def.collections;
                        if (!Array.isArray(this.state.inboxItems)) this.state.inboxItems = def.inboxItems;
                        if (!Array.isArray(this.state.futureLogs)) this.state.futureLogs = def.futureLogs;
                        this.state.futureLogs.forEach(fl => {
                            if (!Array.isArray(fl.prepSteps)) fl.prepSteps = [];
                            if (typeof fl.yearly !== 'boolean') fl.yearly = false;
                        });
                        if (!Array.isArray(this.state.journalEntries)) this.state.journalEntries = def.journalEntries;
                        if (!Array.isArray(this.state.moments)) this.state.moments = def.moments;
                        if (!Array.isArray(this.state.joyJar)) this.state.joyJar = def.joyJar;
                        if (!this.state.preferences || typeof this.state.preferences !== 'object') {
                            this.state.preferences = this.getDefaultPreferences();
                        }
                        if (!this.state.moods || typeof this.state.moods !== 'object') {
                            this.state.moods = def.moods;
                        } else {
                            Object.keys(this.state.moods).forEach(dt => {
                                const val = this.state.moods[dt];
                                if (val && !Array.isArray(val)) {
                                    this.state.moods[dt] = [{
                                        id: val.id || this.uid(),
                                        time: val.time || '09:00',
                                        mood: val.mood || '😐 Steady',
                                        energy: Number(val.energy) || 3,
                                        note: val.note || ''
                                    }];
                                } else if (!Array.isArray(val)) {
                                    this.state.moods[dt] = [];
                                }
                            });
                        }
                    } else {
                        this.state = this.getDefaultState();
                    }
                } catch (e) {
                    this.state = this.getDefaultState();
                }
            },

            getNowTimeHHMM() {
                const d = new Date();
                return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
            },

            getMoodListForDate(isoDate) {
                const raw = this.state.moods?.[isoDate];
                if (!raw) return [];
                const arr = Array.isArray(raw) ? raw : [raw];
                return [...arr].sort((a, b) => (a.time || '00:00').localeCompare(b.time || '00:00'));
            },

            getLatestMoodForDate(isoDate) {
                const list = this.getMoodListForDate(isoDate);
                return list.length ? list[list.length - 1] : null;
            },

            saveState() {
                this.state.updatedAt = Date.now();
                try { localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.state)); } catch (e) {}
                this.scheduleGithubGistPush();
            },

            buildHeuristicSmartAssist(taskText) {
                const txt = (taskText || '').trim();
                const qEnc = encodeURIComponent(txt);
                const isBuy = /\b(buy|order|purchase|shop|gift|chair|desk|soil|arm|cable|lamp|headphones|laptop|shoes|jacket|book|present|replace)\b/i.test(txt);
                const isComm = /\b(reply|email|message|text|call|phone|ring|chase|ask|confirm|rsvp|send|contact|follow up|schedule with)\b/i.test(txt);
                const isLearnOrHowTo = /\b(learn|how to|fix|repair|install|bake|cook|sourdough|setup|set up|tutorial|guide|workout|yoga|language|german|spanish|french)\b/i.test(txt);
                const isErrand = /\b(dentist|doctor|gp|mot|service|passport|renew|bank|post office|pharmacy|garden centre|station|airport|appointment|clinic)\b/i.test(txt);

                let category = 'Action Plan';
                let estimate = '~25m • 🟡 Steady';
                let snapshotLabel = 'Key Focus';
                let snapshotText = `Define "done" in 1 sentence and finish the first concrete step.`;
                let draftText = '';
                let standardSteps = [
                    `Gather the exact info or link needed for ${txt}`,
                    `Complete the core action in one 20-minute block`,
                    `Verify completion and tick off`
                ];
                let microSteps = [
                    `Open a blank tab or note for "${txt}"`,
                    `Spend 2 minutes writing down the first tiny step`,
                    `Do just that first 2-minute action right now`
                ];
                let links = [
                    { label: '🔎 Google', url: `https://www.google.com/search?q=${qEnc}`, badge: 'Web' },
                    { label: '▶ YouTube', url: `https://www.youtube.com/results?search_query=${qEnc}`, badge: 'Video' }
                ];

                if (isBuy) {
                    category = 'Buy & Compare';
                    estimate = '~15m • 🟢 Low Lift';
                    snapshotLabel = 'Buying Check';
                    snapshotText = 'Check UK stock, dimensions/compatibility, and 4★+ verified reviews before ordering.';
                    standardSteps = [
                        `Compare top 3 UK options & delivery times`,
                        `Check specs, size, and return policy`,
                        `Order chosen item & note delivery date`
                    ];
                    microSteps = [
                        `Open Google Shopping UK for "${txt}"`,
                        `Shortlist 2 options under budget`,
                        `Pick the winner and add to basket`
                    ];
                    links = [
                        { label: '🛒 Shopping UK', url: `https://www.google.com/search?tbm=shop&q=${qEnc}`, badge: 'Prices' },
                        { label: '📦 Amazon UK', url: `https://www.amazon.co.uk/s?k=${qEnc}`, badge: 'Store' },
                        { label: '▶ Reviews', url: `https://www.youtube.com/results?search_query=${qEnc}+review`, badge: 'Video' }
                    ];
                } else if (isComm) {
                    category = 'Quick Comms';
                    estimate = '~10m • 🟢 Low Lift';
                    snapshotLabel = 'Ready-to-Send Draft';
                    snapshotText = 'Copy or tweak this concise message to send immediately.';
                    const recipientMatch = txt.match(/\b(?:to|with)\s+([A-Z][a-z]+)/);
                    const who = recipientMatch ? recipientMatch[1] : 'there';
                    draftText = `Hi ${who}, just following up regarding ${txt.replace(/^(reply to|email|message|call|chase|confirm)\s+/i, '')}. Could you let me know what works best on your side? Thanks!`;
                    standardSteps = [
                        `Copy and personalise the draft message above`,
                        `Send via email, text, or quick call`,
                        `Note any follow-up date if waiting on a reply`
                    ];
                    microSteps = [
                        `Tap Copy Draft above`,
                        `Open Gmail or Messages`,
                        `Paste, tweak 1 word, and hit Send`
                    ];
                    links = [
                        { label: '✉️ Open Gmail', url: 'https://mail.google.com/mail/u/0/#inbox?compose=new', badge: 'Mail' },
                        { label: '🔎 Search Contact', url: `https://www.google.com/search?q=${qEnc}`, badge: 'Web' }
                    ];
                } else if (isLearnOrHowTo) {
                    category = 'How-To & Skill';
                    estimate = '~30m • 🔴 High Focus';
                    snapshotLabel = 'Starter Approach';
                    snapshotText = 'Watch one concise walkthrough first, then run a 15-minute hands-on test.';
                    standardSteps = [
                        `Watch one 5–10 min beginner walkthrough`,
                        `Gather essential tools or ingredients`,
                        `Complete a 15-minute starter practice run`
                    ];
                    microSteps = [
                        `Open the top YouTube guide below`,
                        `Note down the 3 core steps`,
                        `Set up your workspace for 5 minutes`
                    ];
                    links = [
                        { label: '▶ Tutorials', url: `https://www.youtube.com/results?search_query=${qEnc}+tutorial+beginners`, badge: 'Video' },
                        { label: '📖 Step Guide', url: `https://www.google.com/search?q=${qEnc}+step+by+step+guide`, badge: 'Guide' }
                    ];
                } else if (isErrand) {
                    category = 'Errand & Visit';
                    estimate = '~45m • 🟡 Steady';
                    snapshotLabel = 'Prep Check';
                    snapshotText = 'Confirm opening hours, route travel time, and any ID or booking reference.';
                    standardSteps = [
                        `Check live opening hours & route on Maps`,
                        `Pack ID, booking ref, or payment method`,
                        `Leave 10 mins early for smooth transit`
                    ];
                    microSteps = [
                        `Tap Maps below to check travel time`,
                        `Put keys/ID by the front door`,
                        `Set a departure reminder`
                    ];
                    links = [
                        { label: '📍 Google Maps', url: `https://www.google.com/maps/search/?api=1&query=${qEnc}`, badge: 'Maps' },
                        { label: '🕒 Hours & Info', url: `https://www.google.com/search?q=${qEnc}+opening+hours`, badge: 'Info' }
                    ];
                }

                return {
                    category,
                    estimate,
                    snapshotLabel,
                    snapshotText,
                    draftText,
                    standardSteps,
                    microSteps,
                    links,
                    grounded: false
                };
            },

            async openSmartAssistModal(bulletId, forceRefresh = false) {
                this.closeFloatingMenu();
                this.collapseAllBullets();
                const isFuture = (this.state.futureLogs || []).some(x => x.id === bulletId);
                const b = isFuture
                    ? (this.state.futureLogs || []).find(x => x.id === bulletId)
                    : (this.state.bullets || []).find(x => x.id === bulletId);
                if (!b) return;

                const cacheKey = `${bulletId}:${b.text}`;
                const apiKey = this.getSavedGeminiKey();

                if (!forceRefresh && this.smartAssistCache[cacheKey]) {
                    this.renderSmartAssistModalContent(b, this.smartAssistCache[cacheKey], isFuture);
                    return;
                }

                const baseline = this.buildHeuristicSmartAssist(b.text);
                this.smartAssistCache[cacheKey] = baseline;
                this.smartAssistLoading = !!apiKey;
                this.renderSmartAssistModalContent(b, baseline, isFuture);

                if (!apiKey) return;

                try {
                    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${encodeURIComponent(apiKey)}`;
                    const loc = this.getPreferences().location || 'Nuneaton, UK';
                    const curr = this.getPreferences().currency || 'GBP £';
                    const prompt = `You are a concise, high-agency personal assistant in ${loc} (${curr}). Analyze this task: "${b.text}"${b.notes ? ` (Notes: ${b.notes})` : ''}.
Use Google Search grounding for real local prices, specs, hours, or tips. Keep text ultra-concise (zero fluff).
Return ONLY valid JSON matching:
{"category": "2-word label", "estimate": "~20m • 🟢 Low Lift", "snapshotLabel": "short header e.g. Top Specs & Price", "snapshotText": "1-2 crisp factual sentences", "draftText": "optional ready-to-send email/message if communication task, else empty string", "standardSteps": ["step 1", "step 2", "step 3"], "microSteps": ["2-min tiny step 1", "2-min tiny step 2", "2-min tiny step 3"], "youtubeQuery": "best youtube search query", "shoppingQuery": "best shopping query or empty"}`;

                    const res = await fetch(apiUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{ parts: [{ text: prompt }] }],
                            tools: [{ google_search: {} }],
                            generationConfig: { responseMimeType: 'application/json' }
                        })
                    });

                    if (res.ok) {
                        const data = await res.json();
                        const parsed = JSON.parse(data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
                        const qEnc = encodeURIComponent(b.text);
                        const customLinks = [...baseline.links];
                        if (parsed.youtubeQuery) {
                            customLinks.unshift({ label: '▶ Watch Guide', url: `https://www.youtube.com/results?search_query=${encodeURIComponent(parsed.youtubeQuery)}`, badge: 'Video' });
                        }
                        if (parsed.shoppingQuery) {
                            customLinks.unshift({ label: '🛒 Compare UK', url: `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(parsed.shoppingQuery || qEnc)}`, badge: 'Prices' });
                        }
                        const enriched = {
                            category: parsed.category || baseline.category,
                            estimate: parsed.estimate || baseline.estimate,
                            snapshotLabel: parsed.snapshotLabel || baseline.snapshotLabel,
                            snapshotText: parsed.snapshotText || baseline.snapshotText,
                            draftText: parsed.draftText || baseline.draftText,
                            standardSteps: Array.isArray(parsed.standardSteps) && parsed.standardSteps.length ? parsed.standardSteps : baseline.standardSteps,
                            microSteps: Array.isArray(parsed.microSteps) && parsed.microSteps.length ? parsed.microSteps : baseline.microSteps,
                            links: customLinks.slice(0, 4),
                            grounded: true
                        };
                        this.smartAssistCache[cacheKey] = enriched;
                    }
                } catch (e) {
                } finally {
                    this.smartAssistLoading = false;
                    if (!document.getElementById('modal-backdrop')?.classList.contains('hidden')) {
                        this.renderSmartAssistModalContent(b, this.smartAssistCache[cacheKey], isFuture);
                    }
                }
            },

            renderSmartAssistModalContent(b, assist, isFuture = false) {
                const steps = this.smartAssistGranularity === 'micro' ? (assist.microSteps || []) : (assist.standardSteps || []);
                const hasKey = !!this.getSavedGeminiKey();

                this.openModal(`
                    <div class="space-y-4">
                        <div class="flex items-start justify-between gap-2">
                            <div class="min-w-0">
                                <div class="flex flex-wrap items-center gap-1.5 mb-1">
                                    <span class="px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[10px] font-bold uppercase tracking-wider">✦ ${this.escapeHtml(assist.category)}</span>
                                    <span class="px-2.5 py-0.5 rounded-full bg-white/85 text-slate-700 text-[10px] font-semibold border border-white">${this.escapeHtml(assist.estimate)}</span>
                                    ${assist.grounded ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">🌐 Live Grounded</span>` : ''}
                                </div>
                                <h2 class="text-base sm:text-lg font-bold text-slate-900 leading-snug break-words">${this.escapeHtml(b.text)}</h2>
                            </div>
                            <button type="button" onclick="app.closeModal()" class="w-8 h-8 rounded-full liquid-pill text-slate-600 flex items-center justify-center shrink-0">✕</button>
                        </div>

                        ${this.smartAssistLoading ? `
                            <div class="liquid-panel rounded-2xl px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium text-sky-800">
                                <span class="animate-spin">✦</span>
                                <span>Checking live details &amp; tailoring steps...</span>
                            </div>` : ''}

                        <div class="liquid-panel rounded-2xl p-3.5 space-y-1">
                            <span class="text-[10px] font-bold uppercase tracking-wider text-slate-500">${this.escapeHtml(assist.snapshotLabel)}</span>
                            <p class="text-xs sm:text-sm text-slate-800 leading-relaxed">${this.escapeHtml(assist.snapshotText)}</p>
                        </div>

                        ${assist.draftText ? `
                            <div class="liquid-panel rounded-2xl p-3.5 space-y-2">
                                <div class="flex items-center justify-between">
                                    <span class="text-[10px] font-bold uppercase tracking-wider text-indigo-700">✉️ Ready-to-Send Draft</span>
                                    <button type="button" onclick="app.copySmartAssistDraft('${b.id}')" class="px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-800 text-[11px] font-semibold">Copy Draft</button>
                                </div>
                                <p id="smart-draft-txt-${b.id}" class="text-xs text-slate-800 bg-white/80 p-2.5 rounded-xl border border-white leading-relaxed">${this.escapeHtml(assist.draftText)}</p>
                            </div>` : ''}

                        <div class="space-y-2">
                            <div class="flex items-center justify-between gap-2">
                                <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Action Breakdown</span>
                                <div class="inline-flex rounded-full bg-white/75 p-0.5 border border-white text-[11px] font-semibold">
                                    <button type="button" onclick="app.smartAssistGranularity='standard'; app.openSmartAssistModal('${b.id}');"
                                        class="px-2.5 py-0.5 rounded-full transition ${this.smartAssistGranularity === 'standard' ? 'bg-slate-900 text-white' : 'text-slate-600'}">Standard</button>
                                    <button type="button" onclick="app.smartAssistGranularity='micro'; app.openSmartAssistModal('${b.id}');"
                                        class="px-2.5 py-0.5 rounded-full transition ${this.smartAssistGranularity === 'micro' ? 'bg-slate-900 text-white' : 'text-slate-600'}">2-Min Micro</button>
                                </div>
                            </div>
                            <div class="space-y-1.5">
                                ${steps.map((st, idx) => `
                                    <div class="liquid-panel rounded-xl px-3 py-2 text-xs font-medium text-slate-800 flex items-center gap-2">
                                        <span class="w-5 h-5 rounded-full bg-white text-slate-700 text-[10px] font-bold flex items-center justify-center shrink-0">${idx + 1}</span>
                                        <span>${this.escapeHtml(st)}</span>
                                    </div>`).join('')}
                            </div>
                            ${!isFuture ? `
                                <button type="button" onclick="app.applySmartAssistSteps('${b.id}')" class="w-full py-2.5 rounded-2xl liquid-accent text-white text-xs font-semibold">
                                    + Add Steps to Task Checklist
                                </button>` : ''}
                        </div>

                        <div class="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/60">
                            <div class="flex flex-wrap gap-1.5">
                                ${(assist.links || []).map(l => `
                                    <a href="${this.escapeHtml(l.url)}" target="_blank" rel="noopener"
                                        class="px-3 py-1.5 rounded-xl liquid-pill text-xs font-semibold text-sky-800">
                                        ${this.escapeHtml(l.label)} ↗
                                    </a>`).join('')}
                            </div>
                            ${hasKey ? `<button type="button" onclick="app.openSmartAssistModal('${b.id}', true)" class="px-3 py-1.5 rounded-xl liquid-pill text-xs font-semibold text-slate-700">↻ Refresh</button>` : ''}
                        </div>
                    </div>
                `);
            },

            applySmartAssistSteps(bulletId) {
                const b = (this.state.bullets || []).find(x => x.id === bulletId);
                if (!b) return;
                const assist = this.smartAssistCache[`${bulletId}:${b.text}`] || this.buildHeuristicSmartAssist(b.text);
                const steps = this.smartAssistGranularity === 'micro' ? assist.microSteps : assist.standardSteps;
                if (!Array.isArray(b.subtasks)) b.subtasks = [];
                steps.forEach(txt => {
                    if (!b.subtasks.some(s => s.text === txt)) {
                        b.subtasks.push({ id: this.uid(), text: txt, done: false });
                    }
                });
                this.expandedBulletIds = { [b.id]: true };
                this.saveState();
                this.closeModal();
                this.render();
                this.showToast('Added steps to task checklist');
            },

            copySmartAssistDraft(bulletId) {
                const el = document.getElementById(`smart-draft-txt-${bulletId}`);
                const txt = el ? el.textContent : '';
                if (!txt) return;
                const ta = document.createElement('textarea');
                ta.value = txt;
                document.body.appendChild(ta);
                ta.select();
                try { document.execCommand('copy'); } catch (e) {}
                document.body.removeChild(ta);
                this.showToast('Draft copied to clipboard');
            },

            renderDailyBriefingModal(data) {
                const hasKey = !!this.getSavedGeminiKey();
                this.openModal(`
                    <div class="space-y-4">
                        <div class="flex items-start justify-between gap-2">
                            <div>
                                <div class="flex items-center gap-1.5 mb-1">
                                    <span class="px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[10px] font-bold uppercase tracking-wider">🧭 Day Architect</span>
                                    ${data.grounded
                                        ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">🌐 Live ${this.escapeHtml(this.getPreferences().location || 'Local')} Weather</span>`
                                        : (!hasKey ? `<button type="button" onclick="app.openApiSettingsModal()" class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">⚡ Link API for Live Weather</button>` : '')}
                                </div>
                                <h2 class="text-lg font-bold text-slate-900">Energy-Matched Daily Briefing</h2>
                            </div>
                            <button type="button" onclick="app.closeModal()" class="w-8 h-8 rounded-full liquid-pill text-slate-600 flex items-center justify-center">✕</button>
                        </div>

                        ${this.dailyBriefingLoading ? `
                            <div class="liquid-panel rounded-2xl px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium text-sky-800">
                                <span class="animate-spin">✦</span>
                                <span>Checking local weather &amp; balancing your energy...</span>
                            </div>` : ''}

                        <div class="liquid-panel rounded-2xl p-3.5 space-y-1.5">
                            <div class="text-xs font-bold text-sky-800">🌤️ ${this.escapeHtml(data.weatherHeadline)}</div>
                            <p class="text-xs sm:text-sm text-slate-800 leading-relaxed">${this.escapeHtml(data.strategy)}</p>
                        </div>

                        <div class="space-y-2">
                            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1">Recommended Time Blocks</span>
                            ${(data.schedule && data.schedule.length) ? data.schedule.map(slot => `
                                <div class="liquid-panel rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                                    <div class="flex items-center gap-2.5 min-w-0">
                                        <span class="px-2 py-1 rounded-lg bg-slate-900 text-white font-mono text-[11px] font-bold shrink-0">${this.escapeHtml(slot.time)}</span>
                                        <div class="min-w-0">
                                            <p class="font-semibold text-slate-900 truncate">${this.escapeHtml(slot.title)}</p>
                                            <p class="text-[11px] text-slate-500 truncate">${this.escapeHtml(slot.reason || '')}</p>
                                        </div>
                                    </div>
                                </div>
                            `).join('') : `<p class="text-xs text-slate-500 px-1">No open tasks to schedule today.</p>`}
                        </div>

                        <div class="flex items-center justify-between gap-2 pt-1">
                            ${hasKey ? `<button type="button" onclick="app.openDailyBriefingModal(true)" class="px-3.5 py-2 rounded-2xl liquid-pill text-xs font-semibold text-slate-700">↻ Refresh</button>` : '<span></span>'}
                            ${(data.schedule && data.schedule.length) ? `
                                <button type="button" onclick="app.applyRecommendedDaySchedule()" class="px-5 py-2.5 rounded-2xl liquid-accent text-white text-xs font-semibold">
                                    ✨ Apply Recommended Schedule
                                </button>` : ''}
                        </div>
                    </div>
                `);
            },

            applyRecommendedDaySchedule() {
                const sched = this.dailyBriefingData?.schedule || [];
                let applied = 0;
                sched.forEach(slot => {
                    const b = (this.state.bullets || []).find(x => x.id === slot.id)
                        || (this.state.futureLogs || []).find(x => x.id === slot.id);
                    if (b && slot.time) {
                        b.blockTime = slot.time;
                        applied++;
                    }
                });
                this.saveState();
                this.closeModal();
                this.activeTodayCardIndex = 2;
                this.render();
                this.showToast(`Applied ${applied} time blocks to your Timeline`);
            },

            buildCrossSpreadCorrelationDataset() {
                const habits = this.state.habits || [];
                const bullets = this.state.bullets || [];
                const last30 = Array.from({ length: 30 }, (_, i) => this.getOffsetISO(i - 29));

                const dailyTimeline = last30.map(date => {
                    const completedHabits = habits.filter(h => !!(h.checks && h.checks[date])).map(h => h.name);
                    const checkIns = this.getMoodListForDate(date);
                    const dayBullets = bullets.filter(b => b.date === date);
                    const tasksDone = dayBullets.filter(b => b.status === 'done').length;
                    const tasksTotal = dayBullets.length;
                    const avgDayEnergy = checkIns.length
                        ? Number((checkIns.reduce((s, c) => s + (Number(c.energy) || 3), 0) / checkIns.length).toFixed(2))
                        : null;
                    const morningCheck = checkIns.find(c => (c.time || '12:00') < '12:00') || checkIns[0] || null;
                    const eveningCheck = checkIns.length > 1 ? checkIns[checkIns.length - 1] : null;
                    const energyDelta = (morningCheck && eveningCheck)
                        ? Number(eveningCheck.energy || 3) - Number(morningCheck.energy || 3)
                        : null;

                    return {
                        date,
                        completedHabits,
                        checkIns,
                        avgDayEnergy,
                        energyDelta,
                        tasksDone,
                        tasksTotal,
                        completionRatePct: tasksTotal ? Math.round((tasksDone / tasksTotal) * 100) : null
                    };
                }).filter(d => d.completedHabits.length || d.checkIns.length || d.tasksTotal > 0);

                const habitImpact = habits.map(h => {
                    const stats = this.computeHabitStats(h);
                    const withDays = dailyTimeline.filter(d => d.completedHabits.includes(h.name));
                    const withoutDays = dailyTimeline.filter(d => !d.completedHabits.includes(h.name));

                    const withEnergies = withDays.filter(d => d.avgDayEnergy !== null).map(d => d.avgDayEnergy);
                    const withoutEnergies = withoutDays.filter(d => d.avgDayEnergy !== null).map(d => d.avgDayEnergy);
                    const avgEnergyWith = withEnergies.length
                        ? Number((withEnergies.reduce((a, b) => a + b, 0) / withEnergies.length).toFixed(1))
                        : null;
                    const avgEnergyWithout = withoutEnergies.length
                        ? Number((withoutEnergies.reduce((a, b) => a + b, 0) / withoutEnergies.length).toFixed(1))
                        : null;

                    const withComp = withDays.filter(d => d.completionRatePct !== null).map(d => d.completionRatePct);
                    const avgCompletionWith = withComp.length
                        ? Math.round(withComp.reduce((a, b) => a + b, 0) / withComp.length)
                        : null;

                    return {
                        name: h.name,
                        icon: h.icon,
                        currentStreak: stats.currentStreak,
                        bestStreak: stats.bestStreak,
                        rate30: stats.rate30,
                        recentCheckedDates: stats.checkedDates.slice(0, 30),
                        avgEnergyWith,
                        avgEnergyWithout,
                        avgCompletionWith
                    };
                });

                return { habitImpact, dailyTimeline };
            },

            buildHeuristicPatternOracle() {
                const bullets = this.state.bullets || [];
                const { habitImpact, dailyTimeline } = this.buildCrossSpreadCorrelationDataset();
                const allCheckIns = dailyTimeline.flatMap(d => d.checkIns);

                const bestEnergyHabit = [...habitImpact]
                    .filter(h => h.avgEnergyWith !== null)
                    .sort((a, b) => (b.avgEnergyWith || 0) - (a.avgEnergyWith || 0))[0];

                const multiCheckDays = dailyTimeline.filter(d => d.checkIns.length >= 2);
                const avgIntradayDelta = multiCheckDays.length
                    ? (multiCheckDays.reduce((s, d) => s + (d.energyDelta || 0), 0) / multiCheckDays.length).toFixed(1)
                    : null;

                const migratedCount = bullets.filter(b => b.status === 'migrated').length;
                const doneCount = bullets.filter(b => b.status === 'done').length;
                const avgEnergy = allCheckIns.length
                    ? (allCheckIns.reduce((s, m) => s + (Number(m.energy) || 3), 0) / allCheckIns.length).toFixed(1)
                    : '3.5';

                return {
                    headline: `Avg Energy ${avgEnergy}/5 across ${allCheckIns.length} Check-In(s) • ${doneCount} Completed Bullets`,
                    insights: [
                        bestEnergyHabit
                            ? `${bestEnergyHabit.icon} On days you check off "${bestEnergyHabit.name}", your average energy is ${bestEnergyHabit.avgEnergyWith}/5${bestEnergyHabit.avgEnergyWithout !== null ? ` (vs ${bestEnergyHabit.avgEnergyWithout}/5 without)` : ''}${bestEnergyHabit.avgCompletionWith !== null ? ` with ${bestEnergyHabit.avgCompletionWith}% task completion` : ''}.`
                            : 'Check off habits alongside mood check-ins to reveal which habits boost your daily energy.',
                        multiCheckDays.length
                            ? `Across ${multiCheckDays.length} day(s) with multiple check-ins, your energy shifts by an average of ${Number(avgIntradayDelta) >= 0 ? '+' : ''}${avgIntradayDelta} pts from morning to evening.`
                            : 'Log both a morning and evening mood check-in to track how early energy shapes your evening wind-down.',
                        migratedCount > 0
                            ? `You have ${migratedCount} migrated task(s). Try breaking recurring tasks into 2-minute micro-steps via Smart Assist.`
                            : 'Zero stale task migrations—your daily task scoping is well balanced.'
                    ],
                    adjustments: [
                        'Log a quick morning check-in before 10:00 and an evening check-in after 19:00 to map intraday energy dips',
                        'Anchor your highest-impact habit early on days you start at Energy ≤ 3/5',
                        'Run the 2-minute Evening Sweep before bed to close open loops'
                    ],
                    aiGenerated: false
                };
            },

            async generatePatternOracle() {
                const apiKey = this.getSavedGeminiKey();
                if (!apiKey) {
                    this.oracleData = this.buildHeuristicPatternOracle();
                    this.render();
                    this.showToast('Generated cross-spread summary');
                    return;
                }

                this.oracleLoading = true;
                this.render();

                try {
                    const { habitImpact, dailyTimeline } = this.buildCrossSpreadCorrelationDataset();
                    const summaryPayload = {
                        habitImpactAndExactDates: habitImpact,
                        dayByDayTimelineWithIntradayCheckIns: dailyTimeline,
                        bullets: (this.state.bullets || []).slice(0, 45).map(b => ({
                            date: b.date, type: b.type, status: b.status, text: b.text, energy: b.energy, pinned: b.pinned
                        })),
                        recentJournalTitles: (this.state.journalEntries || []).slice(0, 5).map(j => j.title)
                    };

                    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${encodeURIComponent(apiKey)}`;
                    const prompt = `Analyze this user's Bullet Journal data across exact per-date Habit completions, timestamped intraday Mood/Energy check-ins, Daily Bullets completion rates, and Journal entries.
Data:
${JSON.stringify(summaryPayload)}

Return ONLY valid JSON:
{"headline": "1 crisp summary stat line", "insights": ["pattern 1", "pattern 2", "pattern 3"], "adjustments": ["concrete tweak 1", "concrete tweak 2", "concrete tweak 3"]}`;

                    const res = await fetch(apiUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{ parts: [{ text: prompt }] }],
                            generationConfig: { responseMimeType: 'application/json' }
                        })
                    });

                    if (res.ok) {
                        const data = await res.json();
                        const parsed = JSON.parse(data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
                        this.oracleData = {
                            headline: parsed.headline || 'Cross-Spread Pattern Analysis',
                            insights: Array.isArray(parsed.insights) ? parsed.insights : [],
                            adjustments: Array.isArray(parsed.adjustments) ? parsed.adjustments : [],
                            aiGenerated: true
                        };
                    } else {
                        this.oracleData = this.buildHeuristicPatternOracle();
                    }
                } catch (e) {
                    this.oracleData = this.buildHeuristicPatternOracle();
                } finally {
                    this.oracleLoading = false;
                    this.render();
                }
            },

            openEveningSweepModal() {
                const today = this.state.selectedDate || this.getTodayISO();
                const existingMood = this.getLatestMoodForDate(today) || { mood: '🙂 Calm & Focused', energy: 4 };
                this.eveningSweepState = {
                    stepIndex: 0,
                    decisions: {},
                    reflection: '',
                    mood: existingMood.mood || '🙂 Calm & Focused',
                    energy: existingMood.energy || 4,
                    saving: false,
                    completedSummary: null
                };
                this.renderEveningSweepModal();
            },

            renderEveningSweepModal() {
                const today = this.state.selectedDate || this.getTodayISO();
                const openTasks = (this.state.bullets || []).filter(b => b.date === today && b.status === 'open' && b.type === 'task');
                const st = this.eveningSweepState;

                if (st.completedSummary) {
                    this.openModal(`
                        <div class="space-y-4 text-center">
                            <div class="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl mx-auto">🌙</div>
                            <div>
                                <h2 class="text-lg font-bold text-slate-900">Evening Sweep Complete</h2>
                                <p class="text-xs text-slate-600 mt-0.5">${this.escapeHtml(st.completedSummary.statsLine)}</p>
                            </div>
                            <div class="liquid-panel rounded-2xl p-4 text-left space-y-1.5">
                                <span class="text-[10px] font-bold uppercase tracking-wider text-indigo-700">Saved to Private Journal</span>
                                <p class="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">${this.escapeHtml(st.completedSummary.journalText)}</p>
                            </div>
                            <div class="flex justify-center gap-2">
                                <button type="button" onclick="app.closeModal(); app.setView('journal');" class="px-4 py-2 rounded-2xl liquid-pill text-xs font-semibold text-slate-800">View Journal</button>
                                <button type="button" onclick="app.closeModal()" class="px-5 py-2 rounded-2xl liquid-accent text-white text-xs font-semibold">Done</button>
                            </div>
                        </div>
                    `);
                    return;
                }

                this.openModal(`
                    <div class="space-y-4">
                        <div class="flex items-center justify-between gap-2">
                            <div>
                                <h2 class="text-lg font-bold text-slate-900">🌙 Evening Sweep &amp; Auto-Reflection</h2>
                                <p class="text-xs text-slate-600">Triage unfinished tasks &amp; log a 1-line wind-down into your Journal</p>
                            </div>
                            <button type="button" onclick="app.closeModal()" class="w-8 h-8 rounded-full liquid-pill text-slate-600 flex items-center justify-center">✕</button>
                        </div>

                        ${openTasks.length ? `
                            <div class="space-y-2">
                                <div class="flex items-center justify-between px-1">
                                    <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Unfinished Tasks Today (${openTasks.length})</span>
                                    <span class="text-[11px] text-slate-500">Choose what happens next</span>
                                </div>
                                <div class="space-y-2 max-h-56 overflow-y-auto pr-1">
                                    ${openTasks.map(t => {
                                        const choice = st.decisions[t.id] || 'tomorrow';
                                        return `
                                            <div class="liquid-panel rounded-2xl p-3 space-y-2 text-xs">
                                                <p class="font-semibold text-slate-900">${this.escapeHtml(t.text)}</p>
                                                <div class="grid grid-cols-4 gap-1.5">
                                                    ${[
                                                        { id: 'tomorrow', label: '› Tomorrow' },
                                                        { id: 'future', label: '‹ Future' },
                                                        { id: 'done', label: '✓ Done' },
                                                        { id: 'drop', label: '✕ Drop' }
                                                    ].map(opt => `
                                                        <button type="button" onclick="app.setEveningTaskDecision('${t.id}', '${opt.id}')"
                                                            class="py-1.5 px-2 rounded-xl text-[11px] font-semibold transition ${
                                                                choice === opt.id ? 'bg-slate-900 text-white shadow-2xs' : 'bg-white/80 text-slate-700 hover:bg-white'
                                                            }">
                                                            ${opt.label}
                                                        </button>`).join('')}
                                                </div>
                                            </div>`;
                                    }).join('')}
                                </div>
                            </div>
                        ` : `
                            <div class="liquid-panel rounded-2xl p-3.5 text-center text-xs font-medium text-emerald-800">
                                ✨ All tasks for today are already wrapped up!
                            </div>
                        `}

                        <div class="liquid-panel rounded-2xl p-3.5 space-y-2.5">
                            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Quick Wind-Down Check-In</span>
                            <div class="grid grid-cols-2 gap-2">
                                <select onchange="app.eveningSweepState.mood=this.value" class="px-3 py-2 text-xs liquid-input rounded-xl">
                                    ${['🙂 Calm & Focused', '😄 Energized', '😐 Steady', '😕 Tired / Foggy', '😣 Overwhelmed'].map(m =>
                                        `<option value="${m}" ${st.mood === m ? 'selected' : ''}>${m}</option>`).join('')}
                                </select>
                                <select onchange="app.eveningSweepState.energy=Number(this.value)" class="px-3 py-2 text-xs liquid-input rounded-xl">
                                    ${[5, 4, 3, 2, 1].map(lvl =>
                                        `<option value="${lvl}" ${Number(st.energy) === lvl ? 'selected' : ''}>Evening Energy: ${lvl}/5</option>`).join('')}
                                </select>
                            </div>
                            <textarea rows="2" oninput="app.eveningSweepState.reflection=this.value"
                                placeholder="One win, gratitude, or thought from today (optional — AI will polish it into a Journal entry)..."
                                class="w-full px-3 py-2 text-xs liquid-input rounded-xl">${this.escapeHtml(st.reflection)}</textarea>
                        </div>

                        <div class="flex justify-end gap-2">
                            <button type="button" onclick="app.closeModal()" class="px-4 py-2 rounded-2xl liquid-pill text-xs font-semibold text-slate-700">Cancel</button>
                            <button type="button" onclick="app.completeEveningSweep()" ${st.saving ? 'disabled' : ''}
                                class="px-5 py-2.5 rounded-2xl liquid-accent text-white text-xs font-semibold disabled:opacity-60">
                                ${st.saving ? '✦ Wrapping up day...' : '🌙 Complete Sweep & Log Journal'}
                            </button>
                        </div>
                    </div>
                `);
            },

            setEveningTaskDecision(taskId, decision) {
                this.eveningSweepState.decisions[taskId] = decision;
                this.renderEveningSweepModal();
            },

            async completeEveningSweep() {
                const today = this.state.selectedDate || this.getTodayISO();
                const tomorrow = this.getOffsetISO(1);
                const st = this.eveningSweepState;
                st.saving = true;
                this.renderEveningSweepModal();

                const openTasks = (this.state.bullets || []).filter(b => b.date === today && b.status === 'open' && b.type === 'task');
                let migratedCount = 0;

                openTasks.forEach(t => {
                    const action = st.decisions[t.id] || 'tomorrow';
                    if (action === 'done') {
                        t.status = 'done';
                    } else if (action === 'tomorrow') {
                        t.status = 'migrated';
                        this.state.bullets.unshift({
                            ...t,
                            id: this.uid(),
                            date: tomorrow,
                            status: 'open',
                            blockTime: '',
                            endTime: ''
                        });
                        migratedCount++;
                    } else if (action === 'future') {
                        t.status = 'scheduled';
                        this.state.futureLogs.unshift({
                            id: this.uid(),
                            month: 'Next Month',
                            date: '',
                            blockTime: '',
                            endTime: '',
                            type: 'task',
                            source: 'Evening Sweep',
                            text: t.text,
                            status: 'open'
                        });
                    } else if (action === 'drop') {
                        this.state.bullets = this.state.bullets.filter(x => x.id !== t.id);
                    }
                });

                if (!Array.isArray(this.state.moods[today])) {
                    this.state.moods[today] = this.getMoodListForDate(today);
                }
                this.state.moods[today].push({
                    id: this.uid(),
                    time: this.getNowTimeHHMM(),
                    mood: st.mood,
                    energy: Number(st.energy) || 3,
                    note: st.reflection.trim() || 'Evening Sweep check-in'
                });

                const totalDoneToday = (this.state.bullets || []).filter(b => b.date === today && b.status === 'done').length;
                let journalBody = `Mood: ${st.mood} (Energy ${st.energy}/5) • Completed ${totalDoneToday} item(s) today, migrated ${migratedCount} to tomorrow.\n\n${st.reflection.trim() || 'Closed out the day calmly and set tomorrow up for a clean start.'}`;

                const apiKey = this.getSavedGeminiKey();
                if (apiKey && st.reflection.trim()) {
                    try {
                        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${encodeURIComponent(apiKey)}`;
                        const prompt = `Turn this quick evening check-in into a warm, concise 3-sentence Bullet Journal reflection entry.
Mood: ${st.mood} (${st.energy}/5), Completed tasks today: ${totalDoneToday}, Migrated to tomorrow: ${migratedCount}.
User note: "${st.reflection.trim()}"`;
                        const res = await fetch(apiUrl, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
                        });
                        if (res.ok) {
                            const data = await res.json();
                            const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
                            if (text) journalBody = text;
                        }
                    } catch (e) {}
                }

                this.state.journalEntries.unshift({
                    id: this.uid(),
                    date: today,
                    title: `Evening Reflection — ${this.formatNiceDate(today)}`,
                    body: journalBody
                });

                st.saving = false;
                st.completedSummary = {
                    statsLine: `${totalDoneToday} completed • ${migratedCount} migrated to tomorrow`,
                    journalText: journalBody
                };

                this.saveState();
                this.render();
                this.renderEveningSweepModal();
            },

            openMomentLogModal(reset = true) {
                if (reset) {
                    this.stopMomentVoiceDictation();
                    this.momentDraft = {
                        valence: 'happy',
                        reason: '',
                        isPrivate: false,
                        listening: false,
                        joyJarItem: null
                    };
                }
                const d = this.momentDraft;
                const isHappy = d.valence === 'happy';
                const joyCount = (this.state.joyJar || []).length;

                this.openModal(`
                    <div class="space-y-4">
                        <div class="flex items-center justify-between gap-2">
                            <div>
                                <h2 class="text-lg font-bold text-slate-900">Quick Moment Check-In</h2>
                                <p class="text-xs text-slate-600">Timestamped binary log • Kept separate from 1–5 Energy stats</p>
                            </div>
                            <button type="button" onclick="app.stopMomentVoiceDictation(); app.closeModal();" class="w-8 h-8 rounded-full liquid-pill text-slate-600 flex items-center justify-center">✕</button>
                        </div>

                        <div class="grid grid-cols-2 gap-3">
                            <button type="button" onclick="app.setMomentValence('happy')"
                                class="rounded-3xl p-4 sm:p-5 flex flex-col items-center justify-center gap-2 transition border ${
                                    isHappy
                                        ? 'bg-gradient-to-br from-amber-100/95 to-yellow-50/90 border-amber-400 shadow-md scale-[1.01]'
                                        : 'liquid-panel border-white/80 opacity-75 hover:opacity-100'
                                }">
                                <span class="text-4xl sm:text-5xl leading-none select-none">😊</span>
                                <span class="text-xs sm:text-sm font-bold text-slate-900">Happy Moment</span>
                            </button>

                            <button type="button" onclick="app.setMomentValence('sad')"
                                class="rounded-3xl p-4 sm:p-5 flex flex-col items-center justify-center gap-2 transition border ${
                                    !isHappy
                                        ? 'bg-gradient-to-br from-sky-100/95 to-slate-100/90 border-sky-400 shadow-md scale-[1.01]'
                                        : 'liquid-panel border-white/80 opacity-75 hover:opacity-100'
                                }">
                                <span class="text-4xl sm:text-5xl leading-none select-none">😢</span>
                                <span class="text-xs sm:text-sm font-bold text-slate-900">Sad Moment</span>
                            </button>
                        </div>

                        <div class="space-y-2">
                            <div class="flex items-center justify-between px-1">
                                <label for="moment-reason-input" class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Reason / Context</label>
                                <button type="button" onclick="app.toggleMomentVoiceDictation()"
                                    class="px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition ${
                                        d.listening ? 'bg-rose-600 text-white animate-pulse' : 'liquid-pill text-slate-800'
                                    }">
                                    <span>🎙️</span>
                                    <span>${d.listening ? 'Listening...' : 'Dictate'}</span>
                                </button>
                            </div>
                            <div class="flex flex-wrap gap-1.5">
                                ${(this.getPreferences().momentQuickChips || []).map(chip => `
                                    <button type="button" onclick="app.applyMomentQuickChip('${this.escapeHtml(chip).replace(/'/g, "\\'")}')"
                                        class="px-2.5 py-1 rounded-full liquid-pill text-[11px] font-medium text-slate-800 hover:scale-105 transition">
                                        ${this.escapeHtml(chip)}
                                    </button>`).join('')}
                            </div>
                            <textarea id="moment-reason-input" rows="3"
                                oninput="app.momentDraft.reason=this.value"
                                placeholder="Add a brief reason or note..."
                                class="w-full px-3.5 py-2.5 text-xs sm:text-sm liquid-input rounded-2xl text-slate-900 placeholder-slate-400 leading-relaxed">${this.escapeHtml(d.reason)}</textarea>
                        </div>

                        <div class="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                            <button type="button" onclick="app.toggleMomentPrivate()"
                                class="px-3 py-2 rounded-2xl text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                                    d.isPrivate ? 'bg-violet-100 text-violet-900 ring-1 ring-violet-300' : 'liquid-pill text-slate-700'
                                }">
                                <span>${d.isPrivate ? '🔒' : '🔓'}</span>
                                <span>${d.isPrivate ? 'Private (Journal Only)' : 'Keep Private'}</span>
                            </button>

                            <button type="button" onclick="app.drawFromJoyJar()"
                                class="px-3 py-2 rounded-2xl liquid-pill text-xs font-semibold text-amber-800 inline-flex items-center gap-1.5">
                                <span>✨</span>
                                <span>Joy Jar (${joyCount})</span>
                            </button>
                        </div>

                        ${d.joyJarItem ? `
                            <div class="rounded-2xl p-3.5 bg-gradient-to-r from-amber-50/95 to-yellow-50/90 border border-amber-200/80 space-y-1">
                                <div class="flex items-center justify-between">
                                    <span class="text-[10px] font-bold uppercase tracking-wider text-amber-800">✨ Saved Happy Moment • ${this.escapeHtml(d.joyJarItem.date)}</span>
                                    <button type="button" onclick="app.drawFromJoyJar()" class="text-[11px] font-semibold text-amber-900 hover:underline">Another ↻</button>
                                </div>
                                <p class="text-xs sm:text-sm font-medium text-slate-900 leading-relaxed">“${this.escapeHtml(d.joyJarItem.reason)}”</p>
                            </div>
                        ` : ''}

                        <div class="flex justify-end gap-2 pt-1">
                            <button type="button" onclick="app.stopMomentVoiceDictation(); app.closeModal();" class="px-4 py-2.5 rounded-2xl liquid-pill text-xs font-semibold text-slate-700">Cancel</button>
                            <button type="button" onclick="app.saveMomentLog()" class="px-5 py-2.5 rounded-2xl liquid-accent text-white text-xs font-semibold">
                                ✓ Save Moment
                            </button>
                        </div>
                    </div>
                `);
            },

            setMomentValence(valence) {
                this.momentDraft.valence = valence === 'sad' ? 'sad' : 'happy';
                this.openMomentLogModal(false);
            },

            applyMomentQuickChip(chipText) {
                const cur = (this.momentDraft.reason || '').trim();
                this.momentDraft.reason = cur ? `${cur} • ${chipText}` : chipText;
                this.openMomentLogModal(false);
            },

            toggleMomentPrivate() {
                this.momentDraft.isPrivate = !this.momentDraft.isPrivate;
                this.openMomentLogModal(false);
            },

            drawFromJoyJar() {
                const jar = this.state.joyJar || [];
                if (!jar.length) {
                    this.showToast('No happy moments saved in your Joy Jar yet');
                    return;
                }
                const currentId = this.momentDraft.joyJarItem?.id;
                const pool = jar.length > 1 ? jar.filter(x => x.id !== currentId) : jar;
                const pick = pool[Math.floor(Math.random() * pool.length)];
                this.momentDraft.joyJarItem = pick;
                this.openMomentLogModal(false);
            },

            toggleMomentVoiceDictation() {
                if (this.momentDraft.listening) {
                    this.stopMomentVoiceDictation();
                    this.openMomentLogModal(false);
                    return;
                }
                const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
                if (!SpeechRec) {
                    this.showToast('Voice dictation not supported in this browser');
                    return;
                }
                try {
                    const rec = new SpeechRec();
                    rec.lang = 'en-GB';
                    rec.continuous = false;
                    rec.interimResults = false;
                    this.momentSpeechRec = rec;
                    this.momentDraft.listening = true;
                    this.openMomentLogModal(false);

                    rec.onresult = (e) => {
                        const transcript = e.results?.[0]?.[0]?.transcript?.trim() || '';
                        if (transcript) {
                            const existing = (this.momentDraft.reason || '').trim();
                            this.momentDraft.reason = existing ? `${existing} ${transcript}` : transcript;
                        }
                    };
                    rec.onerror = () => {
                        this.momentDraft.listening = false;
                        this.openMomentLogModal(false);
                    };
                    rec.onend = () => {
                        this.momentDraft.listening = false;
                        if (!document.getElementById('modal-backdrop')?.classList.contains('hidden')) {
                            this.openMomentLogModal(false);
                        }
                    };
                    rec.start();
                } catch (err) {
                    this.momentDraft.listening = false;
                    this.openMomentLogModal(false);
                }
            },

            stopMomentVoiceDictation() {
                this.momentDraft.listening = false;
                try { if (this.momentSpeechRec) this.momentSpeechRec.stop(); } catch (e) {}
                this.momentSpeechRec = null;
            },

            saveMomentLog() {
                this.stopMomentVoiceDictation();
                const today = this.getTodayISO();
                const nowTime = this.getNowTimeHHMM();
                const isHappy = this.momentDraft.valence === 'happy';
                const reason = (document.getElementById('moment-reason-input')?.value ?? this.momentDraft.reason ?? '').trim();
                const isPrivate = !!this.momentDraft.isPrivate;
                const emoji = isHappy ? '😊' : '😢';
                const label = isHappy ? 'Happy Moment' : 'Sad Moment';

                if (isHappy && reason) {
                    if (!Array.isArray(this.state.joyJar)) this.state.joyJar = [];
                    this.state.joyJar.unshift({
                        id: this.uid(),
                        date: today,
                        time: nowTime,
                        reason
                    });
                }

                if (isPrivate) {
                    this.state.journalEntries.unshift({
                        id: this.uid(),
                        date: today,
                        title: `${emoji} ${label} (${nowTime})`,
                        body: reason || `${label} logged privately.`
                    });
                } else {
                    if (!Array.isArray(this.state.moments)) this.state.moments = [];
                    this.state.moments.unshift({
                        id: this.uid(),
                        date: today,
                        time: nowTime,
                        valence: isHappy ? 'happy' : 'sad',
                        emoji,
                        label,
                        reason
                    });
                }

                this.saveState();
                this.closeModal();
                this.render();
                this.showToast(isPrivate ? 'Saved privately to Journal' : `Logged ${emoji} ${label} at ${nowTime}`);
            },

            deleteMomentEntry(momentId) {
                this.state.moments = (this.state.moments || []).filter(m => m.id !== momentId);
                this.saveState();
                this.render();
                this.showToast('Moment removed');
            },

            parseNaturalTimeRange(rawText) {
                const to24 = (hStr, mStr, ampm) => {
                    let h = parseInt(hStr, 10);
                    const m = mStr ? parseInt(mStr, 10) : 0;
                    const mer = (ampm || '').toLowerCase().replace(/\./g, '');
                    if (mer === 'pm' && h < 12) h += 12;
                    if (mer === 'am' && h === 12) h = 0;
                    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
                };
                const rangeRegex = /\b(?:between|from)?\s*(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?\s*(?:and|to|-|–)\s*(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)\b/i;
                const m = rawText.match(rangeRegex);
                if (m) {
                    const endMer = m[6];
                    const startMer = m[3] || endMer;
                    const start24 = to24(m[1], m[2], startMer);
                    const end24 = to24(m[4], m[5], endMer);
                    const cleaned = rawText.replace(m[0], '').replace(/\s{2,}/g, ' ').trim();
                    return {
                        text: cleaned || rawText.trim(),
                        blockTime: start24,
                        endTime: end24
                    };
                }
                return { text: rawText.trim(), blockTime: '', endTime: '' };
            },

            addBulletItem(text, type = 'task', date = null, extra = {}) {
                const item = {
                    id: this.uid(),
                    date: date || this.state.selectedDate || this.getTodayISO(),
                    type,
                    status: 'open',
                    text,
                    priority: !!extra.priority,
                    pinned: !!extra.pinned,
                    energy: extra.energy || 'med',
                    blockTime: extra.blockTime || '',
                    endTime: extra.endTime || '',
                    duration: extra.duration || 30,
                    projectId: extra.projectId || '',
                    location: extra.location || '',
                    url: extra.url || '',
                    notes: extra.notes || '',
                    subtasks: Array.isArray(extra.subtasks) ? extra.subtasks : []
                };
                this.state.bullets.unshift(item);
                this.saveState();
                this.render();
                return item;
            },

            detectSmartHelpers(b) {
                const helpers = [];
                const txt = b.text || '';

                let mapQuery = (b.location || '').trim();
                if (!mapQuery) {
                    const placeMatch = txt.match(/\b(?:at|to|visit|near)\s+([A-Z][a-zA-Z0-9'&\s-]{2,32})/);
                    if (placeMatch) {
                        mapQuery = placeMatch[1].trim();
                    } else if (/\b(dentist|doctor|gp|pharmacy|chemist|supermarket|tesco|sainsbury|asda|aldi|lidl|gym|station|airport|post office|bank|garage|mot|garden centre|clinic|hospital|cafe|coffee|restaurant|cinema)\b/i.test(txt)) {
                        mapQuery = txt;
                    }
                }
                if (mapQuery) {
                    helpers.push({
                        label: '📍 Maps',
                        href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`,
                        tone: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                    });
                }

                let siteUrl = (b.url || '').trim();
                if (!siteUrl) {
                    const urlMatch = txt.match(/https?:\/\/[^\s]+/i);
                    if (urlMatch) siteUrl = urlMatch[0];
                }
                if (siteUrl) {
                    helpers.push({
                        label: '🌐 Website',
                        href: siteUrl,
                        tone: 'bg-indigo-100 text-indigo-800 hover:bg-indigo-200'
                    });
                }

                const phoneMatch = txt.match(/(?:\+44|0)\d[\d\s-]{7,13}/);
                if (phoneMatch) {
                    const tel = phoneMatch[0].replace(/[\s-]/g, '');
                    helpers.push({
                        label: '📞 Call',
                        href: `tel:${tel}`,
                        tone: 'bg-teal-100 text-teal-800 hover:bg-teal-200'
                    });
                }

                if (!siteUrl && /\b(book|order|buy|research|compare|check|renew|tickets|recipe)\b/i.test(txt)) {
                    helpers.push({
                        label: '🔎 Quick Search',
                        href: `https://www.google.com/search?q=${encodeURIComponent(txt)}`,
                        tone: 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                    });
                }

                if (b.blockTime) {
                    helpers.push({
                        label: '📅 GCal',
                        href: this.buildGoogleCalendarLink(b),
                        tone: 'bg-sky-100 text-sky-800 hover:bg-sky-200'
                    });
                }

                return helpers;
            },

            setBulletStatusDirect(id, status) {
                this.closeFloatingMenu();
                this.expandedBulletIds = {};
                const fl = (this.state.futureLogs || []).find(x => x.id === id);
                if (fl) {
                    fl.status = status;
                    if (status === 'migrated') {
                        fl.date = this.getOffsetISO(1);
                        fl.status = 'open';
                        this.showToast('Moved Future Log entry to Tomorrow');
                    } else if (status === 'done') {
                        this.showToast('Marked Future Log item complete');
                    }
                    this.saveState();
                    this.render();
                    return;
                }

                const b = this.state.bullets.find(x => x.id === id);
                if (!b) return;
                b.status = status;

                if (status === 'migrated') {
                    const tomorrow = this.getOffsetISO(1);
                    this.state.bullets.unshift({
                        ...b,
                        id: this.uid(),
                        date: tomorrow,
                        status: 'open',
                        blockTime: '',
                        endTime: ''
                    });
                    this.showToast('Migrated copy to Tomorrow');
                } else if (status === 'scheduled') {
                    this.state.futureLogs.unshift({
                        id: this.uid(),
                        month: 'Next Month',
                        date: '',
                        blockTime: '',
                        endTime: '',
                        type: b.type || 'task',
                        source: 'Future Log',
                        text: b.text,
                        status: 'open'
                    });
                    this.showToast('Scheduled to Future Log');
                } else if (status === 'done') {
                    this.showToast('Marked complete');
                }
                this.saveState();
                this.render();
            },

            syncExpandedBulletOverlay() {
                const expandedId = Object.keys(this.expandedBulletIds || {}).find(k => this.expandedBulletIds[k]);
                const backdrop = document.getElementById('expanded-bullet-backdrop');
                const overlay = document.getElementById('expanded-bullet-overlay');
                if (!backdrop || !overlay) return;

                if (!expandedId) {
                    backdrop.classList.add('hidden');
                    overlay.classList.add('hidden');
                    overlay.innerHTML = '';
                    return;
                }

                const date = this.state.selectedDate || this.getTodayISO();
                const b = this.getCombinedBulletsForDate(date).find(x => x.id === expandedId)
                    || (this.state.bullets || []).find(x => x.id === expandedId)
                    || (this.state.futureLogs || []).find(x => x.id === expandedId);

                if (!b) {
                    this.expandedBulletIds = {};
                    backdrop.classList.add('hidden');
                    overlay.classList.add('hidden');
                    overlay.innerHTML = '';
                    return;
                }

                backdrop.classList.remove('hidden');
                overlay.classList.remove('hidden');
                overlay.innerHTML = `
                    <div onclick="event.stopPropagation()" class="w-full max-w-xl my-auto">
                        ${this.renderBulletRow(b, true)}
                    </div>
                `;
            },

            collapseAllBullets() {
                this.expandedBulletIds = {};
                this.closeFloatingMenu();
                this.render();
            },

            toggleBulletExpand(id) {
                this.closeFloatingMenu();
                const nextState = !this.expandedBulletIds[id];
                this.expandedBulletIds = nextState ? { [id]: true } : {};
                this.render();
            },

            updateBulletField(id, field, val) {
                const fl = (this.state.futureLogs || []).find(x => x.id === id);
                if (fl) {
                    fl[field] = val;
                    this.saveState();
                    this.render();
                    return;
                }
                const b = this.state.bullets.find(x => x.id === id);
                if (!b) return;
                b[field] = val;
                this.saveState();
                this.render();
            },

            addBulletSubtask(bulletId) {
                const inp = document.getElementById(`subtask-inp-${bulletId}`);
                const text = inp ? inp.value.trim() : '';
                if (!text) return;
                const b = this.state.bullets.find(x => x.id === bulletId);
                if (!b) return;
                if (!Array.isArray(b.subtasks)) b.subtasks = [];
                b.subtasks.push({ id: this.uid(), text, done: false });
                inp.value = '';
                this.saveState();
                this.render();
            },

            toggleBulletSubtask(bulletId, subId) {
                const b = this.state.bullets.find(x => x.id === bulletId);
                if (!b || !Array.isArray(b.subtasks)) return;
                const s = b.subtasks.find(x => x.id === subId);
                if (!s) return;
                s.done = !s.done;
                this.saveState();
                this.render();
            },

            lockInBulletFocus(id) {
                this.closeFloatingMenu();
                this.collapseAllBullets();
                this.activeFocusTaskId = id;
                this.openFocusTunnel(1500);
            },

            togglePinBullet(id) {
                this.closeFloatingMenu();
                const date = this.state.selectedDate || this.getTodayISO();
                const pinnedCount = this.getCombinedBulletsForDate(date).filter(x => x.pinned && x.status === 'open').length;

                const fl = (this.state.futureLogs || []).find(x => x.id === id);
                if (fl) {
                    if (pinnedCount >= 3) {
                        this.showToast('Top 3 limit reached — unpin one first');
                        return;
                    }
                    this.addBulletItem(fl.text, fl.type || 'task', fl.date || date, {
                        blockTime: fl.blockTime || '',
                        endTime: fl.endTime || '',
                        location: fl.location || '',
                        url: fl.url || '',
                        notes: fl.notes || '',
                        pinned: true
                    });
                    this.state.futureLogs = this.state.futureLogs.filter(x => x.id !== id);
                    this.saveState();
                    this.render();
                    this.showToast('Pinned to Top 3 Daily Anchors');
                    return;
                }

                const b = this.state.bullets.find(x => x.id === id);
                if (!b) return;
                if (!b.pinned && pinnedCount >= 3) {
                    this.showToast('Top 3 limit reached — unpin one first');
                    return;
                }
                b.pinned = !b.pinned;
                this.saveState();
                this.render();
            },

            togglePriorityBullet(id) {
                this.closeFloatingMenu();
                const b = this.state.bullets.find(x => x.id === id);
                if (!b) return;
                b.priority = !b.priority;
                this.saveState();
                this.render();
            },

            setBulletTime(id, timeVal) { this.updateBulletField(id, 'blockTime', timeVal); },
            setBulletEndTime(id, endVal) { this.updateBulletField(id, 'endTime', endVal); },

            deleteBullet(id) {
                this.closeFloatingMenu();
                delete this.expandedBulletIds[id];
                const isFuture = (this.state.futureLogs || []).some(x => x.id === id);
                if (isFuture) {
                    this.state.futureLogs = this.state.futureLogs.filter(x => x.id !== id);
                } else {
                    this.state.bullets = this.state.bullets.filter(x => x.id !== id);
                }
                this.saveState();
                this.render();
            },

            autoPlanDay() {
                const date = this.state.selectedDate;
                const combined = this.getCombinedBulletsForDate(date);
                const unscheduled = this.state.bullets.filter(b => b.date === date && b.status === 'open' && !b.blockTime);
                if (!unscheduled.length) {
                    this.showToast('All open items already have time slots');
                    return;
                }
                const prefs = this.getPreferences();
                const startH = Number(prefs.dayStartHour) || 7;
                const endH = Number(prefs.dayEndHour) || 21;
                const slots = Array.from({ length: Math.max(1, endH - startH) }, (_, i) => `${String(startH + i).padStart(2, '0')}:00`);
                const taken = new Set(combined.filter(b => b.blockTime).map(b => b.blockTime));
                let idx = 0;
                unscheduled.forEach(item => {
                    while (idx < slots.length && taken.has(slots[idx])) idx++;
                    if (idx < slots.length) {
                        item.blockTime = slots[idx];
                        taken.add(slots[idx]);
                        idx++;
                    }
                });
                this.saveState();
                this.render();
                this.showToast('Auto-slotted open items onto your timeline');
            },

            buildGoogleCalendarLink(bullet) {
                const dateClean = (bullet.date || this.getTodayISO()).replace(/-/g, '');
                const startHour = bullet.blockTime ? bullet.blockTime.replace(':', '') + '00' : '090000';
                let endStr = '';
                if (bullet.endTime && bullet.endTime.includes(':')) {
                    endStr = bullet.endTime.replace(':', '') + '00';
                } else {
                    const [hh, mm] = (bullet.blockTime || '09:00').split(':').map(Number);
                    const endH = String(Math.min(23, hh + 1)).padStart(2, '0');
                    const endMin = String(mm || 0).padStart(2, '0');
                    endStr = `${endH}${endMin}00`;
                }
                const dates = `${dateClean}T${startHour}/${dateClean}T${endStr}`;
                const text = encodeURIComponent(bullet.text);
                return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${dates}`;
            },

            // Projects Spread Actions
            addProject(e) {
                e.preventDefault();
                const icon = document.getElementById('prj-icon')?.value.trim() || '🚀';
                const title = document.getElementById('prj-title')?.value.trim() || '';
                const targetDate = document.getElementById('prj-target')?.value || '';
                const description = document.getElementById('prj-desc')?.value.trim() || '';
                if (!title) return;
                this.state.projects.unshift({
                    id: this.uid(),
                    title,
                    icon,
                    status: 'active',
                    targetDate,
                    description,
                    milestones: [],
                    resources: []
                });
                e.target.reset();
                this.saveState();
                this.render();
                this.showToast(`Created project "${title}"`);
            },

            addProjectMilestone(projectId) {
                const inp = document.getElementById(`ms-inp-${projectId}`);
                const text = inp ? inp.value.trim() : '';
                if (!text) return;
                const p = this.state.projects.find(x => x.id === projectId);
                if (!p) return;
                p.milestones.push({ id: this.uid(), text, done: false });
                inp.value = '';
                this.saveState();
                this.render();
            },

            toggleProjectMilestone(projectId, msId) {
                const p = this.state.projects.find(x => x.id === projectId);
                if (!p) return;
                const m = p.milestones.find(x => x.id === msId);
                if (!m) return;
                m.done = !m.done;
                this.saveState();
                this.render();
            },

            pushMilestoneToToday(projectId, msId) {
                const p = this.state.projects.find(x => x.id === projectId);
                if (!p) return;
                const m = p.milestones.find(x => x.id === msId);
                if (!m) return;
                this.addBulletItem(m.text, 'task', this.getTodayISO(), { projectId: p.id });
                this.showToast(`Added "${m.text}" to Today`);
            },

            deleteProject(projectId) {
                this.state.projects = this.state.projects.filter(x => x.id !== projectId);
                this.saveState();
                this.render();
                this.showToast('Project deleted');
            },

            renderProjectsView() {
                const projects = this.state.projects || [];
                const total = projects.length;
                const safeIdx = total ? Math.max(0, Math.min(this.activeProjectCardIndex, total - 1)) : 0;
                this.activeProjectCardIndex = safeIdx;

                if (total > 1) {
                    setTimeout(() => this.bindHorizontalCarousel('projects', total, 'activeProjectCardIndex'), 0);
                }

                const projectSlidesHtml = projects.map(p => {
                    const doneMs = p.milestones.filter(m => m.done).length;
                    const totalMs = p.milestones.length;
                    const pct = totalMs ? Math.round((doneMs / totalMs) * 100) : 0;
                    const linkedBullets = this.state.bullets.filter(b => b.projectId === p.id && b.status === 'open');
                    const resources = Array.isArray(p.resources) ? p.resources : [];
                    return `
                        <div class="today-deck-slide">
                            <section class="liquid-glass rounded-3xl p-4 sm:p-6 space-y-3.5">
                                <div class="flex items-start justify-between gap-2">
                                    <div>
                                        <h2 class="text-base sm:text-lg font-bold text-slate-900">${p.icon} ${this.escapeHtml(p.title)}</h2>
                                        ${p.targetDate ? `<span class="text-xs text-slate-500">🎯 Target: ${this.escapeHtml(p.targetDate)}</span>` : ''}
                                    </div>
                                    <div class="flex items-center gap-1.5 shrink-0">
                                        <button type="button" onclick="app.smartFillExistingProject('${p.id}')" title="Auto-suggest next milestones & resources"
                                            class="px-3 py-1.5 rounded-full bg-sky-100 text-sky-800 text-xs font-bold hover:bg-sky-200">
                                            ✦ Smart Fill
                                        </button>
                                        <button type="button" onclick="app.deleteProject('${p.id}')" title="Delete project" class="w-8 h-8 rounded-full liquid-pill text-xs text-slate-500 hover:text-rose-600 flex items-center justify-center">✕</button>
                                    </div>
                                </div>

                                ${p.description ? `<p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${this.escapeHtml(p.description)}</p>` : ''}

                                <div class="space-y-1">
                                    <div class="flex justify-between text-xs font-semibold text-slate-600">
                                        <span>Milestones (${doneMs}/${totalMs})</span>
                                        <span>${pct}%</span>
                                    </div>
                                    <div class="w-full h-2.5 rounded-full bg-slate-200/80 overflow-hidden">
                                        <div class="h-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all" style="width: ${pct}%"></div>
                                    </div>
                                </div>

                                <div class="space-y-2 pt-1">
                                    ${p.milestones.length ? p.milestones.map(m => `
                                        <div class="flex items-center justify-between gap-2 liquid-panel px-3 py-2 rounded-2xl text-xs">
                                            <label class="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1">
                                                <input type="checkbox" ${m.done ? 'checked' : ''} onchange="app.toggleProjectMilestone('${p.id}', '${m.id}')" class="rounded text-sky-600">
                                                <span class="${m.done ? 'line-through text-slate-400' : 'text-slate-800 font-medium'}">${this.escapeHtml(m.text)}</span>
                                            </label>
                                            ${!m.done ? `<button type="button" onclick="app.pushMilestoneToToday('${p.id}', '${m.id}')" class="px-2.5 py-1 rounded-xl bg-sky-100 text-sky-700 text-[11px] font-semibold shrink-0">→ Today</button>` : ''}
                                        </div>`).join('') : `<p class="text-xs text-slate-400">No milestones yet — add one below or tap ✦ Smart Fill.</p>`}
                                </div>

                                ${resources.length ? `
                                    <div class="pt-1 space-y-1.5">
                                        <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">📚 Curated Resources & Guides</span>
                                        <div class="flex flex-wrap gap-1.5">
                                            ${resources.map(r => `
                                                <a href="${this.escapeHtml(r.url)}" target="_blank" rel="noopener"
                                                    class="text-[11px] font-semibold px-3 py-1.5 rounded-xl bg-white/85 text-sky-800 border border-white hover:bg-white">
                                                    ${this.escapeHtml(r.label)} ↗
                                                </a>`).join('')}
                                        </div>
                                    </div>` : ''}

                                ${linkedBullets.length ? `
                                    <div class="pt-1">
                                        <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active in Daily Log (${linkedBullets.length})</span>
                                        <div class="flex flex-wrap gap-1.5 mt-1">
                                            ${linkedBullets.map(lb => `<span class="text-[11px] px-2.5 py-1 rounded-full bg-white/80 text-slate-700 border border-white">• ${this.escapeHtml(lb.text)}</span>`).join('')}
                                        </div>
                                    </div>` : ''}

                                <div class="flex gap-2 pt-2 border-t border-white/60">
                                    <input id="ms-inp-${p.id}" type="text" placeholder="Add milestone..." class="flex-1 min-w-0 px-3.5 py-2 text-xs liquid-input rounded-2xl">
                                    <button type="button" onclick="app.addProjectMilestone('${p.id}')" class="px-4 py-2 rounded-2xl liquid-accent text-white text-xs font-semibold shrink-0">+ Milestone</button>
                                </div>
                            </section>
                        </div>`;
                }).join('');

                return `
                    <div class="max-w-4xl mx-auto space-y-4">
                        <section class="liquid-glass rounded-3xl p-4 sm:p-5 space-y-3.5">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h1 class="text-xl font-bold text-slate-900">🚀 Projects Spread</h1>
                                    <p class="text-xs text-slate-600">Each project has its own swipeable card. Type a goal and tap <strong>✦ Smart Auto-Populate</strong> for instant milestones.</p>
                                </div>
                                ${this.smartProjectLoading ? `<span class="px-3 py-1 rounded-full bg-sky-100 text-sky-800 text-xs font-semibold animate-pulse">✦ Building smart roadmap...</span>` : ''}
                            </div>

                            <form onsubmit="app.addProject(event)" class="liquid-panel rounded-2xl p-3 space-y-2">
                                <div class="flex flex-wrap sm:flex-nowrap gap-2">
                                    <input id="prj-icon" type="text" placeholder="🚀" maxlength="2" class="w-12 text-center py-2 text-sm liquid-input rounded-2xl">
                                    <input id="prj-title" type="text" required placeholder="Project goal (e.g. Learn German, Half Marathon)..." class="flex-1 min-w-0 px-3.5 py-2 text-sm liquid-input rounded-2xl">
                                    <input id="prj-target" type="date" class="px-3 py-2 text-xs liquid-input rounded-2xl">
                                </div>
                                <div class="flex flex-wrap items-center justify-between gap-2">
                                    <input id="prj-desc" type="text" placeholder="Short outcome or scope note (optional)..." class="flex-1 min-w-[200px] px-3.5 py-2 text-xs liquid-input rounded-2xl">
                                    <div class="flex items-center gap-2 ml-auto">
                                        <button type="button" onclick="app.smartAutoPopulateNewProject()" class="px-3.5 py-2 rounded-2xl liquid-pill text-xs font-bold text-sky-700 shrink-0">
                                            ✦ Smart Auto-Populate
                                        </button>
                                        <button type="submit" class="px-4 py-2 rounded-2xl liquid-accent text-white text-xs font-semibold shrink-0">+ Blank Project</button>
                                    </div>
                                </div>
                            </form>
                        </section>

                        ${total ? `
                            ${this.renderCarouselNav('projects', projects.map(p => ({ icon: p.icon || '🚀', label: p.title })), safeIdx, total)}
                            <div id="carousel-viewport-projects" class="today-deck-viewport rounded-3xl">
                                <div id="carousel-track-projects"
                                    style="transform: translate3d(-${safeIdx * 100}%, 0, 0); transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);"
                                    class="today-deck-track">
                                    ${projectSlidesHtml}
                                </div>
                            </div>
                            ${total > 1 ? `<p class="text-center text-[11px] text-slate-500">Swipe left or right to switch between projects</p>` : ''}
                        ` : `
                            <section class="liquid-glass rounded-3xl p-8 text-center">
                                <p class="text-xs text-slate-500">No projects yet. Type a goal above and tap ✦ Smart Auto-Populate.</p>
                            </section>
                        `}
                    </div>
                `;
            },

            // =====================================================================
            // LIQUID GLASS ROUTINE STACKS ACCORDION & CIRCULAR-RING ROUTINE TUNNEL
            // =====================================================================
            toggleNewStackForm() {
                this.newStackFormOpen = !this.newStackFormOpen;
                this.render();
                if (this.newStackFormOpen) {
                    setTimeout(() => document.getElementById('new-stack-title')?.focus(), 40);
                }
            },

            toggleRoutineStackExpand(routineId) {
                this.state.routines = (this.state.routines || []).map(r =>
                    r.id === routineId ? { ...r, expanded: !r.expanded } : r
                );
                this.saveState();
                this.render();
            },

            toggleRoutineStep(routineId, stepId) {
                const r = this.state.routines.find(x => x.id === routineId);
                if (!r) return;
                const s = r.steps.find(x => x.id === stepId);
                if (!s) return;
                s.done = !s.done;
                this.saveState();
                this.render();
            },

            addRoutineStack(e) {
                e.preventDefault();
                const preset = document.getElementById('new-stack-preset')?.value || 'cycle';
                const titleInp = document.getElementById('new-stack-title');
                const title = titleInp?.value.trim() || '';
                if (!title) {
                    this.showToast('Enter a routine stack name');
                    return;
                }
                const theme = STACK_THEMES[preset] || STACK_THEMES.cycle;
                this.state.routines.unshift({
                    id: this.uid(),
                    title,
                    glyphKey: preset,
                    accent: theme.accent,
                    orbBg: theme.orbBg,
                    orbGlow: theme.orbGlow,
                    expanded: true,
                    steps: []
                });
                if (titleInp) titleInp.value = '';
                this.newStackFormOpen = false;
                this.saveState();
                this.render();
                this.showToast(`Created "${title}"`);
            },

            deleteRoutineStack(routineId) {
                this.state.routines = this.state.routines.filter(x => x.id !== routineId);
                this.saveState();
                this.render();
                this.showToast('Routine stack deleted');
            },

            setNewStepMinutes(routineId, mins) {
                const clamped = Math.max(1, Math.min(180, Number(mins) || 5));
                this.newStepMinutes[routineId] = clamped;
                this.render();
            },

            adjustNewStepMinutes(routineId, delta) {
                const current = this.newStepMinutes[routineId] || 5;
                this.setNewStepMinutes(routineId, current + delta);
            },

            addRoutineStep(routineId) {
                const inp = document.getElementById(`step-inp-${routineId}`);
                const label = inp ? inp.value.trim() : '';
                if (!label) return;
                const minutes = Math.max(1, Math.min(180, this.newStepMinutes[routineId] || 5));
                const r = this.state.routines.find(x => x.id === routineId);
                if (!r) return;
                r.steps.push({ id: this.uid(), label, minutes, done: false });
                inp.value = '';
                this.saveState();
                this.render();
            },

            adjustRoutineStepMinutes(routineId, stepId, delta) {
                const r = this.state.routines.find(x => x.id === routineId);
                if (!r) return;
                const s = r.steps.find(x => x.id === stepId);
                if (!s) return;
                s.minutes = Math.max(1, Math.min(180, (Number(s.minutes) || 3) + delta));
                this.saveState();
                this.render();
            },

            deleteRoutineStep(routineId, stepId) {
                const r = this.state.routines.find(x => x.id === routineId);
                if (!r) return;
                r.steps = r.steps.filter(s => s.id !== stepId);
                this.saveState();
                this.render();
            },

            resetRoutine(routineId) {
                const r = this.state.routines.find(x => x.id === routineId);
                if (!r) return;
                r.steps.forEach(s => s.done = false);
                this.saveState();
                this.render();
            },

            stopRoutineTimers() {
                this.routineTimerRunning = false;
                clearInterval(this.routineTimerInterval);
                clearInterval(this.routineChimeInterval);
            },

            openRoutineTunnel(routineId = null, triggerEl = null, specificStepId = null, autoStart = true) {
                this.stopRoutineTimers();
                const routines = this.state.routines || [];
                if (!routines.length) {
                    this.showToast('No routines available');
                    return;
                }
                const rt = routines.find(r => r.id === (routineId || this.activeRoutineTunnelId)) || routines[0];
                if (!rt) return;

                const step = specificStepId
                    ? rt.steps.find(s => s.id === specificStepId)
                    : (rt.steps.find(s => !s.done) || rt.steps[0] || null);

                const secs = step ? Math.max(1, Number(step.minutes) || 3) * 60 : 0;
                this.activeRoutineTunnelId = rt.id;
                this.activeRoutineStepId = step ? step.id : null;
                this.routineTimerSeconds = secs;
                this.routineTimerInitial = Math.max(1, secs);
                this.routineTimerRunning = !!(autoStart && step);
                this.routineTimerExpired = false;

                const backdrop = document.getElementById('modal-backdrop');
                const content = document.getElementById('modal-content');
                const wasHidden = backdrop ? backdrop.classList.contains('hidden') : true;

                this.renderRoutineTunnelModal();

                if (wasHidden && backdrop && content) {
                    let originX = window.innerWidth / 2;
                    let originY = window.innerHeight / 2;
                    if (triggerEl && typeof triggerEl.getBoundingClientRect === 'function') {
                        const rect = triggerEl.getBoundingClientRect();
                        originX = rect.left + rect.width / 2;
                        originY = rect.top + rect.height / 2;
                    }
                    this.routineTunnelLastOrigin = { x: originX, y: originY };

                    content.style.transition = 'none';
                    content.style.opacity = '0';
                    backdrop.style.opacity = '0';

                    requestAnimationFrame(() => {
                        const modalRect = content.getBoundingClientRect();
                        const dx = originX - (modalRect.left + modalRect.width / 2);
                        const dy = originY - (modalRect.top + modalRect.height / 2);
                        content.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(0.16)`;
                        void content.offsetWidth;

                        backdrop.style.opacity = '1';
                        content.style.transition = 'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.26s ease';
                        content.style.transform = 'translate3d(0, 0, 0) scale(1)';
                        content.style.opacity = '1';
                    });
                }

                if (this.routineTimerRunning) this.startRoutineTunnelTick();
            },

            startRoutineTunnelTick() {
                clearInterval(this.routineTimerInterval);
                this.routineTimerRunning = true;
                this.routineTimerInterval = setInterval(() => {
                    if (this.routineTimerSeconds > 0) {
                        this.routineTimerSeconds--;
                        if (this.routineTimerSeconds === 0) {
                            this.routineTimerRunning = false;
                            this.routineTimerExpired = true;
                            clearInterval(this.routineTimerInterval);
                            this.playRoutineChime();
                            clearInterval(this.routineChimeInterval);
                            this.routineChimeInterval = setInterval(() => {
                                if (this.routineTimerExpired) this.playRoutineChime();
                                else clearInterval(this.routineChimeInterval);
                            }, 4500);
                        }
                        if (!document.getElementById('modal-backdrop')?.classList.contains('hidden')) {
                            this.renderRoutineTunnelModal();
                        }
                    }
                }, 1000);
            },

            toggleRoutineTimer() {
                if (this.routineTimerExpired) {
                    this.routineTimerSeconds = this.routineTimerInitial;
                    this.routineTimerExpired = false;
                    clearInterval(this.routineChimeInterval);
                    this.startRoutineTunnelTick();
                    this.renderRoutineTunnelModal();
                    return;
                }
                if (this.routineTimerRunning) {
                    this.routineTimerRunning = false;
                    clearInterval(this.routineTimerInterval);
                } else {
                    this.startRoutineTunnelTick();
                }
                this.renderRoutineTunnelModal();
            },

            addMinuteInRoutineTunnel() {
                this.routineTimerSeconds += 60;
                this.routineTimerInitial += 60;
                this.routineTimerExpired = false;
                clearInterval(this.routineChimeInterval);
                this.renderRoutineTunnelModal();
            },

            completeCurrentRoutineStep() {
                this.stopRoutineTimers();
                this.routineTimerExpired = false;
                const rt = this.state.routines.find(r => r.id === this.activeRoutineTunnelId);
                if (!rt) return;
                const idx = rt.steps.findIndex(s => s.id === this.activeRoutineStepId);
                if (idx >= 0) rt.steps[idx].done = true;
                this.saveState();
                this.render();

                const nextStep = rt.steps.slice(idx + 1).find(s => !s.done) || rt.steps.find(s => !s.done) || null;
                if (nextStep) {
                    this.openRoutineTunnel(rt.id, null, nextStep.id, true);
                } else {
                    this.activeRoutineStepId = null;
                    this.routineTimerRunning = false;
                    this.playRoutineChime();
                    this.renderRoutineTunnelModal();
                }
            },

            renderRoutineTunnelModal() {
                const rt = (this.state.routines || []).find(r => r.id === this.activeRoutineTunnelId);
                if (!rt) return;
                const step = rt.steps.find(s => s.id === this.activeRoutineStepId);
                const stepIdx = step ? rt.steps.findIndex(s => s.id === step.id) : -1;
                const doneCount = rt.steps.filter(s => s.done).length;
                const totalSteps = rt.steps.length;
                const vis = this.getRoutineVisualMeta(rt);

                const mins = Math.floor(this.routineTimerSeconds / 60);
                const secs = this.routineTimerSeconds % 60;
                const ratio = this.routineTimerInitial > 0 ? (this.routineTimerSeconds / this.routineTimerInitial) : 0;

                const radius = 84;
                const circumference = 2 * Math.PI * radius;
                const dashOffset = circumference * (1 - Math.max(0, Math.min(1, ratio)));

                this.openModal(`
                    <div class="space-y-5">
                        <!-- Unified Card Header: "Routine Tunnel" + Stack Title Underneath -->
                        <div class="flex items-start justify-between gap-2.5">
                            <div class="flex items-center gap-2.5 min-w-0">
                                <div style="--orb-glow: ${vis.orbGlow}; background: ${vis.orbBg};"
                                    class="round-glass-orb w-10 h-10 flex items-center justify-center">
                                    ${vis.glyphSvg}
                                </div>
                                <div class="min-w-0">
                                    <h2 class="text-base sm:text-lg font-bold text-slate-900 leading-tight">Routine Tunnel</h2>
                                    <p class="text-xs font-medium text-slate-600 truncate mt-0.5">${this.escapeHtml(rt.title)}</p>
                                </div>
                            </div>
                            <button type="button" onclick="app.closeModal()" aria-label="Close Routine Tunnel"
                                class="round-glass-orb w-8 h-8 bg-white/85 flex items-center justify-center shrink-0">
                                <svg class="orb-icon-glyph w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.6" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" d="M6 18L18 6M6 6l12 12"/>
                                </svg>
                            </button>
                        </div>

                        <!-- Segmented Step Progress Pills -->
                        <div class="flex items-center gap-1.5">
                            ${rt.steps.map(s => `
                                <button type="button" onclick="app.openRoutineTunnel('${rt.id}', null, '${s.id}', true)"
                                    title="${this.escapeHtml(s.label)}"
                                    class="h-2 flex-1 rounded-full transition-all ${
                                        s.done
                                            ? 'bg-emerald-500'
                                            : (step && s.id === step.id ? 'bg-sky-500 scale-y-125' : 'bg-slate-300/70')
                                    }"></button>
                            `).join('')}
                        </div>

                        ${step ? `
                            <!-- Hero Active Step Card with Circular Countdown Ring -->
                            <div class="liquid-panel rounded-[28px] p-5 text-center space-y-4 border transition-all ${this.routineTimerExpired ? 'routine-overdue-flash bg-rose-50/90' : ''}">
                                <div class="space-y-1">
                                    <span class="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                        this.routineTimerExpired ? 'bg-rose-600 text-white animate-bounce' : 'bg-white/85 text-sky-800'
                                    }">
                                        ${this.routineTimerExpired ? "⏰ Time's Up!" : `Step ${stepIdx + 1} of ${totalSteps} • ${Number(step.minutes) || 3}m`}
                                    </span>
                                    <h3 class="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug pt-1">
                                        ${this.escapeHtml(step.label)}
                                    </h3>
                                </div>

                                <!-- Circular Progress Ring -->
                                <div class="relative w-48 h-48 mx-auto flex items-center justify-center">
                                    <svg class="w-full h-full -rotate-90" viewBox="0 0 200 200">
                                        <circle cx="100" cy="100" r="${radius}" fill="none" stroke="rgba(148, 163, 184, 0.22)" stroke-width="11" />
                                        <circle cx="100" cy="100" r="${radius}" fill="none"
                                            stroke="${this.routineTimerExpired ? '#E11D48' : '#0EA5E9'}"
                                            stroke-width="11"
                                            stroke-linecap="round"
                                            stroke-dasharray="${circumference}"
                                            stroke-dashoffset="${dashOffset}"
                                            style="transition: stroke-dashoffset 0.45s linear;" />
                                    </svg>
                                    <div class="absolute inset-0 flex flex-col items-center justify-center">
                                        <span class="text-4xl font-mono font-extrabold tracking-tight ${this.routineTimerExpired ? 'text-rose-600' : 'text-slate-900'}">
                                            ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}
                                        </span>
                                        <span class="text-[11px] font-semibold text-slate-500 mt-0.5">
                                            ${this.routineTimerRunning ? 'In Flow' : (this.routineTimerExpired ? 'Ready to Finish' : 'Paused')}
                                        </span>
                                    </div>
                                </div>

                                <!-- Primary Tunnel Controls -->
                                <div class="flex flex-wrap items-center justify-center gap-2">
                                    <button type="button" onclick="app.toggleRoutineTimer()"
                                        class="px-4 py-2.5 rounded-full liquid-pill text-xs font-bold text-slate-900">
                                        ${this.routineTimerRunning ? '⏸ Pause' : (this.routineTimerExpired ? '↻ Restart' : '▶ Resume')}
                                    </button>
                                    <button type="button" onclick="app.addMinuteInRoutineTunnel()"
                                        class="px-3.5 py-2.5 rounded-full liquid-pill text-xs font-bold text-slate-700">
                                        +1m
                                    </button>
                                    <button type="button" onclick="app.completeCurrentRoutineStep()"
                                        class="px-5 py-2.5 rounded-full bg-emerald-600 text-white text-xs font-bold shadow-md hover:scale-[1.02] active:scale-95 transition">
                                        ✓ Complete Step
                                    </button>
                                </div>
                            </div>
                        ` : `
                            <!-- All Steps Complete Celebration Card -->
                            <div class="liquid-panel rounded-[28px] p-6 text-center space-y-3">
                                <div class="text-4xl">🎉</div>
                                <h3 class="text-xl font-extrabold text-slate-900">Stack Complete!</h3>
                                <p class="text-xs text-slate-600">You finished all ${totalSteps} steps in ${this.escapeHtml(rt.title)}.</p>
                                <div class="pt-1 flex justify-center gap-2">
                                    <button type="button" onclick="app.resetRoutine('${rt.id}'); app.openRoutineTunnel('${rt.id}', null, null, false);"
                                        class="px-4 py-2 rounded-full liquid-pill text-xs font-bold text-slate-800">
                                        ↺ Run Again
                                    </button>
                                    <button type="button" onclick="app.closeModal()"
                                        class="px-5 py-2 rounded-full liquid-accent text-white text-xs font-bold">
                                        Done
                                    </button>
                                </div>
                            </div>
                        `}

                        <!-- Up Next Step Queue -->
                        <div class="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                            <div class="flex items-center justify-between px-1">
                                <span class="text-[10px] font-bold uppercase tracking-wider text-slate-500">Queue (${doneCount}/${totalSteps})</span>
                            </div>
                            ${rt.steps.map((s, idx) => {
                                const isCur = step && s.id === step.id;
                                return `
                                    <button type="button" onclick="app.openRoutineTunnel('${rt.id}', null, '${s.id}', true)"
                                        class="w-full text-left px-3.5 py-2 rounded-2xl text-xs flex items-center justify-between gap-2 transition ${
                                            isCur ? 'bg-slate-900 text-white font-bold shadow-xs' : 'liquid-panel text-slate-800 hover:bg-white/80'
                                        }">
                                        <span class="truncate ${s.done ? 'line-through opacity-55' : ''}">${s.done ? '✓' : `${idx + 1}.`} ${this.escapeHtml(s.label)}</span>
                                        <span class="font-mono text-[10px] opacity-75 shrink-0">${Number(s.minutes) || 3}m</span>
                                    </button>
                                `;
                            }).join('')}
                        </div>
                    </div>
                `);
            },

            renderRoutineStacksCard() {
                const routines = this.state.routines || [];
                return `
                    <section class="liquid-glass rounded-3xl p-4 sm:p-6 space-y-4">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex items-center gap-2.5">
                                <div style="--orb-glow: rgba(20, 184, 166, 0.32); background: linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(204,251,241,0.72) 100%);"
                                    class="round-glass-orb w-9 h-9 flex items-center justify-center">
                                    ${STACK_GLYPHS.cycle}
                                </div>
                                <div>
                                    <h2 class="text-base sm:text-lg font-bold text-slate-900">Routine Stacks</h2>
                                    <p class="text-xs text-slate-600">Tap any stack to expand steps • Tap ▶ Run for timed tunnel</p>
                                </div>
                            </div>

                            <button type="button" onclick="app.toggleNewStackForm()" class="px-3.5 py-1.5 rounded-full liquid-accent text-white text-xs font-semibold">
                                + New Stack
                            </button>
                        </div>

                        <!-- Inline Create New Stack Form -->
                        <form id="new-stack-form" onsubmit="app.addRoutineStack(event)" class="${this.newStackFormOpen ? '' : 'hidden'} liquid-panel rounded-2xl p-3 space-y-2.5">
                            <div class="flex items-center justify-between px-1">
                                <span class="text-[10px] font-bold uppercase tracking-wider text-slate-600">New Routine Stack</span>
                                <button type="button" onclick="app.toggleNewStackForm()" class="w-6 h-6 rounded-full liquid-pill flex items-center justify-center">
                                    <svg class="orb-icon-glyph w-3 h-3" fill="none" stroke="currentColor" stroke-width="2.6" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" d="M6 18L18 6M6 6l12 12"/>
                                    </svg>
                                </button>
                            </div>
                            <div class="flex gap-2">
                                <select id="new-stack-preset" class="px-2.5 py-2 text-xs font-semibold liquid-input rounded-xl text-slate-900">
                                    <option value="morning">Morning</option>
                                    <option value="focus">Focus</option>
                                    <option value="evening">Evening</option>
                                    <option value="cycle">Custom</option>
                                </select>
                                <input id="new-stack-title" type="text" required placeholder="Stack name (e.g. Deep Work Warmup)..." class="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm liquid-input rounded-xl">
                                <button type="submit" class="px-4 py-2 rounded-xl liquid-accent text-white text-xs font-semibold shrink-0">Add</button>
                            </div>
                        </form>

                        <!-- Minimized Pill-Row Stacks Inside the Card -->
                        <div class="space-y-2">
                            ${routines.length ? routines.map(rt => {
                                const doneCount = rt.steps.filter(s => s.done).length;
                                const totalCount = rt.steps.length;
                                const totalMins = rt.steps.reduce((sum, s) => sum + (Number(s.minutes) || 3), 0);
                                const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;
                                const dMin = this.newStepMinutes[rt.id] || 5;
                                const vis = this.getRoutineVisualMeta(rt);

                                return `
                                    <div class="liquid-panel rounded-2xl p-2 sm:p-2.5 transition-all">
                                        <!-- MINIMIZED PILL ROW -->
                                        <div class="stack-pill-row ${rt.expanded ? 'is-expanded' : ''} p-1.5 flex items-center justify-between gap-2.5">
                                            <button type="button" onclick="app.toggleRoutineStackExpand('${rt.id}')"
                                                class="flex items-center gap-2.5 min-w-0 flex-1 text-left focus:outline-none">
                                                <div style="--orb-glow: ${vis.orbGlow}; background: ${vis.orbBg};"
                                                    class="round-glass-orb w-10 h-10 flex items-center justify-center">
                                                    ${vis.glyphSvg}
                                                </div>
                                                <div class="min-w-0 flex-1">
                                                    <div class="flex items-center gap-1.5">
                                                        <span class="text-xs sm:text-sm font-bold text-slate-900 truncate">${this.escapeHtml(rt.title)}</span>
                                                        <svg class="w-3.5 h-3.5 text-slate-500 transition-transform duration-300 shrink-0 ${rt.expanded ? 'rotate-180' : ''}" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                                                            <path stroke-linecap="round" stroke-linejoin="round" d="M6 9l6 6 6-6"/>
                                                        </svg>
                                                    </div>
                                                    <div class="flex items-center gap-2 mt-0.5">
                                                        <span class="text-[11px] font-medium text-slate-600">${doneCount}/${totalCount} steps</span>
                                                        <div class="w-14 h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                                                            <div class="h-full bg-gradient-to-r ${vis.accent} transition-all duration-300" style="width: ${pct}%"></div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </button>

                                            <!-- Duration Pill + One-Click Launch -->
                                            <div class="flex items-center gap-1.5 shrink-0 pr-0.5">
                                                <span class="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/75 text-slate-900 border border-white/90">
                                                    ${totalMins}m
                                                </span>
                                                <button type="button" onclick="app.openRoutineTunnel('${rt.id}', this, null, true)"
                                                    class="px-3.5 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold shadow-xs hover:scale-[1.03] active:scale-95 transition flex items-center gap-1">
                                                    <span>▶</span>
                                                    <span>Run</span>
                                                </button>
                                            </div>
                                        </div>

                                        <!-- EXPANDABLE FULL STACK & OPTIONS DRAWER -->
                                        <div class="stack-drawer ${rt.expanded ? 'is-open mt-2.5 pt-2.5 border-t border-white/60 px-1.5 pb-1' : ''}">
                                            <div class="stack-drawer-inner space-y-2.5">
                                                <div class="space-y-1.5">
                                                    ${rt.steps.length ? rt.steps.map((st, idx) => `
                                                        <div class="bg-white/75 border border-white/90 rounded-2xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
                                                            <div class="flex items-center gap-2.5 min-w-0 flex-1">
                                                                <input type="checkbox" ${st.done ? 'checked' : ''} onchange="app.toggleRoutineStep('${rt.id}', '${st.id}')"
                                                                    class="w-4 h-4 rounded text-sky-600 shrink-0 cursor-pointer">
                                                                <button type="button" onclick="app.openRoutineTunnel('${rt.id}', this, '${st.id}', true)"
                                                                    class="text-left truncate flex-1 ${st.done ? 'line-through text-slate-400' : 'text-slate-900 font-medium'} hover:text-sky-700">
                                                                    <span class="text-[10px] font-bold text-slate-400 mr-1">${idx + 1}.</span>${this.escapeHtml(st.label)}
                                                                </button>
                                                            </div>
                                                            <div class="flex items-center gap-1 shrink-0">
                                                                <button type="button" onclick="app.adjustRoutineStepMinutes('${rt.id}', '${st.id}', -1)"
                                                                    class="w-7 h-7 rounded-full liquid-pill text-xs font-bold text-slate-700 flex items-center justify-center">−</button>
                                                                <span class="w-8 text-center font-mono text-[11px] font-bold text-slate-800">${Number(st.minutes) || 3}m</span>
                                                                <button type="button" onclick="app.adjustRoutineStepMinutes('${rt.id}', '${st.id}', 1)"
                                                                    class="w-7 h-7 rounded-full liquid-pill text-xs font-bold text-slate-700 flex items-center justify-center">+</button>
                                                                <button type="button" onclick="app.deleteRoutineStep('${rt.id}', '${st.id}')"
                                                                    class="w-7 h-7 rounded-full text-slate-400 hover:text-rose-600 text-xs flex items-center justify-center">✕</button>
                                                            </div>
                                                        </div>
                                                    `).join('') : `<p class="text-xs text-slate-500 text-center py-2">No steps yet — add your first micro-step below.</p>`}
                                                </div>

                                                <!-- Add Step Row -->
                                                <div class="bg-white/60 border border-white/85 rounded-2xl p-2.5 space-y-2">
                                                    <input id="step-inp-${rt.id}" type="text" placeholder="Add micro-step..."
                                                        onkeydown="if(event.key==='Enter'){event.preventDefault();app.addRoutineStep('${rt.id}');}"
                                                        class="w-full px-3 py-1.5 text-xs liquid-input rounded-xl">
                                                    <div class="flex flex-wrap items-center justify-between gap-1.5">
                                                        <div class="flex items-center gap-1">
                                                            <button type="button" onclick="app.adjustNewStepMinutes('${rt.id}', -1)" class="w-7 h-7 rounded-full liquid-pill text-xs font-bold">−</button>
                                                            <span class="w-9 text-center font-mono text-xs font-bold text-slate-900">${dMin}m</span>
                                                            <button type="button" onclick="app.adjustNewStepMinutes('${rt.id}', 1)" class="w-7 h-7 rounded-full liquid-pill text-xs font-bold">+</button>
                                                            ${[2, 5, 10, 15].map(m => `
                                                                <button type="button" onclick="app.setNewStepMinutes('${rt.id}', ${m})"
                                                                    class="px-2.5 py-1 rounded-full text-[10px] font-bold transition ${dMin === m ? 'bg-slate-900 text-white' : 'bg-white/80 text-slate-700'}">
                                                                    ${m}m
                                                                </button>
                                                            `).join('')}
                                                        </div>
                                                        <button type="button" onclick="app.addRoutineStep('${rt.id}')" class="px-3.5 py-1.5 rounded-full liquid-accent text-white text-xs font-semibold">
                                                            + Step
                                                        </button>
                                                    </div>
                                                </div>

                                                <!-- Stack Footer Options -->
                                                <div class="flex items-center justify-between pt-0.5 text-xs">
                                                    <div class="flex items-center gap-1.5">
                                                        <button type="button" onclick="app.resetRoutine('${rt.id}')" class="px-3 py-1.5 rounded-full liquid-pill font-semibold text-slate-700 inline-flex items-center gap-1">
                                                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 12a8 8 0 0113.66-5.66L20 8.5m0-4.5v4.5h-4.5"/></svg>
                                                            <span>Reset</span>
                                                        </button>
                                                        <button type="button" onclick="app.deleteRoutineStack('${rt.id}')" class="px-3 py-1.5 rounded-full liquid-pill font-semibold text-rose-600">
                                                            Delete
                                                        </button>
                                                    </div>
                                                    <button type="button" onclick="app.toggleRoutineStackExpand('${rt.id}')" class="px-3 py-1.5 rounded-full liquid-pill font-semibold text-slate-800">
                                                        Minimize ▴
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                `;
                            }).join('') : `<div class="liquid-panel rounded-2xl p-6 text-center text-xs text-slate-500">No routine stacks yet — tap <strong>+ New Stack</strong> above to create one.</div>`}
                        </div>
                    </section>
                `;
            },

            addFutureLog(e) {
                e.preventDefault();
                const dateVal = document.getElementById('future-date')?.value || '';
                const timeVal = document.getElementById('future-time')?.value || '';
                const monthSel = document.getElementById('future-month').value;
                const month = dateVal ? this.inferFutureBucketFromDate(dateVal) : monthSel;
                const text = document.getElementById('future-text').value.trim();
                if (!text) return;
                this.state.futureLogs.unshift({
                    id: this.uid(),
                    month,
                    date: dateVal,
                    blockTime: timeVal,
                    endTime: '',
                    type: timeVal ? 'event' : 'task',
                    source: 'Future Log',
                    text,
                    status: 'open'
                });
                document.getElementById('future-text').value = '';
                if (document.getElementById('future-date')) document.getElementById('future-date').value = '';
                if (document.getElementById('future-time')) document.getElementById('future-time').value = '';
                this.saveState();
                this.render();
                this.showToast(dateVal ? `Added to Future Log (auto-surfaces on ${dateVal})` : `Added to ${month}`);
            },

            migrateFutureToToday(id) {
                const item = this.state.futureLogs.find(x => x.id === id);
                if (!item) return;
                this.addBulletItem(item.text, item.type || 'task', this.getTodayISO(), {
                    blockTime: item.blockTime || '',
                    endTime: item.endTime || '',
                    location: item.location || '',
                    url: item.url || ''
                });
                this.state.futureLogs = this.state.futureLogs.filter(x => x.id !== id);
                this.saveState();
                this.render();
                this.showToast('Migrated to Today’s Daily Log');
            },

            deleteFutureLog(id) {
                this.state.futureLogs = this.state.futureLogs.filter(x => x.id !== id);
                this.saveState();
                this.render();
            },

            toggleHabitDay(habitId, isoDate) {
                const h = this.state.habits.find(x => x.id === habitId);
                if (!h) return;
                if (!h.checks) h.checks = {};
                h.checks[isoDate] = !h.checks[isoDate];
                this.saveState();
                this.render();
            }
};
