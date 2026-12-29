--- a/menu-mockup.js
+++ b/menu-mockup.js
@@ -64,6 +64,17 @@
         diActiveToolSheet: '',      // '' | 'settings'
         diSettingsOpenGroup: '',    // 'appearance' | 'preferences' | 'api' | 'sync' | 'backup'
         diSurface: 'glass',
         diTheme: 'auto',
-        diThemePreset: localStorage.getItem('bujo_theme_preset_v1') || 'alabaster',
+        diBentoActive: { index: null, focus: null },
+        diAdjustOpenDir: null, // null | -1 | 1
+        diTakeover: {
+            open: false,
+            closing: false,
+            theme: 'violet',
+            originRect: null,
+            orbGlideTimer: null,
+            closeTimer: null,
+        },
+        diThemePreset: (() => {
+            const raw = localStorage.getItem('bujo_theme_preset_v1') || 'aurora';
+            return ['aurora', 'dotgrid', 'topo', 'dusk'].includes(raw) ? raw : 'aurora';
+        })(),
         diCaptureMode: 'rapid',
         diRapidType: 'task',
         diDraft: '',
@@ -264,7 +275,7 @@
             const legacyTrigger = document.getElementById('menu-mockup-trigger');
             if (legacyTrigger) legacyTrigger.remove();
 
-            document.documentElement.dataset.themePreset = this.diThemePreset || 'alabaster';
+            document.documentElement.dataset.themePreset = this.diThemePreset || 'aurora';
 
             const initialAlpha = typeof this.state?.menuOpacity === 'number'
                 ? this.state.menuOpacity
@@ -395,12 +406,12 @@
         },
 
- setDiThemePreset(preset) {
-    const valid = ['alabaster', 'sky-frost', 'sand-linen', 'sage', 'high-contrast', 'aurora'];
-    const next = valid.includes(preset) ? preset : 'alabaster';
-    this.diThemePreset = next;
-    document.documentElement.dataset.themePreset = next;
-    try { localStorage.setItem('bujo_theme_preset_v1', next); } catch {}
-    this.syncDynamicIsland(false);
-},
+        setDiThemePreset(preset) {
+            const valid = ['aurora', 'dotgrid', 'topo', 'dusk'];
+            const next = valid.includes(preset) ? preset : 'aurora';
+            this.diThemePreset = next;
+            document.documentElement.dataset.themePreset = next;
+            try { localStorage.setItem('bujo_theme_preset_v1', next); } catch {}
+            this.syncDynamicIsland(false);
+        },
+
+        getTimerStepsForTotal(totalSec) {
+            const mins = (Number(totalSec) || 0) / 60;
+            if (mins <= 10) return [1, 2, 3, 4];
+            if (mins <= 20) return [1, 2, 5, 10];
+            if (mins <= 45) return [2, 5, 10, 15];
+            return [5, 10, 15, 30];
+        },
+
+        toggleDiBentoCard(tabKey, pos) {
+            const cur = this.diBentoActive[tabKey] || null;
+            this.diBentoActive[tabKey] = cur === pos ? null : pos;
+            this.syncDynamicIsland(false);
+        },
+
+        toggleDiAdjustCard(dir) {
+            this.diAdjustOpenDir = this.diAdjustOpenDir === dir ? null : dir;
+            const reduceCard = document.getElementById('di-reduce-card');
+            const addCard = document.getElementById('di-add-card');
+            if (reduceCard) reduceCard.classList.toggle('is-open', this.diAdjustOpenDir === -1);
+            if (addCard) addCard.classList.toggle('is-open', this.diAdjustOpenDir === 1);
+        },
+
+        glideMenuOrb(direction) {
+            const island = document.getElementById('dynamic-island');
+            const fiveIcons = island?.querySelector('.island-five-icons');
+            const dockOrb = fiveIcons?.querySelector('[data-tab="index"]');
+            const dynOrb = document.getElementById('di-dyn-menu-orb');
+            if (!island || !dockOrb || !dynOrb) return;
+
+            clearTimeout(this.diTakeover.orbGlideTimer);
+            let floating = document.getElementById('di-floating-orb');
+            if (!floating) {
+                floating = document.createElement('button');
+                floating.id = 'di-floating-orb';
+                floating.type = 'button';
+                floating.className = 'menu-orb floating-menu-orb';
+                floating.setAttribute('aria-label', 'Return to menu');
+                floating.innerHTML = ICONS.menu;
+                floating.onclick = () => this.hideTakeoverToMenu();
+                document.body.appendChild(floating);
+            }
+
+            const dockRect = dockOrb.getBoundingClientRect();
+            const dynRect = dynOrb.getBoundingClientRect();
+            const fromRect = direction === 'to-left' ? dockRect : dynRect;
+            const toRect = direction === 'to-left' ? dynRect : dockRect;
+
+            dockOrb.classList.add('is-hidden-for-glide');
+            dynOrb.classList.add('is-hidden-for-glide');
+
+            floating.style.transition = 'none';
+            floating.style.transform = `translate3d(${fromRect.left}px, ${fromRect.top}px, 0)`;
+            floating.classList.add('is-active');
+
+            requestAnimationFrame(() => requestAnimationFrame(() => {
+                floating.style.transition = 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)';
+                floating.style.transform = `translate3d(${toRect.left}px, ${toRect.top}px, 0)`;
+            }));
+
+            this.diTakeover.orbGlideTimer = setTimeout(() => {
+                floating.classList.remove('is-active');
+                if (direction === 'to-left') dynOrb.classList.remove('is-hidden-for-glide');
+                else dockOrb.classList.remove('is-hidden-for-glide');
+            }, 540);
+        },
+
+        launchTakeoverTimer(secs, title, { isRoutine = false, theme = 'violet', originEl = null } = {}) {
+            const island = document.getElementById('dynamic-island');
+            if (originEl && island) {
+                const iRect = island.getBoundingClientRect();
+                const oRect = originEl.getBoundingClientRect();
+                const ox = Math.max(0, Math.min(100, ((oRect.left + oRect.width / 2 - iRect.left) / Math.max(1, iRect.width)) * 100));
+                const oy = Math.max(0, Math.min(100, ((oRect.top + oRect.height / 2 - iRect.top) / Math.max(1, iRect.height)) * 100));
+                this.diTakeover.originRect = { ox, oy };
+            }
+            this.diTakeover.theme = theme;
+            this.diTakeover.open = true;
+            this.diTakeover.closing = false;
+            this.diAdjustOpenDir = null;
+            this.startDiTimer(secs, title, isRoutine, { deferCard: false, fromMorph: false });
+            requestAnimationFrame(() => requestAnimationFrame(() => {
+                document.getElementById('di-sheet-takeover')?.classList.add('is-open');
+                this.glideMenuOrb('to-left');
+            }));
+        },
+
+        hideTakeoverToMenu() {
+            this.diTakeover.open = false;
+            this.diOverlayMode = 'menu';
+            this.menuMockupOpen = true;
+            document.getElementById('di-sheet-takeover')?.classList.remove('is-open');
+            this.glideMenuOrb('to-center');
+            this.syncDynamicIsland(false);
+        },
+
+        applyTakeoverDelta(deltaSec) {
+            if (!this.diTimer.active) return;
+            this.diTimer.sec = Math.max(0, this.diTimer.sec + deltaSec);
+            this.diTimer.total = Math.max(this.diTimer.sec, Math.max(60, this.diTimer.total + deltaSec));
+            this.diTimer.done = this.diTimer.sec === 0;
+            this.runDiTimerLoop();
+            this.updateDiTimerDom();
+            this.renderAdjustStepButtons();
+        },
+
+        renderAdjustStepButtons() {
+            const mins = this.getTimerStepsForTotal(this.diTimer.total);
+            const rEl = document.getElementById('di-reduce-steps');
+            const aEl = document.getElementById('di-add-steps');
+            if (rEl) rEl.innerHTML = mins.map((m) => `<button type="button" class="di-step-btn" onclick="event.stopPropagation(); app.applyTakeoverDelta(${-m * 60})">&minus;${m}m</button>`).join('');
+            if (aEl) aEl.innerHTML = mins.map((m) => `<button type="button" class="di-step-btn" onclick="event.stopPropagation(); app.applyTakeoverDelta(${m * 60})">+${m}m</button>`).join('');
+        },
 
         startDiTimer(secs, title, isRoutine = false, { deferCard = false, fromMorph = false } = {}) {
             clearInterval(this.diTimer.handle);
@@ -540,12 +651,22 @@
             const t = this.diTimer;
             const formatted = fmtMMSS(t.sec);
 
             const cardEl = document.getElementById('di-card-countdown');
             const pillEl = document.getElementById('di-live-countdown');
+            const ringDigits = document.getElementById('di-ring-digits');
+            const dynDigits = document.getElementById('di-dyn-digits');
+            const ringState = document.getElementById('di-ring-state');
+            const dynLiquid = document.getElementById('di-dynamic-liquid');
+            const takeover = document.getElementById('di-sheet-takeover');
             if (cardEl) cardEl.textContent = formatted;
             if (pillEl) pillEl.textContent = formatted;
+            if (ringDigits) ringDigits.textContent = formatted;
+            if (dynDigits) dynDigits.textContent = formatted;
 
+            const ratio = Math.max(0, Math.min(1, t.sec / Math.max(1, t.total)));
+            if (ringState) {
+                const endLabel = new Date(Date.now() + t.sec * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
+                ringState.textContent = t.done ? 'Complete' : (t.paused ? 'Paused' : `Ends ${endLabel}`);
+            }
+            if (dynLiquid) dynLiquid.style.transform = `scaleX(${ratio.toFixed(4)})`;
+            if (takeover) takeover.classList.toggle('is-running', !t.paused && !t.done && t.active);
+
             const ring = document.getElementById('di-card-ring') || document.getElementById('di-ring-fill');
             if (ring) {
-                const r = 64;
+                const r = ring.id === 'di-ring-fill' ? 89 : 64;
                 const c = 2 * Math.PI * r;
-                const offset = c * (1 - Math.max(0, Math.min(1, t.sec / Math.max(1, t.total))));
+                const offset = c * (1 - ratio);
                 ring.setAttribute('stroke-dashoffset', offset.toFixed(1));
             }
 
@@ -587,6 +708,8 @@
         stopDiTimer() {
             this.clearDiMorph();
             clearInterval(this.diTimer.handle);
+            this.diTakeover.open = false;
+            this.diAdjustOpenDir = null;
             this.diTimer.active = false;
             this.diTimer.done = false;
             this.diTimer.paused = false;
@@ -718,22 +841,85 @@
                 const todayLabel = new Date().toLocaleDateString('en-GB', {
                     weekday: 'long',
                     day: 'numeric',
                     month: 'short',
                 });
 
-                const dailyFooter = dailyItem
-                    ? `
-                        <div class="di-index-footer border-t border-white/20 pt-1.5 mt-1 shrink-0">
-                            ${rowHtml(
-                                pickSpreadIcon(dailyItem),
-                                dailyItem.label,
-                                typeof dailyItem.getBadge === 'function' ? dailyItem.getBadge(this) : '',
-                                dailyItem.id === this.state?.currentView,
-                                `app.dismissDiOverlay(); app.setView?.('${dailyItem.id}');`
-                            )}
-                        </div>
-                    `
-                    : '';
-
-                return `
-                    <div class="di-index-layout">
-                        <div class="px-1 pb-2 shrink-0">
-                            <span class="block text-[10px] font-bold uppercase tracking-widest opacity-60">BuJo Studio</span>
-                            <span class="block text-sm font-extrabold">Index &amp; Spreads</span>
-                            <span class="block text-[11px] font-medium opacity-70 mt-0.5">${escapeText(todayLabel)}</span>
-                        </div>
-                        <div class="di-index-scroll no-scrollbar space-y-1.5">
-                            ${sections || '<p class="text-xs opacity-70 px-1">No spreads registered.</p>'}
-                        </div>
-                        ${dailyFooter}
-                    </div>
-                `;
+                const activePos = this.diBentoActive.index;
+                const coreItems = scrollableList.filter((x) => x.group === 'Core Planning');
+                const habitItems = scrollableList.filter((x) => x.group === 'Reflection & Habits');
+                const mediaItems = scrollableList.filter((x) => x.group === 'Media & Collections');
+                const renderSubRows = (items) => (items.length ? items : list.slice(0, 3)).slice(0, 3).map((item) => `
+                    <button type="button" class="di-bento-subrow" onclick="event.stopPropagation(); app.dismissDiOverlay(); app.setView?.('${item.id}');">
+                        <span class="truncate">${escapeText(item.label)}</span>
+                        <span class="di-bento-subbadge">${escapeText(typeof item.getBadge === 'function' ? item.getBadge(this) : '')}</span>
+                    </button>
+                `).join('');
+
+                return `
+                    <div class="di-bento-sheet">
+                        <div class="px-1 shrink-0">
+                            <span class="block text-[10px] font-bold uppercase tracking-widest opacity-60">BuJo Studio</span>
+                            <span class="block text-sm font-extrabold">Index &amp; Spreads</span>
+                            <span class="block text-[11px] font-medium opacity-70">${escapeText(todayLabel)}</span>
+                        </div>
+                        <div class="di-bento-grid" ${activePos ? `data-active="${activePos}"` : ''}>
+                            <div class="di-bento-card ${activePos === 'tl' ? 'is-expanded' : ''}" data-theme="amber" onclick="app.dismissDiOverlay(); app.setView?.('${dailyItem?.id || 'daily'}');">
+                                <div class="di-bento-main">
+                                    <div class="di-bento-top"><span class="di-bento-icon">${ICONS.daily}</span><span class="di-bento-pill">Today</span></div>
+                                    <div><h2 class="di-bento-title di-bento-full">Daily Log</h2><h2 class="di-bento-title di-bento-short">Daily</h2><p class="di-bento-sub">Direct journal</p></div>
+                                </div>
+                            </div>
+                            <div class="di-bento-card ${activePos === 'tr' ? 'is-expanded' : ''}" data-theme="violet" onclick="app.toggleDiBentoCard('index','tr')">
+                                <div class="di-bento-main">
+                                    <div class="di-bento-top"><span class="di-bento-icon">${ICONS.projects}</span><span class="di-bento-pill">${coreItems.length || 3}</span></div>
+                                    <div><h2 class="di-bento-title di-bento-full">Core Planning</h2><h2 class="di-bento-title di-bento-short">Core</h2><p class="di-bento-sub">Inbox &amp; projects</p></div>
+                                </div>
+                                <div class="di-bento-drawer"><div class="di-bento-drawer-head"><span class="di-bento-drawer-title">Core</span><button type="button" class="di-bento-close" onclick="event.stopPropagation(); app.toggleDiBentoCard('index','tr')">&times;</button></div><div class="di-bento-sublist">${renderSubRows(coreItems)}</div></div>
+                            </div>
+                            <div class="di-bento-card ${activePos === 'bl' ? 'is-expanded' : ''}" data-theme="mint" onclick="app.toggleDiBentoCard('index','bl')">
+                                <div class="di-bento-main">
+                                    <div class="di-bento-top"><span class="di-bento-icon">${ICONS.habits}</span><span class="di-bento-pill">${habitItems.length || 3}</span></div>
+                                    <div><h2 class="di-bento-title di-bento-full">Reflection</h2><h2 class="di-bento-title di-bento-short">Habits</h2><p class="di-bento-sub">Habits &amp; mood</p></div>
+                                </div>
+                                <div class="di-bento-drawer"><div class="di-bento-drawer-head"><span class="di-bento-drawer-title">Habits</span><button type="button" class="di-bento-close" onclick="event.stopPropagation(); app.toggleDiBentoCard('index','bl')">&times;</button></div><div class="di-bento-sublist">${renderSubRows(habitItems)}</div></div>
+                            </div>
+                            <div class="di-bento-card ${activePos === 'br' ? 'is-expanded' : ''}" data-theme="sky" onclick="app.toggleDiBentoCard('index','br')">
+                                <div class="di-bento-main">
+                                    <div class="di-bento-top"><span class="di-bento-icon">${ICONS.films}</span><span class="di-bento-pill">${mediaItems.length || 3}</span></div>
+                                    <div><h2 class="di-bento-title di-bento-full">Media</h2><h2 class="di-bento-title di-bento-short">Media</h2><p class="di-bento-sub">Films &amp; lists</p></div>
+                                </div>
+                                <div class="di-bento-drawer"><div class="di-bento-drawer-head"><span class="di-bento-drawer-title">Media</span><button type="button" class="di-bento-close" onclick="event.stopPropagation(); app.toggleDiBentoCard('index','br')">&times;</button></div><div class="di-bento-sublist">${renderSubRows(mediaItems)}</div></div>
+                            </div>
+                        </div>
+                    </div>
+                `;
             }
 
             if (tab === 'focus') {
+                const pos = this.diBentoActive.focus;
                 return `
-                    <div class="space-y-1.5">
-                        <div class="px-1 text-sm font-extrabold mb-1">Focus Tunnel &amp; Stacks</div>
-                        ${rowHtml(ICONS.timer, '10m Quick Start', '10m', false, "app.startDiTimer(600, 'Quick Start Sprint', false)")}
-                        ${rowHtml(ICONS.timer, '25m Deep Focus', '25m', true, "app.startDiTimer(1500, 'Deep Focus Sprint', false)")}
-                        ${rowHtml(ICONS.timer, '45m Flow Block', '45m', false, "app.startDiTimer(2700, 'Deep Flow Block', false)")}
-                        ${rowHtml(ICONS.sun, 'Morning Launch Stack', '9m', false, "app.startDiTimer(540, 'Morning Launch Stack', true)")}
+                    <div class="di-bento-sheet">
+                        <div class="px-1 shrink-0"><span class="block text-[10px] font-bold uppercase tracking-widest opacity-60">BuJo Studio</span><span class="block text-sm font-extrabold">Focus Tunnel</span></div>
+                        <div class="di-bento-grid" ${pos ? `data-active="${pos}"` : ''}>
+                            <div class="di-bento-card ${pos === 'tl' ? 'is-expanded' : ''}" data-theme="amber" onclick="app.launchTakeoverTimer(540, 'Morning Launch', { isRoutine: true, theme: 'amber', originEl: this })">
+                                <div class="di-bento-main"><div class="di-bento-top"><span class="di-bento-icon">${ICONS.sun}</span><span class="di-bento-pill">9m</span></div><div><h2 class="di-bento-title di-bento-full">Morning Launch</h2><h2 class="di-bento-title di-bento-short">Morning</h2><p class="di-bento-sub">Routine stack</p></div></div>
+                            </div>
+                            <div class="di-bento-card ${pos === 'tr' ? 'is-expanded' : ''}" data-theme="violet" onclick="app.toggleDiBentoCard('focus','tr')">
+                                <div class="di-bento-main"><div class="di-bento-top"><span class="di-bento-icon">${ICONS.timer}</span><span class="di-bento-pill">3</span></div><div><h2 class="di-bento-title di-bento-full">Quick Sprints</h2><h2 class="di-bento-title di-bento-short">Sprints</h2><p class="di-bento-sub">10, 25, 45m</p></div></div>
+                                <div class="di-bento-drawer"><div class="di-bento-drawer-head"><span class="di-bento-drawer-title">Sprints</span><button type="button" class="di-bento-close" onclick="event.stopPropagation(); app.toggleDiBentoCard('focus','tr')">&times;</button></div><div class="di-bento-sublist"><button type="button" class="di-bento-subrow" onclick="event.stopPropagation(); app.launchTakeoverTimer(600,'Starter Sprint',{theme:'violet',originEl:this})">Starter <span class="di-bento-subbadge">10m</span></button><button type="button" class="di-bento-subrow" onclick="event.stopPropagation(); app.launchTakeoverTimer(1500,'Pomodoro',{theme:'violet',originEl:this})">Pomodoro <span class="di-bento-subbadge">25m</span></button><button type="button" class="di-bento-subrow" onclick="event.stopPropagation(); app.launchTakeoverTimer(2700,'Flow Block',{theme:'violet',originEl:this})">Flow <span class="di-bento-subbadge">45m</span></button></div></div>
+                            </div>
+                            <div class="di-bento-card ${pos === 'bl' ? 'is-expanded' : ''}" data-theme="mint" onclick="app.toggleDiBentoCard('focus','bl')">
+                                <div class="di-bento-main"><div class="di-bento-top"><span class="di-bento-icon">${ICONS.focus}</span><span class="di-bento-pill">2</span></div><div><h2 class="di-bento-title di-bento-full">Deep Work</h2><h2 class="di-bento-title di-bento-short">Deep</h2><p class="di-bento-sub">60 &amp; 90m</p></div></div>
+                                <div class="di-bento-drawer"><div class="di-bento-drawer-head"><span class="di-bento-drawer-title">Deep Work</span><button type="button" class="di-bento-close" onclick="event.stopPropagation(); app.toggleDiBentoCard('focus','bl')">&times;</button></div><div class="di-bento-sublist"><button type="button" class="di-bento-subrow" onclick="event.stopPropagation(); app.launchTakeoverTimer(3600,'Power Hour',{theme:'mint',originEl:this})">Power Hour <span class="di-bento-subbadge">60m</span></button><button type="button" class="di-bento-subrow" onclick="event.stopPropagation(); app.launchTakeoverTimer(5400,'Ultradian',{theme:'mint',originEl:this})">Ultradian <span class="di-bento-subbadge">90m</span></button></div></div>
+                            </div>
+                            <div class="di-bento-card ${pos === 'br' ? 'is-expanded' : ''}" data-theme="sky" onclick="app.toggleDiBentoCard('focus','br')">
+                                <div class="di-bento-main"><div class="di-bento-top"><span class="di-bento-icon">${ICONS.moon}</span><span class="di-bento-pill">2</span></div><div><h2 class="di-bento-title di-bento-full">Wind Down</h2><h2 class="di-bento-title di-bento-short">Evening</h2><p class="di-bento-sub">15 &amp; 30m</p></div></div>
+                                <div class="di-bento-drawer"><div class="di-bento-drawer-head"><span class="di-bento-drawer-title">Wind Down</span><button type="button" class="di-bento-close" onclick="event.stopPropagation(); app.toggleDiBentoCard('focus','br')">&times;</button></div><div class="di-bento-sublist"><button type="button" class="di-bento-subrow" onclick="event.stopPropagation(); app.launchTakeoverTimer(900,'Quick Reset',{theme:'sky',originEl:this})">Reset <span class="di-bento-subbadge">15m</span></button><button type="button" class="di-bento-subrow" onclick="event.stopPropagation(); app.launchTakeoverTimer(1800,'Screen-Off',{theme:'sky',originEl:this})">Prep <span class="di-bento-subbadge">30m</span></button></div></div>
+                            </div>
+                        </div>
                     </div>
                 `;
             }
@@ -845,15 +1029,12 @@
                                     <div class="pt-1">
                                         <span class="block text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1.5">Theme Preset</span>
-<div class="grid grid-cols-3 gap-1.5">
+<div class="grid grid-cols-2 gap-1.5">
     ${[
-        { id: 'alabaster', label: 'Alabaster', dot: '#E11D48' },
-        { id: 'sky-frost', label: 'Sky Frost', dot: '#0284C7' },
-        { id: 'sand-linen', label: 'Sand Linen', dot: '#D97706' },
-        { id: 'sage', label: 'Sage', dot: '#059669' },
-        { id: 'high-contrast', label: 'High Contrast', dot: '#09090B' },
-        { id: 'aurora', label: 'Aurora Drift', dot: '#6366F1' },
+        { id: 'aurora', label: 'Aurora', dot: '#6366F1' },
+        { id: 'dotgrid', label: 'Dot Grid', dot: '#0F172A' },
+        { id: 'topo', label: 'Topo', dot: '#059669' },
+        { id: 'dusk', label: 'Dusk', dot: '#F97316' },
     ].map((p) => {
         const active = (this.diThemePreset || 'alabaster') === p.id;
         return `
@@ -1125,7 +1306,66 @@
             const keepMorphClasses = this.diMorph?.active && mode === 'timer-card';
             const isBelowMorph = keepMorphClasses && this.diMorph.orientation === 'below';
 
+            const isTakeover = Boolean(this.diTimer.active && this.diTakeover.open && mode === 'timer-card');
             island.className = [
                 'dynamic-island',
                 chassis,
                 isContext ? 'mode-context-bar' : '',
+                isTakeover ? 'is-dynamic-takeover' : '',
                 isReopeningFromLive ? 'is-reopening-from-live' : '',
                 keepMorphClasses ? 'is-morph-entering' : '',
                 isBelowMorph ? 'is-morph-entering-below' : '',
                 glow,
                 'optical-glass-surface',
                 this.diSurface === 'frosted' ? 'surface-frosted' : '',
             ].filter(Boolean).join(' ');
             document.documentElement.style.setProperty('--island-accent', TAB_ACCENTS[this.diTab] || TAB_ACCENTS.index);
 
             this.applyMenuOpacityTokens(this.state?.menuOpacity ?? DEFAULT_MENU_OPACITY);
             this.applyDiFill();
 
+            let takeoverEl = document.getElementById('di-sheet-takeover');
+            if (!takeoverEl) {
+                takeoverEl = document.createElement('div');
+                takeoverEl.id = 'di-sheet-takeover';
+                takeoverEl.className = 'di-sheet-takeover';
+                island.appendChild(takeoverEl);
+            }
+            if (isTakeover) {
+                const t = this.diTimer;
+                const r = 89;
+                const c = 2 * Math.PI * r;
+                const ratio = Math.max(0, Math.min(1, t.sec / Math.max(1, t.total)));
+                const offset = c * (1 - ratio);
+                const themeMap = {
+                    amber:  { bg: 'linear-gradient(155deg, #fff5d6, #fde4a6)', chip: 'rgba(245,184,65,0.26)', accent: '#b45309' },
+                    violet: { bg: 'linear-gradient(155deg, #f3efff, #dcd0ff)', chip: 'rgba(139,92,246,0.20)', accent: '#6d28d9' },
+                    mint:   { bg: 'linear-gradient(155deg, #e7f9f0, #c8eedc)', chip: 'rgba(16,185,129,0.20)', accent: '#047857' },
+                    sky:    { bg: 'linear-gradient(155deg, #e6f2ff, #c9e2ff)', chip: 'rgba(59,130,246,0.20)', accent: '#1d4ed8' },
+                };
+                const th = themeMap[this.diTakeover.theme] || themeMap.violet;
+                takeoverEl.style.setProperty('--takeover-bg', th.bg);
+                takeoverEl.style.setProperty('--takeover-chip', th.chip);
+                takeoverEl.style.setProperty('--takeover-accent', th.accent);
+                takeoverEl.style.setProperty('--ox', `${this.diTakeover.originRect?.ox ?? 50}%`);
+                takeoverEl.style.setProperty('--oy', `${this.diTakeover.originRect?.oy ?? 85}%`);
+                if (!takeoverEl.dataset.built) {
+                    takeoverEl.dataset.built = '1';
+                    takeoverEl.innerHTML = `
+                        <div class="di-takeover-body">
+                            <div class="di-takeover-top"><div><div class="di-takeover-eyebrow">Focus Tunnel</div><div class="di-takeover-label" id="di-to-label"></div></div><span class="di-takeover-pill" id="di-to-pill"></span></div>
+                            <div class="di-ring-wrap">
+                                <div class="di-ring-glass"><div class="di-ring-shimmer"></div></div>
+                                <svg class="di-ring-svg" viewBox="0 0 204 204"><circle class="di-ring-track" cx="102" cy="102" r="${r}"/><circle id="di-ring-fill" class="di-ring-fill" cx="102" cy="102" r="${r}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"/></svg>
+                                <div class="di-ring-readout"><div id="di-ring-digits" class="di-ring-digits">${fmtMMSS(t.sec)}</div><div id="di-ring-state" class="di-ring-state">In flow</div></div>
+                            </div>
+                            <div class="di-adjust-grid">
+                                <div class="di-adjust-card ${this.diAdjustOpenDir === -1 ? 'is-open' : ''}" id="di-reduce-card" onclick="app.toggleDiAdjustCard(-1)"><div class="di-adjust-main"><span class="di-adjust-sign">&minus;</span><div><div class="di-adjust-title">Reduce Time</div><div class="di-adjust-sub">Trim session</div></div></div><div class="di-adjust-steps"><div class="di-steps-head"><span>Reduce</span><button type="button" class="di-steps-close" onclick="event.stopPropagation(); app.toggleDiAdjustCard(null)">&times;</button></div><div class="di-steps-grid" id="di-reduce-steps"></div></div></div>
+                                <div class="di-adjust-card ${this.diAdjustOpenDir === 1 ? 'is-open' : ''}" id="di-add-card" onclick="app.toggleDiAdjustCard(1)"><div class="di-adjust-main"><span class="di-adjust-sign">+</span><div><div class="di-adjust-title">Add Time</div><div class="di-adjust-sub">Extend session</div></div></div><div class="di-adjust-steps"><div class="di-steps-head"><span>Add</span><button type="button" class="di-steps-close" onclick="event.stopPropagation(); app.toggleDiAdjustCard(null)">&times;</button></div><div class="di-steps-grid" id="di-add-steps"></div></div></div>
+                            </div>
+                        </div>
+                        <div class="di-dynamic-dock">
+                            <div id="di-dynamic-liquid" class="di-dynamic-liquid" style="transform:scaleX(${ratio.toFixed(4)})"></div>
+                            <button type="button" id="di-dyn-menu-orb" class="menu-orb is-hidden-for-glide" aria-label="Return to menu" onclick="app.hideTakeoverToMenu()">${ICONS.menu}</button>
+                            <div class="di-dyn-meta"><div id="di-dyn-digits" class="di-dyn-digits">${fmtMMSS(t.sec)}</div><div id="di-dyn-sub" class="di-dyn-sub">${escapeText(t.title)}</div></div>
+                            <button type="button" class="di-dyn-action" onclick="app.toggleDiTimerPause()">${t.paused ? 'Resume' : 'Pause'}</button>
+                            <button type="button" class="di-dyn-action" onclick="app.stopDiTimer()">Stop</button>
+                        </div>
+                    `;
+                }
+                const lbl = document.getElementById('di-to-label');
+                const pill = document.getElementById('di-to-pill');
+                const sub = document.getElementById('di-dyn-sub');
+                if (lbl) lbl.textContent = t.title;
+                if (pill) pill.textContent = `${Math.max(1, Math.round(t.total / 60))}m`;
+                if (sub) sub.textContent = t.title;
+                this.renderAdjustStepButtons();
+                this.updateDiTimerDom();
+            } else {
+                takeoverEl.classList.remove('is-open', 'is-running');
+            }
+
             const leftBtn = island.querySelector('.island-left-menu-btn');
