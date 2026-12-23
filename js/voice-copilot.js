(() => {
    if (typeof app === 'undefined') return;

    const STORAGE_UNDO_KEY = 'bujo_voice_last_undo_v1';
    const DEFAULT_MODEL = 'gemini-3.5-flash'; // Adjust if your Settings modal specifies a model

    const TOOLS = [{
        functionDeclarations: [
            {
                name: 'add_bullet',
                description: 'Add a task, event, or note to the user bullet journal.',
                parameters: {
                    type: 'OBJECT',
                    properties: {
                        type: { type: 'STRING', enum: ['task', 'event', 'note'] },
                        text: { type: 'STRING', description: 'Concise bullet text.' },
                        pinned: { type: 'BOOLEAN', description: 'Pin as an anchor if requested.' },
                    },
                    required: ['type', 'text'],
                },
            },
            {
                name: 'start_focus_timer',
                description: 'Start a focus sprint or routine timer in the Dynamic Island.',
                parameters: {
                    type: 'OBJECT',
                    properties: {
                        minutes: { type: 'INTEGER', description: 'Duration in minutes.' },
                        title: { type: 'STRING', description: 'Timer label.' },
                        isRoutine: { type: 'BOOLEAN' },
                    },
                    required: ['minutes'],
                },
            },
            {
                name: 'undo_last_voice_action',
                description: 'Undo the most recent bullet created by voice.',
                parameters: { type: 'OBJECT', properties: {} },
            },
        ],
    }];

    function loadUndoRecord() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_UNDO_KEY) || 'null');
        } catch (_) {
            return null;
        }
    }

    function saveUndoRecord(rec) {
        try {
            if (rec) localStorage.setItem(STORAGE_UNDO_KEY, JSON.stringify(rec));
            else localStorage.removeItem(STORAGE_UNDO_KEY);
        } catch (_) {}
    }

    const voiceCopilot = {
        running: false,
        muted: false,
        busy: false,
        recognition: null,
        history: [],
        lastUndo: loadUndoRecord(),

        getApiKey() {
            const candidates = [
                app.geminiApiKey,
                app.state?.geminiApiKey,
                app.state?.apiKey,
                app.settings?.geminiApiKey,
                localStorage.getItem('gemini_api_key'),
                localStorage.getItem('bujo_gemini_api_key'),
                localStorage.getItem('GEMINI_API_KEY'),
            ];
            return (candidates.find(v => typeof v === 'string' && v.trim()) || '').trim();
        },

 getModel() {
            const raw = String(app.state?.geminiModel || app.geminiModel || DEFAULT_MODEL).trim();
            return raw.replace(/^models\//, '') || DEFAULT_MODEL;
        },

        syncUi(patch = {}) {
            if (typeof app.syncDiVoiceFromSession === 'function') {
                app.syncDiVoiceFromSession(patch);
            } else if (app.diVoice) {
                Object.assign(app.diVoice, patch);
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

  executeTool(name, args = {}) {
            if (name === 'add_bullet') {
                const type = ['task', 'event', 'note'].includes(args.type) ? args.type : 'task';
                const text = String(args.text || '').trim();
                if (!text) return { ok: false, message: 'Empty bullet text.' };

                const beforeIds = new Set((app.state?.bullets || []).map(b => b.id));
                let createdId = null;

                if (typeof app.addBulletItem === 'function') {
                    // Snapshot length so we can detect whether addBulletItem accepted our arguments
                    const beforeLen = Array.isArray(app.state?.bullets) ? app.state.bullets.length : 0;
                    try {
                        app.addBulletItem(text, type, app.state?.selectedDate);
                    } catch (_) {
                        try { app.addBulletItem({ type, text, date: app.state?.selectedDate, pinned: Boolean(args.pinned) }); } catch (_) {}
                    }
                    if (Array.isArray(app.state?.bullets) && app.state.bullets.length > beforeLen) {
                        const created = app.state.bullets.find(b => !beforeIds.has(b.id));
                        createdId = created?.id || null;
                    }
                }

                // Fallback: write directly to app.state.bullets if addBulletItem didn't insert one
                if (!createdId && Array.isArray(app.state?.bullets)) {
                    createdId = `voice_${Date.now()}`;
                    app.state.bullets.unshift({
                        id: createdId,
                        date: app.state?.selectedDate || new Date().toISOString().slice(0, 10),
                        type,
                        text,
                        title: text,
                        status: 'open',
                        pinned: Boolean(args.pinned),
                        done: false,
                        createdAt: Date.now(),
                    });
                    app.saveState?.();
                    app.render?.();
                }

                if (createdId && args.pinned && typeof app.togglePinBullet === 'function') {
                    try { app.togglePinBullet(createdId); } catch (_) {}
                }

                const rec = { id: createdId, text, type, at: Date.now() };
                this.lastUndo = rec;
                saveUndoRecord(rec);
                this.syncUi({ lastAddedLabel: text });
                return { ok: true, message: `Added ${type}: ${text}` };
            }

            if (name === 'start_focus_timer') {
                const mins = Math.max(1, Math.min(180, Number(args.minutes) || 25));
                const title = String(args.title || `${mins}m Focus Sprint`).trim();
                app.startDiTimer?.(mins * 60, title, Boolean(args.isRoutine));
                return { ok: true, message: `Started ${title}.` };
            }

            if (name === 'undo_last_voice_action') {
                return this.undoLast();
            }

            return { ok: false, message: `Unknown tool: ${name}` };
        },

        undoLast() {
            const rec = this.lastUndo || loadUndoRecord();
            if (!rec) {
                const msg = 'Nothing to undo.';
                this.syncUi({ aiText: msg });
                this.speak(msg);
                return { ok: false, message: msg };
            }
            if (rec.id) {
                if (typeof app.deleteBullet === 'function') {
                    try { app.deleteBullet(rec.id); } catch (_) {}
                } else if (Array.isArray(app.state?.bullets)) {
                    app.state.bullets = app.state.bullets.filter(b => b.id !== rec.id);
                    app.saveState?.();
                    app.render?.();
                }
            }
            this.lastUndo = null;
            saveUndoRecord(null);
            const msg = `Undid "${rec.text}".`;
            this.syncUi({ aiText: msg, lastAddedLabel: '' });
            this.speak(msg);
            return { ok: true, message: msg };
        },

        runLocalFallback(utterance) {
            const lower = utterance.toLowerCase().trim();
            if (lower === 'undo' || lower === 'undo that') {
                return this.undoLast().message;
            }
            const timerMatch = lower.match(/(?:start|set)\s+(?:a\s+)?(\d+)[\s-]*(?:min|minute|minutes)[\s-]*(?:focus\s*)?(?:timer|focus)?/);
            if (timerMatch) {
                const mins = Number(timerMatch[1]);
                this.executeTool('start_focus_timer', { minutes: mins, title: `${mins}m Voice Sprint` });
                return `Started a ${mins}-minute timer.`;
            }
            const cleaned = utterance.replace(/^(add\s+(a\s+)?(task|note|event)\s*:?\s*)/i, '').trim() || utterance;
            const type = /\bevent\b|\bmeeting\b|\bappointment\b/i.test(lower) ? 'event' : (/\bnote\b|\bremember\b/i.test(lower) ? 'note' : 'task');
            this.executeTool('add_bullet', { type, text: cleaned });
            return `Logged ${type}: ${cleaned}`;
        },

        async askGemini(utterance) {
            const apiKey = this.getApiKey();
            if (!apiKey) {
                return this.runLocalFallback(utterance);
            }

            this.history.push({ role: 'user', parts: [{ text: utterance }] });
            if (this.history.length > 12) this.history = this.history.slice(-12);

            const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.getModel())}:generateContent?key=${encodeURIComponent(apiKey)}`;
            const systemInstruction = {
                parts: [{
                    text: 'You are the BuJo Studio inline voice co-pilot. Keep replies concise and natural for speech. Use tools to log bullets, start timers, or undo voice actions rather than pretending you logged them.',
                }],
            };

            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    system_instruction: systemInstruction,
                    contents: this.history,
                    tools: TOOLS,
                }),
            });

if (!res.ok) {
                let detail = '';
                try {
                    const errBody = await res.json();
                    detail = errBody?.error?.message || '';
                } catch (_) {}
                console.error('[voiceCopilot] Gemini error:', res.status, detail);
                throw new Error(`Gemini HTTP ${res.status}${detail ? ` — ${detail}` : ''}`);
            }

            const data = await res.json();
            const parts = data?.candidates?.[0]?.content?.parts || [];
            const fnCall = parts.find(p => p.functionCall)?.functionCall;

           if (fnCall) {
                this.history.push({ role: 'model', parts: [{ functionCall: fnCall }] });
                const result = this.executeTool(fnCall.name, fnCall.args || {});
                this.history.push({
                    role: 'user',
                    parts: [{ functionResponse: { name: fnCall.name, response: result } }],
                });
                return result.message || 'Done.';
            }

                const followUp = await fetch(endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        system_instruction: systemInstruction,
                        contents: this.history,
                        tools: TOOLS,
                    }),
                });
                if (followUp.ok) {
                    const followData = await followUp.json();
                    const reply = followData?.candidates?.[0]?.content?.parts?.map(p => p.text).filter(Boolean).join(' ').trim();
                    if (reply) {
                        this.history.push({ role: 'model', parts: [{ text: reply }] });
                        return reply;
                    }
                }
                return result.message || 'Done.';
            }

            const reply = parts.map(p => p.text).filter(Boolean).join(' ').trim() || 'Done.';
            this.history.push({ role: 'model', parts: [{ text: reply }] });
            return reply;
        },

        async handleFinalUtterance(text) {
            const phrase = String(text || '').trim();
            if (!phrase || this.busy) return;
            this.busy = true;
            this.syncUi({ active: true, sessionRunning: true, state: 'thinking', userText: phrase });

            try {
                const reply = await this.askGemini(phrase);
                this.syncUi({ active: true, sessionRunning: true, state: 'speaking', aiText: reply });
                this.speak(reply);
            } catch (err) {
                const fallback = this.runLocalFallback(phrase);
                const msg = `${fallback} (API issue: ${err.message})`;
                this.syncUi({ active: true, sessionRunning: true, state: 'listening', aiText: msg });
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
            const hasKey = Boolean(this.getApiKey());
            this.running = true;
            this.muted = false;
            app.liveSessionActive = true;

            this.syncUi({
                active: true,
                sessionRunning: true,
                muted: false,
                state: 'listening',
                userText: 'Listening…',
                aiText: hasKey
                    ? 'Gemini voice co-pilot ready. Speak a task, note, or timer.'
                    : 'No API key found — using local capture & timer commands.',
            });

            const rec = this.ensureRecognition();
            if (rec) {
                try { rec.start(); } catch (_) {}
            } else {
                this.syncUi({ aiText: 'SpeechRecognition unavailable in this browser.' });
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
    app.handleLiveVoiceTranscript = (t) => voiceCopilot.handleFinalUtterance(t);

    window.addEventListener('pagehide', () => {
        if (voiceCopilot.running) voiceCopilot.stop();
    });
})();
