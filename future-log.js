        const FutureLogModule = {
            HORIZONS: [
                { id: 'upcoming', icon: '🗓️', shortLabel: 'Upcoming', label: 'Upcoming',        title: 'Upcoming (Next 30 Days)' },
                { id: 'quarter',  icon: '🔭', shortLabel: 'Next Mo.', label: 'Next Month',      title: 'Next Month & Quarter' },
                { id: 'later',    icon: '🌄', shortLabel: 'Later',    label: 'Later This Year', title: 'Later This Year' },
                { id: 'someday',  icon: '✨', shortLabel: 'Someday',  label: 'Someday',         title: 'Someday / Maybe' }
            ],

            ORB_STYLES: {
                event: {
                    sym: 'o',
                    glow: 'rgba(14, 165, 233, 0.34)',
                    bg: 'linear-gradient(155deg, rgba(255,255,255,0.94) 0%, rgba(186,230,253,0.74) 100%)',
                    badge: 'Event'
                },
                task: {
                    sym: '•',
                    glow: 'rgba(245, 158, 11, 0.34)',
                    bg: 'linear-gradient(155deg, rgba(255,255,255,0.94) 0%, rgba(254,243,199,0.74) 100%)',
                    badge: 'Task'
                },
                note: {
                    sym: '–',
                    glow: 'rgba(16, 185, 129, 0.32)',
                    bg: 'linear-gradient(155deg, rgba(255,255,255,0.94) 0%, rgba(209,250,229,0.74) 100%)',
                    badge: 'Note'
                }
            },

            ui: {
                activeSlide: 0,
                expandedId: null,
                addFormOpen: false,
                upcomingViewMode: 'list',
                selectedCalendarDate: '',
                prepSuggestionsById: {},
                prepDraftById: {},
                draftType: 'task',
                draftHorizon: 'auto',
                draftYearly: false
            },

            parseISO(iso) {
                const [y, m, d] = iso.split('-').map(Number);
                return new Date(y, m - 1, d);
            },

            addDaysISO(iso, days) {
                const dt = this.parseISO(iso);
                dt.setDate(dt.getDate() + days);
                return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
            },

            addYearsISO(iso, years = 1) {
                const [y, m, d] = iso.split('-').map(Number);
                const dt = new Date(y + years, m - 1, d);
                return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
            },

            diffDaysFromToday(isoDate) {
                if (!isoDate) return null;
                const targetApp = typeof app !== 'undefined' ? app : window.app;
                const todayIso = targetApp?.getTodayISO ? targetApp.getTodayISO() : new Date().toISOString().slice(0, 10);
                const todayMs = this.parseISO(todayIso).getTime();
                const targetMs = this.parseISO(isoDate).getTime();
                return Math.round((targetMs - todayMs) / 86400000);
            },

            getHorizonIndexForEntry(entry) {
                if (entry.horizonOverride !== undefined && entry.horizonOverride !== null) {
                    return Math.max(0, Math.min(3, Number(entry.horizonOverride)));
                }
                if (!entry.date) {
                    if (entry.month === 'This Month') return 0;
                    if (entry.month === 'Next Month') return 1;
                    if (entry.month === 'Q2 / Later' || entry.month === 'Q3 / Later') return 2;
                    return 3;
                }
                const diff = this.diffDaysFromToday(entry.date);
                if (diff <= 30) return 0;
                if (diff <= 120) return 1;
                return 2;
            },

            getEntryBulletSymbol(entry) {
                if (entry.status === 'done') return '✕';
                return (this.ORB_STYLES[entry.type] || this.ORB_STYLES.task).sym;
            },

            getCountdownMeta(entry) {
                if (!entry.date) {
                    return {
                        label: 'Someday',
                        urgent: false,
                        pillClass: 'bg-violet-100/90 text-violet-900 border-violet-200/80'
                    };
                }
                const diff = this.diffDaysFromToday(entry.date);
                const dt = this.parseISO(entry.date);
                const shortDate = dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

                if (diff < 0) {
                    return {
                        label: `${Math.abs(diff)}d overdue`,
                        urgent: true,
                        pillClass: 'bg-rose-100 text-rose-800 border-rose-300 font-extrabold'
                    };
                }
                if (diff === 0) {
                    return {
                        label: 'Today',
                        urgent: true,
                        pillClass: 'bg-amber-400 text-slate-950 border-amber-300 font-extrabold shadow-xs'
                    };
                }
                if (diff === 1) {
                    return {
                        label: 'Tomorrow',
                        urgent: true,
                        pillClass: 'bg-amber-100 text-amber-900 border-amber-300 font-bold'
                    };
                }
                if (diff <= 7) {
                    return {
                        label: `in ${diff}d`,
                        urgent: true,
                        pillClass: 'bg-sky-100 text-sky-900 border-sky-300 font-bold'
                    };
                }
                return {
                    label: shortDate,
                    urgent: false,
                    pillClass: 'bg-white/85 text-slate-800 border-white/95 font-semibold'
                };
            },

            toggleAddForm() {
                app.closeFloatingMenu();
                this.ui.addFormOpen = !this.ui.addFormOpen;
                app.render();
                if (this.ui.addFormOpen) {
                    setTimeout(() => document.getElementById('fl-capture-text')?.focus(), 40);
                }
            },

            setDraftType(typeId) {
                this.ui.draftType = typeId;
                app.render();
            },

            toggleDraftYearly() {
                this.ui.draftYearly = !this.ui.draftYearly;
                app.render();
            },

            handleAddEntry(e) {
                e.preventDefault();
                const textInp = document.getElementById('fl-capture-text');
                const dateInp = document.getElementById('fl-capture-date');
                const timeInp = document.getElementById('fl-capture-time');
                const horizonSel = document.getElementById('fl-capture-horizon');

                const text = textInp?.value.trim() || '';
                if (!text) return;

                const date = dateInp?.value || '';
                const blockTime = timeInp?.value || '';
                const horizonChoice = horizonSel?.value || 'auto';

                let horizonOverride = null;
                if (horizonChoice === 'upcoming') horizonOverride = 0;
                else if (horizonChoice === 'quarter') horizonOverride = 1;
                else if (horizonChoice === 'later') horizonOverride = 2;
                else if (horizonChoice === 'someday') horizonOverride = 3;

                const isSomeday = horizonChoice === 'someday' || (!date && horizonChoice === 'auto');
                const bucketMap = ['This Month', 'Next Month', 'Q2 / Later', 'Someday'];

                const newEntry = {
                    id: app.uid(),
                    type: this.ui.draftType || (blockTime ? 'event' : 'task'),
                    text,
                    date: isSomeday ? '' : date,
                    blockTime: isSomeday ? '' : blockTime,
                    endTime: '',
                    notes: '',
                    source: isSomeday ? 'Someday' : 'Future Log',
                    yearly: (!isSomeday && date) ? !!this.ui.draftYearly : false,
                    horizonOverride: isSomeday ? 3 : horizonOverride,
                    month: isSomeday ? 'Someday' : (horizonOverride !== null ? bucketMap[horizonOverride] : app.inferFutureBucketFromDate(date)),
                    status: 'open',
                    prepSteps: []
                };

                app.state.futureLogs.unshift(newEntry);
                const targetSlide = this.getHorizonIndexForEntry(newEntry);
                this.ui.activeSlide = targetSlide;
                this.ui.expandedId = newEntry.id;
                this.ui.addFormOpen = false;
                this.ui.draftYearly = false;
                this.ui.draftType = 'task';
                this.ui.draftHorizon = 'auto';

                app.saveState();
                app.render();
                app.showToast(newEntry.date
                    ? `Added to ${this.HORIZONS[targetSlide].label} (auto-surfaces ${newEntry.date})`
                    : `Added to ${this.HORIZONS[targetSlide].label}`);
            },

            openFloatingSignifierMenu(entryId, triggerEl) {
                if (app.activeFloatingMenu && app.activeFloatingMenu.type === 'fl-signifier' && app.activeFloatingMenu.id === entryId) {
                    app.closeFloatingMenu();
                    return;
                }
                const entry = (app.state.futureLogs || []).find(x => x.id === entryId);
                if (!entry || !triggerEl) return;
                app.activeFloatingMenu = { type: 'fl-signifier', id: entryId };
                const layer = document.getElementById('floating-popover-layer');
                if (!layer) return;
                const rect = triggerEl.getBoundingClientRect();
                const top = Math.min(window.innerHeight - 230, Math.max(20, rect.bottom + 8));
                const left = Math.min(window.innerWidth - 220, Math.max(12, rect.left));
                const isDone = entry.status === 'done';

                layer.classList.remove('pointer-events-none');
                layer.innerHTML = `
                    <div onclick="event.stopPropagation()" style="top: ${top}px; left: ${left}px;"
                        class="fixed w-52 rounded-2xl liquid-modal p-1.5 shadow-2xl text-xs space-y-0.5 pointer-events-auto border border-white">
                        <div class="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">Bullet Signifier</div>
                        ${[
                            { id: 'task', sym: '•', label: 'Task', active: entry.type === 'task' && !isDone },
                            { id: 'event', sym: 'o', label: 'Event', active: entry.type === 'event' && !isDone },
                            { id: 'note', sym: '–', label: 'Note', active: entry.type === 'note' && !isDone }
                        ].map(opt => `
                            <button type="button" onclick="FutureLogModule.setEntrySignifierType('${entryId}', '${opt.id}')"
                                class="liquid-menu-item w-full text-left px-3 py-2 flex items-center justify-between font-semibold ${opt.active ? 'bg-slate-900 text-white' : 'text-slate-800'}">
                                <span class="flex items-center gap-2.5"><span class="w-5 text-center font-extrabold">${opt.sym}</span> ${opt.label}</span>
                                ${opt.active ? '<span class="text-[10px]">✓</span>' : ''}
                            </button>
                        `).join('')}
                        <div class="border-t border-white/60 my-1"></div>
                        ${isDone ? `
                            <button type="button" onclick="app.closeFloatingMenu(); FutureLogModule.reopenEntry('${entryId}')"
                                class="liquid-menu-item w-full text-left px-3 py-2 flex items-center gap-2.5 font-semibold text-sky-700">
                                <span class="w-5 text-center font-bold">•</span> Reopen Entry
                            </button>
                        ` : `
                            <button type="button" onclick="app.closeFloatingMenu(); FutureLogModule.completeEntry('${entryId}')"
                                class="liquid-menu-item w-full text-left px-3 py-2 flex items-center gap-2.5 font-semibold text-emerald-700">
                                <span class="w-5 text-center font-bold">✕</span> Mark Complete${entry.yearly ? ' (+1yr)' : ''}
                            </button>
                        `}
                    </div>
                `;
            },

            setEntrySignifierType(entryId, newType) {
                const entry = (app.state.futureLogs || []).find(x => x.id === entryId);
                app.closeFloatingMenu();
                if (!entry) return;
                entry.type = newType;
                entry.status = 'open';
                app.saveState();
                app.render();
                const badge = (this.ORB_STYLES[newType] || this.ORB_STYLES.task).badge;
                app.showToast(`Changed signifier to ${badge}`);
            },

            reopenEntry(entryId) {
                const entry = (app.state.futureLogs || []).find(x => x.id === entryId);
                if (!entry) return;
                entry.status = 'open';
                app.saveState();
                app.render();
                app.showToast('Entry reopened');
            },

            setUpcomingViewMode(mode) {
                app.closeFloatingMenu();
                this.ui.upcomingViewMode = mode === 'calendar' ? 'calendar' : 'list';
                app.render();
            },

            selectCalendarDate(isoDate) {
                app.closeFloatingMenu();
                this.ui.selectedCalendarDate = isoDate;
                app.render();
            },

            quickAddOnCalendarDate(isoDate) {
                this.ui.addFormOpen = true;
                this.ui.draftType = 'event';
                app.render();
                setTimeout(() => {
                    const dateInp = document.getElementById('fl-capture-date');
                    const textInp = document.getElementById('fl-capture-text');
                    if (dateInp) dateInp.value = isoDate;
                    if (textInp) {
                        textInp.focus();
                        textInp.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                }, 40);
                app.showToast(`Target date set to ${isoDate}`);
            },

            toggleExpand(id) {
                app.closeFloatingMenu();
                this.ui.expandedId = this.ui.expandedId === id ? null : id;
                app.render();
            },

            updateEntryNotes(id, val) {
                const entry = (app.state.futureLogs || []).find(x => x.id === id);
                if (!entry) return;
                entry.notes = val;
                app.saveState();
            },

            buildPrepSuggestions(entry) {
                const txt = (entry.text || '').trim();
                const dateHint = entry.date
                    ? ` before ${this.parseISO(entry.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`
                    : '';

                if (/\b(train|rail|ticket|flight|hotel|cabin|weekend|trip|holiday|accommodation)\b/i.test(txt)) {
                    return [
                        `Compare off-peak fares & seat availability${dateHint}`,
                        `Check railcard / booking confirmation & travel times`,
                        `Pack essentials & download offline tickets`
                    ];
                }
                if (/\b(mot|car|vehicle|service|garage|tyre|breakdown)\b/i.test(txt)) {
                    return [
                        `Check tyre tread depth, lights & screenwash`,
                        `Locate service logbook & locking wheel nut key`,
                        `Confirm drop-off time & courtesy transport`
                    ];
                }
                if (/\b(dentist|doctor|clinic|gp|hospital|optician|check-up|hygiene|prescription)\b/i.test(txt)) {
                    return [
                        `Verify appointment time & travel route${dateHint}`,
                        `Note any questions or symptoms to mention`,
                        `Bring insurance / ID card & arrive 10 mins early`
                    ];
                }
                if (/\b(insurance|renewal|renew|policy|tax|council|mortgage|utility|passport)\b/i.test(txt)) {
                    return [
                        `Pull up current policy rate & renewal notice`,
                        `Compare 2–3 alternative quotes${dateHint}`,
                        `Cancel auto-renew or lock in best price`
                    ];
                }
                if (/\b(birthday|dinner|gift|anniversary|party|wedding|present)\b/i.test(txt)) {
                    return [
                        `Shortlist & order gift or card${dateHint}`,
                        `Confirm table reservation or guest timings`,
                        `Wrap gift & set departure reminder`
                    ];
                }
                if (/\b(goal|goals|reset|budget|plan|roadmap|review|learn|project|quarter|q[1-4]|new year)\b/i.test(txt)) {
                    return [
                        `Brain-dump top 3 priorities & success criteria for "${txt}"`,
                        `Gather numbers, notes, or references${dateHint}`,
                        `Block a 30-minute distraction-free focus session`
                    ];
                }
                const cleanSubject = txt.replace(/[.!?]+$/, '');
                return [
                    `Define the first concrete 15-minute step for "${cleanSubject}"`,
                    `Gather any needed details, links, or materials${dateHint}`,
                    `Schedule a prep block 2–3 days ahead to stay on track`
                ];
            },

            autoGeneratePrepStep(entryId) {
                const entry = (app.state.futureLogs || []).find(x => x.id === entryId);
                if (!entry) return;
                const suggestions = this.buildPrepSuggestions(entry);
                const prev = this.ui.prepSuggestionsById[entryId];
                const nextIdx = prev ? ((prev.index + 1) % suggestions.length) : 0;
                const chosen = suggestions[nextIdx];
                this.ui.prepSuggestionsById[entryId] = { list: suggestions, index: nextIdx };
                this.ui.prepDraftById[entryId] = chosen;
                app.render();
                app.showToast(`✦ Prep idea ${nextIdx + 1}/${suggestions.length} ready`);
            },

            pickPrepSuggestion(entryId, idx) {
                const pack = this.ui.prepSuggestionsById[entryId];
                if (!pack || !pack.list[idx]) return;
                pack.index = idx;
                this.ui.prepDraftById[entryId] = pack.list[idx];
                app.render();
            },

            spawnPrepStepToToday(id) {
                const inp = document.getElementById(`prep-inp-${id}`);
                const prepText = (inp ? inp.value : (this.ui.prepDraftById[id] || '')).trim();
                if (!prepText) {
                    app.showToast('Enter a prep step or tap ✦ Auto-Generate');
                    if (inp) inp.focus();
                    return;
                }
                const entry = (app.state.futureLogs || []).find(x => x.id === id);
                if (!entry) return;
                if (!Array.isArray(entry.prepSteps)) entry.prepSteps = [];
                entry.prepSteps.push({ id: app.uid(), text: prepText, sentToToday: true });
                app.addBulletItem(`${prepText} (Prep: ${entry.text})`, 'task', app.getTodayISO());
                delete this.ui.prepDraftById[id];
                app.saveState();
                app.render();
                app.showToast("Sent prep step to Today's Daily Log");
            },

            pullForwardToDay(id, targetDay = 'today') {
                const entry = (app.state.futureLogs || []).find(x => x.id === id);
                if (!entry) return;
                const targetISO = targetDay === 'tomorrow' ? app.getOffsetISO(1) : app.getTodayISO();
                const label = targetDay === 'tomorrow' ? 'Tomorrow' : 'Today';
                app.addBulletItem(entry.text, entry.type || 'task', targetISO, {
                    blockTime: entry.blockTime || '',
                    endTime: entry.endTime || '',
                    location: entry.location || '',
                    url: entry.url || '',
                    notes: entry.notes || ''
                });
                app.state.futureLogs = app.state.futureLogs.filter(x => x.id !== id);
                if (this.ui.expandedId === id) this.ui.expandedId = null;
                app.saveState();
                app.render();
                app.showToast(`Pulled "${entry.text}" → ${label}'s Daily Log`);
            },

            quickReschedule(id, mode) {
                const entry = (app.state.futureLogs || []).find(x => x.id === id);
                if (!entry) return;

                if (mode === 'week') {
                    const base = entry.date || app.getTodayISO();
                    entry.date = this.addDaysISO(base, 7);
                    entry.horizonOverride = null;
                    entry.month = app.inferFutureBucketFromDate(entry.date);
                    app.showToast(`Shifted +1 week to ${entry.date}`);
                } else if (mode === 'nextMonth') {
                    const base = entry.date || app.getTodayISO();
                    entry.date = this.addDaysISO(base, 32);
                    entry.horizonOverride = null;
                    entry.month = 'Next Month';
                    app.showToast(`Moved to Next Month (${entry.date})`);
                } else if (mode === 'someday') {
                    entry.date = '';
                    entry.blockTime = '';
                    entry.yearly = false;
                    entry.horizonOverride = 3;
                    entry.month = 'Someday';
                    app.showToast('Moved to Someday / Maybe');
                }

                this.ui.activeSlide = this.getHorizonIndexForEntry(entry);
                app.saveState();
                app.render();
            },

            toggleEntryYearly(id) {
                const entry = (app.state.futureLogs || []).find(x => x.id === id);
                if (!entry) return;
                if (!entry.date) {
                    app.showToast('Add a target date to enable yearly recurrence');
                    return;
                }
                entry.yearly = !entry.yearly;
                app.saveState();
                app.render();
                app.showToast(entry.yearly ? '↻ Yearly recurrence enabled' : 'Yearly recurrence off');
            },

            completeEntry(id) {
                const entry = (app.state.futureLogs || []).find(x => x.id === id);
                if (!entry) return;

                if (entry.yearly && entry.date) {
                    const nextYearDate = this.addYearsISO(entry.date, 1);
                    const cloned = {
                        ...entry,
                        id: app.uid(),
                        date: nextYearDate,
                        horizonOverride: null,
                        month: app.inferFutureBucketFromDate(nextYearDate),
                        status: 'open',
                        prepSteps: []
                    };
                    app.state.futureLogs = app.state.futureLogs.filter(x => x.id !== id);
                    app.state.futureLogs.push(cloned);
                    this.ui.expandedId = cloned.id;
                    this.ui.activeSlide = this.getHorizonIndexForEntry(cloned);
                    app.saveState();
                    app.render();
                    app.showToast(`✓ Completed! Auto-scheduled next year (${nextYearDate})`);
                } else {
                    entry.status = 'done';
                    app.saveState();
                    app.render();
                    app.showToast(`✓ Marked "${entry.text}" complete`);
                }
            },

            deleteEntry(id) {
                const removedEntry = (app.state.futureLogs || []).find(x => x.id === id);
                app.state.futureLogs = (app.state.futureLogs || []).filter(x => x.id !== id);
                if (this.ui.expandedId === id) this.ui.expandedId = null;

                // Clear the Watchlist badge if this entry was scheduled from a film
                if (removedEntry && removedEntry.filmId) {
                    const diary = window.BuJoFilmDiary;
                    if (diary && typeof diary.clearWatchlistSchedule === 'function') {
                        diary.clearWatchlistSchedule(removedEntry.filmId, id);
                    } else if (diary && typeof diary.getWatchlist === 'function') {
                        const match = diary.getWatchlist().find(f => String(f.id) === String(removedEntry.filmId));
                        if (match && (!match.futureLogEntryId || match.futureLogEntryId === id)) {
                            delete match.scheduledDate;
                            delete match.futureLogEntryId;
                            if (typeof diary.render === 'function') diary.render();
                        }
                    }
                }

                app.saveState();
                app.render();
                app.showToast('Entry removed');
            },

            addFilmEntry(film, dateISO) {
                const targetApp = typeof app !== 'undefined' ? app : window.app;
                if (!targetApp?.state || !film || !dateISO) return null;

                targetApp.state.futureLogs = Array.isArray(targetApp.state.futureLogs)
                    ? targetApp.state.futureLogs
                    : [];

                const diffRaw = this.diffDaysFromToday(dateISO);
                const diff = typeof diffRaw === 'number' && !Number.isNaN(diffRaw) ? diffRaw : 0;
                const horizonIdx = diff <= 30 ? 0 : (diff <= 120 ? 1 : 2);
                const bucketMap = ['This Month', 'Next Month', 'Q2 / Later', 'Someday'];
                const label = `Watch: ${film.title}${film.year ? ` (${film.year})` : ''}`;
                const monthYm = String(dateISO).slice(0, 7);

                const existingIdx = targetApp.state.futureLogs.findIndex(
                    x => x && x.filmId && String(x.filmId) === String(film.id) && x.status !== 'done'
                );

                const entry = {
                    id: existingIdx >= 0
                        ? targetApp.state.futureLogs[existingIdx].id
                        : (typeof targetApp.uid === 'function' ? targetApp.uid() : `fl_film_${film.id}_${Date.now()}`),
                    type: 'event',
                    text: label,
                    date: dateISO,
                    blockTime: '',
                    endTime: '',
                    notes: film.runtime ? `Runtime: ${film.runtime} mins` : '',
                    source: 'Watchlist',
                    filmId: film.id,
                    yearly: false,
                    horizonOverride: horizonIdx,
                    month: bucketMap[horizonIdx],
                    status: 'open',
                    prepSteps: existingIdx >= 0 ? (targetApp.state.futureLogs[existingIdx].prepSteps || []) : []
                };

                if (existingIdx >= 0) {
                    targetApp.state.futureLogs[existingIdx] = {
                        ...targetApp.state.futureLogs[existingIdx],
                        ...entry
                    };
                } else {
                    targetApp.state.futureLogs.unshift(entry);
                }

                if (Array.isArray(targetApp.state.futureLog)) {
                    const mIdx = targetApp.state.futureLog.findIndex(
                        x => x && (String(x.filmId) === String(film.id) || x.id === entry.id)
                    );
                    const monthEntry = {
                        id: entry.id,
                        month: monthYm,
                        type: 'event',
                        text: label,
                        date: dateISO,
                        filmId: film.id
                    };
                    if (mIdx >= 0) targetApp.state.futureLog[mIdx] = { ...targetApp.state.futureLog[mIdx], ...monthEntry };
                    else targetApp.state.futureLog.unshift(monthEntry);
                }

                if (typeof targetApp.saveState === 'function') targetApp.saveState();
                if (targetApp.state.currentView === 'future' && typeof targetApp.render === 'function') {
                    targetApp.render();
                }
                return entry.id;
            },

            jumpToEntry(entryId) {
                const targetApp = typeof app !== 'undefined' ? app : window.app;
                const entries = targetApp?.state?.futureLogs || [];
                const entry = entries.find(x => String(x.id) === String(entryId));
                if (!entry) {
                    targetApp?.showToast?.('Scheduled Future Log entry no longer exists');
                    return;
                }

                // Switch host app to the Future Log tab/view if available
                if (typeof targetApp.setView === 'function') targetApp.setView('future');
                else if (typeof targetApp.switchTab === 'function') targetApp.switchTab('future');

                const slideIdx = this.getHorizonIndexForEntry(entry);
                this.ui.activeSlide = slideIdx;
                this.ui.expandedId = entry.id;
                if (slideIdx === 0 && entry.date) {
                    this.ui.selectedCalendarDate = entry.date;
                }

                if (typeof targetApp.render === 'function') targetApp.render();

                setTimeout(() => {
                    const el = document.getElementById(`fl-entry-${entry.id}`);
                    if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        el.classList.add('ring-2', 'ring-sky-400');
                        setTimeout(() => el.classList.remove('ring-2', 'ring-sky-400'), 1800);
                    }
                }, 80);
            },

            selectSlide(idx) {
                const total = this.HORIZONS.length;
                const wrapped = ((idx % total) + total) % total;
                app.closeFloatingMenu();
                this.ui.activeSlide = wrapped;
                this.ui.expandedId = null;
                const track = document.getElementById('carousel-track-future');
                if (track) {
                    track.style.transition = 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)';
                    track.style.transform = `translate3d(-${wrapped * 100}%, 0, 0)`;
                }
                app.render();
            },

            renderEntryRow(entry) {
                const isExpanded = this.ui.expandedId === entry.id;
                const isDone = entry.status === 'done';
                const orb = this.ORB_STYLES[entry.type] || this.ORB_STYLES.task;
                const sym = this.getEntryBulletSymbol(entry);
                const cd = this.getCountdownMeta(entry);
                const prepList = Array.isArray(entry.prepSteps) ? entry.prepSteps : [];
                const generatedPack = this.ui.prepSuggestionsById[entry.id];
                const prepDraftVal = this.ui.prepDraftById[entry.id] || '';

                const subParts = [];
                if (entry.date) subParts.push(`📅 ${app.escapeHtml(entry.date)}`);
                if (entry.blockTime) subParts.push(`⏰ ${app.escapeHtml(entry.blockTime)}`);
                if (prepList.length) subParts.push(`🧩 ${prepList.length} prep`);

                return `
    <div id="fl-entry-${entry.id}" class="liquid-panel rounded-2xl p-2 sm:p-2.5 transition-all ${cd.urgent && !isDone ? 'ring-1 ring-sky-400/50' : ''}">
                        <div class="entry-pill-row ${isExpanded ? 'is-expanded' : ''} p-1.5 flex items-center justify-between gap-2.5">
                            <div class="flex items-center gap-2.5 min-w-0 flex-1">
                                <div class="relative shrink-0" data-popover-root="true">
                                    <button type="button"
                                        onclick="event.stopPropagation(); FutureLogModule.openFloatingSignifierMenu('${entry.id}', this)"
                                        title="Change signifier (• Task, o Event, – Note, ✕ Done)"
                                        aria-label="Change entry signifier"
                                        style="--orb-glow: ${orb.glow}; background: ${orb.bg};"
                                        class="round-glass-orb w-10 h-10 flex items-center justify-center hover:scale-105 active:scale-90 transition cursor-pointer">
                                        <span class="orb-icon-glyph text-sm font-extrabold leading-none">${sym}</span>
                                    </button>
                                </div>

                                <button type="button" onclick="FutureLogModule.toggleExpand('${entry.id}')"
                                    class="min-w-0 flex-1 text-left focus:outline-none">
                                    <span class="block text-xs sm:text-sm font-bold ${isDone ? 'line-through text-slate-400' : 'text-slate-900'} ${isExpanded ? 'break-words' : 'truncate'}">
                                        ${app.escapeHtml(entry.text)}
                                    </span>
                                    <div class="flex flex-wrap items-center gap-1.5 mt-0.5">
                                        ${entry.yearly ? `<span class="px-2 py-0.2 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold">↻ Yearly</span>` : ''}
                                        ${subParts.length
                                            ? `<span class="text-[11px] font-medium text-slate-600 truncate">${subParts.join(' • ')}</span>`
                                            : `<span class="text-[11px] text-slate-500">${orb.badge}</span>`}
                                    </div>
                                </button>
                            </div>

                            <!-- Countdown Pill + Expand Chevron -->
                            <div class="flex items-center gap-1.5 shrink-0 pr-0.5">
                                <span class="text-[10px] px-2.5 py-1 rounded-full border ${cd.pillClass}">
                                    ${app.escapeHtml(cd.label)}
                                </span>
                                <button type="button" onclick="FutureLogModule.toggleExpand('${entry.id}')"
                                    aria-label="Toggle entry options"
                                    class="w-7 h-7 rounded-full liquid-pill flex items-center justify-center text-slate-600">
                                    <svg class="w-3.5 h-3.5 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M6 9l6 6 6-6"/>
                                    </svg>
                                </button>
                            </div>
                        </div>

                        <!-- Expandable Accordion Drawer -->
                        <div class="stack-drawer ${isExpanded ? 'is-open mt-2.5 pt-2.5 border-t border-white/55 px-1.5 pb-1' : ''}">
                            <div class="stack-drawer-inner space-y-3 text-xs">
                                <!-- 1. Quick Triage & Reschedule Pills -->
                                <div class="flex flex-wrap items-center justify-between gap-1.5">
                                    <div class="flex flex-wrap items-center gap-1.5">
                                        ${isDone ? `
                                            <button type="button" onclick="FutureLogModule.reopenEntry('${entry.id}')"
                                                class="px-3 py-1.5 rounded-full bg-sky-600 text-white text-[11px] font-bold shadow-2xs">
                                                ↺ Reopen
                                            </button>
                                        ` : `
                                            <button type="button" onclick="FutureLogModule.completeEntry('${entry.id}')"
                                                class="px-3 py-1.5 rounded-full bg-emerald-600 text-white text-[11px] font-bold shadow-2xs hover:scale-[1.02] active:scale-95 transition">
                                                ✓ Complete${entry.yearly ? ' (+1yr)' : ''}
                                            </button>
                                        `}
                                        <button type="button" onclick="FutureLogModule.pullForwardToDay('${entry.id}', 'today')"
                                            class="px-3 py-1.5 rounded-full bg-slate-900 text-white text-[11px] font-bold shadow-2xs">
                                            → Today
                                        </button>
                                        <button type="button" onclick="FutureLogModule.quickReschedule('${entry.id}', 'week')"
                                            class="px-2.5 py-1.5 rounded-full liquid-pill text-[11px] font-semibold text-slate-800">
                                            +1 Week
                                        </button>
                                        <button type="button" onclick="FutureLogModule.quickReschedule('${entry.id}', 'nextMonth')"
                                            class="px-2.5 py-1.5 rounded-full liquid-pill text-[11px] font-semibold text-slate-800">
                                            Next Month
                                        </button>
                                        <button type="button" onclick="FutureLogModule.quickReschedule('${entry.id}', 'someday')"
                                            class="px-2.5 py-1.5 rounded-full liquid-pill text-[11px] font-semibold text-slate-800">
                                            Someday
                                        </button>
                                        ${entry.date ? `
                                            <button type="button" onclick="FutureLogModule.toggleEntryYearly('${entry.id}')"
                                                class="px-2.5 py-1.5 rounded-full text-[11px] font-bold transition ${
                                                    entry.yearly ? 'bg-indigo-600 text-white' : 'liquid-pill text-slate-700'
                                                }">
                                                ↻ Yearly
                                            </button>
                                        ` : ''}
                                    </div>

                                    <button type="button" onclick="FutureLogModule.deleteEntry('${entry.id}')"
                                        class="px-3 py-1.5 rounded-full liquid-pill text-[11px] font-semibold text-rose-600 ml-auto">
                                        🗑 Delete
                                    </button>
                                </div>

                                <!-- 2. Work Backwards — Spawn Prep Step to Today -->
                                <div class="bg-white/70 border border-white/90 rounded-2xl p-2.5 space-y-2">
                                    <div class="flex flex-wrap items-center justify-between gap-1.5">
                                        <span class="text-[10px] font-bold uppercase tracking-wider text-sky-800">🧩 Work Backwards — Spawn Prep Step</span>
                                        <button type="button" onclick="FutureLogModule.autoGeneratePrepStep('${entry.id}')"
                                            class="px-2.5 py-1 rounded-full liquid-pill text-[11px] font-bold text-sky-700 hover:scale-[1.03] active:scale-95 transition inline-flex items-center gap-1">
                                            <span>✦ Auto-Generate</span>
                                        </button>
                                    </div>

                                    ${prepList.length ? `
                                        <div class="space-y-1">
                                            ${prepList.map(p => `
                                                <div class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white/85 text-[11px] text-slate-800">
                                                    <span class="truncate">• ${app.escapeHtml(p.text)}</span>
                                                    <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0">✓ Sent to Today</span>
                                                </div>
                                            `).join('')}
                                        </div>
                                    ` : ''}

                                    ${generatedPack && generatedPack.list ? `
                                        <div class="flex flex-wrap gap-1 pt-0.5">
                                            ${generatedPack.list.map((sg, sIdx) => `
                                                <button type="button" onclick="FutureLogModule.pickPrepSuggestion('${entry.id}', ${sIdx})"
                                                    class="text-left px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${
                                                        sIdx === generatedPack.index
                                                            ? 'bg-slate-900 text-white font-semibold'
                                                            : 'bg-white/90 text-slate-800 hover:bg-white'
                                                    }">
                                                    ${sIdx + 1}. ${app.escapeHtml(sg)}
                                                </button>
                                            `).join('')}
                                        </div>
                                    ` : ''}

                                    <div class="flex flex-wrap sm:flex-nowrap gap-1.5">
                                        <input id="prep-inp-${entry.id}" type="text"
                                            value="${app.escapeHtml(prepDraftVal)}"
                                            oninput="FutureLogModule.ui.prepDraftById['${entry.id}']=this.value"
                                            placeholder="Type a lead-up step or tap ✦ Auto-Generate..."
                                            onkeydown="if(event.key==='Enter'){event.preventDefault();FutureLogModule.spawnPrepStepToToday('${entry.id}');}"
                                            class="flex-1 min-w-0 px-3 py-1.5 text-xs liquid-input rounded-xl">
                                        <button type="button" onclick="FutureLogModule.spawnPrepStepToToday('${entry.id}')"
                                            class="px-3.5 py-1.5 rounded-full liquid-accent text-white text-[11px] font-bold shrink-0">
                                            → Today
                                        </button>
                                    </div>
                                </div>

                                <!-- 3. Editable Notes / Context Field -->
                                <div class="space-y-1">
                                    <label for="notes-inp-${entry.id}" class="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-1 block">Notes / Context</label>
                                    <textarea id="notes-inp-${entry.id}" rows="2"
                                        onchange="FutureLogModule.updateEntryNotes('${entry.id}', this.value)"
                                        placeholder="Add preparation notes, booking refs, or context..."
                                        class="w-full px-3 py-1.5 text-xs liquid-input rounded-xl leading-relaxed">${app.escapeHtml(entry.notes || '')}</textarea>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            },

            renderUpcomingCalendarGrid(upcomingItems) {
                const todayISO = app.getTodayISO();
                const days30 = Array.from({ length: 30 }, (_, i) => this.addDaysISO(todayISO, i));
                const firstDateObj = this.parseISO(days30[0]);
                const leadingBlanks = (firstDateObj.getDay() + 6) % 7;
                const selectedISO = days30.includes(this.ui.selectedCalendarDate)
                    ? this.ui.selectedCalendarDate
                    : (upcomingItems.find(it => it.date && days30.includes(it.date))?.date || days30[0]);
                this.ui.selectedCalendarDate = selectedISO;

                const dayEntries = upcomingItems.filter(it => it.date === selectedISO);
                const selectedNice = this.parseISO(selectedISO).toLocaleDateString('en-GB', {
                    weekday: 'short', day: 'numeric', month: 'short'
                });
                const rangeStartNice = firstDateObj.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
                const rangeEndNice = this.parseISO(days30[29]).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });

                return `
                    <div class="space-y-3.5">
                        <div class="liquid-panel rounded-2xl p-3 sm:p-4 space-y-2.5">
                            <div class="flex flex-wrap items-center justify-between gap-2 px-1">
                                <span class="text-[11px] font-bold uppercase tracking-wider text-slate-600">Next 30 Days • ${rangeStartNice}${rangeStartNice !== rangeEndNice ? ` – ${rangeEndNice}` : ''}</span>
                                <div class="flex items-center gap-2 text-[10px] font-semibold text-slate-600">
                                    <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-sky-500"></span>Event</span>
                                    <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-amber-500"></span>Task</span>
                                    <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-emerald-500"></span>Note</span>
                                </div>
                            </div>

                            <div class="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="py-1">${d}</div>`).join('')}
                            </div>

                            <div class="grid grid-cols-7 gap-1.5">
                                ${Array.from({ length: leadingBlanks }).map(() => `<div class="h-12 sm:h-14 rounded-2xl opacity-0"></div>`).join('')}
                                ${days30.map(iso => {
                                    const dt = this.parseISO(iso);
                                    const dayNum = dt.getDate();
                                    const monthTag = dayNum === 1 || iso === days30[0]
                                        ? dt.toLocaleDateString('en-GB', { month: 'short' })
                                        : '';
                                    const matches = upcomingItems.filter(it => it.date === iso);
                                    const isSelected = iso === selectedISO;
                                    const isToday = iso === todayISO;

                                    return `
                                        <button type="button" onclick="FutureLogModule.selectCalendarDate('${iso}')"
                                            class="h-12 sm:h-14 rounded-2xl p-1 flex flex-col items-center justify-between transition border relative ${
                                                isSelected
                                                    ? 'bg-slate-900 text-white border-slate-900 shadow-md scale-[1.03]'
                                                    : (isToday
                                                        ? 'bg-sky-100/90 text-sky-950 border-sky-400 font-bold'
                                                        : 'bg-white/75 hover:bg-white text-slate-900 border-white/90')
                                            }">
                                            <span class="text-[9px] font-bold uppercase leading-none ${isSelected ? 'text-sky-300' : 'text-slate-500'}">
                                                ${monthTag || (isToday ? 'Today' : '&nbsp;')}
                                            </span>
                                            <span class="text-xs sm:text-sm font-extrabold leading-none">${dayNum}</span>
                                            <div class="flex items-center justify-center gap-0.5 h-2">
                                                ${matches.slice(0, 3).map(m => `
                                                    <span class="w-1.5 h-1.5 rounded-full ${
                                                        m.type === 'event' ? 'bg-sky-400' : (m.type === 'note' ? 'bg-emerald-400' : 'bg-amber-400')
                                                    }"></span>
                                                `).join('')}
                                            </div>
                                        </button>
                                    `;
                                }).join('')}
                            </div>
                        </div>

                        <div class="space-y-2">
                            <div class="flex items-center justify-between px-1">
                                <span class="text-xs font-bold text-slate-900">📅 ${selectedNice} (${dayEntries.length} scheduled)</span>
                                <button type="button" onclick="FutureLogModule.quickAddOnCalendarDate('${selectedISO}')"
                                    class="px-3 py-1 rounded-full liquid-pill text-[11px] font-bold text-sky-700">
                                    + Add on ${selectedNice}
                                </button>
                            </div>
                            ${dayEntries.length
                                ? dayEntries.map(entry => this.renderEntryRow(entry)).join('')
                                : `
                                    <div class="liquid-panel rounded-2xl p-5 text-center space-y-1.5">
                                        <p class="text-xs font-semibold text-slate-700">Clear schedule on ${selectedNice}</p>
                                        <p class="text-[11px] text-slate-500">Tap <strong>+ Add on ${selectedNice}</strong> above to slot an entry onto this date.</p>
                                    </div>
                                `}
                        </div>
                    </div>
                `;
            },

            render() {
                const targetApp = typeof app !== 'undefined' ? app : window.app;
                try {
                    const raw = localStorage.getItem('bujo_studio_v4_state');
                    const st = raw ? JSON.parse(raw) : null;
                    if (st && Array.isArray(st.futureLogs) && targetApp?.state) {
                        const memTs = Number(targetApp.state.updatedAt || 0);
                        const diskTs = Number(st.updatedAt || 0);
                        if (diskTs > memTs || !Array.isArray(targetApp.state.futureLogs)) {
                            targetApp.state.futureLogs = st.futureLogs;
                            if (Array.isArray(st.futureLog)) targetApp.state.futureLog = st.futureLog;
                            targetApp.state.updatedAt = diskTs;
                        }
                    }
                } catch {}

                const entries = (targetApp?.state?.futureLogs) || [];
                const grouped = [[], [], [], []];
                entries.forEach(entry => {
                    const idx = this.getHorizonIndexForEntry(entry);
                    grouped[idx].push(entry);
                });

                grouped.forEach(list => {
                    list.sort((a, b) => (a.date || '9999-12-31').localeCompare(b.date || '9999-12-31'));
                });

                const safeSlide = Math.max(0, Math.min(this.ui.activeSlide, this.HORIZONS.length - 1));
                this.ui.activeSlide = safeSlide;
                const draftYearly = this.ui.draftYearly;

                setTimeout(() => app.bindHorizontalCarousel('future', this.HORIZONS.length, 'activeFutureCardIndex'), 0);

                return `
                    <div class="max-w-4xl mx-auto space-y-3.5">
                        <!-- 1. FUTURE LOG HEADER CARD WITH COLLAPSIBLE "+ NEW ENTRY" FORM -->
                        <section class="liquid-glass rounded-3xl p-4 sm:p-6 space-y-4">
                            <div class="flex flex-wrap items-center justify-between gap-2.5">
                                <div class="flex items-center gap-2.5">
                                    <div style="--orb-glow: rgba(59, 130, 246, 0.34); background: linear-gradient(155deg, rgba(255,255,255,0.94) 0%, rgba(191,219,254,0.72) 100%);"
                                        class="round-glass-orb w-10 h-10 flex items-center justify-center">
                                        <svg class="orb-icon-glyph w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24">
                                            <rect x="3.5" y="5" width="17" height="15.5" rx="3"/>
                                            <path stroke-linecap="round" d="M8 3v4M16 3v4M3.5 9.5h17"/>
                                        </svg>
                                    </div>
                                    <div>
                                        <h1 class="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900">Future Log &amp; Someday</h1>
                                        <p class="text-xs text-slate-600">Dated items auto-surface on that day in your Daily Log &amp; Timeline</p>
                                    </div>
                                </div>

                                <div class="flex items-center gap-1.5">
                                    <button type="button" onclick="FutureLogModule.toggleAddForm()"
                                        class="px-3.5 py-1.5 rounded-full liquid-accent text-white text-xs font-semibold">
                                        + New Entry
                                    </button>
                                    <button type="button" onclick="app.openGoogleSyncModal()"
                                        class="px-3 py-1.5 rounded-full liquid-pill text-xs font-semibold text-emerald-700">
                                        📅 Calendar Sync
                                    </button>
                                </div>
                            </div>

                            <!-- Collapsible Inline Add New Entry Box -->
                            <form id="new-entry-form" onsubmit="FutureLogModule.handleAddEntry(event)"
                                class="${this.ui.addFormOpen ? '' : 'hidden'} liquid-panel rounded-2xl p-3.5 space-y-2.5">
                                <div class="flex items-center justify-between px-1">
                                    <span class="text-[10px] font-bold uppercase tracking-wider text-slate-600">New Future Entry</span>
                                    <button type="button" onclick="FutureLogModule.toggleAddForm()" aria-label="Close New Entry Form"
                                        class="w-6 h-6 rounded-full liquid-pill flex items-center justify-center">
                                        <svg class="orb-icon-glyph w-3 h-3" fill="none" stroke="currentColor" stroke-width="2.6" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" d="M6 18L18 6M6 6l12 12"/>
                                        </svg>
                                    </button>
                                </div>

                                <div class="grid grid-cols-3 gap-1.5">
                                    ${[
                                        { id: 'task', label: '• Task' },
                                        { id: 'event', label: 'o Event' },
                                        { id: 'note', label: '– Note' }
                                    ].map(t => `
                                        <button type="button" onclick="FutureLogModule.setDraftType('${t.id}')"
                                            class="py-1.5 rounded-full text-xs font-bold transition ${
                                                this.ui.draftType === t.id
                                                    ? 'bg-slate-900 text-white shadow-2xs'
                                                    : 'bg-white/75 text-slate-800 hover:bg-white'
                                            }">
                                            ${t.label}
                                        </button>
                                    `).join('')}
                                </div>

                                <input id="fl-capture-text" type="text" required
                                    placeholder="Add future appointment, renewal, trip, or someday idea..."
                                    class="w-full px-3.5 py-2.5 text-xs sm:text-sm liquid-input rounded-2xl font-medium">

                                <div class="flex flex-wrap items-center justify-between gap-2">
                                    <div class="flex flex-wrap items-center gap-1.5 text-xs flex-1">
                                        <label class="flex items-center gap-1 bg-white/85 px-2.5 py-1.5 rounded-xl border border-white">
                                            <span class="text-slate-500">📅</span>
                                            <input id="fl-capture-date" type="date"
                                                class="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none">
                                        </label>
                                        <label class="flex items-center gap-1 bg-white/85 px-2.5 py-1.5 rounded-xl border border-white">
                                            <span class="text-slate-500">⏰</span>
                                            <input id="fl-capture-time" type="time"
                                                class="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none">
                                        </label>
                                        <select id="fl-capture-horizon" onchange="FutureLogModule.ui.draftHorizon=this.value"
                                            class="px-2.5 py-1.5 rounded-xl liquid-input text-xs font-semibold text-slate-800">
                                            <option value="auto" ${this.ui.draftHorizon === 'auto' ? 'selected' : ''}>🧭 Auto-Route</option>
                                            <option value="upcoming" ${this.ui.draftHorizon === 'upcoming' ? 'selected' : ''}>🗓️ Upcoming</option>
                                            <option value="quarter" ${this.ui.draftHorizon === 'quarter' ? 'selected' : ''}>🔭 Next Month</option>
                                            <option value="later" ${this.ui.draftHorizon === 'later' ? 'selected' : ''}>🌄 Later This Year</option>
                                            <option value="someday" ${this.ui.draftHorizon === 'someday' ? 'selected' : ''}>✨ Someday</option>
                                        </select>
                                        <button type="button" onclick="FutureLogModule.toggleDraftYearly()"
                                            class="px-3 py-1.5 rounded-full text-xs font-bold transition ${
                                                draftYearly ? 'bg-indigo-600 text-white shadow-xs' : 'liquid-pill text-slate-700'
                                            }">
                                            ↻ Yearly
                                        </button>
                                    </div>

                                    <button type="submit"
                                        class="px-4 py-2 rounded-full liquid-accent text-white text-xs font-bold shrink-0 ml-auto">
                                        + Add Entry
                                    </button>
                                </div>
                            </form>
                        </section>

                        <!-- 2. STANDALONE FLOATING LIQUID GLASS HORIZON PILLS (ADAPTIVE MOBILE FLEX ROW) -->
                        <nav aria-label="Future Log Horizons" class="w-full flex items-center justify-center gap-1.5 sm:gap-2.5 px-0.5">
                            ${this.HORIZONS.map((h, idx) => {
                                const count = grouped[idx].length;
                                const active = idx === safeSlide;
                                return `
                                    <button type="button" onclick="FutureLogModule.selectSlide(${idx})"
                                        aria-pressed="${active}"
                                        class="flex-1 min-w-0 max-w-[140px] py-2 px-2 sm:px-3.5 rounded-full inline-flex items-center justify-center gap-1 sm:gap-1.5 text-center transition-all focus:outline-none ${
                                            active
                                                ? 'bg-slate-900 text-white shadow-md scale-[1.02] border border-slate-800'
                                                : 'liquid-pill text-slate-900'
                                        }">
                                        <span class="text-[11px] sm:text-xs font-bold tracking-tight leading-none truncate">
                                            ${h.shortLabel}
                                        </span>
                                        <span class="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none shrink-0 ${
                                            active ? 'bg-white/20 text-white' : 'bg-white/85 text-slate-800'
                                        }">${count}</span>
                                    </button>
                                `;
                            }).join('')}
                        </nav>

                        <!-- 3. SWIPEABLE 4-SLIDE HORIZON DECK CAROUSEL -->
                        <div id="carousel-viewport-future" class="today-deck-viewport rounded-3xl">
                            <div id="carousel-track-future"
                                style="transform: translate3d(-${safeSlide * 100}%, 0, 0); transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);"
                                class="today-deck-track">
                                ${this.HORIZONS.map((h, idx) => {
                                    const items = grouped[idx];
                                    const isUpcoming = h.id === 'upcoming';
                                    const calMode = isUpcoming && this.ui.upcomingViewMode === 'calendar';
                                    return `
                                        <div class="today-deck-slide">
                                            <section class="liquid-glass rounded-3xl p-4 sm:p-6 space-y-3.5">
                                                <div class="flex flex-wrap items-center justify-between gap-2">
                                                    <div class="min-w-0">
                                                        <h2 class="text-base sm:text-lg font-extrabold text-slate-900">${h.icon} ${h.title}</h2>
                                                        <p class="text-xs text-slate-600">Tap bullet orb to change signifier • Tap row to expand</p>
                                                    </div>
                                                    <div class="flex items-center gap-1.5 shrink-0">
                                                        ${isUpcoming ? `
                                                            <div class="inline-flex rounded-full bg-white/75 p-0.5 border border-white text-[11px] font-bold">
                                                                <button type="button" onclick="FutureLogModule.setUpcomingViewMode('list')"
                                                                    class="px-2.5 py-1 rounded-full transition ${!calMode ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-700 hover:text-slate-900'}">
                                                                    ☰ List
                                                                </button>
                                                                <button type="button" onclick="FutureLogModule.setUpcomingViewMode('calendar')"
                                                                    class="px-2.5 py-1 rounded-full transition ${calMode ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-700 hover:text-slate-900'}">
                                                                    📅 Calendar
                                                                </button>
                                                            </div>
                                                        ` : ''}
                                                        <span class="px-2.5 py-1 rounded-full bg-white/80 text-slate-800 text-xs font-bold border border-white">
                                                            ${items.length}
                                                        </span>
                                                    </div>
                                                </div>

                                                ${calMode
                                                    ? this.renderUpcomingCalendarGrid(items)
                                                    : `
                                                        <div class="space-y-2">
                                                            ${items.length
                                                                ? items.map(entry => this.renderEntryRow(entry)).join('')
                                                                : `
                                                                    <div class="liquid-panel rounded-2xl p-8 text-center space-y-1.5">
                                                                        <div class="text-2xl">${h.icon}</div>
                                                                        <p class="text-xs font-bold text-slate-800">Nothing scheduled in ${h.label}</p>
                                                                        <p class="text-[11px] text-slate-500">Tap <strong>+ New Entry</strong> above to populate this horizon.</p>
                                                                    </div>
                                                                `}
                                                        </div>
                                                    `}
                                            </section>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        </div>

                        <p class="text-center text-[11px] text-slate-500">
                            Swipe left or right to switch between Upcoming, Next Month, Later This Year &amp; Someday
                        </p>
                    </div>
                `;
            }
        };

        window.addEventListener('bujo:film-scheduled', (e) => {
            const targetApp = typeof app !== 'undefined' ? app : window.app;
            if (!targetApp || !targetApp.state) return;

            try {
                const raw = localStorage.getItem('bujo_studio_v4_state');
                const st = raw ? JSON.parse(raw) : null;
                if (!st || !Array.isArray(st.futureLogs)) return;

                targetApp.state.futureLogs = st.futureLogs;
                if (Array.isArray(st.futureLog)) {
                    targetApp.state.futureLog = st.futureLog;
                }
                if (st.updatedAt) {
                    targetApp.state.updatedAt = st.updatedAt;
                }

                const detail = e && e.detail;
                if (detail && typeof FutureLogModule.getHorizonIndexForEntry === 'function') {
                    const entry = targetApp.state.futureLogs.find(
                        x => x && (String(x.id) === String(detail.entryId) || String(x.filmId) === String(detail.filmId))
                    );
                    if (entry) {
                        FutureLogModule.ui.activeSlide = FutureLogModule.getHorizonIndexForEntry(entry);
                        FutureLogModule.ui.expandedId = entry.id;
                        if (FutureLogModule.ui.activeSlide === 0 && entry.date) {
                            FutureLogModule.ui.selectedCalendarDate = entry.date;
                        }
                    }
                }

                if (targetApp.state.currentView === 'future' && typeof targetApp.render === 'function') {
                    targetApp.render();
                }
            } catch (err) {
                console.error('[FutureLog sync failed]', err);
            }
        });

### `js/boot.js`
```javascript
const app = {
    STORAGE_KEY: 'bujo_studio_v4_state',
    state: null,
    activeDockPopup: null,
    DOCK_CATALOG: {
        daily: { id: 'daily', label: 'Today' },
        focus: { id: 'focus', label: 'Focus Tunnel' },
        capture: { id: 'capture', label: 'New Entry' },
        projects: { id: 'projects', label: 'Projects' },
        voice: { id: 'voice', label: 'Gemini Voice' }
    },
    getTodayISO() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    },
    escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
    },
    init() {
        this.loadState?.();
        this.applyAppearancePreferences?.();
        this.bindGlobalShortcuts?.();
        this.render?.();
    }
};
