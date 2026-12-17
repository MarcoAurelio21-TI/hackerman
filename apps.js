// ═══════════════════════════════════════════════════════════
//  HACKERMAN v10.2 — Módulo de Aplicações
// ═══════════════════════════════════════════════════════════

// ═══ ESTADO GLOBAL DRAG/RESIZE ═══
let _dragState = null;

document.addEventListener('mousemove', (e) => {
    if (!_dragState) return;
    if (_dragState.type === 'drag') {
        _dragState.win.style.left = (e.clientX - _dragState.offsetX) + 'px';
        _dragState.win.style.top  = Math.max(32, e.clientY - _dragState.offsetY) + 'px';

        // ── SNAP DETECTION ──
        const T = 20;
        let side = null;
        if (e.clientX < T) side = 'left';
        else if (e.clientX > window.innerWidth - T) side = 'right';
        else if (e.clientY < 60) side = 'max';
        if (side) Apps.showSnapPreview(side);
        else Apps.hideSnapPreview();
    } else if (_dragState.type === 'resize') {
        const newW = Math.max(280, _dragState.startW + e.clientX - _dragState.startX);
        const newH = Math.max(180, _dragState.startH + e.clientY - _dragState.startY);
        _dragState.win.style.width  = newW + 'px';
        _dragState.win.style.height = newH + 'px';
    }
});

document.addEventListener('mouseup', () => {
    if (_dragState && _dragState.type === 'drag' && Apps.snapPreview?.dataset?.side) {
        Apps.applySnap(_dragState.win, Apps.snapPreview.dataset.side);
        Apps.hideSnapPreview();
    }
    _dragState = null;
});

// ═══ MUSIC PLAYER ═══
const MusicPlayer = {
    playing: false,
    currentIndex: 0,
    timeoutId: null,
    progressInterval: null,
    startTime: 0,
    totalDuration: 0,
    progressEl: null,
    win: null,
    tracks: [
        { name: 'Mario',    notes: [[659,150],[659,150],[0,150],[659,150],[0,150],[523,150],[659,200],[784,400]] },
        { name: 'Star Wars',notes: [[392,300],[392,300],[392,300],[311,200],[466,200],[392,300],[311,200],[466,200],[392,600]] },
        { name: 'Happy',    notes: [[523,200],[523,200],[587,200],[659,400],[659,200],[659,200],[587,400]] },
        { name: 'Sad',      notes: [[440,400],[415,400],[392,400],[370,800]] },
        { name: 'Beethoven',notes: [[659,200],[659,200],[659,200],[523,200],[659,200],[784,400],[784,400]] },
    ],

    play(index = null) {
        if (index !== null) this.currentIndex = index;
        this.stop();
        this.playing = true;
        const track = this.tracks[this.currentIndex];
        this.totalDuration = track.notes.reduce((s, [, d]) => s + d, 0);
        this.startTime = Date.now();

        let t = 0;
        track.notes.forEach(([freq, dur]) => {
            if (freq > 0) setTimeout(() => { if (this.playing) window.playNote?.(freq, dur / 1000, 'sine'); }, t);
            t += dur;
        });

        this.timeoutId = setTimeout(() => this.next(), this.totalDuration + 200);
        this.startProgress();
    },

    stop() {
        this.playing = false;
        if (this.timeoutId) { clearTimeout(this.timeoutId); this.timeoutId = null; }
        this.stopProgress();
    },

    next() { this.currentIndex = (this.currentIndex + 1) % this.tracks.length; if (this.playing) this.play(); },
    prev() { this.currentIndex = (this.currentIndex - 1 + this.tracks.length) % this.tracks.length; if (this.playing) this.play(); },
    toggle() { if (this.playing) this.stop(); else this.play(); },

    startProgress() {
        this.stopProgress();
        this.progressInterval = setInterval(() => {
            if (!this.playing || !this.progressEl) return;
            const elapsed = Date.now() - this.startTime;
            const pct = Math.min(100, Math.round(elapsed / this.totalDuration * 100));
            const f = Math.round(pct / 5);
            const bar = '█'.repeat(f) + '░'.repeat(20 - f);
            this.progressEl.textContent = `♪ ${this.tracks[this.currentIndex].name}  [${bar}] ${pct}%`;
        }, 100);
    },

    stopProgress() {
        if (this.progressInterval) { clearInterval(this.progressInterval); this.progressInterval = null; }
    },

    render() {
        return `
            <div style="padding:16px;text-align:center">
                <div id="music-track" style="font-size:16px;color:var(--accent-color);margin-bottom:12px">♪ ${this.tracks[this.currentIndex].name}</div>
                <div id="music-progress" style="font-family:monospace;font-size:12px;color:var(--main-color);margin-bottom:16px;white-space:pre">♪ ${this.tracks[this.currentIndex].name}  [${'░'.repeat(20)}] 0%</div>
                <div style="display:flex;gap:8px;justify-content:center">
                    <button id="mp-prev" style="background:transparent;border:1px solid var(--dim-color);color:var(--main-color);padding:8px 14px;border-radius:4px;cursor:pointer;font-family:inherit">⏮</button>
                    <button id="mp-play" style="background:var(--main-color);color:var(--bg-color);border:none;padding:8px 20px;border-radius:4px;cursor:pointer;font-family:inherit;font-weight:bold">▶️ Play</button>
                    <button id="mp-next" style="background:transparent;border:1px solid var(--dim-color);color:var(--main-color);padding:8px 14px;border-radius:4px;cursor:pointer;font-family:inherit">⏭</button>
                </div>
                <div style="margin-top:16px;color:var(--dim-color);font-size:11px">
                    Playlist: ${this.tracks.map((t, i) => `<span style="cursor:pointer;padding:2px 6px;${i === this.currentIndex ? 'color:var(--accent-color);font-weight:bold' : ''}" data-track="${i}">${t.name}</span>`).join(' · ')}
                </div>
            </div>`;
    },

    bind(win) {
        this.win = win;
        this.progressEl = win.querySelector('#music-progress');
        const playBtn = win.querySelector('#mp-play');
        playBtn.addEventListener('click', () => {
            this.toggle();
            playBtn.textContent = this.playing ? '⏸ Pause' : '▶️ Play';
        });
        win.querySelector('#mp-prev').addEventListener('click', () => {
            this.prev();
            win.querySelector('#music-track').textContent = `♪ ${this.tracks[this.currentIndex].name}`;
        });
        win.querySelector('#mp-next').addEventListener('click', () => {
            this.next();
            win.querySelector('#music-track').textContent = `♪ ${this.tracks[this.currentIndex].name}`;
        });
        win.querySelectorAll('[data-track]').forEach(el => {
            el.addEventListener('click', () => {
                this.currentIndex = parseInt(el.dataset.track);
                win.querySelector('#music-track').textContent = `♪ ${this.tracks[this.currentIndex].name}`;
                this.play();
                playBtn.textContent = '⏸ Pause';
            });
        });
    },
};

const Apps = {
    running: new Set(),
    snapPreview: null,

    apps: {
        terminal:  { name: 'Terminal', icon: '⌨️' },
        files:     { name: 'Ficheiros', icon: '📁', open: () => Apps.openFiles() },
        editor:    { name: 'Editor', icon: '📝', open: () => Apps.openEditor() },
        browser:   { name: 'Navegador', icon: '🌐', open: () => Apps.openBrowser() },
        music:     { name: 'Música', icon: '🎵', open: () => Apps.openMusic() },
        settings:  { name: 'Definições', icon: '⚙️', open: () => Apps.openSettings() },
        vault:     { name: 'Cofre', icon: '🔐', open: () => Apps.openVault() },
        chat:      { name: 'Chat', icon: '💬', open: () => Apps.openChat() },
        calendar:  { name: 'Calendário', icon: '📅', open: () => Apps.openCalendar() },
        analytics: { name: 'Analytics', icon: '📊', open: () => Apps.openAnalytics() },
    },

    // ═══ SNAP ═══
    showSnapPreview(side) {
        if (!this.snapPreview) {
            this.snapPreview = document.createElement('div');
            this.snapPreview.id = 'snap-preview';
            document.getElementById('desktop').appendChild(this.snapPreview);
        }
        const topbar = document.getElementById('topbar');
        const taskbar = document.getElementById('taskbar');
        const top = topbar.offsetHeight;
        const W = window.innerWidth;
        const H = window.innerHeight - top - taskbar.offsetHeight;
        const p = this.snapPreview;
        p.style.display = 'block';
        p.dataset.side = side;

        if (side === 'left')  { p.style.left = '0px'; p.style.top = top + 'px'; p.style.width = (W / 2) + 'px'; p.style.height = H + 'px'; }
        if (side === 'right') { p.style.left = (W / 2) + 'px'; p.style.top = top + 'px'; p.style.width = (W / 2) + 'px'; p.style.height = H + 'px'; }
        if (side === 'max')   { p.style.left = '0px'; p.style.top = top + 'px'; p.style.width = W + 'px'; p.style.height = H + 'px'; }
    },

    hideSnapPreview() {
        if (this.snapPreview) {
            this.snapPreview.style.display = 'none';
            delete this.snapPreview.dataset.side;
        }
    },

    applySnap(win, side) {
        const parent = win.parentElement;
        const isDesktop = parent.id === 'desktop';
        const topbar = document.getElementById('topbar');
        const taskbar = document.getElementById('taskbar');
        let W, H, top;
        if (isDesktop) {
            top = topbar.offsetHeight;
            W = window.innerWidth;
            H = window.innerHeight - top - taskbar.offsetHeight;
        } else {
            top = 0;
            W = parent.offsetWidth;
            H = parent.offsetHeight;
        }
        if (side === 'left')  { win.style.left = '0px'; win.style.top = top + 'px'; win.style.width = (W / 2) + 'px'; win.style.height = H + 'px'; }
        if (side === 'right') { win.style.left = (W / 2) + 'px'; win.style.top = top + 'px'; win.style.width = (W / 2) + 'px'; win.style.height = H + 'px'; }
        if (side === 'max')   { win.style.left = '0px'; win.style.top = top + 'px'; win.style.width = W + 'px'; win.style.height = H + 'px'; }
    },

    // ═══ GERENCIADOR DE JANELAS ═══
    openWindow(id, title, content, options = {}) {
        const area = document.getElementById('windows-area');
        if (!area) return null;

        let existing = document.querySelector(`.window[data-app="${id}"]:not([data-closing])`);
        if (existing) {
            existing.classList.remove('minimized');
            this.bringToFront(existing);
            return existing;
        }

        const win = document.createElement('div');
        win.className = 'window active';
        win.dataset.app = id;
        win.dataset.workspace = String(window.state?.workspace || 1);
        win.style.top    = (options.top    || 60 + Math.random() * 80) + 'px';
        win.style.left   = (options.left   || 60 + Math.random() * 80) + 'px';
        win.style.width  = (options.width  || 700) + 'px';
        win.style.height = (options.height || 500) + 'px';

        win.innerHTML = `
            <div class="win-header">
                <div class="win-controls">
                    <span class="win-dot close" data-action="close" title="Fechar"></span>
                    <span class="win-dot min"   data-action="min"   title="Minimizar"></span>
                    <span class="win-dot max"   data-action="max"   title="Maximizar"></span>
                </div>
                <div class="win-title">${title}</div>
                <button class="win-close-x" title="Fechar" aria-label="Fechar">×</button>
            </div>
            <div class="win-body">${content}</div>
            <div class="win-resize"></div>
        `;
        area.appendChild(win);

        const closeX = win.querySelector('.win-close-x');
        closeX?.addEventListener('click', (e) => { e.stopPropagation(); this.closeWindow(win); });

        const header = win.querySelector('.win-header');
        header.addEventListener('mousedown', (e) => {
            if (e.target.classList.contains('win-dot') || e.target.classList.contains('win-close-x')) return;
            _dragState = { type: 'drag', win, offsetX: e.clientX - win.offsetLeft, offsetY: e.clientY - win.offsetTop };
            this.bringToFront(win);
        });

        const resizer = win.querySelector('.win-resize');
        resizer.addEventListener('mousedown', (e) => {
            e.stopPropagation(); e.preventDefault();
            _dragState = { type: 'resize', win, startW: win.offsetWidth, startH: win.offsetHeight, startX: e.clientX, startY: e.clientY };
        });

        win.querySelectorAll('.win-dot').forEach(dot => {
            dot.addEventListener('click', (e) => {
                e.stopPropagation();
                const action = dot.dataset.action;
                if (action === 'close') this.closeWindow(win);
                else if (action === 'min') win.classList.add('minimized');
                else if (action === 'max') win.classList.toggle('maximized');
            });
        });

        win.addEventListener('mousedown', () => this.bringToFront(win));
        this.running.add(id);
        this.updateTaskbar();
        return win;
    },

    closeWindow(win) {
        if (!win) return;
        const id = win.dataset.app;
        if (id === 'music') MusicPlayer.stop();
        if (id === 'terminal') { win.classList.add('minimized'); return; }
        win.dataset.closing = 'true';
        this.running.delete(id);
        this.updateTaskbar();
        win.style.animation = 'windowOpen 0.2s ease-in reverse';
        setTimeout(() => win.remove(), 180);
    },

    bringToFront(win) {
        document.querySelectorAll('.window').forEach(w => w.classList.remove('active'));
        win.classList.add('active');
    },

    updateTaskbar() {
        const tk = document.getElementById('tk-apps');
        if (!tk) return;
        tk.innerHTML = '';
        this.running.forEach(id => {
            const app = this.apps[id];
            if (!app) return;
            const win = document.querySelector(`.window[data-app="${id}"]:not([data-closing])`);
            if (win && parseInt(win.dataset.workspace || '1') !== (window.state?.workspace || 1)) return;
            const btn = document.createElement('button');
            btn.className = 'tk-app active';
            btn.textContent = app.icon + ' ' + app.name;
            btn.addEventListener('click', () => {
                const w = document.querySelector(`.window[data-app="${id}"]:not([data-closing])`);
                if (w) { w.classList.remove('minimized'); this.bringToFront(w); }
            });
            tk.appendChild(btn);
        });
    },

    // ═══ APP: EXPLORADOR ═══
    openFiles() {
        const win = this.openWindow('files', '📁 Explorador de Ficheiros', `
            <div style="display:flex;height:100%;gap:10px">
                <div style="width:180px;border-right:1px solid var(--dim-color);padding-right:10px" id="fs-sidebar">
                    <div class="fs-loc" data-path="~">🏠 Home</div>
                    <div class="fs-loc" data-path="~/projetos">📦 Projetos</div>
                    <div class="fs-loc" data-path="~/scripts">📜 Scripts</div>
                </div>
                <div style="flex:1;overflow:auto" id="fs-content"></div>
            </div>
        `, { width: 800, height: 500 });

        const content = win.querySelector('#fs-content');
        const sidebar = win.querySelector('#fs-sidebar');

        const render = (path) => {
            if (typeof window.getNode !== 'function') { content.innerHTML = '<div class="alert">FS não disponível.</div>'; return; }
            const node = window.getNode(path);
            if (!node) { content.innerHTML = '<div class="warn">Diretório não encontrado.</div>'; return; }
            if (node.type === 'file') { content.innerHTML = `<pre style="white-space:pre-wrap">${(node.content || '').replace(/</g, '&lt;')}</pre>`; return; }
            if (!node.children) { content.innerHTML = '<div class="dim">(vazio)</div>'; return; }

            content.innerHTML = `
                <div class="dim" style="margin-bottom:8px">📁 ${path}</div>
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px">
                    ${Object.entries(node.children).map(([name, info]) => `
                        <div class="fs-item" data-name="${name}" data-type="${info.type}" style="padding:12px;border:1px solid var(--dim-color);border-radius:6px;text-align:center;cursor:pointer;transition:all 0.15s">
                            <div style="font-size:28px">${info.type === 'dir' ? '📁' : '📄'}</div>
                            <div style="font-size:11px;margin-top:4px;word-break:break-word">${name}</div>
                        </div>
                    `).join('')}
                </div>
            `;

            content.querySelectorAll('.fs-item').forEach(item => {
                item.addEventListener('mouseenter', () => { item.style.background = 'rgba(0,255,102,0.1)'; item.style.borderColor = 'var(--main-color)'; });
                item.addEventListener('mouseleave', () => { item.style.background = ''; item.style.borderColor = 'var(--dim-color)'; });
                item.addEventListener('dblclick', () => {
                    const name = item.dataset.name, type = item.dataset.type;
                    if (type === 'dir') render(path === '~' ? `~/${name}` : `${path}/${name}`);
                    else {
                        const fn = node.children[name];
                        this.openWindow('viewer-' + Date.now(), `📄 ${name}`, `<pre style="white-space:pre-wrap;font-family:var(--font-family)">${(fn.content || '').replace(/</g, '&lt;')}</pre>`, { width: 500, height: 400 });
                    }
                });
            });
        };

        sidebar.querySelectorAll('.fs-loc').forEach(loc => {
            loc.style.cssText = 'padding:6px 8px;cursor:pointer;border-radius:4px;transition:background 0.15s';
            loc.addEventListener('mouseenter', () => loc.style.background = 'rgba(0,255,102,0.1)');
            loc.addEventListener('mouseleave', () => loc.style.background = '');
            loc.addEventListener('click', () => render(loc.dataset.path));
        });
        render('~');
    },

    // ═══ APP: EDITOR ═══
    openEditor() {
        const win = this.openWindow('editor', '📝 Editor de Código', `
            <div style="display:flex;flex-direction:column;height:100%">
                <div style="display:flex;gap:8px;margin-bottom:8px;align-items:center">
                    <input type="text" id="ed-filename" placeholder="nome.js" style="flex:1;background:transparent;border:1px solid var(--dim-color);color:var(--main-color);padding:6px 10px;border-radius:4px;font-family:var(--font-family);outline:none">
                    <button id="ed-save" style="background:var(--main-color);color:var(--bg-color);border:none;padding:6px 14px;border-radius:4px;cursor:pointer;font-family:var(--font-family);font-weight:bold">💾 Guardar</button>
                    <button id="ed-run" style="background:transparent;border:1px solid var(--accent-color);color:var(--accent-color);padding:6px 14px;border-radius:4px;cursor:pointer;font-family:var(--font-family)">▶️ Executar</button>
                </div>
                <textarea id="ed-code" style="flex:1;background:rgba(0,0,0,0.4);border:1px solid var(--dim-color);color:var(--main-color);padding:12px;border-radius:4px;font-family:monospace;font-size:13px;outline:none;resize:none;line-height:1.6" placeholder="// Escreve código JS aqui...&#10;console.log('Olá, mundo!');"></textarea>
                <div id="ed-output" style="margin-top:8px;padding:8px;border:1px solid var(--dim-color);border-radius:4px;min-height:60px;max-height:150px;overflow:auto;font-size:12px;color:var(--accent-color);background:rgba(0,0,0,0.3);font-family:monospace"><span class="dim">// Output aparece aqui...</span></div>
            </div>
        `, { width: 800, height: 600 });

        const codeEl = win.querySelector('#ed-code');
        const outEl = win.querySelector('#ed-output');
        const nameEl = win.querySelector('#ed-filename');

        win.querySelector('#ed-save').addEventListener('click', () => {
            const name = nameEl.value.trim() || 'sem-nome.js';
            if (typeof window.FS === 'undefined') return;
            window.FS['~'].children[name] = { type: 'file', content: codeEl.value };
            try { localStorage.setItem('hk_fs_v5', JSON.stringify(window.FS)); } catch (e) {}
            outEl.innerHTML = `<span class="accent">💾 Guardado como ${name}</span>`;
            if (window.toast) window.toast(`Guardado: ${name}`, 'success');
            if (window.updateMission) updateMission('files3', 0, true);
        });

        win.querySelector('#ed-run').addEventListener('click', () => {
            try {
                const logs = [];
                const customLog = (...args) => logs.push(args.map(a => {
                    if (typeof a === 'object') { try { return JSON.stringify(a); } catch (e) { return String(a); } }
                    return String(a);
                }).join(' '));
                const fn = new Function('console', codeEl.value);
                fn({ log: customLog, error: customLog, warn: customLog, info: customLog });
                outEl.innerHTML = logs.length
                    ? `<span class="accent">▶️ Output:</span><br>${logs.map(l => '  ' + l.replace(/</g, '&lt;')).join('<br>')}`
                    : '<span class="dim">(sem output)</span>';
            } catch (e) {
                outEl.innerHTML = `<span class="alert">❌ Erro: ${e.message.replace(/</g, '&lt;')}</span>`;
            }
        });

        nameEl.addEventListener('change', () => {
            const name = nameEl.value.trim();
            if (window.FS && window.FS['~'].children[name] && window.FS['~'].children[name].type === 'file') {
                codeEl.value = window.FS['~'].children[name].content;
            }
        });
    },

    // ═══ APP: NAVEGADOR ═══
    openBrowser() {
        const win = this.openWindow('browser', '🌐 Navegador Neural', `
            <div style="display:flex;flex-direction:column;height:100%">
                <div style="display:flex;gap:6px;margin-bottom:8px">
                    <input type="text" id="br-url" value="https://" style="flex:1;background:transparent;border:1px solid var(--dim-color);color:var(--main-color);padding:6px 10px;border-radius:4px;font-family:var(--font-family);outline:none">
                    <button id="br-go" style="background:var(--main-color);color:var(--bg-color);border:none;padding:6px 14px;border-radius:4px;cursor:pointer;font-family:var(--font-family);font-weight:bold">Ir</button>
                </div>
                <div id="br-content" style="flex:1;background:rgba(0,0,0,0.3);border:1px solid var(--dim-color);border-radius:4px;padding:12px;overflow:auto;font-family:var(--font-family);font-size:12px;white-space:pre-wrap">
                    <div class="dim">🌐 Bem-vindo. Escreve um URL e clica em Ir.</div>
                </div>
            </div>
        `, { width: 750, height: 500 });

        win.querySelector('#br-go').addEventListener('click', async () => {
            const url = win.querySelector('#br-url').value;
            const content = win.querySelector('#br-content');
            content.innerHTML = '<span class="accent">🌐 A carregar...</span>';
            try {
                const controller = new AbortController();
                setTimeout(() => controller.abort(), 10000);
                const r = await fetch(url, { signal: controller.signal });
                if (!r.ok) throw new Error(`HTTP ${r.status}`);
                content.textContent = (await r.text()).slice(0, 5000);
            } catch (e) {
                content.innerHTML = `<span class="alert">❌ Erro: ${e.message}<br><br>(pode ser CORS)</span>`;
            }
        });
    },

    // ═══ APP: MÚSICA (com Player) ═══
    openMusic() {
        const win = this.openWindow('music', '🎵 Sintetizador + Player', `
            <div style="display:flex;flex-direction:column;height:100%;align-items:center;overflow:auto">
                <div style="margin-bottom:10px;color:var(--accent-color)">🎹 Clica nas teclas do piano</div>
                <div style="display:flex;gap:4px;justify-content:center;margin:10px 0" id="piano"></div>
                <div style="width:100%;border-top:1px solid var(--dim-color);padding-top:12px;margin-top:12px">
                    <div class="accent" style="text-align:center;margin-bottom:8px">🎵 PLAYER</div>
                    ${MusicPlayer.render()}
                </div>
            </div>
        `, { width: 720, height: 560 });

        const notes = [
            { name: 'C4', freq: 261.63 }, { name: 'D4', freq: 293.66 }, { name: 'E4', freq: 329.63 },
            { name: 'F4', freq: 349.23 }, { name: 'G4', freq: 392.00 }, { name: 'A4', freq: 440.00 },
            { name: 'B4', freq: 493.88 }, { name: 'C5', freq: 523.25 }, { name: 'D5', freq: 587.33 },
        ];

        const piano = win.querySelector('#piano');
        notes.forEach(n => {
            const k = document.createElement('button');
            k.style.cssText = 'width:55px;height:100px;background:linear-gradient(180deg,rgba(0,255,102,0.2),rgba(0,255,102,0.5));border:2px solid var(--main-color);color:var(--main-color);border-radius:6px;cursor:pointer;font-family:var(--font-family);font-size:13px;font-weight:bold;transition:all 0.1s';
            k.textContent = n.name;
            const restore = () => { k.style.background = 'linear-gradient(180deg,rgba(0,255,102,0.2),rgba(0,255,102,0.5))'; k.style.color = 'var(--main-color)'; };
            k.addEventListener('mousedown', () => { window.playNote?.(n.freq, 0.5, 'sine'); k.style.background = 'var(--main-color)'; k.style.color = 'var(--bg-color)'; });
            k.addEventListener('mouseup', restore);
            k.addEventListener('mouseleave', restore);
            piano.appendChild(k);
        });

        MusicPlayer.bind(win);
    },

    // ═══ APP: DEFINIÇÕES ═══
    openSettings() {
        const win = this.openWindow('settings', '⚙️ Definições', `
            <div style="padding:10px">
                <div style="margin-bottom:20px">
                    <div class="accent" style="margin-bottom:10px">🎨 APARÊNCIA</div>
                    <label style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--dim-color)">
                        <span>Tema</span>
                        <select id="set-theme" style="background:var(--bg-color);color:var(--main-color);border:1px solid var(--dim-color);padding:4px 8px;border-radius:4px;font-family:var(--font-family)">
                            ${['matrix','cyberpunk','ice','red','dracula','nord','gruvbox','tokyo','synthwave','solarized','monokai','ocean','forest','sunset','mono'].map(t => `<option value="${t}">${t[0].toUpperCase() + t.slice(1)}</option>`).join('')}
                        </select>
                    </label>
                    <label style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--dim-color)"><span>Velocidade digitação</span>
                        <select id="set-speed" style="background:var(--bg-color);color:var(--main-color);border:1px solid var(--dim-color);padding:4px 8px;border-radius:4px;font-family:var(--font-family)">
                            <option value="slow">Lenta</option><option value="normal">Normal</option><option value="turbo">Turbo</option>
                        </select>
                    </label>
                    <label style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--dim-color)"><span>Som teclado</span><input type="checkbox" id="set-sound"></label>
                    <label style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--dim-color)"><span>Matrix background</span><input type="checkbox" id="set-matrix"></label>
                    <label style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--dim-color)"><span>Estrelas</span><input type="checkbox" id="set-stars"></label>
                </div>
                <div style="margin-bottom:20px">
                    <div class="accent" style="margin-bottom:10px">🤖 IA</div>
                    <label style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--dim-color)"><span>Personalidade</span>
                        <select id="set-pers" style="background:var(--bg-color);color:var(--main-color);border:1px solid var(--dim-color);padding:4px 8px;border-radius:4px;font-family:var(--font-family)">
                            <option value="wise">Sábio</option><option value="sarcastic">Sarcástico</option><option value="hacker">Hacker</option><option value="philosopher">Filósofo</option><option value="teacher">Professor</option>
                        </select>
                    </label>
                    <label style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--dim-color);flex-direction:column;align-items:flex-start;gap:6px">
                        <span>API Key (opcional)</span>
                        <input type="password" id="set-apikey" placeholder="sk-... ou AIza..." style="width:100%;background:transparent;border:1px solid var(--dim-color);color:var(--main-color);padding:6px 10px;border-radius:4px;font-family:var(--font-family);outline:none">
                    </label>
                    <label style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--dim-color)"><span>Provider</span>
                        <select id="set-provider" style="background:var(--bg-color);color:var(--main-color);border:1px solid var(--dim-color);padding:4px 8px;border-radius:4px;font-family:var(--font-family)">
                            <option value="local">Local (offline)</option><option value="openai">OpenAI</option><option value="gemini">Gemini</option>
                        </select>
                    </label>
                </div>
                <div>
                    <div class="accent" style="margin-bottom:10px">🗑️ DADOS</div>
                    <button id="set-wipe" style="background:transparent;border:1px solid var(--alert-color);color:var(--alert-color);padding:8px 14px;border-radius:4px;cursor:pointer;font-family:var(--font-family);width:100%">⚠️ Apagar todos os dados</button>
                </div>
            </div>
        `, { width: 550, height: 620 });

        const $ = s => win.querySelector(s);
        $('#set-theme').value = localStorage.getItem('hk_theme') || 'matrix';
        $('#set-speed').value = window.state?.speed || 'normal';
        $('#set-sound').checked = window.state?.soundEnabled || false;
        $('#set-matrix').checked = window.state?.matrixActive || false;
        $('#set-stars').checked = window.state?.starsActive || false;
        $('#set-pers').value = window.AI ? AI.personality : 'wise';
        $('#set-apikey').value = window.AI ? AI.apiKey : '';
        $('#set-provider').value = window.AI ? AI.apiProvider : 'local';

        $('#set-theme').addEventListener('change', e => {
            document.body.style.cssText = '';
            document.body.className = `theme-${e.target.value}`;
            localStorage.setItem('hk_theme', e.target.value);
            const el = document.getElementById('tb-theme'); if (el) el.textContent = e.target.value.toUpperCase();
        });
        $('#set-speed').addEventListener('change', e => {
            if (window.state) { window.state.speed = e.target.value; localStorage.setItem('hk_speed', e.target.value); }
            const el = document.getElementById('tk-speed'); if (el) el.textContent = e.target.value.toUpperCase();
        });
        $('#set-sound').addEventListener('change', e => {
            if (window.state) { window.state.soundEnabled = e.target.checked; localStorage.setItem('hk_sound', e.target.checked ? 'on' : 'off'); }
            const el = document.getElementById('tk-sound'); if (el) el.textContent = e.target.checked ? 'ON' : 'OFF';
        });
        $('#set-matrix').addEventListener('change', e => {
            if (window.state) window.state.matrixActive = e.target.checked;
            document.getElementById('matrix-canvas')?.classList.toggle('active', e.target.checked);
            if (e.target.checked && window.setupMatrix) window.setupMatrix();
        });
        $('#set-stars').addEventListener('change', e => {
            if (window.state) window.state.starsActive = e.target.checked;
            document.getElementById('star-canvas')?.classList.toggle('active', e.target.checked);
            if (e.target.checked && window.setupStars) window.setupStars();
        });
        $('#set-pers').addEventListener('change', e => { if (window.AI) { AI.personality = e.target.value; localStorage.setItem('hk_ai_pers', e.target.value); } });
        $('#set-apikey').addEventListener('change', e => { if (window.AI) { AI.apiKey = e.target.value; localStorage.setItem('hk_ai_key', e.target.value); } });
        $('#set-provider').addEventListener('change', e => { if (window.AI) { AI.apiProvider = e.target.value; localStorage.setItem('hk_ai_provider', e.target.value); } });
        $('#set-wipe').addEventListener('click', () => {
            if (confirm('⚠️ Apagar TODOS os dados?')) { localStorage.clear(); location.reload(); }
        });
    },

    // ═══ APP: COFRE ═══
    openVault() {
        const pass = prompt('🔐 Password mestra:');
        if (!pass) return;
        const enc = (txt) => btoa(unescape(encodeURIComponent(pass + '::' + txt)));
        const dec = (b64) => { try { const t = decodeURIComponent(escape(atob(b64))); return t.startsWith(pass + '::') ? t.slice(pass.length + 2) : null; } catch (e) { return null; } };
        const saved = JSON.parse(localStorage.getItem('hk_vault') || '[]');
        const decrypted = saved.map(x => ({ name: x.name, value: dec(x.value) })).filter(x => x.value !== null);
        if (saved.length > 0 && decrypted.length === 0) { if (window.toast) window.toast('❌ Password errada', 'alert'); return; }

        const win = this.openWindow('vault', '🔐 Cofre', `
            <div style="padding:10px">
                <div style="display:flex;gap:6px;margin-bottom:12px">
                    <input type="text" id="vault-name" placeholder="nome" style="flex:1;background:transparent;border:1px solid var(--dim-color);color:var(--main-color);padding:6px 10px;border-radius:4px;font-family:var(--font-family);outline:none">
                    <input type="text" id="vault-pass" placeholder="password" style="flex:1;background:transparent;border:1px solid var(--dim-color);color:var(--main-color);padding:6px 10px;border-radius:4px;font-family:var(--font-family);outline:none">
                    <button id="vault-add" style="background:var(--main-color);color:var(--bg-color);border:none;padding:6px 14px;border-radius:4px;cursor:pointer;font-family:var(--font-family);font-weight:bold">+</button>
                </div>
                <div id="vault-list"></div>
            </div>
        `, { width: 600, height: 450 });

        const list = win.querySelector('#vault-list');
        const render = () => {
            if (!decrypted.length) { list.innerHTML = '<div class="dim" style="text-align:center;padding:20px">Cofre vazio</div>'; return; }
            list.innerHTML = decrypted.map((x, i) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:8px;border:1px solid var(--dim-color);border-radius:4px;margin-bottom:6px">
                    <div><div class="highlight">${x.name.replace(/</g, '&lt;')}</div><div class="dim" style="font-size:11px">••••••••</div></div>
                    <div style="display:flex;gap:6px">
                        <button data-reveal="${i}" style="background:transparent;border:1px solid var(--accent-color);color:var(--accent-color);padding:4px 8px;border-radius:4px;cursor:pointer;font-size:11px">👁️ Ver</button>
                        <button data-del="${i}" style="background:transparent;border:1px solid var(--alert-color);color:var(--alert-color);padding:4px 8px;border-radius:4px;cursor:pointer;font-size:11px">🗑️</button>
                    </div>
                </div>
            `).join('');
            list.querySelectorAll('[data-reveal]').forEach(b => b.addEventListener('click', () => alert(`🔐 ${decrypted[+b.dataset.reveal].name}: ${decrypted[+b.dataset.reveal].value}`)));
            list.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
                const i = +b.dataset.del;
                saved.splice(i, 1); localStorage.setItem('hk_vault', JSON.stringify(saved));
                decrypted.splice(i, 1); render();
            }));
        };
        render();

        win.querySelector('#vault-add').addEventListener('click', () => {
            const name = win.querySelector('#vault-name').value.trim();
            const p = win.querySelector('#vault-pass').value;
            if (!name || !p) return;
            saved.push({ name, value: enc(p) });
            localStorage.setItem('hk_vault', JSON.stringify(saved));
            decrypted.push({ name, value: p });
            win.querySelector('#vault-name').value = '';
            win.querySelector('#vault-pass').value = '';
            render();
            if (window.toast) window.toast('🔐 Guardado', 'success');
        });
    },

    // ═══ APP: CHAT ═══
    openChat() {
        const channel = new BroadcastChannel('hackerman-chat');
        const win = this.openWindow('chat', '💬 Chat Multiplayer', `
            <div style="display:flex;flex-direction:column;height:100%">
                <div class="dim" style="margin-bottom:8px;font-size:11px">💡 Abre noutra aba para conversar contigo mesmo</div>
                <div id="chat-log" style="flex:1;overflow-y:auto;padding:10px;background:rgba(0,0,0,0.3);border:1px solid var(--dim-color);border-radius:4px;font-size:13px;line-height:1.6"></div>
                <div style="display:flex;gap:6px;margin-top:8px">
                    <input type="text" id="chat-input" placeholder="Mensagem..." style="flex:1;background:transparent;border:1px solid var(--dim-color);color:var(--main-color);padding:8px 12px;border-radius:4px;font-family:var(--font-family);outline:none">
                    <button id="chat-send" style="background:var(--main-color);color:var(--bg-color);border:none;padding:8px 16px;border-radius:4px;cursor:pointer;font-family:var(--font-family);font-weight:bold">Enviar</button>
                </div>
            </div>
        `, { width: 500, height: 500 });

        const log = win.querySelector('#chat-log');
        const inp = win.querySelector('#chat-input');
        const tabId = Math.random().toString(36).slice(2, 6);
        const addMsg = (from, text, mine = false) => {
            const el = document.createElement('div');
            el.style.marginBottom = '6px';
            el.innerHTML = `<span class="${mine ? 'accent' : 'highlight'}">[${from}]</span> ${String(text).replace(/</g, '&lt;')}`;
            log.appendChild(el);
            log.scrollTop = log.scrollHeight;
        };
        addMsg('sistema', 'Bem-vindo ao chat neural!');
        channel.onmessage = (e) => { if (e.data.tabId === tabId) return; addMsg(e.data.tabId, e.data.text); };
        const send = () => { const t = inp.value.trim(); if (!t) return; channel.postMessage({ tabId, text: t }); addMsg('eu', t, true); inp.value = ''; };
        win.querySelector('#chat-send').addEventListener('click', send);
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
    },

    // ═══ APP: CALENDÁRIO ═══
    openCalendar() {
        const now = new Date();
        const month = now.getMonth(), year = now.getFullYear();
        const months = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
        const days = ['D','S','T','Q','Q','S','S'];
        const first = new Date(year, month, 1).getDay();
        const total = new Date(year, month + 1, 0).getDate();
        let html = `<div class="accent" style="text-align:center;font-size:18px;margin-bottom:12px">${months[month]} ${year}</div>`;
        html += '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center">';
        days.forEach(d => html += `<div class="dim" style="font-size:11px;padding:4px">${d}</div>`);
        for (let i = 0; i < first; i++) html += '<div></div>';
        for (let d = 1; d <= total; d++) {
            const isToday = d === now.getDate();
            html += `<div style="padding:8px 0;border:1px solid ${isToday ? 'var(--accent-color)' : 'var(--dim-color)'};border-radius:4px;${isToday ? 'background:rgba(0,255,255,0.15);color:var(--accent-color);font-weight:bold' : ''}">${d}</div>`;
        }
        html += '</div>';
        this.openWindow('calendar', '📅 Calendário', html, { width: 420, height: 420 });
    },

    // ═══ APP: ANALYTICS ═══
    openAnalytics() {
        const stats = window.AI ? AI.commandStats : {};
        const top = Object.entries(stats).sort((a, b) => b[1] - a[1]).slice(0, 10);
        const total = Object.values(stats).reduce((a, b) => a + b, 0);
        const max = Math.max(...Object.values(stats), 1);
        let html = `<div class="accent" style="font-size:16px;margin-bottom:14px">📊 Analytics — ${total} comandos executados</div>`;
        if (!top.length) html += '<div class="dim">Sem dados ainda.</div>';
        else top.forEach(([cmd, count]) => {
            const w = Math.round((count / max) * 100);
            html += `<div style="margin-bottom:8px">
                <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:2px"><span class="highlight">${cmd}</span><span class="dim">${count}x</span></div>
                <div style="height:8px;background:rgba(0,255,102,0.1);border-radius:4px;overflow:hidden"><div style="height:100%;width:${w}%;background:var(--main-color);box-shadow:0 0 8px var(--main-color)"></div></div>
            </div>`;
        });
        this.openWindow('analytics', '📊 Analytics', html, { width: 500, height: 500 });
    },

    init() {
        document.querySelectorAll('.tb-app-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.dataset.app;
                if (id === 'terminal') {
                    const tw = document.getElementById('terminal-window');
                    if (tw) { tw.classList.remove('minimized'); this.bringToFront(tw); }
                    return;
                }
                const app = this.apps[id];
                if (app?.open) app.open();
            });
        });
    },
};

window.Apps = Apps;
window.MusicPlayer = MusicPlayer;