Object.assign(app, {

            renderAppearanceOpacityControl() {
                const alpha = typeof this.state?.menuOpacity === 'number' ? this.state.menuOpacity : 0.78;
                const pct = Math.round(Math.min(0.98, Math.max(0.45, alpha)) * 100);
                return `
                    <div class="liquid-panel rounded-2xl p-3 space-y-1.5 text-sm">
                        <div class="flex items-center justify-between gap-2">
                            <label for="menu-opacity-slider" class="font-medium text-slate-900">Menu Opacity</label>
                            <div class="flex items-center gap-2">
                                <span id="menu-opacity-value" class="tabular-nums text-xs text-slate-600">${pct}%</span>
                                <button type="button" onclick="app.resetMenuOpacity()" class="px-2 py-0.5 rounded-full liquid-pill text-[11px] font-semibold text-slate-700">
                                    Reset
                                </button>
                            </div>
                        </div>
                        <input
                            id="menu-opacity-slider"
                            type="range"
                            min="45"
                            max="98"
                            step="1"
                            value="${pct}"
                            class="w-full accent-sky-600 cursor-pointer"
                            aria-label="Menu Opacity"
                        />
                    </div>
                `;
            },

            resetMenuOpacity() {
                const defaultAlpha = 0.78;
                if (this.state) this.state.menuOpacity = defaultAlpha;
                if (typeof window.applyMenuOpacity === 'function') {
                    window.applyMenuOpacity(defaultAlpha, false);
                } else {
                    document.documentElement.style.setProperty('--menu-opacity', String(defaultAlpha));
                    const slider = document.getElementById('menu-opacity-slider');
                    const readout = document.getElementById('menu-opacity-value');
                    if (slider) slider.value = '78';
                    if (readout) readout.textContent = '78%';
                }
                this.saveState?.();
                this.showToast('Menu opacity reset to 78%');
            },
    
                addHabit(e) {
                e.preventDefault();
                const inp = document.getElementById('habit-name');
                const name = inp ? inp.value.trim() : '';
                if (!name) return;
                this.state.habits.push({ id: this.uid(), name, icon: '✨', checks: {} });
                e.target.reset();
                this.saveState();
                this.render();
            },

            deleteHabit(habitId) {
                this.state.habits = this.state.habits.filter(h => h.id !== habitId);
                this.saveState();
                this.render();
                this.showToast('Habit deleted');
            },

            computeHabitStats(h) {
                const checks = h.checks || {};
                const checkedDates = Object.keys(checks).filter(d => checks[d]).sort().reverse();
                const totalCompleted = checkedDates.length;

                let currentStreak = 0;
                let cursor = 0;
                const today = this.getTodayISO();
                if (!checks[today]) cursor = -1;
                while (checks[this.getOffsetISO(cursor)]) {
                    currentStreak++;
                    cursor--;
                }

                const asc = [...checkedDates].reverse();
                let bestStreak = 0;
                let run = 0;
                let prevMs = null;
                asc.forEach(iso => {
                    const [y, m, d] = iso.split('-').map(Number);
                    const ms = new Date(y, m - 1, d).getTime();
                    if (prevMs !== null && Math.round((ms - prevMs) / 86400000) === 1) {
                        run++;
                    } else {
                        run = 1;
                    }
                    if (run > bestStreak) bestStreak = run;
                    prevMs = ms;
                });

                const last30 = Array.from({ length: 30 }, (_, i) => this.getOffsetISO(i - 29));
                const done30 = last30.filter(d => checks[d]).length;
                const rate30 = Math.round((done30 / 30) * 100);

                return { totalCompleted, currentStreak, bestStreak, done30, rate30, last30, checkedDates };
            },

            openHabitDetailModal(habitId) {
                const h = this.state.habits.find(x => x.id === habitId);
                if (!h) return;
                const stats = this.computeHabitStats(h);
                this.openModal(`
                    <div class="space-y-4">
                        <div class="flex items-center justify-between gap-2">
                            <div class="flex items-center gap-2.5">
                                <span class="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center text-xl">${h.icon}</span>
                                <div>
                                    <h2 class="text-lg font-bold text-slate-900">${this.escapeHtml(h.name)}</h2>
                                    <p class="text-xs text-slate-600">Complete Habit History &amp; Analytics</p>
                                </div>
                            </div>
                            <button type="button" onclick="app.closeModal()" class="w-8 h-8 rounded-full liquid-pill text-slate-600 flex items-center justify-center">✕</button>
                        </div>

                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                            <div class="liquid-panel rounded-2xl p-3">
                                <div class="text-lg font-bold text-emerald-600">${stats.currentStreak}d</div>
                                <div class="text-[11px] text-slate-600">Current Streak</div>
                            </div>
                            <div class="liquid-panel rounded-2xl p-3">
                                <div class="text-lg font-bold text-sky-600">${stats.bestStreak}d</div>
                                <div class="text-[11px] text-slate-600">Best Streak</div>
                            </div>
                            <div class="liquid-panel rounded-2xl p-3">
                                <div class="text-lg font-bold text-indigo-600">${stats.rate30}%</div>
                                <div class="text-[11px] text-slate-600">30-Day Rate</div>
                            </div>
                            <div class="liquid-panel rounded-2xl p-3">
                                <div class="text-lg font-bold text-slate-900">${stats.totalCompleted}</div>
                                <div class="text-[11px] text-slate-600">Total Days</div>
                            </div>
                        </div>

                        <div class="liquid-panel rounded-2xl p-3.5 space-y-2">
                            <div class="flex items-center justify-between">
                                <span class="text-xs font-bold text-slate-800">Last 30 Days Activity (tap any day to toggle)</span>
                                <span class="text-[11px] text-slate-500">${stats.done30}/30 days</span>
                            </div>
                            <div class="grid grid-cols-10 gap-1.5">
                                ${stats.last30.map(d => {
                                    const ok = !!(h.checks && h.checks[d]);
                                    return `
                                        <button type="button" onclick="app.toggleHabitDay('${h.id}', '${d}'); app.openHabitDetailModal('${h.id}');"
                                            title="${d}"
                                            class="h-8 rounded-lg text-[10px] font-mono flex items-center justify-center transition ${
                                                ok ? 'bg-emerald-500 text-white font-bold shadow-xs' : 'bg-white/75 text-slate-500 hover:bg-white'
                                            }">
                                            ${d.slice(8)}
                                        </button>`;
                                }).join('')}
                            </div>
                        </div>

                        <div class="liquid-panel rounded-2xl p-3.5 space-y-2 max-h-40 overflow-y-auto">
                            <span class="text-xs font-bold text-slate-800 block">Check-In History (${stats.checkedDates.length})</span>
                            ${stats.checkedDates.length
                                ? `<div class="flex flex-wrap gap-1.5">${stats.checkedDates.map(dt => `<span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-medium">✓ ${this.formatNiceDate(dt)}</span>`).join('')}</div>`
                                : `<p class="text-xs text-slate-500">No completed days recorded yet.</p>`}
                        </div>

                        <div class="flex justify-between items-center pt-1">
                            <button type="button" onclick="app.deleteHabit('${h.id}'); app.closeModal();" class="px-3.5 py-2 rounded-2xl bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100">
                                🗑 Delete Habit
                            </button>
                            <button type="button" onclick="app.closeModal()" class="px-4 py-2 rounded-2xl liquid-pill text-xs font-semibold text-slate-800">Close</button>
                        </div>
                    </div>
                `);
            },

            saveMoodToday(e) {
                e.preventDefault();
                const today = this.getTodayISO();
                const time = (this.moodDraft.useCustomTime && this.moodDraft.customTime)
                    ? this.moodDraft.customTime
                    : this.getNowTimeHHMM();
                const mood = this.moodDraft.mood || '🙂 Calm & Focused';
                const energy = Math.max(1, Math.min(5, Number(this.moodDraft.energy) || 4));
                const note = (document.getElementById('mood-note')?.value ?? this.moodDraft.note ?? '').trim();
                const existing = this.getMoodListForDate(today);
                existing.push({
                    id: this.uid(),
                    time,
                    mood,
                    energy,
                    note
                });
                existing.sort((a, b) => (a.time || '00:00').localeCompare(b.time || '00:00'));
                this.state.moods[today] = existing;
                this.moodDraft.note = '';
                this.moodDraft.useCustomTime = false;
                this.moodDraft.customTime = '';
                const noteInp = document.getElementById('mood-note');
                if (noteInp) noteInp.value = '';
                this.saveState();
                this.render();
                this.showToast(`Logged ${mood} (${energy}/5) at ${time}`);
            },

            selectMoodDraftOption(moodLabel) {
                this.moodDraft.mood = moodLabel;
                this.render();
            },

            selectMoodDraftEnergy(level) {
                this.moodDraft.energy = Math.max(1, Math.min(5, Number(level) || 3));
                this.render();
            },

            toggleMoodCustomTime() {
                this.moodDraft.useCustomTime = !this.moodDraft.useCustomTime;
                if (this.moodDraft.useCustomTime && !this.moodDraft.customTime) {
                    this.moodDraft.customTime = this.getNowTimeHHMM();
                }
                this.render();
            },

            applyMoodQuickChip(chipText) {
                const inp = document.getElementById('mood-note');
                const cur = (inp ? inp.value : (this.moodDraft.note || '')).trim();
                const next = cur ? `${cur} • ${chipText}` : chipText;
                this.moodDraft.note = next;
                if (inp) inp.value = next;
            },

            deleteMoodCheckIn(isoDate, checkInId) {
                const list = this.getMoodListForDate(isoDate).filter(x => x.id !== checkInId);
                if (list.length) {
                    this.state.moods[isoDate] = list;
                } else {
                    delete this.state.moods[isoDate];
                }
                this.saveState();
                this.render();
                this.showToast('Check-in removed');
            },

            unlockJournal(e) {
                e.preventDefault();
                const pin = document.getElementById('journal-pin-input').value.trim();
                if (pin === this.state.journalPin) {
                    this.state.journalUnlocked = true;
                    this.render();
                } else {
                    this.showToast('Incorrect PIN (default is 1234)');
                }
            },

            lockJournal() {
                this.state.journalUnlocked = false;
                this.editingJournalId = null;
                this.render();
            },

            changeJournalPin(e) {
                e.preventDefault();
                const inp = document.getElementById('new-journal-pin');
                const val = inp ? inp.value.trim() : '';
                if (!val || val.length < 4) {
                    this.showToast('Enter a 4–8 digit PIN');
                    return;
                }
                this.state.journalPin = val;
                inp.value = '';
                this.saveState();
                this.showToast('Journal PIN updated');
            },

            addJournalEntry(e) {
                e.preventDefault();
                const title = document.getElementById('journal-title')?.value.trim() || 'Untitled Reflection';
                const date = document.getElementById('journal-date')?.value || this.getTodayISO();
                const body = document.getElementById('journal-body')?.value.trim() || '';
                if (!body) return;
                this.state.journalEntries.unshift({ id: this.uid(), date, title, body });
                e.target.reset();
                this.saveState();
                this.render();
                this.showToast('Saved to Private Journal');
            },

            startEditJournalEntry(id) {
                this.editingJournalId = id;
                this.render();
            },

            cancelEditJournalEntry() {
                this.editingJournalId = null;
                this.render();
            },

            saveEditJournalEntry(id, e) {
                if (e) e.preventDefault();
                const jn = (this.state.journalEntries || []).find(x => x.id === id);
                if (!jn) return;
                jn.title = document.getElementById(`edit-jn-title-${id}`)?.value.trim() || jn.title;
                jn.date = document.getElementById(`edit-jn-date-${id}`)?.value || jn.date;
                jn.body = document.getElementById(`edit-jn-body-${id}`)?.value.trim() || jn.body;
                this.editingJournalId = null;
                this.saveState();
                this.render();
                this.showToast('Journal entry updated');
            },

            deleteJournalEntry(id) {
                this.state.journalEntries = (this.state.journalEntries || []).filter(x => x.id !== id);
                if (this.editingJournalId === id) this.editingJournalId = null;
                this.saveState();
                this.render();
                this.showToast('Journal entry deleted');
            },

            renderFilmsView() {
                const mountId = 'bujo-film-diary-mount';
                const currentFilms = Array.isArray(this.state.films) ? this.state.films : [];
                if (currentFilms.length && !localStorage.getItem('bujo_films_v1')) {
                    try { localStorage.setItem('bujo_films_v1', JSON.stringify(currentFilms)); } catch (e) {}
                }
                setTimeout(() => {
                    if (window.BuJoFilmDiary) {
                        BuJoFilmDiary.mount(`#${mountId}`, {
                            storageKey: 'bujo_films_v1',
                            tmdbApiKey: this.getSavedTmdbKey ? this.getSavedTmdbKey() : (localStorage.getItem('bujo_tmdb_api_key') || ''),
                            tmdbEnabled: true,
                            onSave: (updatedFilms) => {
                                this.state.films = updatedFilms;
                                this.saveState();
                            }
                        });
                    }
                }, 0);
                return `<div id="${mountId}" class="max-w-4xl mx-auto"></div>`;
            },

            openLiveVoiceModal() {
                const savedKey = this.getSavedGeminiKey();
                const transcriptHtml = this.liveTranscripts.length
                    ? this.liveTranscripts.map(t => `
                        <div class="flex ${t.role === 'user' ? 'justify-end' : 'justify-start'}">
                            <div class="max-w-[85%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed ${
                                t.role === 'user' ? 'bg-sky-600 text-white' : 'liquid-panel text-slate-800'
                            }">
                                <span class="block text-[10px] opacity-70 mb-0.5">${t.role === 'user' ? 'You' : 'BuJo Co-Pilot'}</span>
                                ${this.escapeHtml(t.text)}
                            </div>
                        </div>`).join('')
                    : `<div class="text-center py-8 space-y-1.5">
                        <p class="text-xs font-medium text-slate-700">Hands-Free Two-Way Voice Bullet Journal</p>
                        <p class="text-[11px] text-slate-500">Tap <strong>Start Two-Way Conversation</strong> below to speak naturally and log tasks or ask questions.</p>
                       </div>`;

                this.openModal(`
                    <div class="space-y-4">
                        <div class="flex items-center justify-between">
                            <div class="flex items-center gap-2.5">
                                <div class="relative w-10 h-10 rounded-2xl bg-gradient-to-br from-[#007AFF] to-[#5856D6] text-white flex items-center justify-center shadow-md">
                                    ${this.liveSessionActive ? '<span class="animate-ping absolute inline-flex h-full w-full rounded-2xl bg-sky-400 opacity-50"></span>' : ''}
                                    <span class="relative text-lg">🎙️</span>
                                </div>
                                <div>
                                    <div class="flex items-center gap-2">
                                        <h2 class="text-base sm:text-lg font-bold text-slate-900">BuJo Voice Co-Pilot</h2>
                                        <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full ${savedKey ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200/80 text-slate-600'}">
                                            ${savedKey ? 'Gemini Live Ready' : 'Browser Voice Mode'}
                                        </span>
                                    </div>
                                    <p id="live-voice-status" class="text-xs ${this.liveSessionActive ? 'text-emerald-600 font-semibold' : 'text-slate-600'}">${this.escapeHtml(this.liveStatusText)}</p>
                                </div>
                            </div>
                            <button type="button" onclick="app.stopLiveVoiceSession(); app.closeModal();" class="w-8 h-8 rounded-full liquid-pill text-slate-600 flex items-center justify-center">✕</button>
                        </div>

                        <div class="flex flex-wrap items-center justify-center gap-2.5">
                            ${!this.liveSessionActive ? `
                                <button type="button" onclick="app.startLiveVoiceSession()" class="px-5 py-3 rounded-2xl liquid-accent text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-md">
                                    <span>🎙️</span>
                                    <span>Start Two-Way Conversation</span>
                                </button>
                            ` : `
                                <button type="button" onclick="app.stopLiveVoiceSession()" class="px-5 py-3 rounded-2xl bg-rose-600 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-md">
                                    <span>⏹</span>
                                    <span>End Conversation</span>
                                </button>
                            `}
                        </div>

                        <div id="live-transcript-box" class="liquid-panel rounded-2xl p-3.5 h-52 overflow-y-auto space-y-2.5">
                            ${transcriptHtml}
                        </div>

                        <form onsubmit="app.handleVoiceChatQuickSubmit(event)" class="flex gap-2">
                            <input id="voice-chat-text-inp" type="text" placeholder="Or type a message in this conversation..." class="flex-1 px-3.5 py-2.5 liquid-input rounded-2xl text-xs">
                            <button type="submit" class="px-4 py-2.5 rounded-2xl liquid-pill text-slate-900 text-xs font-semibold">Send</button>
                        </form>
                    </div>
                `);
                setTimeout(() => {
                    const box = document.getElementById('live-transcript-box');
                    if (box) box.scrollTop = box.scrollHeight;
                }, 20);
            },

            async startLiveVoiceSession() {
                if (this.liveSessionActive) return;
                const apiKey = this.getSavedGeminiKey();

                if (apiKey) {
                    try {
                        this.liveStatusText = 'Connecting to Gemini Live audio...';
                        this.liveSessionActive = true;
                        this.renderDockVoicePreview();
                        if (!document.getElementById('modal-backdrop')?.classList.contains('hidden')) this.openLiveVoiceModal();

                        const stream = await navigator.mediaDevices.getUserMedia({
                            audio: { channelCount: 1, sampleRate: 16000, echoCancellation: true, noiseSuppression: true }
                        });
                        this.liveMediaStream = stream;

                        const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(apiKey)}`;
                        const ws = new WebSocket(wsUrl);
                        this.liveWs = ws;

                        this.livePlaybackCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
                        this.liveNextPlayTime = 0;

                        ws.onopen = () => {
                            this.liveStatusText = '● Live — Speak now (two-way audio active)';
                            this.renderDockVoicePreview();
                            if (!document.getElementById('modal-backdrop')?.classList.contains('hidden')) this.openLiveVoiceModal();

                            ws.send(JSON.stringify({
                                setup: {
                                    model: 'models/gemini-2.0-flash-exp',
                                    generationConfig: {
                                        responseModalities: ['AUDIO'],
                                        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Aoede' } } }
                                    },
                                    systemInstruction: {
                                        parts: [{
                                            text: `You are BuJo Studio Voice Co-Pilot for a user in ${this.getPreferences().location || 'Nuneaton, UK'}. Today is ${this.getTodayISO()}. Keep spoken replies warm, crisp, and concise (1-2 sentences).`
                                        }]
                                    }
                                }
                            }));

                            const AudioCtx = window.AudioContext || window.webkitAudioContext;
                            const inputCtx = new AudioCtx({ sampleRate: 16000 });
                            this.liveAudioCtx = inputCtx;
                            const source = inputCtx.createMediaStreamSource(stream);
                            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
                            this.liveProcessor = processor;

                            processor.onaudioprocess = (ev) => {
                                if (!this.liveSessionActive || ws.readyState !== WebSocket.OPEN) return;
                                const float32 = ev.inputBuffer.getChannelData(0);
                                const pcm16 = new Int16Array(float32.length);
                                for (let i = 0; i < float32.length; i++) {
                                    const s = Math.max(-1, Math.min(1, float32[i]));
                                    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
                                }
                                const bytes = new Uint8Array(pcm16.buffer);
                                let bin = '';
                                for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
                                ws.send(JSON.stringify({
                                    realtimeInput: {
                                        mediaChunks: [{ mimeType: 'audio/pcm;rate=16000', data: btoa(bin) }]
                                    }
                                }));
                            };

                            source.connect(processor);
                            processor.connect(inputCtx.destination);
                        };

                        ws.onmessage = async (event) => {
                            try {
                                const textData = event.data instanceof Blob ? await event.data.text() : event.data;
                                const msg = JSON.parse(textData);
                                const parts = msg?.serverContent?.modelTurn?.parts || [];
                                for (const p of parts) {
                                    if (p.inlineData && p.inlineData.data && this.livePlaybackCtx) {
                                        const bin = atob(p.inlineData.data);
                                        const bytes = new Uint8Array(bin.length);
                                        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                                        const int16 = new Int16Array(bytes.buffer);
                                        const buf = this.livePlaybackCtx.createBuffer(1, int16.length, 24000);
                                        const ch = buf.getChannelData(0);
                                        for (let i = 0; i < int16.length; i++) ch[i] = int16[i] / 32768.0;
                                        const src = this.livePlaybackCtx.createBufferSource();
                                        src.buffer = buf;
                                        src.connect(this.livePlaybackCtx.destination);
                                        const startAt = Math.max(this.liveNextPlayTime, this.livePlaybackCtx.currentTime);
                                        src.start(startAt);
                                        this.liveNextPlayTime = startAt + buf.duration;
                                    }
                                    if (p.text) {
                                        this.liveTranscripts.push({ role: 'assistant', text: p.text });
                                        this.renderDockVoicePreview();
                                        if (!document.getElementById('modal-backdrop')?.classList.contains('hidden')) this.openLiveVoiceModal();
                                    }
                                }
                            } catch (e) {}
                        };

                        ws.onerror = () => { this.stopLiveVoiceSession(); };
                        ws.onclose = () => { if (this.liveSessionActive) this.stopLiveVoiceSession(); };
                        return;
                    } catch (err) {
                        this.stopLiveVoiceSession();
                    }
                }

                const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
                if (!SpeechRec) {
                    this.showToast('Microphone speech recognition not supported in this browser');
                    return;
                }

                const rec = new SpeechRec();
                rec.lang = 'en-GB';
                rec.continuous = true;
                rec.interimResults = false;
                this.liveSpeechRec = rec;
                this.liveSessionActive = true;
                this.liveStatusText = '● Listening — Speak your tasks or plans...';
                this.renderDockVoicePreview();
                if (!document.getElementById('modal-backdrop')?.classList.contains('hidden')) this.openLiveVoiceModal();

                rec.onresult = (e) => {
                    const last = e.results[e.results.length - 1];
                    if (!last || !last.isFinal) return;
                    const spoken = last[0].transcript.trim();
                    if (!spoken) return;
                    this.liveTranscripts.push({ role: 'user', text: spoken });
                    const parsed = this.parseNaturalTimeRange(spoken);
                    this.addBulletItem(parsed.text, 'task', this.state.selectedDate, {
                        blockTime: parsed.blockTime,
                        endTime: parsed.endTime
                    });
                    const reply = parsed.blockTime && parsed.endTime
                        ? `Logged ${parsed.text} from ${parsed.blockTime} to ${parsed.endTime}.`
                        : `Added ${parsed.text} to your Daily Log.`;
                    this.liveTranscripts.push({ role: 'assistant', text: reply });
                    this.renderDockVoicePreview();
                    if (!document.getElementById('modal-backdrop')?.classList.contains('hidden')) this.openLiveVoiceModal();
                };

                rec.onerror = () => { this.stopLiveVoiceSession(); };
                rec.onend = () => { if (this.liveSessionActive) { try { rec.start(); } catch (e) {} } };
                try { rec.start(); } catch (e) { this.stopLiveVoiceSession(); }
            },

            stopLiveVoiceSession() {
                this.liveSessionActive = false;
                this.liveStatusText = 'Ready for two-way voice conversation';
                try { if (this.liveWs) this.liveWs.close(); } catch (e) {}
                this.liveWs = null;
                try { if (this.liveProcessor) this.liveProcessor.disconnect(); } catch (e) {}
                this.liveProcessor = null;
                try { if (this.liveAudioCtx) this.liveAudioCtx.close(); } catch (e) {}
                this.liveAudioCtx = null;
                try { if (this.liveMediaStream) this.liveMediaStream.getTracks().forEach(t => t.stop()); } catch (e) {}
                this.liveMediaStream = null;
                try { if (this.liveSpeechRec) this.liveSpeechRec.stop(); } catch (e) {}
                this.liveSpeechRec = null;
                this.renderDockVoicePreview();
                if (!document.getElementById('modal-backdrop')?.classList.contains('hidden')) this.openLiveVoiceModal();
            },

            handleVoiceChatQuickSubmit(e) {
                e.preventDefault();
                const inp = document.getElementById('voice-chat-text-inp');
                const val = inp ? inp.value.trim() : '';
                if (!val) return;
                this.liveTranscripts.push({ role: 'user', text: val });
                const parsed = this.parseNaturalTimeRange(val);
                this.addBulletItem(parsed.text, 'task', this.state.selectedDate, {
                    blockTime: parsed.blockTime,
                    endTime: parsed.endTime
                });
                const reply = parsed.blockTime && parsed.endTime
                    ? `Logged "${parsed.text}" from ${parsed.blockTime} to ${parsed.endTime}.`
                    : `Added "${parsed.text}" to your Daily Log.`;
                this.liveTranscripts.push({ role: 'assistant', text: reply });
                inp.value = '';
                this.openLiveVoiceModal();
            },

            setView(view, date = null) {
                if (this.state.currentView === 'films' && view !== 'films') {
                    this._filmSpreadUnmount?.();
                    this._filmSpreadUnmount = null;
                    this._filmSpreadMountedEl = null;
                }
                if (this.state.currentView === 'daily' && view !== 'daily') {
                    this._dailySpreadUnmount?.();
                    this._dailySpreadUnmount = null;
                    this._dailySpreadMountedEl = null;
                }
                this.collapseAllBullets();
                this.closeFloatingMenu();
                this.closeAllDockPopups();
                this.state.currentView = view;
                if (date) this.state.selectedDate = date;
                this.saveState();
                this.render();
            },

            changeDay(delta) {
                const cur = this.state.selectedDate || this.getTodayISO();
                const [y, m, d] = cur.split('-').map(Number);
                const dt = new Date(y, m - 1, d + delta);
                const next = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
                this.setView('daily', next);
            },

            handleSearch(q) {
                this.state.searchQuery = (q || '').trim();
                this.render();
            },

            inferFutureBucketFromDate(isoDate) {
                if (!isoDate) return 'Next Month';
                const today = this.getTodayISO();
                if (isoDate.slice(0, 7) === today.slice(0, 7)) return 'This Month';
                const [ty, tm] = today.split('-').map(Number);
                const [iy, im] = isoDate.split('-').map(Number);
                const diffMonths = (iy - ty) * 12 + (im - tm);
                if (diffMonths <= 1) return 'Next Month';
                if (diffMonths <= 4) return 'Q2 / Later';
                return 'Q3 / Later';
            },

            getCombinedBulletsForDate(isoDate) {
                const direct = (this.state.bullets || []).filter(b => b.date === isoDate);
                const futureLinked = (this.state.futureLogs || [])
                    .filter(fl => fl.date === isoDate)
                    .map(fl => ({
                        id: fl.id,
                        date: fl.date,
                        type: fl.type || 'event',
                        status: fl.status || 'open',
                        text: fl.text,
                        priority: false,
                        pinned: false,
                        energy: 'med',
                        blockTime: fl.blockTime || '',
                        endTime: fl.endTime || '',
                        projectId: '',
                        location: fl.location || '',
                        url: fl.url || '',
                        notes: fl.notes || '',
                        subtasks: [],
                        isFutureLink: true,
                        futureSource: fl.source || 'Future Log'
                    }));
                return [...futureLinked, ...direct];
            },

            buildHeuristicProjectPlan(goalTitle) {
                const clean = (goalTitle || '').trim();
                const q = encodeURIComponent(clean);
                if (/german/i.test(clean)) {
                    return {
                        icon: '🇩🇪',
                        description: 'Structured daily immersion, core A1–A2 grammar, and active speaking practice.',
                        milestones: [
                            'Set up daily 15-minute Anki spaced-repetition vocab deck',
                            'Complete DW Nicos Weg A1 Episode 1–10 lessons',
                            'Master present tense verbs, articles (der/die/das) & numbers',
                            'Listen to 1 Easy German or Slow German podcast episode weekly',
                            'Book first 30-minute beginner conversation session with a tutor'
                        ],
                        resources: [
                            { label: 'DW Learn German (Nicos Weg)', url: 'https://learngerman.dw.com/en/nicos-weg/c-36519789' },
                            { label: 'Easy German (YouTube)', url: 'https://www.youtube.com/@EasyGerman' },
                            { label: 'Leo German-English Dictionary', url: 'https://dict.leo.org/german-english/' }
                        ]
                    };
                }
                return {
                    icon: '🚀',
                    description: `Actionable roadmap and curated guides for ${clean}.`,
                    milestones: [
                        `Define clear success criteria & target deadline for ${clean}`,
                        `Gather tools, references, and starter materials`,
                        `Complete first 30-minute foundational milestone`,
                        `Review progress and adjust next actions`,
                        `Final polish & completion check`
                    ],
                    resources: [
                        { label: `🔎 ${clean} Starter Guides`, url: `https://www.google.com/search?q=${q}+beginners+guide` },
                        { label: `▶ ${clean} YouTube Tutorials`, url: `https://www.youtube.com/results?search_query=${q}+tutorial` }
                    ]
                };
            },

            async fetchSmartProjectPlan(goalTitle) {
                const baseline = this.buildHeuristicProjectPlan(goalTitle);
                const apiKey = this.getSavedGeminiKey();
                if (!apiKey) return baseline;
                try {
                    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${encodeURIComponent(apiKey)}`;
                    const prompt = `Create a practical project roadmap for the goal: "${goalTitle}". Return ONLY valid JSON: {"icon": "single emoji", "description": "1-sentence goal summary", "milestones": ["step 1", "step 2", "step 3", "step 4", "step 5"], "resources": [{"label": "Resource Name", "url": "https://..."}]}`;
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
                        return {
                            icon: parsed.icon || baseline.icon,
                            description: parsed.description || baseline.description,
                            milestones: Array.isArray(parsed.milestones) && parsed.milestones.length ? parsed.milestones : baseline.milestones,
                            resources: Array.isArray(parsed.resources) && parsed.resources.length ? parsed.resources : baseline.resources
                        };
                    }
                } catch (e) {}
                return baseline;
            },

            async smartAutoPopulateNewProject() {
                const titleInp = document.getElementById('prj-title');
                const title = titleInp?.value.trim() || '';
                if (!title) {
                    this.showToast('Enter a project goal first (e.g. "Learn German")');
                    if (titleInp) titleInp.focus();
                    return;
                }
                const targetDate = document.getElementById('prj-target')?.value || '';
                const customIcon = document.getElementById('prj-icon')?.value.trim() || '';
                const customDesc = document.getElementById('prj-desc')?.value.trim() || '';

                this.smartProjectLoading = true;
                this.render();

                const plan = await this.fetchSmartProjectPlan(title);
                this.state.projects.unshift({
                    id: this.uid(),
                    title,
                    icon: customIcon || plan.icon,
                    status: 'active',
                    targetDate,
                    description: customDesc || plan.description,
                    milestones: plan.milestones.map(txt => ({ id: this.uid(), text: txt, done: false })),
                    resources: plan.resources
                });

                this.smartProjectLoading = false;
                this.saveState();
                this.render();
                this.showToast(`✦ Smart-populated "${title}" with milestones & resources`);
            },

            async smartFillExistingProject(projectId) {
                const proj = (this.state.projects || []).find(p => p.id === projectId);
                if (!proj) return;
                this.smartProjectLoading = true;
                this.render();

                const plan = await this.fetchSmartProjectPlan(proj.title);
                if (!proj.description) proj.description = plan.description;
                plan.milestones.forEach(txt => {
                    if (!proj.milestones.some(m => m.text === txt)) {
                        proj.milestones.push({ id: this.uid(), text: txt, done: false });
                    }
                });
                if (!Array.isArray(proj.resources)) proj.resources = [];
                plan.resources.forEach(r => {
                    if (!proj.resources.some(existing => existing.url === r.url)) {
                        proj.resources.push(r);
                    }
                });

                this.smartProjectLoading = false;
                this.saveState();
                this.render();
                this.showToast(`✦ Added smart milestones & resources to "${proj.title}"`);
            },

            openInboxModal() {
                this.setView('triage');
            },

            handleTriageImageUpload(event) {
                const file = event.target?.files?.[0];
                if (!file) return;
                this.handleTriageImageFile(file);
                event.target.value = '';
            },

            fileToBase64(file) {
                return new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => {
                        const result = String(reader.result || '');
                        const commaIdx = result.indexOf(',');
                        resolve({
                            dataUrl: result,
                            base64: commaIdx >= 0 ? result.slice(commaIdx + 1) : result,
                            mimeType: file.type || 'image/jpeg'
                        });
                    };
                    reader.onerror = reject;
                    reader.readAsDataURL(file);
                });
            },

            async handleTriageImageFile(file) {
                if (!file || !file.type.startsWith('image/')) {
                    this.showToast('Please select a valid photo or screenshot');
                    return;
                }
                if (this.state.currentView !== 'triage') {
                    this.state.currentView = 'triage';
                }
                this.triageImageScanning = true;
                this.triageImageStatus = 'Reading photo / screenshot and extracting tasks & appointments...';
                this.render();

                try {
                    const { dataUrl, base64, mimeType } = await this.fileToBase64(file);
                    const apiKey = this.getSavedGeminiKey();
                    let extractedItems = [];

                    if (apiKey) {
                        try {
                            const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${encodeURIComponent(apiKey)}`;
                            const prompt = `Today is ${this.getTodayISO()}. Inspect this photo of a letter, appointment card, receipt, flyer, or screenshot.
Extract EVERY actionable task, deadline, or scheduled appointment/event shown in the image.
Return ONLY valid JSON matching:
{"items": [{"type": "task"|"event", "title": "concise bullet title", "date": "YYYY-MM-DD or empty", "time": "HH:MM in 24h or empty", "location": "place/clinic/address or empty"}]}`;

                            const res = await fetch(apiUrl, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                    contents: [{
                                        parts: [
                                            { text: prompt },
                                            { inline_data: { mime_type: mimeType, data: base64 } }
                                        ]
                                    }],
                                    generationConfig: { responseMimeType: 'application/json' }
                                })
                            });

                            if (res.ok) {
                                const data = await res.json();
                                const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
                                const parsed = JSON.parse(rawJson);
                                if (Array.isArray(parsed.items)) {
                                    extractedItems = parsed.items.filter(x => x && x.title);
                                }
                            }
                        } catch (e) {}
                    }

                    if (!extractedItems.length) {
                        this.triageImageStatus = 'Running on-device text recognition (OCR)...';
                        this.render();
                        let ocrText = '';
                        if (window.Tesseract && typeof window.Tesseract.recognize === 'function') {
                            const ocrRes = await window.Tesseract.recognize(dataUrl, 'eng');
                            ocrText = (ocrRes?.data?.text || '').trim();
                        }

                        if (ocrText) {
                            const lines = ocrText
                                .split(/\r?\n/)
                                .map(l => l.replace(/\s+/g, ' ').trim())
                                .filter(l => l.length >= 4);

                            for (const line of lines) {
                                const ext = await this.extractActionFromEmailContent(line, '', line);
                                if (ext) extractedItems.push(ext);
                            }

                            if (!extractedItems.length) {
                                const summaryLine = lines.slice(0, 3).join(' — ').slice(0, 140);
                                const isEv = /\b(appointment|clinic|hospital|dentist|gp|booking|reservation|date|time|am|pm)\b/i.test(ocrText);
                                const isoMatch = ocrText.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
                                const ukDateMatch = ocrText.match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d{2})\b/);
                                let foundDate = isoMatch ? isoMatch[1] : '';
                                if (!foundDate && ukDateMatch) {
                                    foundDate = `${ukDateMatch[3]}-${ukDateMatch[2].padStart(2, '0')}-${ukDateMatch[1].padStart(2, '0')}`;
                                }
                                extractedItems.push({
                                    type: isEv ? 'event' : 'task',
                                    title: summaryLine || 'Scanned letter / screenshot item',
                                    date: foundDate,
                                    time: '',
                                    location: ''
                                });
                            }
                        }
                    }

                    if (!extractedItems.length) {
                        this.triageImageScanning = false;
                        this.triageImageStatus = 'Could not read clear text from that image. Try a sharper photo or add your Gemini API key in Settings.';
                        this.render();
                        this.showToast('No readable text detected in image');
                        return;
                    }

                    extractedItems.forEach(item => {
                        this.state.inboxItems.unshift({
                            id: this.uid(),
                            text: item.title,
                            extractedType: item.type === 'event' ? 'event' : 'task',
                            extractedDate: item.date || '',
                            extractedTime: item.time || '',
                            extractedLocation: item.location || '',
                            source: 'Photo / Screenshot Scan',
                            createdAt: this.getTodayISO()
                        });
                    });

                    this.triageImageScanning = false;
                    this.triageImageStatus = `Extracted ${extractedItems.length} item(s) from your photo / screenshot.`;
                    this.saveState();
                    this.render();
                    this.showToast(`Extracted ${extractedItems.length} item(s) into Triage`);
                } catch (err) {
                    this.triageImageScanning = false;
                    this.triageImageStatus = 'Error reading image. Please try again.';
                    this.render();
                    this.showToast('Image scan failed');
                }
            },

            renderTriageView() {
                const items = this.state.inboxItems || [];
                const isConnected = !!this.googleAccessToken;
                const eventItems = items.filter(it => it.extractedType === 'event');
                const taskItems = items.filter(it => it.extractedType !== 'event');

                return `
                    <div id="triage-paste-zone" class="space-y-5">
                        <section class="liquid-glass rounded-3xl p-4 sm:p-6 space-y-4">
                            <div class="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <div class="flex items-center gap-2">
                                        <h1 class="text-xl sm:text-2xl font-bold text-slate-900">📥 Inbox Triage &amp; Smart Scan</h1>
                                        <span class="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 text-xs font-bold">${items.length} pending</span>
                                    </div>
                                    <p class="text-xs text-slate-600 mt-0.5">Snap an appointment letter, upload or paste a screenshot (⌘V), or sync Gmail to extract tasks and events.</p>
                                </div>

                                <div class="flex flex-wrap items-center gap-2">
                                    <button type="button" onclick="document.getElementById('triage-camera-input').click()"
                                        class="px-3.5 py-2 rounded-full liquid-pill text-xs font-semibold text-slate-900">
                                        📸 Take Photo
                                    </button>
                                    <button type="button" onclick="document.getElementById('triage-image-input').click()"
                                        class="px-3.5 py-2 rounded-full liquid-pill text-xs font-semibold text-sky-700">
                                        🖼️ Upload Screenshot
                                    </button>
                                    <a href="https://mail.google.com/mail/u/0/#search/is%3Astarred+OR+is%3Aunread" target="_blank" rel="noopener"
                                        class="px-3.5 py-2 rounded-full liquid-pill text-xs font-semibold text-slate-800">
                                        ✉️ Open Gmail ↗
                                    </a>
                                    <button type="button" onclick="app.openGoogleSyncModal()" class="px-4 py-2 rounded-full liquid-accent text-white text-xs font-semibold">
                                        ${isConnected ? '↻ Sync Google' : '🔗 Connect Google'}
                                    </button>
                                </div>
                            </div>

                            ${this.triageImageScanning ? `
                                <div class="liquid-panel rounded-2xl p-3.5 flex items-center gap-2.5 text-xs font-semibold text-sky-800">
                                    <span class="animate-spin text-base">📷</span>
                                    <span>${this.escapeHtml(this.triageImageStatus)}</span>
                                </div>
                            ` : (this.triageImageStatus ? `
                                <div class="liquid-panel rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-medium text-emerald-800">
                                    <span>✓ ${this.escapeHtml(this.triageImageStatus)}</span>
                                    <button type="button" onclick="app.triageImageStatus=''; app.render();" class="text-slate-500 hover:text-slate-800 font-bold">✕</button>
                                </div>
                            ` : '')}

                            <form onsubmit="app.addInboxItem(event)" class="flex flex-wrap sm:flex-nowrap gap-2">
                                <input id="inbox-new-text" type="text" placeholder="Capture a quick note, paste an email snippet, or press ⌘V to paste a screenshot..."
                                    class="flex-1 min-w-0 px-4 py-2.5 text-xs sm:text-sm liquid-input rounded-2xl">
                                <button type="submit" class="px-5 py-2.5 rounded-2xl liquid-accent text-white text-xs sm:text-sm font-semibold shrink-0">+ Add to Queue</button>
                            </form>
                        </section>

                        ${items.length ? `
                            <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
                                <section class="liquid-glass rounded-3xl p-4 sm:p-5 space-y-3">
                                    <div class="flex items-center justify-between">
                                        <h2 class="text-sm sm:text-base font-bold text-slate-900">• Actionable Tasks (${taskItems.length})</h2>
                                        <span class="text-[11px] text-slate-500">Route to Today or Future Log</span>
                                    </div>
                                    <div class="space-y-3">
                                        ${taskItems.length ? taskItems.map(it => this.renderTriageItemCard(it)).join('') : `
                                            <div class="liquid-panel rounded-2xl p-6 text-center text-xs text-slate-500">No pending tasks in queue.</div>
                                        `}
                                    </div>
                                </section>

                                <section class="liquid-glass rounded-3xl p-4 sm:p-5 space-y-3">
                                    <div class="flex items-center justify-between">
                                        <h2 class="text-sm sm:text-base font-bold text-slate-900">o Scheduled Events &amp; Dates (${eventItems.length})</h2>
                                        <span class="text-[11px] text-slate-500">Auto-surfaces on target date</span>
                                    </div>
                                    <div class="space-y-3">
                                        ${eventItems.length ? eventItems.map(it => this.renderTriageItemCard(it)).join('') : `
                                            <div class="liquid-panel rounded-2xl p-6 text-center text-xs text-slate-500">No extracted events in queue.</div>
                                        `}
                                    </div>
                                </section>
                            </div>
                        ` : `
                            <section class="liquid-glass rounded-3xl p-10 text-center space-y-2">
                                <div class="text-3xl">✨</div>
                                <h2 class="text-base font-bold text-slate-900">Inbox Zero!</h2>
                                <p class="text-xs text-slate-600 max-w-md mx-auto">All extracted Gmail items, photo scans, and quick captures have been triaged into your Daily Log or Future Log.</p>
                            </section>
                        `}
                    </div>
                `;
            },

            renderTriageItemCard(it) {
                const isEv = it.extractedType === 'event';
                return `
                    <div class="liquid-panel rounded-2xl p-4 space-y-3 text-xs">
                        <div class="flex items-start justify-between gap-2.5">
                            <div class="min-w-0 space-y-1.5 flex-1">
                                <div class="flex flex-wrap items-center gap-1.5">
                                    <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${isEv ? 'bg-sky-100 text-sky-800' : 'bg-amber-100 text-amber-800'}">
                                        ${isEv ? 'o Extracted Event' : '• Extracted Task'}
                                    </span>
                                    ${it.source ? `<span class="px-2 py-0.5 rounded-full bg-white/85 text-slate-600 text-[10px] font-semibold border border-white">${this.escapeHtml(it.source)}</span>` : ''}
                                    ${it.extractedDate ? `<span class="text-[11px] font-mono font-semibold text-emerald-700">📅 ${this.escapeHtml(it.extractedDate)}${it.extractedTime ? ` @ ${this.escapeHtml(it.extractedTime)}` : ''}</span>` : ''}
                                    ${it.extractedLocation ? `<span class="text-[11px] text-slate-600">📍 ${this.escapeHtml(it.extractedLocation)}</span>` : ''}
                                </div>
                                <p class="font-semibold text-slate-900 text-sm leading-snug">${this.escapeHtml(it.text)}</p>
                            </div>
                            <button type="button" onclick="app.deleteInboxItem('${it.id}')" title="Dismiss item" class="w-7 h-7 rounded-full bg-white/80 text-slate-400 hover:text-rose-600 flex items-center justify-center shrink-0">✕</button>
                        </div>

                        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/60">
                            <div class="flex flex-wrap items-center gap-1.5">
                                <button type="button" onclick="app.triageInboxToDaily('${it.id}')" class="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-semibold">
                                    → Today (${isEv ? 'Event' : 'Task'})
                                </button>
                                <button type="button" onclick="app.triageInboxToFuture('${it.id}')" class="px-3 py-1.5 rounded-xl bg-sky-100 text-sky-800 font-semibold">
                                    → Future Log ${it.extractedDate ? `(${it.extractedDate})` : ''}
                                </button>
                            </div>
                            ${it.gmailUrl ? `<a href="${this.escapeHtml(it.gmailUrl)}" target="_blank" rel="noopener" class="text-[11px] font-semibold text-rose-600 hover:underline">✉️ Open Email ↗</a>` : ''}
                        </div>
                    </div>
                `;
            },

            async addInboxItem(e) {
                e.preventDefault();
                const inp = document.getElementById('inbox-new-text');
                const text = inp ? inp.value.trim() : '';
                if (!text) return;
                const extracted = await this.extractActionFromEmailContent(text, '', text);
                this.state.inboxItems.unshift({
                    id: this.uid(),
                    text: extracted ? extracted.title : text,
                    extractedType: extracted ? extracted.type : 'task',
                    extractedDate: extracted ? extracted.date : '',
                    extractedTime: extracted ? extracted.time : '',
                    extractedLocation: extracted ? extracted.location : '',
                    source: 'Quick Inbox',
                    createdAt: this.getTodayISO()
                });
                inp.value = '';
                this.saveState();
                this.render();
                this.showToast('Added to Inbox Triage');
            },

            triageInboxToDaily(id) {
                const it = this.state.inboxItems.find(x => x.id === id);
                if (!it) return;
                this.addBulletItem(it.text, it.extractedType || 'task', this.state.selectedDate || this.getTodayISO(), {
                    blockTime: it.extractedTime || '',
                    location: it.extractedLocation || '',
                    url: it.gmailUrl || ''
                });
                this.state.inboxItems = this.state.inboxItems.filter(x => x.id !== id);
                this.saveState();
                this.render();
                this.showToast('Added to Daily Log');
            },

            triageInboxToFuture(id) {
                const it = this.state.inboxItems.find(x => x.id === id);
                if (!it) return;
                const dateISO = it.extractedDate || '';
                this.state.futureLogs.unshift({
                    id: this.uid(),
                    month: dateISO ? this.inferFutureBucketFromDate(dateISO) : 'Next Month',
                    date: dateISO,
                    blockTime: it.extractedTime || '',
                    endTime: '',
                    location: it.extractedLocation || '',
                    url: it.gmailUrl || '',
                    type: it.extractedType || 'task',
                    source: it.source || 'Inbox Extract',
                    text: it.text,
                    status: 'open'
                });
                this.state.inboxItems = this.state.inboxItems.filter(x => x.id !== id);
                this.saveState();
                this.render();
                this.showToast(dateISO ? `Scheduled in Future Log (auto-surfaces ${dateISO})` : 'Added to Future Log');
            },

            deleteInboxItem(id) {
                this.state.inboxItems = this.state.inboxItems.filter(x => x.id !== id);
                this.saveState();
                this.render();
            },

            handleBookTitleInput(val) {
                clearTimeout(this.bookSearchTimer);
                const q = (val || '').trim();
                if (q.length < 2) {
                    this.bookSearchResults = [];
                    this.renderBookSearchResultsBox();
                    return;
                }
                this.bookSearchTimer = setTimeout(() => this.searchBooksOnline(q), 360);
            },

            async searchBooksOnline(query) {
                const q = (query || document.getElementById('book-title')?.value || '').trim();
                if (!q) return;
                this.bookSearchLoading = true;
                this.bookSearchError = '';
                this.renderBookSearchResultsBox();

                let results = [];
                try {
                    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=10`;
                    const res = await fetch(url);
                    if (res.ok) {
                        const data = await res.json();
                        (data.docs || []).forEach(doc => {
                            if (!doc.title) return;
                            const cover = doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : '';
                            results.push({
                                title: doc.title,
                                author: Array.isArray(doc.author_name) ? doc.author_name.slice(0, 2).join(', ') : '',
                                year: doc.first_publish_year ? String(doc.first_publish_year) : '',
                                cover,
                                synopsis: Array.isArray(doc.first_sentence) ? doc.first_sentence[0] : (doc.first_sentence || '')
                            });
                        });
                    }
                } catch (e) {}

                this.bookSearchResults = results.slice(0, 10);
                this.bookSearchLoading = false;
                if (!this.bookSearchResults.length) {
                    this.bookSearchError = 'No online matches found — enter details manually below.';
                }
                this.renderBookSearchResultsBox();
            },

            renderBookSearchResultsBox() {
                const box = document.getElementById('book-search-dropdown');
                if (!box) return;
                if (this.bookSearchLoading) {
                    box.classList.remove('hidden');
                    box.innerHTML = `<div class="p-3 text-xs text-slate-500">Searching book catalog...</div>`;
                    return;
                }
                if (!this.bookSearchResults.length) {
                    if (this.bookSearchError) {
                        box.classList.remove('hidden');
                        box.innerHTML = `<div class="p-3 text-xs text-slate-500 flex items-center justify-between gap-2"><span>${this.escapeHtml(this.bookSearchError)}</span><button type="button" onclick="document.getElementById('book-search-dropdown').classList.add('hidden')" class="text-slate-700 font-semibold">✕</button></div>`;
                    } else {
                        box.classList.add('hidden');
                        box.innerHTML = '';
                    }
                    return;
                }
                box.classList.remove('hidden');
                box.innerHTML = this.bookSearchResults.map((b, idx) => `
                    <button type="button" onclick="app.selectBookSearchResult(${idx})"
                        class="w-full text-left p-2.5 hover:bg-white/85 flex items-center gap-3 border-b border-white/60 last:border-b-0 transition">
                        ${b.cover
                            ? `<img src="${this.escapeHtml(b.cover)}" alt="" onerror="this.style.display='none'" class="w-10 h-14 object-cover rounded-lg shadow-xs shrink-0 bg-slate-200">`
                            : `<div class="w-10 h-14 rounded-lg bg-slate-200 flex items-center justify-center text-base shrink-0">📖</div>`}
                        <div class="min-w-0 flex-1">
                            <p class="text-xs font-bold text-slate-900 truncate">${this.escapeHtml(b.title)} ${b.year ? `<span class="font-normal text-slate-500">(${this.escapeHtml(b.year)})</span>` : ''}</p>
                            ${b.author ? `<p class="text-[11px] text-slate-600 truncate">By ${this.escapeHtml(b.author)}</p>` : ''}
                        </div>
                        <span class="text-[11px] font-semibold text-sky-700 shrink-0">Select ↵</span>
                    </button>
                `).join('');
            },

            selectBookSearchResult(idx) {
                const b = this.bookSearchResults[idx];
                if (!b) return;
                this.bookAddExpanded = true;
                const detailsPanel = document.getElementById('book-details-panel');
                const toggleBtn = document.getElementById('book-details-toggle');
                if (detailsPanel) detailsPanel.classList.remove('hidden');
                if (toggleBtn) toggleBtn.textContent = '▴ Less';

                const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
                setVal('book-title', b.title);
                setVal('book-author', b.author);
                setVal('book-year', b.year);
                setVal('book-cover', b.cover);
                setVal('book-synopsis', b.synopsis);
                this.bookSearchResults = [];
                this.renderBookSearchResultsBox();
                this.showToast(`Auto-filled "${b.title}"`);
            },

            toggleBookAddDetails() {
                this.bookAddExpanded = !this.bookAddExpanded;
                const panel = document.getElementById('book-details-panel');
                const btn = document.getElementById('book-details-toggle');
                if (panel) panel.classList.toggle('hidden', !this.bookAddExpanded);
                if (btn) btn.textContent = this.bookAddExpanded ? '▴ Less' : '+ Details';
            },

            addBook(e) {
                e.preventDefault();
                const title = document.getElementById('book-title')?.value.trim() || '';
                if (!title) return;
                const author = document.getElementById('book-author')?.value.trim() || '';
                const year = document.getElementById('book-year')?.value.trim() || '';
                const status = document.getElementById('book-status')?.value || 'toread';
                const format = document.getElementById('book-format')?.value || 'book';
                const startedDate = document.getElementById('book-started-date')?.value || '';
                const synopsis = document.getElementById('book-synopsis')?.value.trim() || '';
                const cover = document.getElementById('book-cover')?.value.trim() || '';

                this.state.books.unshift({
                    id: this.uid(),
                    title,
                    author,
                    year,
                    cover,
                    synopsis,
                    startedDate: status !== 'toread' ? startedDate : '',
                    finishedDate: status === 'read' ? this.getTodayISO() : '',
                    format,
                    rating: 0,
                    status,
                    notes: ''
                });
                e.target.reset();
                this.bookSearchResults = [];
                this.bookAddExpanded = false;
                this.saveState();
                this.render();
                this.showToast(`Saved "${title}" to Reading List`);
            },

            startReadingBook(id) {
                const b = this.state.books.find(x => x.id === id);
                if (!b) return;
                b.status = 'reading';
                if (!b.startedDate) b.startedDate = this.getTodayISO();
                this.saveState();
                this.render();
            },

            finishReadingBook(id) {
                const b = this.state.books.find(x => x.id === id);
                if (!b) return;
                b.status = 'read';
                if (!b.startedDate) b.startedDate = this.getTodayISO();
                if (!b.finishedDate) b.finishedDate = this.getTodayISO();
                this.saveState();
                this.render();
            },

            toggleBookRead(id) {
                const b = this.state.books.find(x => x.id === id);
                if (!b) return;
                b.status = b.status === 'read' ? 'toread' : 'read';
                this.saveState();
                this.render();
            },

            updateBookRating(id, newRating) {
                const b = this.state.books.find(x => x.id === id);
                if (!b) return;
                b.rating = Number(newRating) || 0;
                this.saveState();
                this.render();
            },

            updateBookFormat(id, newFormat) {
                const b = this.state.books.find(x => x.id === id);
                if (!b) return;
                b.format = newFormat || 'book';
                this.saveState();
                this.render();
            },

            deleteBook(id) {
                this.state.books = this.state.books.filter(x => x.id !== id);
                this.saveState();
                this.render();
            },

            getBookFormatBadge(fmt) {
                const map = { book: '📘 Book', kindle: '📱 Kindle', audiobook: '🎧 Audiobook' };
                return map[fmt] || '📘 Book';
            },

            openBookDetailModal(id) {
                const b = this.state.books.find(x => x.id === id);
                if (!b) return;
                this.openModal(`
                    <div class="space-y-4">
                        <div class="flex items-start justify-between gap-3">
                            <div class="flex gap-4 items-start min-w-0">
                                ${b.cover
                                    ? `<img src="${this.escapeHtml(b.cover)}" alt="${this.escapeHtml(b.title)}" onerror="this.style.display='none'" class="w-24 h-36 object-cover rounded-2xl shadow-md shrink-0 bg-slate-200">`
                                    : `<div class="w-24 h-36 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-white flex items-center justify-center text-3xl shrink-0">📖</div>`}
                                <div class="min-w-0 space-y-1.5">
                                    <h2 class="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                                        ${this.escapeHtml(b.title)} ${b.year ? `<span class="text-slate-500 font-normal">(${this.escapeHtml(b.year)})</span>` : ''}
                                    </h2>
                                    ${b.author ? `<p class="text-xs sm:text-sm font-medium text-slate-600">By ${this.escapeHtml(b.author)}</p>` : ''}
                                    <div class="flex flex-wrap items-center gap-2 pt-1">
                                        <span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-white/85 text-slate-700 border border-white">${this.getBookFormatBadge(b.format)}</span>
                                        ${b.rating ? `<span class="text-sm text-amber-500">${'★'.repeat(b.rating)}${'☆'.repeat(5 - b.rating)}</span>` : ''}
                                    </div>
                                </div>
                            </div>
                            <button type="button" onclick="app.closeModal()" class="w-8 h-8 rounded-full liquid-pill text-slate-600 flex items-center justify-center shrink-0">✕</button>
                        </div>
                        <div class="liquid-panel rounded-2xl p-4 space-y-1.5">
                            <h3 class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Synopsis</h3>
                            <p class="text-xs sm:text-sm text-slate-800 leading-relaxed">${b.synopsis ? this.escapeHtml(b.synopsis) : 'No synopsis saved for this book yet.'}</p>
                        </div>
                    </div>
                `);
            },

            renderBookCard(b) {
                const statusPill = b.status === 'read'
                    ? `<button type="button" onclick="app.toggleBookRead('${b.id}')" class="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700">✓ Read</button>`
                    : (b.status === 'reading'
                        ? `<button type="button" onclick="app.finishReadingBook('${b.id}')" class="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-600 text-white shadow-xs">✓ Mark Finished</button>`
                        : `<button type="button" onclick="app.startReadingBook('${b.id}')" class="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-sky-100 text-sky-700">▶ Start Reading</button>`);

                return `
                    <div class="liquid-panel rounded-2xl p-3.5 flex gap-3.5 items-start">
                        <button type="button" onclick="app.openBookDetailModal('${b.id}')" class="shrink-0 text-left group focus:outline-none">
                            ${b.cover
                                ? `<img src="${this.escapeHtml(b.cover)}" alt="" onerror="this.style.display='none'" class="w-16 h-24 object-cover rounded-xl shadow-sm bg-slate-200">`
                                : `<div class="w-16 h-24 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-white flex items-center justify-center text-2xl">📖</div>`}
                        </button>
                        <div class="min-w-0 flex-1 space-y-1.5">
                            <div class="flex items-start justify-between gap-2">
                                <div class="min-w-0">
                                    <button type="button" onclick="app.openBookDetailModal('${b.id}')" class="text-left group focus:outline-none">
                                        <h3 class="text-sm font-bold text-slate-900 leading-snug group-hover:text-sky-700 transition">
                                            ${this.escapeHtml(b.title)} ${b.year ? `<span class="text-slate-500 font-normal">(${this.escapeHtml(b.year)})</span>` : ''}
                                        </h3>
                                    </button>
                                    ${b.author ? `<p class="text-[11px] font-medium text-slate-600">By ${this.escapeHtml(b.author)}</p>` : ''}
                                </div>
                                <div class="flex items-center gap-1 shrink-0">
                                    ${statusPill}
                                    <button type="button" onclick="app.deleteBook('${b.id}')" class="px-1.5 py-1 rounded-lg text-xs text-slate-400 hover:text-rose-600">✕</button>
                                </div>
                            </div>
                            <div class="flex flex-wrap items-center gap-2">
                                <select onchange="app.updateBookFormat('${b.id}', this.value)" class="text-[11px] font-medium px-2 py-0.5 rounded-lg bg-white/80 border border-white text-slate-700">
                                    <option value="book" ${(b.format || 'book') === 'book' ? 'selected' : ''}>📘 Book</option>
                                    <option value="kindle" ${b.format === 'kindle' ? 'selected' : ''}>📱 Kindle</option>
                                    <option value="audiobook" ${b.format === 'audiobook' ? 'selected' : ''}>🎧 Audiobook</option>
                                </select>
                                ${b.status === 'read' ? `
                                    <select onchange="app.updateBookRating('${b.id}', this.value)" class="text-[11px] font-medium px-2 py-0.5 rounded-lg bg-amber-50/90 border border-amber-200/80 text-amber-600">
                                        <option value="0" ${!b.rating ? 'selected' : ''}>Rate book…</option>
                                        <option value="5" ${b.rating === 5 ? 'selected' : ''}>★★★★★ (5)</option>
                                        <option value="4" ${b.rating === 4 ? 'selected' : ''}>★★★★☆ (4)</option>
                                        <option value="3" ${b.rating === 3 ? 'selected' : ''}>★★★☆☆ (3)</option>
                                        <option value="2" ${b.rating === 2 ? 'selected' : ''}>★★☆☆☆ (2)</option>
                                        <option value="1" ${b.rating === 1 ? 'selected' : ''}>★☆☆☆☆ (1)</option>
                                    </select>` : ''}
                            </div>
                        </div>
                    </div>
                `;
            },

            renderBooksView() {
                const today = this.getTodayISO();
                const readBooks = this.state.books.filter(b => b.status === 'read');
                const readingBooks = this.state.books.filter(b => b.status === 'reading');
                const toReadBooks = this.state.books.filter(b => b.status !== 'read' && b.status !== 'reading');

                const sections = [
                    {
                        icon: '📖',
                        label: `Reading (${readingBooks.length})`,
                        title: `📖 Currently Reading (${readingBooks.length})`,
                        items: readingBooks,
                        empty: 'No books in progress right now.'
                    },
                    {
                        icon: '🔖',
                        label: `To Read (${toReadBooks.length})`,
                        title: `🔖 To Read (${toReadBooks.length})`,
                        items: toReadBooks,
                        empty: 'Your To Read list is empty.'
                    },
                    {
                        icon: '📚',
                        label: `Finished (${readBooks.length})`,
                        title: `📚 Finished (${readBooks.length})`,
                        items: readBooks,
                        empty: 'No finished books logged yet.'
                    }
                ];

                const safeIdx = Math.max(0, Math.min(this.activeBookCardIndex, sections.length - 1));
                this.activeBookCardIndex = safeIdx;
                setTimeout(() => this.bindHorizontalCarousel('books', sections.length, 'activeBookCardIndex'), 0);

                return `
                    <div class="max-w-4xl mx-auto space-y-3.5">
                        <section class="relative z-30 liquid-glass rounded-3xl p-3.5 sm:p-4 space-y-2.5">
                            <div class="flex items-center justify-between gap-2">
                                <h1 class="text-base sm:text-lg font-bold text-slate-900">📖 Reading List</h1>
                                <button id="book-details-toggle" type="button" onclick="app.toggleBookAddDetails()"
                                    class="px-2.5 py-1 rounded-full liquid-pill text-[11px] font-semibold text-slate-700">
                                    ${this.bookAddExpanded ? '▴ Less' : '+ Details'}
                                </button>
                            </div>
                            <form onsubmit="app.addBook(event)" class="space-y-2.5">
                                <div class="relative z-40">
                                    <div class="flex gap-1.5">
                                        <input id="book-title" type="text" required autocomplete="off"
                                            oninput="app.handleBookTitleInput(this.value)"
                                            placeholder="🔍 Search or add book title..."
                                            class="flex-1 min-w-0 px-3.5 py-2 liquid-input rounded-2xl text-xs sm:text-sm font-medium text-slate-900">
                                        <button type="button" onclick="app.searchBooksOnline()" class="px-3 py-2 rounded-2xl liquid-pill text-xs font-semibold text-slate-800 shrink-0">Search</button>
                                        <button type="submit" class="px-3.5 py-2 rounded-2xl liquid-accent text-white text-xs font-semibold shrink-0">+ Add</button>
                                    </div>
                                    <div id="book-search-dropdown" class="hidden absolute left-0 right-0 mt-1.5 rounded-2xl liquid-modal shadow-2xl z-50 max-h-80 overflow-y-auto border border-white"></div>
                                </div>
                                <div id="book-details-panel" class="${this.bookAddExpanded ? '' : 'hidden'} liquid-panel rounded-2xl p-3 space-y-2">
                                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                        <input id="book-author" type="text" placeholder="Author" class="sm:col-span-2 px-3 py-1.5 liquid-input rounded-xl text-xs">
                                        <input id="book-year" type="text" placeholder="Published Year" class="px-3 py-1.5 liquid-input rounded-xl text-xs">
                                    </div>
                                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                        <select id="book-status" class="px-3 py-1.5 liquid-input rounded-xl text-xs font-medium">
                                            <option value="toread" selected>🔖 To Read</option>
                                            <option value="reading">📖 Currently Reading</option>
                                            <option value="read">✓ Read</option>
                                        </select>
                                        <select id="book-format" class="px-3 py-1.5 liquid-input rounded-xl text-xs font-medium">
                                            <option value="book" selected>📘 Book</option>
                                            <option value="kindle">📱 Kindle</option>
                                            <option value="audiobook">🎧 Audiobook</option>
                                        </select>
                                        <input id="book-started-date" type="date" value="${today}" class="px-3 py-1.5 liquid-input rounded-xl text-xs">
                                    </div>
                                    <input id="book-synopsis" type="hidden">
                                    <input id="book-cover" type="hidden">
                                </div>
                            </form>
                        </section>

                        ${this.renderCarouselNav('books', sections, safeIdx, sections.length)}

                        <div id="carousel-viewport-books" class="today-deck-viewport rounded-3xl">
                            <div id="carousel-track-books"
                                style="transform: translate3d(-${safeIdx * 100}%, 0, 0); transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);"
                                class="today-deck-track">
                                ${sections.map(sec => `
                                    <div class="today-deck-slide">
                                        <section class="liquid-glass rounded-3xl p-4 sm:p-6 space-y-3.5">
                                            <h2 class="text-base sm:text-lg font-bold text-slate-900">${sec.title}</h2>
                                            ${sec.items.length
                                                ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-3">${sec.items.map(b => this.renderBookCard(b)).join('')}</div>`
                                                : `<div class="liquid-panel rounded-2xl p-6 text-center text-xs text-slate-500">${sec.empty}</div>`}
                                        </section>
                                    </div>`).join('')}
                            </div>
                        </div>

                        <p class="text-center text-[11px] text-slate-500">Swipe left or right to switch between Currently Reading, To Read &amp; Finished</p>
                    </div>
                `;
            },

            renderCollectionsView() {
                const collections = this.state.collections || [];
                const total = collections.length;
                const safeIdx = total ? Math.max(0, Math.min(this.activeCollectionCardIndex, total - 1)) : 0;
                this.activeCollectionCardIndex = safeIdx;

                if (total > 1) {
                    setTimeout(() => this.bindHorizontalCarousel('collections', total, 'activeCollectionCardIndex'), 0);
                }

                return `
                    <div class="max-w-4xl mx-auto space-y-4">
                        <section class="liquid-glass rounded-3xl p-4 sm:p-5 space-y-3.5">
                            <div>
                                <h1 class="text-xl font-bold text-slate-900">📚 Custom Collections</h1>
                                <p class="text-xs text-slate-600">Each collection has its own dedicated swipeable card.</p>
                            </div>
                            <form onsubmit="app.addCollection(event)" class="flex gap-2">
                                <input id="col-icon" type="text" placeholder="📌" maxlength="2" class="w-14 text-center py-2 liquid-input rounded-2xl text-sm">
                                <input id="col-title" type="text" placeholder="New collection name..." class="flex-1 px-3.5 py-2 liquid-input rounded-2xl text-sm">
                                <button type="submit" class="px-4 py-2 rounded-2xl liquid-accent text-white text-xs font-semibold shrink-0">+ Create</button>
                            </form>
                        </section>

                        ${total ? `
                            ${this.renderCarouselNav('collections', collections.map(c => ({ icon: c.icon || '📚', label: c.title })), safeIdx, total)}
                            <div id="carousel-viewport-collections" class="today-deck-viewport rounded-3xl">
                                <div id="carousel-track-collections"
                                    style="transform: translate3d(-${safeIdx * 100}%, 0, 0); transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);"
                                    class="today-deck-track">
                                    ${collections.map(col => `
                                        <div class="today-deck-slide">
                                            <section class="liquid-glass rounded-3xl p-4 sm:p-6 space-y-3.5">
                                                <div class="flex items-center justify-between gap-2">
                                                    <div>
                                                        <h2 class="text-base sm:text-lg font-bold text-slate-900">${col.icon} ${this.escapeHtml(col.title)}</h2>
                                                        <span class="text-xs text-slate-500">${col.items.filter(i => i.done).length} of ${col.items.length} checked</span>
                                                    </div>
                                                    <button type="button" onclick="app.deleteCollection('${col.id}')" title="Delete collection" class="w-8 h-8 rounded-full liquid-pill text-xs text-slate-500 hover:text-rose-600 flex items-center justify-center">✕</button>
                                                </div>
                                                <div class="space-y-2">
                                                    ${col.items.length ? col.items.map(it => `
                                                        <div class="flex items-center justify-between gap-2 liquid-panel px-3 py-2 rounded-2xl text-xs">
                                                            <label class="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                                                                <input type="checkbox" ${it.done ? 'checked' : ''} onchange="app.toggleCollectionItem('${col.id}', '${it.id}')" class="rounded text-sky-600">
                                                                <span class="${it.done ? 'line-through text-slate-400' : 'text-slate-800 font-medium'} truncate">${this.escapeHtml(it.text)}</span>
                                                            </label>
                                                            <button type="button" onclick="app.deleteCollectionItem('${col.id}', '${it.id}')" class="text-xs text-slate-400 hover:text-rose-600 px-1.5">✕</button>
                                                        </div>`).join('') : `<p class="text-xs text-slate-400">No items in this collection yet.</p>`}
                                                </div>
                                                <div class="flex gap-2 pt-2 border-t border-white/60">
                                                    <input id="col-item-inp-${col.id}" type="text" placeholder="Add item..." class="flex-1 px-3.5 py-2 text-xs liquid-input rounded-2xl">
                                                    <button type="button" onclick="app.addCollectionItem('${col.id}')" class="px-4 py-2 rounded-2xl liquid-accent text-white text-xs font-semibold shrink-0">+ Add</button>
                                                </div>
                                            </section>
                                        </div>`).join('')}
                                </div>
                            </div>
                            ${total > 1 ? `<p class="text-center text-[11px] text-slate-500">Swipe left or right to switch between collections</p>` : ''}
                        ` : `
                            <section class="liquid-glass rounded-3xl p-8 text-center">
                                <p class="text-xs text-slate-500">No collections yet. Create your first collection above.</p>
                            </section>
                        `}
                    </div>
                `;
            },

            addCollection(e) {
                e.preventDefault();
                const icon = document.getElementById('col-icon')?.value.trim() || '📌';
                const title = document.getElementById('col-title')?.value.trim() || '';
                if (!title) return;
                this.state.collections.unshift({ id: this.uid(), title, icon, items: [] });
                e.target.reset();
                this.saveState();
                this.render();
            },

            deleteCollection(colId) {
                this.state.collections = this.state.collections.filter(c => c.id !== colId);
                this.saveState();
                this.render();
                this.showToast('Collection deleted');
            },

            addCollectionItem(colId) {
                const inp = document.getElementById(`col-item-inp-${colId}`);
                const text = inp ? inp.value.trim() : '';
                if (!text) return;
                const col = this.state.collections.find(c => c.id === colId);
                if (!col) return;
                col.items.push({ id: this.uid(), text, done: false });
                inp.value = '';
                this.saveState();
                this.render();
            },

            deleteCollectionItem(colId, itemId) {
                const col = this.state.collections.find(c => c.id === colId);
                if (!col) return;
                col.items = col.items.filter(i => i.id !== itemId);
                this.saveState();
                this.render();
            },

            toggleCollectionItem(colId, itemId) {
                const col = this.state.collections.find(c => c.id === colId);
                if (!col) return;
                const item = col.items.find(i => i.id === itemId);
                if (!item) return;
                item.done = !item.done;
                this.saveState();
                this.render();
            },

            getBulletSymbol(b) {
                if (b.status === 'done') return '✕';
                if (b.status === 'migrated') return '›';
                if (b.status === 'scheduled') return '‹';
                if (b.type === 'event') return 'o';
                if (b.type === 'note') return '–';
                return '•';
            },

            updateCloudPill() {
                const badge = document.getElementById('inbox-badge');
                if (badge) {
                    const count = this.state.inboxItems ? this.state.inboxItems.length : 0;
                    badge.textContent = count;
                    badge.classList.toggle('hidden', count === 0);
                }
            },

            renderBulletRow(b, forceExpanded = false) {
                const isDone = b.status === 'done';
                const isExpanded = forceExpanded;
                const smartHelpers = this.detectSmartHelpers(b);
                const linkedProject = b.projectId ? (this.state.projects || []).find(p => p.id === b.projectId) : null;
                const subtasks = Array.isArray(b.subtasks) ? b.subtasks : [];

                const bandStyle = b.energy === 'high'
                    ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.45)]'
                    : (b.energy === 'low'
                        ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]'
                        : 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.4)]');
                const bandTitle = b.energy === 'high' ? 'High Priority / Focus' : (b.energy === 'low' ? 'Low Lift' : 'Steady');

                return `
                    <div class="relative liquid-panel rounded-2xl px-3 py-2.5 transition ${isExpanded ? 'task-card-expanded-focus space-y-3 p-4 sm:p-5' : 'hover:bg-white/85'}">
                        <div class="flex items-center justify-between gap-2">
                            <div class="flex items-center gap-2 min-w-0 flex-1">
                                <span title="${bandTitle}" class="w-1.5 h-6 rounded-full shrink-0 ${bandStyle}"></span>

                                <div class="relative shrink-0" data-popover-root="true">
                                    <button type="button" onclick="event.stopPropagation(); app.openFloatingBulletMenu('${b.id}', this)" title="Select bullet signifier action"
                                        class="w-7 h-7 rounded-xl bg-white/95 border border-white shadow-2xs flex items-center justify-center text-xs font-bold hover:scale-105 transition">
                                        ${this.getBulletSymbol(b)}
                                    </button>
                                </div>

                                <button type="button" onclick="app.toggleBulletExpand('${b.id}')" class="text-left min-w-0 flex-1 focus:outline-none">
                                    <p class="text-sm leading-snug ${isDone ? 'line-through text-slate-400' : 'text-slate-900 font-medium'} ${isExpanded ? 'break-words font-bold text-base' : 'truncate'}">
                                        ${b.priority ? '<span class="text-amber-500 mr-1">★</span>' : ''}${this.escapeHtml(b.text)}
                                    </p>
                                </button>
                            </div>

                            <div class="flex items-center gap-1 shrink-0" data-popover-root="true">
                                <button type="button" onclick="app.toggleBulletExpand('${b.id}')" title="${isExpanded ? 'Close details' : 'Expand details'}"
                                    class="w-7 h-7 rounded-xl text-xs font-semibold flex items-center justify-center ${isExpanded ? 'bg-slate-900 text-white' : 'bg-white/75 text-slate-600 hover:bg-white'}">
                                    ${isExpanded ? '✕' : '▾'}
                                </button>
                                <button type="button" onclick="event.stopPropagation(); app.openFloatingContextMenu('${b.id}', this)" title="Task actions"
                                    class="w-7 h-7 rounded-xl text-xs font-bold flex items-center justify-center bg-white/75 text-slate-700 hover:bg-white">
                                    •••
                                </button>
                            </div>
                        </div>

                        ${isExpanded ? `
                            <div class="pt-2.5 border-t border-slate-200/70 space-y-3 text-xs">
                                <div class="flex flex-wrap items-center gap-1.5">
                                    ${b.isFutureLink ? `<span class="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-sky-100 text-sky-800">🗓️ ${this.escapeHtml(b.futureSource)}</span>` : ''}
                                    ${linkedProject ? `<button type="button" onclick="app.collapseAllBullets(); app.setView('projects')" class="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-violet-100 text-violet-800">${linkedProject.icon} ${this.escapeHtml(linkedProject.title)}</button>` : ''}
                                    ${smartHelpers.map(h => `
                                        <a href="${this.escapeHtml(h.href)}" target="_blank" rel="noopener"
                                            class="text-[11px] font-semibold px-2.5 py-1 rounded-full transition ${h.tone}">
                                            ${h.label} ↗
                                        </a>`).join('')}
                                </div>

                                <div class="flex flex-wrap items-center gap-1.5">
                                    <button type="button" onclick="app.openSmartAssistModal('${b.id}')" class="px-2.5 py-1.5 rounded-xl bg-sky-600 text-white font-semibold">
                                        ✦ Smart Assist
                                    </button>
                                    <button type="button" onclick="app.lockInBulletFocus('${b.id}')" class="px-2.5 py-1.5 rounded-xl bg-rose-500 text-white font-semibold">
                                        🎯 Focus Tunnel
                                    </button>
                                    ${!b.isFutureLink ? `
                                        <select onchange="app.updateBulletField('${b.id}', 'energy', this.value)" class="px-2.5 py-1.5 rounded-xl liquid-input text-xs font-medium">
                                            <option value="high" ${b.energy === 'high' ? 'selected' : ''}>🔴 High Priority</option>
                                            <option value="med" ${b.energy === 'med' ? 'selected' : ''}>🟡 Steady</option>
                                            <option value="low" ${b.energy === 'low' ? 'selected' : ''}>🟢 Low Priority</option>
                                        </select>` : ''}
                                    <div class="flex items-center gap-1 bg-white/85 px-2 py-1 rounded-xl border border-slate-200/70">
                                        <input type="time" value="${this.escapeHtml(b.blockTime || '')}" onchange="app.setBulletTime('${b.id}', this.value)" class="bg-transparent text-xs">
                                        <span>→</span>
                                        <input type="time" value="${this.escapeHtml(b.endTime || '')}" onchange="app.setBulletEndTime('${b.id}', this.value)" class="bg-transparent text-xs">
                                    </div>
                                    <button type="button" onclick="app.deleteBullet('${b.id}')" class="ml-auto px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-600 font-semibold hover:bg-rose-100">
                                        🗑 Delete
                                    </button>
                                </div>

                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <input type="text" value="${this.escapeHtml(b.location || '')}" onchange="app.updateBulletField('${b.id}', 'location', this.value)"
                                        placeholder="📍 Place or address (generates Maps link)..." class="px-3 py-1.5 liquid-input rounded-xl text-xs">
                                    <input type="url" value="${this.escapeHtml(b.url || '')}" onchange="app.updateBulletField('${b.id}', 'url', this.value)"
                                        placeholder="🌐 Website URL..." class="px-3 py-1.5 liquid-input rounded-xl text-xs">
                                </div>

                                <textarea rows="2" onchange="app.updateBulletField('${b.id}', 'notes', this.value)" placeholder="Task notes or context..."
                                    class="w-full px-3 py-1.5 liquid-input rounded-xl text-xs">${this.escapeHtml(b.notes || '')}</textarea>

                                ${!b.isFutureLink ? `
                                    <div class="space-y-1.5">
                                        <span class="text-[10px] font-bold uppercase tracking-wider text-slate-500">Sub-Steps (${subtasks.filter(s => s.done).length}/${subtasks.length})</span>
                                        ${subtasks.map(s => `
                                            <label class="flex items-center gap-2 bg-white/80 px-2.5 py-1.5 rounded-xl border border-slate-200/70 cursor-pointer">
                                                <input type="checkbox" ${s.done ? 'checked' : ''} onchange="app.toggleBulletSubtask('${b.id}', '${s.id}')" class="rounded text-sky-600">
                                                <span class="${s.done ? 'line-through text-slate-400' : 'text-slate-800'}">${this.escapeHtml(s.text)}</span>
                                            </label>`).join('')}
                                        <div class="flex gap-1.5 pt-0.5">
                                            <input id="subtask-inp-${b.id}" type="text" placeholder="Add micro-step..."
                                                onkeydown="if(event.key==='Enter'){event.preventDefault();app.addBulletSubtask('${b.id}');}"
                                                class="flex-1 px-2.5 py-1.5 liquid-input rounded-xl text-xs">
                                            <button type="button" onclick="app.addBulletSubtask('${b.id}')" class="px-3 py-1.5 rounded-xl liquid-pill text-xs font-semibold text-slate-800">+ Step</button>
                                        </div>
                                    </div>` : ''}
                            </div>` : ''}
                    </div>
                `;
            },

            exportJSON() {
                const blob = new Blob([JSON.stringify(this.state, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `bujo-studio-backup-${this.getTodayISO()}.json`;
                a.click();
                URL.revokeObjectURL(url);
                try { localStorage.setItem('bujo_last_backup_date', this.getTodayISO()); } catch (e) {}
                this.showToast('Exported JSON backup');
            },

            importJSONFile(event) {
                const file = event.target?.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (e) => {
                    try {
                        const parsed = JSON.parse(String(e.target.result || '{}'));
                        const def = this.getDefaultState();
                        this.state = this.mergeStateSafely({ ...def, ...parsed }, def);
                        this.saveState();
                        this.render();
                        this.showToast('Restored & merged notebook backup');
                    } catch (err) {
                        this.showToast('Invalid JSON backup file');
                    }
                };
                reader.readAsText(file);
                event.target.value = '';
            },

            requestResetDemo() {
                this.openModal(`
                    <div class="space-y-4">
                        <div class="flex items-center justify-between">
                            <h2 class="text-lg font-bold text-slate-900">Reset Sample Data?</h2>
                            <button type="button" onclick="app.closeModal()" class="w-8 h-8 rounded-full liquid-pill text-slate-600 flex items-center justify-center">✕</button>
                        </div>
                        <p class="text-xs sm:text-sm text-slate-700 leading-relaxed">
                            This will replace your current local workspace with fresh sample entries. Download a <code>.json</code> backup first if you want to keep your existing data.
                        </p>
                        <div class="flex justify-end gap-2">
                            <button type="button" onclick="app.closeModal()" class="px-4 py-2 rounded-2xl liquid-pill text-xs font-semibold text-slate-700">Cancel</button>
                            <button type="button" onclick="app.state=app.getDefaultState(); app.saveState(); app.closeModal(); app.render(); app.showToast('Sample data restored');"
                                class="px-4 py-2 rounded-2xl bg-rose-600 text-white text-xs font-semibold">
                                Reset Workspace
                            </button>
                        </div>
                    </div>
                `);
            },

            openKeyModal() {
                this.openModal(`
                    <div class="space-y-4">
                        <div class="flex items-center justify-between">
                            <div>
                                <h2 class="text-lg font-bold text-slate-900">BuJo Key &amp; Signifiers</h2>
                                <p class="text-xs text-slate-600">Tap any bullet’s symbol button to switch signifiers anytime</p>
                            </div>
                            <button type="button" onclick="app.closeModal()" class="w-8 h-8 rounded-full liquid-pill text-slate-600 flex items-center justify-center">✕</button>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                            ${[
                                { sym: '•', title: 'Open Task', desc: 'Actionable item to complete' },
                                { sym: '✕', title: 'Completed', desc: 'Finished and logged' },
                                { sym: '›', title: 'Migrated', desc: 'Moved forward to tomorrow' },
                                { sym: '‹', title: 'Scheduled', desc: 'Slotted into Future Log' },
                                { sym: 'o', title: 'Event', desc: 'Scheduled appointment or date' },
                                { sym: '–', title: 'Note', desc: 'Observation, idea, or fact' },
                                { sym: '★', title: 'Priority', desc: 'High-leverage star signifier' },
                                { sym: '📌', title: 'Top 3 Anchor', desc: 'Pinned daily non-negotiable' }
                            ].map(k => `
                                <div class="liquid-panel rounded-2xl p-3 flex items-center gap-3">
                                    <span class="w-8 h-8 rounded-xl bg-white text-slate-900 font-bold flex items-center justify-center text-sm shrink-0">${k.sym}</span>
                                    <div>
                                        <div class="font-bold text-slate-900">${k.title}</div>
                                        <div class="text-[11px] text-slate-600">${k.desc}</div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `);
            },

            openModal(innerHtml) {
                const backdrop = document.getElementById('modal-backdrop');
                const content = document.getElementById('modal-content');
                if (!backdrop || !content) return;
                content.innerHTML = innerHtml;
                backdrop.classList.remove('hidden');
            },

            closeModal() {
                this.stopRoutineTimers();
                this.stopMomentVoiceDictation();
                clearInterval(this.focusTimerInterval);
                this.focusTimerRunning = false;
                const backdrop = document.getElementById('modal-backdrop');
                const content = document.getElementById('modal-content');
                if (!backdrop || backdrop.classList.contains('hidden')) return;

                if (this.routineTunnelLastOrigin && content) {
                    const modalRect = content.getBoundingClientRect();
                    const dx = this.routineTunnelLastOrigin.x - (modalRect.left + modalRect.width / 2);
                    const dy = this.routineTunnelLastOrigin.y - (modalRect.top + modalRect.height / 2);
                    this.routineTunnelLastOrigin = null;
                    backdrop.style.opacity = '0';
                    content.style.transition = 'transform 0.30s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.22s ease';
                    content.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(0.16)`;
                    content.style.opacity = '0';
                    setTimeout(() => {
                        backdrop.classList.add('hidden');
                        backdrop.style.opacity = '';
                        content.style.transform = '';
                        content.style.opacity = '';
                    }, 290);
                } else {
                    backdrop.classList.add('hidden');
                }
            },

            openFocusTunnel(seconds = null) {
                this.routineTunnelLastOrigin = null;
                if (typeof seconds === 'number' && seconds > 0) {
                    clearInterval(this.focusTimerInterval);
                    this.focusTimerRunning = false;
                    this.focusTimerInitial = seconds;
                    this.focusTimerSeconds = seconds;
                }
                const today = this.state.selectedDate || this.getTodayISO();
                const openTasks = this.getCombinedBulletsForDate(today).filter(b => b.status === 'open');
                let target = openTasks.find(b => b.id === this.activeFocusTaskId)
                    || openTasks.find(b => b.pinned)
                    || openTasks[0]
                    || null;
                if (target) this.activeFocusTaskId = target.id;

                const mins = Math.floor(this.focusTimerSeconds / 60);
                const secs = this.focusTimerSeconds % 60;

                this.openModal(`
                    <div class="space-y-4 text-center">
                        <div class="flex items-center justify-between text-left">
                            <div>
                                <h2 class="text-lg font-bold text-slate-900">🎯 ADHD Focus Tunnel</h2>
                                <p class="text-xs text-slate-600">Single-task isolation • Zero distractions</p>
                            </div>
                            <button type="button" onclick="app.closeModal()" class="w-8 h-8 rounded-full liquid-pill text-slate-600 flex items-center justify-center">✕</button>
                        </div>

                        <div class="liquid-panel rounded-3xl p-5 space-y-2">
                            <span class="text-[10px] font-bold uppercase tracking-wider text-rose-600">Locked-In Target</span>
                            <p class="text-base sm:text-xl font-bold text-slate-900 leading-snug">
                                ${target ? this.escapeHtml(target.text) : 'All open tasks completed for today!'}
                            </p>
                            ${openTasks.length > 1 ? `
                                <div class="pt-1">
                                    <select onchange="app.activeFocusTaskId=this.value; app.openFocusTunnel();" class="px-3 py-1.5 rounded-xl liquid-input text-xs font-medium max-w-full">
                                        ${openTasks.map(t => `<option value="${t.id}" ${target && t.id === target.id ? 'selected' : ''}>${this.escapeHtml(t.text)}</option>`).join('')}
                                    </select>
                                </div>` : ''}
                        </div>

                        <div class="text-4xl sm:text-5xl font-mono font-bold tracking-wider text-slate-900">
                            ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}
                        </div>

                        <div class="flex items-center justify-center gap-1.5">
                            ${[10, 15, 25, 45].map(m => `
                                <button type="button" onclick="app.openFocusTunnel(${m * 60})"
                                    class="px-3 py-1 rounded-full text-xs font-semibold ${this.focusTimerInitial === m * 60 ? 'bg-slate-900 text-white' : 'liquid-pill text-slate-700'}">
                                    ${m}m
                                </button>`).join('')}
                        </div>

                        <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                            <button type="button" onclick="app.toggleFocusTimer()" class="px-5 py-2.5 rounded-2xl liquid-accent text-white text-xs font-semibold">
                                ${this.focusTimerRunning ? '⏸ Pause' : '▶ Start Focus'}
                            </button>
                            ${target ? `
                                <button type="button" onclick="app.completeFocusTask('${target.id}')" class="px-4 py-2.5 rounded-2xl bg-emerald-600 text-white text-xs font-semibold">
                                    ✓ Mark Done
                                </button>` : ''}
                        </div>
                    </div>
                `);
            },

            toggleFocusTimer() {
                this.focusTimerRunning = !this.focusTimerRunning;
                clearInterval(this.focusTimerInterval);
                if (this.focusTimerRunning) {
                    this.focusTimerInterval = setInterval(() => {
                        if (this.focusTimerSeconds > 0) {
                            this.focusTimerSeconds--;
                            if (this.focusTimerSeconds === 0) {
                                this.focusTimerRunning = false;
                                clearInterval(this.focusTimerInterval);
                                this.playRoutineChime();
                                this.showToast('Focus sprint complete!');
                            }
                            if (!document.getElementById('modal-backdrop')?.classList.contains('hidden')) {
                                this.openFocusTunnel();
                            }
                        }
                    }, 1000);
                }
                this.openFocusTunnel();
            },

            completeFocusTask(id) {
                clearInterval(this.focusTimerInterval);
                this.focusTimerRunning = false;
                this.setBulletStatusDirect(id, 'done');
                this.activeFocusTaskId = null;
                this.openFocusTunnel(this.focusTimerInitial);
            },

            initDynamicIslandCaptureHooks() {
                if (this._diCaptureHooksBound) return;
                this._diCaptureHooksBound = true;

                window.addEventListener('bujo:di-create-entry', (ev) => {
                    const detail = ev?.detail || {};
                    const text = String(detail.text || '').trim();
                    if (!text) return;
                    const parsed = this.parseNaturalTimeRange(text);
                    const created = this.addBulletItem(
                        parsed.text,
                        detail.type || 'task',
                        detail.date || this.state.selectedDate || this.getTodayISO(),
                        {
                            duration: Number(detail.durationMin) || 30,
                            blockTime: detail.blockTime || parsed.blockTime || '',
                            endTime: detail.endTime || parsed.endTime || '',
                            energy: detail.energy || 'med',
                            pinned: !!detail.pinned
                        }
                    );
                    detail.onCreated?.(created);
                });

                window.addEventListener('bujo:di-undo-entry', (ev) => {
                    const id = ev?.detail?.id;
                    if (!id) return;
                    this.state.bullets = (this.state.bullets || []).filter(b => b.id !== id);
                    this.saveState();
                    this.render();
                });

                if (typeof this.openTaskMorphCard !== 'function') {
                    this.openTaskMorphCard = (task) => {
                        if (!task) return;
                        const match = (this.state.bullets || []).find(b => b.text === task.title && b.date === (this.state.selectedDate || this.getTodayISO()))
                            || (this.state.bullets || [])[0];
                        if (match) {
                            this.expandedBulletIds = { [match.id]: true };
                            this.render();
                            return;
                        }
                        this.openCreateEntryModal();
                        setTimeout(() => {
                            const inp = document.getElementById('create-entry-text');
                            if (inp && task.title) {
                                inp.value = task.title;
                                inp.focus();
                            }
                        }, 60);
                    };
                }
            },

            render() {
                const niceDate = this.formatNiceDate(this.state.selectedDate || this.getTodayISO());
                const popupSub = document.getElementById('popup-date-subtitle');
                if (popupSub) popupSub.textContent = niceDate;

                if (typeof this.state?.menuOpacity === 'number') {
                    window.applyMenuOpacity?.(this.state.menuOpacity, false);
                }

                this.updateCloudPill();
                this.initDynamicIslandCaptureHooks?.();
                this.renderDock();

                const main = document.getElementById('main-view');
                if (!main) return;

                if (this.state.searchQuery) {
                    this._filmSpreadUnmount?.();
                    this._filmSpreadUnmount = null;
                    this._dailySpreadUnmount?.();
                    this._dailySpreadUnmount = null;
                    main.innerHTML = this.renderSearchResults();
                    this.syncExpandedBulletOverlay();
                    return;
                }

                if (this.state.currentView === 'films') {
                    this._dailySpreadUnmount?.();
                    this._dailySpreadUnmount = null;
                    this._dailySpreadMountedEl = null;
                    this.mountFilmDiarySpread(main);
                    return;
                }

                if (this.state.currentView === 'daily') {
                    this._filmSpreadUnmount?.();
                    this._filmSpreadUnmount = null;
                    this._filmSpreadMountedEl = null;
                    this.mountDailyLogSpread(main);
                    return;
                }

                if (this._filmSpreadUnmount || this._filmSpreadMountedEl) {
                    this._filmSpreadUnmount?.();
                    this._filmSpreadUnmount = null;
                    this._filmSpreadMountedEl = null;
                }
                if (this._dailySpreadUnmount || this._dailySpreadMountedEl) {
                    this._dailySpreadUnmount?.();
                    this._dailySpreadUnmount = null;
                    this._dailySpreadMountedEl = null;
                }
                const spreadEntry = SPREAD_REGISTRY[this.state.currentView] || SPREAD_REGISTRY.daily;
                main.innerHTML = spreadEntry.render(this);
                this.syncExpandedBulletOverlay();
            },

            /* ... keep remaining methods from your baseline app-views.js intact ... */
            mountFilmDiarySpread(main) {
                if (this._filmSpreadMountedEl === main && main?.querySelector?.('.spread-shell')) return;
                this._filmSpreadUnmount?.();
                this._filmSpreadUnmount = null;
                this._filmSpreadMountedEl = main;
                const currentFilms = Array.isArray(this.state.films) ? this.state.films : [];
                if (currentFilms.length && !localStorage.getItem('bujo_films_v1')) {
                    try { localStorage.setItem('bujo_films_v1', JSON.stringify(currentFilms)); } catch (e) {}
                }
                const spreadUrl = new URL('spreads/film-diary-spread.js', document.baseURI).href;
                import(spreadUrl)
                    .then(({ mount }) => {
                        if (this.state.currentView !== 'films' || this._filmSpreadMountedEl !== main) return;
                        this._filmSpreadUnmount = mount(main, {
                            app: this,
                            filmDiaryOptions: {
                                storageKey: 'bujo_films_v1',
                                tmdbApiKey: this.getSavedTmdbKey ? this.getSavedTmdbKey() : (localStorage.getItem('bujo_tmdb_api_key') || ''),
                                tmdbEnabled: true,
                                tmdbRegion: 'GB',
                                onSave: (updatedFilms) => {
                                    this.state.films = updatedFilms;
                                    this.saveState();
                                },
                            },
                        });
                    })
                    .catch((err) => {
                        console.error('[BuJoStudio] Failed to mount Film Diary spread:', err);
                        if (this._filmSpreadMountedEl === main) this._filmSpreadMountedEl = null;
                    });
            },

            mountDailyLogSpread(main) {
                if (this._dailySpreadMountedEl === main && main?.querySelector?.('.spread-shell')) return;
                this._dailySpreadUnmount?.();
                this._dailySpreadUnmount = null;
                this._dailySpreadMountedEl = main;
                const spreadUrl = new URL('spreads/daily-log-spread.js', document.baseURI).href;
                window.app = this;
                import(spreadUrl)
                    .then(({ mount }) => {
                        if (this.state.currentView !== 'daily' || this._dailySpreadMountedEl !== main) return;
                        this._dailySpreadUnmount = mount(main, {
                            app: this,
                            onStateChange: () => {
                                this.saveState?.();
                            },
                        });
                    })
                    .catch((err) => {
                        console.error('[BuJoStudio] Failed to mount Daily Log spread:', err);
                        if (this._dailySpreadMountedEl === main) this._dailySpreadMountedEl = null;
                    });
            },

            renderSearchResults() {
                const q = this.state.searchQuery.toLowerCase();
                const matchingBullets = this.state.bullets.filter(b => b.text.toLowerCase().includes(q));
                const matchingFuture = (this.state.futureLogs || []).filter(fl => fl.text.toLowerCase().includes(q));
                const matchingProjects = (this.state.projects || []).filter(p => p.title.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q));
                const matchingFilms = this.state.films.filter(f => f.title.toLowerCase().includes(q) || (f.notes || '').toLowerCase().includes(q));
                const matchingBooks = this.state.books.filter(b => b.title.toLowerCase().includes(q) || (b.author || '').toLowerCase().includes(q));
                return `
                    <section class="liquid-glass rounded-3xl p-5 space-y-4">
                        <div class="flex items-center justify-between">
                            <h1 class="text-lg font-bold text-slate-900">Search Results for "${this.escapeHtml(this.state.searchQuery)}"</h1>
                            <button type="button" onclick="app.state.searchQuery=''; const gs=document.getElementById('global-search'); if(gs) gs.value=''; app.render();" class="px-3 py-1 rounded-full liquid-pill text-xs">Clear</button>
                        </div>
                        <div class="space-y-2">
                            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-500">Bullets (${matchingBullets.length})</h2>
                            ${matchingBullets.length ? matchingBullets.map(b => this.renderBulletRow(b)).join('') : '<p class="text-xs text-slate-500">No matching bullets.</p>'}
                        </div>
                        <div class="space-y-2">
                            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-500">Future Log (${matchingFuture.length})</h2>
                            ${matchingFuture.length ? matchingFuture.map(fl => `<div class="liquid-panel p-3 rounded-2xl text-xs font-medium">🗓️ ${this.escapeHtml(fl.text)} ${fl.date ? `(${fl.date})` : ''}</div>`).join('') : '<p class="text-xs text-slate-500">No matching future log entries.</p>'}
                        </div>
                        <div class="space-y-2">
                            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-500">Projects (${matchingProjects.length})</h2>
                            ${matchingProjects.length ? matchingProjects.map(p => `<div class="liquid-panel p-3 rounded-2xl text-xs font-medium">${p.icon} ${this.escapeHtml(p.title)}</div>`).join('') : '<p class="text-xs text-slate-500">No matching projects.</p>'}
                        </div>
                        <div class="space-y-2">
                            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-500">Films (${matchingFilms.length})</h2>
                            ${matchingFilms.length ? matchingFilms.map(f => `<div class="liquid-panel p-3 rounded-2xl text-xs font-medium">${this.escapeHtml(f.title)}</div>`).join('') : '<p class="text-xs text-slate-500">No matching films.</p>'}
                        </div>
                        <div class="space-y-2">
                            <h2 class="text-xs font-bold uppercase tracking-wider text-slate-500">Books (${matchingBooks.length})</h2>
                            ${matchingBooks.length ? matchingBooks.map(b => `<div class="liquid-panel p-3 rounded-2xl text-xs font-medium">${this.escapeHtml(b.title)}</div>`).join('') : '<p class="text-xs text-slate-500">No matching books.</p>'}
                        </div>
                    </section>
                `;
            }
});
