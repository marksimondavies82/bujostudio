(() => {
    if (typeof app === 'undefined') return;

    const uid = () => `draft_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    const voiceCopilot = {
        running: false,
        muted: false,
        busy: false,
        recognition: null,
        _restartTimer: null,
        drafts: [],
        lastUndo: null,

        syncUi(patch = {}) {
            const payload = {
                draftItems: this.drafts.slice(),
                ...patch,
            };
            if (typeof app.syncDiVoiceFromSession === 'function') {
                app.syncDiVoiceFromSession(payload);
            } else if (app.diVoice) {
                Object.assign(app.diVoice, payload);
                app.syncDynamicIsland?.(false);
            }
        },

        speak(text) {
            if (this.muted || !text || typeof window.speechSynthesis === 'undefined') return;
            try {
                window.speechSynthesis.cancel?.();
                const utter = new SpeechSynthesisUtterance(text);
                utter.lang = navigator.language || 'en-GB';
                utter.onstart = () => this.syncUi({ active: true, sessionRunning: true, state: 'speaking' });
                utter.onend = () => {
                    if (this.running && !this.muted && !this.busy) {
                        this.syncUi({ active: true, sessionRunning: true, state: 'listening' });
                        this.scheduleRestart(120);
                    }
                };
                utter.onerror = () => {
                    if (this.running && !this.muted) this.scheduleRestart(120);
                };
                window.speechSynthesis.speak(utter);
            } catch (_) {}
        },

        clearRestartTimer() {
            clearTimeout(this._restartTimer);
            this._restartTimer = null;
        },

        scheduleRestart(delayMs = 180) {
            this.clearRestartTimer();
            if (!this.running || this.muted) return;
            this._restartTimer = setTimeout(() => {
                this._restartTimer = null;
                if (!this.running || this.muted) return;
                this.startRecognitionInstance();
            }, delayMs);
        },

        stageDraftItem({ title, type = 'task', durationMin = 30 }) {
            const clean = String(title || '').trim();
            if (!clean) return null;
            const item = {
                tempId: uid(),
                title: clean,
                type: ['task', 'event', 'note'].includes(type) ? type : 'task',
                durationMin: Math.max(5, Math.min(240, Number(durationMin) || 30)),
            };
            this.drafts.push(item);
            this.syncUi({ draftItems: this.drafts });
            return item;
        },

        updateDraftItem(tempId, patch = {}) {
            const item = this.drafts.find((d) => d.tempId === tempId);
            if (!item) return;
            if (typeof patch.title === 'string') item.title = patch.title;
            if (['task', 'event', 'note'].includes(patch.type)) item.type = patch.type;
            if (patch.durationMin !== undefined) {
                item.durationMin = Math.max(5, Math.min(240, Number(patch.durationMin) || 30));
            }
            this.syncUi({ draftItems: this.drafts });
        },

        removeDraftItem(tempId) {
            this.drafts = this.drafts.filter((d) => d.tempId !== tempId);
            this.syncUi({ draftItems: this.drafts });
        },

        startFocusTimer(minutes, title) {
            const mins = Math.max(1, Math.min(180, Number(minutes) || 25));
            const label = String(title || `${mins}m Voice Sprint`).trim();
            app.startDiTimer?.(mins * 60, label, false);
            return `Started a ${mins}-minute timer.`;
        },

        undoLast() {
            const rec = this.lastUndo;
            if (!rec || !Array.isArray(rec.ids) || !rec.ids.length) {
                const msg = 'Nothing to undo.';
                this.syncUi({ aiText: msg });
                this.speak(msg);
                return msg;
            }

            const idSet = new Set(rec.ids);
            if (rec.dest === 'inbox' && Array.isArray(app.state?.inboxItems)) {
                app.state.inboxItems = app.state.inboxItems.filter((x) => !idSet.has(x.id));
            } else if (Array.isArray(app.state?.bullets)) {
                app.state.bullets = app.state.bullets.filter((x) => !idSet.has(x.id));
            }

            this.lastUndo = null;
            app.saveState?.();
            app.render?.();
            window.dispatchEvent(new CustomEvent('bujo:voice-committed', { detail: { dest: rec.dest, count: 0, undone: true } }));

            const msg = `Undid last ${rec.dest} commit.`;
            this.syncUi({ aiText: msg, lastAddedLabel: '' });
            this.speak(msg);
            return msg;
        },

   runLocalRambleParse(utterance) {
            const raw = String(utterance || '').trim();
            const lower = raw.toLowerCase();

            if (lower === 'undo' || lower === 'undo that') {
                return this.undoLast();
            }

            const timerMatch = lower.match(/(?:start|set)\s+(?:a\s+)?(\d+)[\s-]*(?:min|minute|minutes)[\s-]*(?:focus\s*)?(?:timer|focus)?/);
            if (timerMatch) {
                return this.startFocusTimer(Number(timerMatch[1]), `${timerMatch[1]}m Voice Sprint`);
            }

            const actionVerbs = [
                'add', 'book', 'buy', 'call', 'cancel', 'check', 'clean', 'confirm',
                'do', 'draft', 'email', 'file', 'fill', 'find', 'finish', 'fix',
                'get', 'grab', 'log', 'make', 'message', 'order', 'pack', 'pay',
                'pick', 'plan', 'post', 'prep', 'print', 'read', 'renew', 'reply',
                'review', 'ring', 'schedule', 'send', 'set', 'sort', 'submit',
                'text', 'update', 'upload', 'visit', 'wash', 'write',
            ].join('|');

            const normalized = raw
                .replace(/\bcomma\b/gi, ',')
                .replace(new RegExp(`\\band\\s+(?=(?:${actionVerbs})\\b)`, 'gi'), ' | ')
                .replace(/\b(?:and then|also|plus|next|then)\b/gi, ' | ')
                .replace(/[,;.\n]+/g, ' | ');

            const stripLead = (s) => s
                .replace(/^(?:(?:and\s+then|and|also|plus|next|then|so|um|uh|oh)\s+)+/i, '')
                .replace(/^(?:(?:item|task|note|event)\s+\d+\s*[:\-]?\s*)/i, '')
                .replace(/^(?:add\s+(?:a\s+)?(?:task|note|event)\s*:?\s*)/i, '')
                .trim();

            const chunks = normalized
                .split('|')
                .map(stripLead)
                .filter(Boolean);

            if (!chunks.length) return 'Nothing to stage.';

            chunks.forEach((chunk) => {
                const cLower = chunk.toLowerCase();
                const type = /\bevent\b|\bmeeting\b|\bappointment\b|\bcall\b/i.test(cLower)
                    ? 'event'
                    : (/\bnote\b|\bremember\b|\bidea\b/i.test(cLower) ? 'note' : 'task');
                const durMatch = cLower.match(/(\d+)\s*(?:min|mins|minute|minutes)/);
                this.stageDraftItem({
                    title: chunk,
                    type,
                    durationMin: durMatch ? Number(durMatch[1]) : 30,
                });
            });

            return `Staged ${chunks.length} item${chunks.length === 1 ? '' : 's'}. Keep speaking or tap Today / Inbox.`;
        },

        commitDraft(destination = 'today') {
            this.clearFlushTimer?.();
            this.pendingBuffer = '';

            const dest = destination === 'inbox' ? 'inbox' : 'today';
            const items = this.drafts.slice();
            if (!items.length) return;

            const targetDate = app.state?.selectedDate || new Date().toISOString().slice(0, 10);
            const createdIds = [];

            if (dest === 'inbox') {
                if (!Array.isArray(app.state.inboxItems)) app.state.inboxItems = [];
                items.forEach((d) => {
                    const id = `voice_inb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
                    createdIds.push(id);
                    app.state.inboxItems.unshift({
                        id,
                        text: d.title,
                        extractedType: d.type,
                        extractedDate: targetDate,
                        source: 'Voice Ramble',
                        createdAt: targetDate,
                    });
                });
            } else {
                items.forEach((d) => {
                    const beforeIds = new Set((app.state?.bullets || []).map((b) => b.id));
                    if (typeof app.addBulletItem === 'function') {
                        app.addBulletItem(d.title, d.type, targetDate, { duration: d.durationMin });
                        const created = (app.state?.bullets || []).find((b) => !beforeIds.has(b.id));
                        if (created?.id) createdIds.push(created.id);
                    } else if (Array.isArray(app.state?.bullets)) {
                        const id = `voice_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
                        createdIds.push(id);
                        app.state.bullets.unshift({
                            id,
                            date: targetDate,
                            type: d.type,
                            text: d.title,
                            status: 'open',
                            duration: d.durationMin,
                        });
                    }
                });
            }
            this.lastUndo = { dest, ids: createdIds, at: Date.now() };
            this.drafts = [];
            app.saveState?.();
            app.render?.();

            window.dispatchEvent(new CustomEvent('bujo:voice-committed', {
                detail: { dest, count: items.length, ids: createdIds },
            }));

            const summary = `Committed ${items.length} item${items.length === 1 ? '' : 's'} to ${dest === 'inbox' ? 'Inbox' : 'Today'}.`;
            this.syncUi({
                draftItems: [],
                lastAddedLabel: `${items.length} → ${dest === 'inbox' ? 'Inbox' : 'Today'}`,
                aiText: summary,
            });
            this.speak(`Committed to ${dest}.`);
        },

        handleFinalUtterance(text) {
            const phrase = String(text || '').trim();
            if (!phrase) return;
            this.busy = true;
            this.syncUi({ active: true, sessionRunning: true, state: 'thinking', userText: phrase });

            try {
                const reply = this.runLocalRambleParse(phrase);
                this.syncUi({ active: true, sessionRunning: true, state: 'listening', aiText: reply });
                // Avoid TTS cutting off back-to-back continuous dictation unless muted is off & user pauses
            } finally {
                this.busy = false;
            }
        },

        startRecognitionInstance() {
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SR) return null;

            try { this.recognition?.abort?.(); } catch (_) {}
            this.recognition = null;

            const rec = new SR();
            rec.continuous = true;
            rec.interimResults = true;
            rec.lang = navigator.language || 'en-GB';

            rec.onresult = (ev) => {
                if (this.muted) return;
                let interim = '';
                let finalChunks = [];
                for (let i = ev.resultIndex; i < ev.results.length; i++) {
                    const chunk = ev.results[i][0]?.transcript || '';
                    if (ev.results[i].isFinal) finalChunks.push(chunk);
                    else interim += chunk;
                }
                if (interim.trim()) {
                    this.syncUi({ active: true, sessionRunning: true, state: 'listening', userText: interim.trim() });
                }
                const finalText = finalChunks.join(' ').trim();
                if (finalText) {
                    this.handleFinalUtterance(finalText);
                }
            };

            rec.onerror = (ev) => {
                if (ev.error === 'aborted' || ev.error === 'no-speech') return;
                this.syncUi({ aiText: `Speech error: ${ev.error}` });
                if (ev.error === 'network' || ev.error === 'audio-capture') {
                    this.scheduleRestart(400);
                }
            };

            rec.onend = () => {
                this.recognition = null;
                if (this.running && !this.muted) {
                    this.scheduleRestart(180);
                }
            };

            this.recognition = rec;
            try {
                rec.start();
            } catch (_) {
                this.scheduleRestart(300);
            }
            return rec;
        },

        ensureRecognition() {
            return this.recognition || this.startRecognitionInstance();
        },

        start() {
            this.clearRestartTimer();
            this.running = true;
            this.muted = false;
            this.busy = false;
            app.liveSessionActive = true;

            this.syncUi({
                active: true,
                sessionRunning: true,
                muted: false,
                state: 'listening',
                userText: 'Listening…',
                aiText: 'Voice staging ready. Speak multiple tasks in one go or one after another.',
            });

            const rec = this.startRecognitionInstance();
            if (!rec) {
                this.syncUi({ aiText: 'SpeechRecognition unavailable — type a ramble below to stage.' });
            }
        },

        setMuted(nextMuted) {
            this.muted = Boolean(nextMuted);
            this.clearRestartTimer();
            if (this.muted) {
                window.speechSynthesis?.cancel?.();
                try { this.recognition?.stop(); } catch (_) {}
                this.recognition = null;
            } else if (this.running) {
                this.startRecognitionInstance();
            }
            this.syncUi({ active: this.running, sessionRunning: this.running, muted: this.muted });
        },

        bargeIn() {
            this.muted = false;
            this.busy = false;
            this.clearRestartTimer();
            window.speechSynthesis?.cancel?.();
            this.syncUi({ active: this.running, sessionRunning: this.running, muted: false, state: 'listening' });
            if (this.running) {
                this.startRecognitionInstance();
            }
        },

        stop() {
            this.running = false;
            this.muted = false;
            this.busy = false;
            app.liveSessionActive = false;
            this.clearRestartTimer();
            window.speechSynthesis?.cancel?.();
            try { this.recognition?.stop(); } catch (_) {}
            this.recognition = null;
            this.syncUi({ active: false, sessionRunning: false, muted: false, state: 'listening' });
        },
    };

    app.voiceCopilot = voiceCopilot;
    app.startLiveVoiceSession = () => voiceCopilot.start();
    app.stopLiveVoiceSession = () => voiceCopilot.stop();
    app.setLiveVoiceMuted = (m) => voiceCopilot.setMuted(m);

    window.addEventListener('pagehide', () => {
        if (voiceCopilot.running) voiceCopilot.stop();
    });
})();
