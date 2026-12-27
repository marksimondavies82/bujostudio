(() => {
    if (typeof app === 'undefined') return;

    const uid = () => `draft_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    const voiceCopilot = {
        running: false,
        muted: false,
        busy: false,
        recognition: null,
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
                    }
                };
                window.speechSynthesis.speak(utter);
            } catch (_) {}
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

            if (rec.dest === 'inbox' && Array.isArray(app.state?.inboxItems)) {
                const idSet = new Set(rec.ids);
                app.state.inboxItems = app.state.inboxItems.filter((x) => !idSet.has(x.id));
            } else if (Array.isArray(app.state?.bullets)) {
                const idSet = new Set(rec.ids);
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

            const chunks = raw
                .split(/\b(?:and then|also|plus|next)\b|[.;]+/i)
                .map((s) => s.replace(/^(add\s+(a\s+)?(task|note|event)\s*:?\s*)/i, '').trim())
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

            return `Staged ${chunks.length} item${chunks.length === 1 ? '' : 's'}. Review or tap Today / Inbox.`;
        },

        commitDraft(destination = 'today') {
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
            if (!phrase || this.busy) return;
            this.busy = true;
            this.syncUi({ active: true, sessionRunning: true, state: 'thinking', userText: phrase });

            try {
                const reply = this.runLocalRambleParse(phrase);
                this.syncUi({ active: true, sessionRunning: true, state: 'listening', aiText: reply });
                this.speak(reply);
            } finally {
                this.busy = false;
            }
        },

        ensureRecognition() {
            if (this.recognition) return this.recognition;
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SR) return null;

            const rec = new SR();
            rec.continuous = true;
            rec.interimResults = true;
            rec.lang = navigator.language || 'en-GB';

            rec.onresult = (ev) => {
                if (this.muted) return;
                let interim = '';
                let finalText = '';
                for (let i = ev.resultIndex; i < ev.results.length; i++) {
                    const chunk = ev.results[i][0]?.transcript || '';
                    if (ev.results[i].isFinal) finalText += chunk;
                    else interim += chunk;
                }
                if (interim.trim()) {
                    this.syncUi({ active: true, sessionRunning: true, state: 'listening', userText: interim.trim() });
                }
                if (finalText.trim()) {
                    this.handleFinalUtterance(finalText.trim());
                }
            };

            rec.onerror = (ev) => {
                if (ev.error === 'aborted' || ev.error === 'no-speech') return;
                this.syncUi({ aiText: `Speech error: ${ev.error}` });
            };

            rec.onend = () => {
                if (this.running && !this.muted) {
                    try { rec.start(); } catch (_) {}
                }
            };

            this.recognition = rec;
            return rec;
        },

        start() {
            this.running = true;
            this.muted = false;
            app.liveSessionActive = true;

            this.syncUi({
                active: true,
                sessionRunning: true,
                muted: false,
                state: 'listening',
                userText: 'Listening…',
                aiText: 'Voice staging ready. Speak or type a ramble, then tap Today or Inbox.',
            });

            const rec = this.ensureRecognition();
            if (rec) {
                try { rec.start(); } catch (_) {}
            } else {
                this.syncUi({ aiText: 'SpeechRecognition unavailable — type a ramble below to stage.' });
            }
        },

        setMuted(nextMuted) {
            this.muted = Boolean(nextMuted);
            if (this.muted) {
                window.speechSynthesis?.cancel?.();
                try { this.recognition?.stop(); } catch (_) {}
            } else if (this.running) {
                try { this.recognition?.start(); } catch (_) {}
            }
            this.syncUi({ active: this.running, sessionRunning: this.running, muted: this.muted });
        },

        bargeIn() {
            this.muted = false;
            this.busy = false;
            window.speechSynthesis?.cancel?.();
            this.syncUi({ active: this.running, sessionRunning: this.running, muted: false, state: 'listening' });
            if (this.running) {
                try { this.recognition?.start(); } catch (_) {}
            }
        },

        stop() {
            this.running = false;
            this.muted = false;
            this.busy = false;
            app.liveSessionActive = false;
            window.speechSynthesis?.cancel?.();
            try { this.recognition?.stop(); } catch (_) {}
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
