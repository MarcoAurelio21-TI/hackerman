// ═══════════════════════════════════════════════════════════
//  HACKERMAN SINGULARITY TERMINAL v10.2 — Motor Principal
//  Inclui: missões+XP, HackerShell, grep/find, workspaces
// ═══════════════════════════════════════════════════════════

// ═══ DOM ═══
const outputEl      = document.getElementById('output');
const inputEl       = document.getElementById('cmd-input');
const promptTextEl  = document.getElementById('prompt-text');
const ghostEl       = document.getElementById('ghost-text');
const matrixCanvas  = document.getElementById('matrix-canvas');
const mtx           = matrixCanvas.getContext('2d');
const starCanvas    = document.getElementById('star-canvas');
const stx           = starCanvas.getContext('2d');
const particlesCv   = document.getElementById('particles-canvas');
const ptx           = particlesCv.getContext('2d');
const toastsEl      = document.getElementById('toasts');
const notifEl       = document.getElementById('notifications');
const bootScreen    = document.getElementById('boot-screen');
const bootText      = document.getElementById('boot-text');
const bootBar       = document.getElementById('boot-bar');
const paletteOv     = document.getElementById('palette-overlay');
const paletteInput  = document.getElementById('palette-input');
const paletteRes    = document.getElementById('palette-results');
const themeEditorOv = document.getElementById('theme-editor-overlay');
const startMenuEl   = document.getElementById('start-menu');

// ═══ ESTADO ═══
const _initialHistory = JSON.parse(localStorage.getItem('hk_history') || '[]');
window.state = {
    history:        _initialHistory,
    historyIndex:   _initialHistory.length,
    isTyping:       false,
    matrixActive:   false,
    matrixInterval: null,
    starsActive:    false,
    starsInterval:  null,
    soundEnabled:   localStorage.getItem('hk_sound') === 'on',
    soundCtx:       null,
    speed:          localStorage.getItem('hk_speed') || 'normal',
    guessGame:      null,
    snakeGame:      null,
    pongGame:       null,
    blackjackGame:  null,
    quizGame:       null,
    editingFile:    null,
    spyInterval:    null,
    cpuInterval:    null,
    cpuEl:          null,
    aliases:        JSON.parse(localStorage.getItem('hk_aliases') || '{}'),
    currentDir:     '~',
    recording:      false,
    recorded:       [],
    particles:      [],
    playerName:     'guest',
    workspace:      parseInt(localStorage.getItem('hk_workspace') || '1'),
};

// ═══ FS ═══
function loadFS() {
    const saved = localStorage.getItem('hk_fs_v5');
    if (saved) { try { return JSON.parse(saved); } catch (e) {} }
    return {
        '~': { type: 'dir', children: {
            'README.txt': { type: 'file', content: 'Hackerman v10.2 — Singularity Edition!\nBem-vindo ao futuro. 🚀' },
            'welcome.md': { type: 'file', content: '# Bem-vindo ao v10.2\n\n## Novidades:\n- Missões diárias + XP\n- HackerShell (.hksh)\n- grep / find\n- Workspaces\n- IA com memória\n- Music Player\n- Snap de janelas' },
            '.env':       { type: 'file', content: 'API_KEY=hackerman_v10_secreta\nDB_PASS=admin123' },
            'secret.txt': { type: 'file', content: 'A password do WiFi do vizinho é... brincadeira! 😏' },
            'projetos':   { type: 'dir', children: {
                'hackerman-v10.md': { type: 'file', content: 'O terminal mais épico do mundo!' },
                'neural-vis.md':    { type: 'file', content: 'Visualizador 3D de redes neuronais.' },
            }},
            'scripts':    { type: 'dir', children: {
                'hello.hksh': { type: 'file', content: '# Exemplo de script HackerShell\nprint "Olá do HackerShell!"\nfor i in 1 2 3\n  print "Passo $i"\nend\nprint "Fim!"' },
            }},
        }}
    };
}
window.FS = loadFS();
function saveFS() { try { localStorage.setItem('hk_fs_v5', JSON.stringify(window.FS)); } catch (e) {} }

function getNode(path) {
    const FS = window.FS;
    if (path === '~') return FS['~'];
    const parts = path.replace('~/', '').split('/');
    let n = FS['~'];
    for (const q of parts) { if (!n.children || !n.children[q]) return null; n = n.children[q]; }
    return n;
}
window.getNode = getNode;

function updateFileCount() {
    let count = 0;
    (function walk(n) {
        if (!n.children) return;
        for (const k in n.children) {
            count++;
            if (n.children[k].type === 'dir') walk(n.children[k]);
        }
    })(window.FS['~']);
    const el = document.getElementById('tk-files');
    if (el) el.textContent = count;
}

// ═══ PARTÍCULAS ═══
function spawnParticles(x, y, count = 15, color = null) {
    const c = color || getComputedStyle(document.body).getPropertyValue('--main-color').trim() || '#00ff66';
    for (let i = 0; i < count; i++) {
        state.particles.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, life: 1, color: c });
    }
}
function renderParticles() {
    ptx.clearRect(0, 0, particlesCv.width, particlesCv.height);
    state.particles = state.particles.filter(p => p.life > 0);
    state.particles.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.life -= 0.02;
        ptx.globalAlpha = Math.max(0, p.life);
        ptx.fillStyle = p.color;
        ptx.shadowColor = p.color;
        ptx.shadowBlur = 10;
        ptx.fillRect(p.x, p.y, 2, 2);
    });
    ptx.globalAlpha = 1; ptx.shadowBlur = 0;
    requestAnimationFrame(renderParticles);
}
function resizeParticles() { particlesCv.width = window.innerWidth; particlesCv.height = window.innerHeight; }

// ═══ SOM ═══
function ensureAudio() {
    if (!state.soundCtx) { try { state.soundCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (state.soundCtx.state === 'suspended') state.soundCtx.resume();
    return state.soundCtx;
}
function playClick() {
    if (!state.soundEnabled) return;
    const ctx = ensureAudio(); if (!ctx) return;
    try {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'square'; osc.frequency.value = 800 + Math.random() * 400;
        gain.gain.setValueAtTime(0.02, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(); osc.stop(ctx.currentTime + 0.05);
    } catch (e) {}
}
window.playNote = function(freq, duration = 0.3, type = 'sine') {
    const ctx = ensureAudio(); if (!ctx) return;
    try {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = type; osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(); osc.stop(ctx.currentTime + duration);
    } catch (e) {}
};

// ═══ TOASTS / NOTIFS ═══
function toast(msg, type = '') {
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    t.textContent = msg;
    toastsEl.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3000);
}
window.toast = toast;

// ═══ MATRIX / STARS ═══
window.setupMatrix = function() {
    matrixCanvas.width = window.innerWidth; matrixCanvas.height = window.innerHeight;
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*()*&^%áàãâéêíóôõúç';
    const fontSize = 14;
    const columns = Math.floor(matrixCanvas.width / fontSize);
    const drops = Array(columns).fill(1);
    function draw() {
        mtx.fillStyle = 'rgba(0,0,0,0.05)';
        mtx.fillRect(0, 0, matrixCanvas.width, matrixCanvas.height);
        mtx.fillStyle = getComputedStyle(document.body).getPropertyValue('--main-color').trim() || '#00ff66';
        mtx.font = fontSize + 'px monospace';
        for (let i = 0; i < drops.length; i++) {
            const text = chars.charAt(Math.floor(Math.random() * chars.length));
            mtx.fillText(text, i * fontSize, drops[i] * fontSize);
            if (drops[i] * fontSize > matrixCanvas.height && Math.random() > 0.975) drops[i] = 0;
            drops[i]++;
        }
    }
    if (state.matrixInterval) clearInterval(state.matrixInterval);
    state.matrixInterval = setInterval(draw, 33);
};

window.setupStars = function() {
    starCanvas.width = window.innerWidth; starCanvas.height = window.innerHeight;
    const stars = Array.from({ length: 200 }, () => ({ x: Math.random() * starCanvas.width, y: Math.random() * starCanvas.height, z: Math.random() * 3 + 1, speed: Math.random() * 2 + 0.5 }));
    function draw() {
        stx.fillStyle = 'rgba(0,0,0,0.3)';
        stx.fillRect(0, 0, starCanvas.width, starCanvas.height);
        stx.fillStyle = getComputedStyle(document.body).getPropertyValue('--main-color').trim() || '#00ff66';
        stars.forEach(s => {
            stx.globalAlpha = s.z / 4;
            stx.beginPath(); stx.arc(s.x, s.y, s.z * 0.5, 0, Math.PI * 2); stx.fill();
            s.y += s.speed * s.z * 0.3;
            if (s.y > starCanvas.height) { s.y = 0; s.x = Math.random() * starCanvas.width; }
        });
        stx.globalAlpha = 1;
    }
    if (state.starsInterval) clearInterval(state.starsInterval);
    state.starsInterval = setInterval(draw, 33);
};

// ═══ TYPING ═══
function getSpeed() { return state.speed === 'turbo' ? 1 : state.speed === 'slow' ? 30 : 12; }

function typeText(text, callback, customSpeed) {
    if (state.isTyping) { setTimeout(() => typeText(text, callback, customSpeed), 40); return; }
    state.isTyping = true;
    inputEl.disabled = true;
    const lineEl = document.createElement('div');
    lineEl.className = 'line';
    outputEl.appendChild(lineEl);
    const speed = customSpeed ?? getSpeed();
    let index = 0;
    function process() {
        if (index < text.length) {
            if (text[index] === '<') {
                const close = text.indexOf('>', index);
                if (close !== -1) { lineEl.innerHTML += text.substring(index, close + 1); index = close + 1; }
                else lineEl.innerHTML += text[index++];
            } else {
                lineEl.innerHTML += text[index++];
                if (text[index - 1] !== ' ' && Math.random() < 0.3) playClick();
            }
            scrollBottom();
            setTimeout(process, speed);
        } else {
            state.isTyping = false; inputEl.disabled = false; focusInput();
            if (callback) callback();
        }
    }
    process();
}

function appendOutput(html, animate = true) {
    const lineEl = document.createElement('div');
    lineEl.className = 'line' + (animate ? ' fade-in' : '');
    lineEl.innerHTML = html;
    outputEl.appendChild(lineEl);
    scrollBottom();
}
function scrollBottom() { const b = document.getElementById('terminal-body'); if (b) b.scrollTop = b.scrollHeight; }
function focusInput() { if (!state.isTyping && !state.snakeGame && !state.pongGame) inputEl.focus(); }

function updatePrompt() {
    const dir = state.currentDir === '~' ? '~' : state.currentDir;
    promptTextEl.textContent = `guest@hackerman:${dir}$`;
    const tkDir = document.getElementById('tk-dir'); if (tkDir) tkDir.textContent = dir;
}
function glitchEffect() { document.body.classList.add('glitch'); setTimeout(() => document.body.classList.remove('glitch'), 300); }
function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function escapeHtml(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

// ═══ BANNER ═══
const BANNER = `
██╗  ██╗ █████╗  ██████╗██╗  ██╗███████╗██████╗ ███╗   ███╗ █████╗ ███╗   ██╗
██║  ██║██╔══██╗██╔════╝██║ ██╔╝██╔════╝██╔══██╗████╗ ████║██╔══██╗████╗  ██║
███████║███████║██║     █████╔╝ █████╗  ██████╔╝██╔████╔██║███████║██╔██╗ ██║
██╔══██║██╔══██║██║     ██╔═██╗ ██╔══╝  ██╔══██╗██║╚██╔╝██║██╔══██║██║╚██╗██║
██║  ██║██║  ██║╚██████╗██║  ██╗███████╗██║  ██║██║ ╚═╝ ██║██║  ██║██║ ╚████║
╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚═╝     ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝
═══════════════════════════════════════════════════════════════════════════
        🔥 HACKERMAN SINGULARITY TERMINAL v10.2.0 🔥
   Novidades: Missões · HackerShell · grep · workspaces · IA c/ memória
═══════════════════════════════════════════════════════════════════════════
`;

// ═══ DADOS ═══
const SKILLS_DATA = [
    { name: 'HTML5 / CSS3 / SASS', level: 95 }, { name: 'JavaScript (ES6+) / TS', level: 90 },
    { name: 'React / Vue.js', level: 85 }, { name: 'Node.js / Express', level: 80 },
    { name: 'Python / Scripting', level: 75 }, { name: 'Git / Docker / Linux', level: 85 },
    { name: 'Cibersegurança', level: 88 }, { name: 'Quantum Computing', level: 42 },
    { name: 'Neural Networks', level: 68 },
];
const PROJECTS_DATA = [
    { title: 'CyberNet-OS', desc: 'SO futurista em Web Techs.' },
    { title: 'Neural-Vis', desc: 'Visualizador 3D de redes neuronais.' },
    { title: 'CryptoPulse', desc: 'Dashboard de cripto com WebSockets.' },
    { title: 'Retro-Arcade', desc: 'Jogos de terminal clássicos em Canvas.' },
    { title: 'Hackerman-TTY', desc: 'Este terminal v10.' },
    { title: 'Quantum-Chat', desc: 'Chat encriptado pós-quântico.' },
];
const JOKES = [
    "Porque é que o programador foi ao médico? Tinha um bug! 🐛",
    "Há 10 tipos de pessoas: as que entendem binário e as que não. 🤓",
    "Um SQL entra num bar, aproxima-se de duas mesas: 'Posso fazer JOIN?' 🍺",
    "Porque é que o Java dev usa óculos? Porque não consegue C#. 👓",
    "Debugging: ser o detetive num filme onde TU és o criminoso. 🔍",
    "99 bugs no código, tira um, faz patch, 127 bugs no código. 🎵",
];
const FORTUNES = [
    "O melhor código é aquele que nunca precisas de escrever.",
    "Um bug evitado é melhor que dois corrigidos.",
    "Nunca faças deploy à sexta. 🚫",
    "Se funciona, não mexas.",
    "Refactorar é como arrumar o quarto.",
    "Programa como se o próximo leitor fosse um psicopata.",
];
const WEATHER_FAKE = [
    "☀️  Lisboa: 22°C — Céu limpo", "🌧️  Porto: 15°C — Chuva",
    "⛅  Madrid: 25°C — Nublado", "❄️  Moscovo: -8°C — Neve", "🔥  Dubai: 42°C — Sol",
];

// ═══ COMANDOS ═══
const COMMANDS = {
    help: 'Lista todos os comandos.', about: 'Sobre o desenvolvedor.', skills: 'Competências técnicas.',
    projects: 'Projetos.', theme: 'Muda o tema: theme <nome>.', themes: '🎨 Editor de temas.',
    banner: 'Logótipo ASCII.', matrix: 'Toggle chuva Matrix.', stars: 'Toggle estrelas.',
    sound: 'Toggle som.', speed: 'Velocidade: speed [slow|normal|turbo].', turbo: 'Atalho turbo.',
    focus: 'Modo foco.', clear: 'Limpa ecrã. (Ctrl+L)', echo: 'Repete texto.', date: 'Data e hora.',
    whoami: 'Quem sou eu.', ls: 'Lista ficheiros.', cd: 'Muda diretório.', pwd: 'Diretório atual.',
    cat: 'Mostra ficheiro.', mkdir: 'Cria diretório.', touch: 'Cria ficheiro.', rm: 'Remove.',
    tree: 'Árvore de ficheiros.', edit: 'Edita ficheiro.', sudo: 'Tenta root.', ping: 'Ping a host.',
    neofetch: 'Info sistema.', weather: 'Tempo. "weather real" para API.', joke: 'Piada.',
    ip: 'IP fake.', scan: 'Scan portas.', decrypt: 'Efeito desencriptar.', encrypt: 'Encripta base64.',
    coffee: 'Café virtual.', guess: 'Adivinha o número.', snake: 'Jogo Snake.', pong: 'Jogo Pong.',
    blackjack: '🃏 Blackjack.', quiz: '🧠 Quiz.', play: 'Melodia ASCII.', synth: 'Sintetizador.',
    chart: 'Gráfico animado.', cpu: 'Monitor de CPU.', spy: 'Vigilância fake.',
    ai: 'Chat IA. "ai persona <nome>|ai forget|ai topics".', alias: 'Cria atalho.', unalias: 'Remove atalho.',
    aliases: 'Lista aliases.', history: 'Histórico. "history search <term>".', palette: 'Paleta. (Ctrl+K)',
    snapshot: 'Snapshot sistema.', fortune: 'Frase aleatória.', roll: 'Dado: roll 2d20.', calc: 'Calculadora.',
    base64: 'Base64 enc/dec.', crypto: 'Preços cripto reais.', record: 'Grava sessão.', replay: 'Replay.',
    export: 'Exporta FS.', import: 'Importa FS.', imgascii: 'Imagem → ASCII.', png: 'Screenshot PNG.',
    gallery: 'Galeria ASCII.', dash: 'Dashboard.', apps: 'Lista apps.', open: 'Abre app: open <nome>.',
    players: 'Chat multiplayer.', tut: '🎓 Tutorial.', exit: 'Adeus.',
    missions: '🎯 Missões diárias + XP.', script: '📜 HackerShell (.hksh).',
    grep: '🔍 Procura em ficheiros.', find: '🔎 Lista ficheiros por padrão.',
    workspace: '🖥️ Muda workspace (1-3).', wmove: '🖥️ Move janela ativa para workspace.',
};

// ═══ API ═══
async function fetchCrypto(coin) {
    const map = { bitcoin:'BTC', ethereum:'ETH', solana:'SOL', dogecoin:'DOGE', cardano:'ADA', polkadot:'DOT', ripple:'XRP', litecoin:'LTC' };
    if (!map[coin]) return null;
    try {
        const r = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${coin}&vs_currencies=usd,eur&include_24hr_change=true`);
        return (await r.json())[coin];
    } catch (e) { return null; }
}
async function fetchWeatherReal(city) {
    try {
        const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=pt`).then(r => r.json());
        if (!geo.results?.[0]) return null;
        const { latitude, longitude, name, country } = geo.results[0];
        const w = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`).then(r => r.json());
        return { name, country, ...w.current_weather };
    } catch (e) { return null; }
}

// ═══ CARTAS ═══
const _CARD_SUITS = ['♠', '♥', '♦', '♣'];
const _CARD_RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
function _cardValue(c) { if (c.r === 'A') return 11; if (['J', 'Q', 'K'].includes(c.r)) return 10; return parseInt(c.r); }
function _handValue(hand) {
    let v = hand.reduce((a, c) => a + _cardValue(c), 0);
    let aces = hand.filter(c => c.r === 'A').length;
    while (v > 21 && aces > 0) { v -= 10; aces--; }
    return v;
}

// ═══════════════════════════════════════════════════════════
//  MISSÕES + XP (IDEIA 3)
// ═══════════════════════════════════════════════════════════
const Mission = {
    state: (() => {
        const today = new Date().toISOString().slice(0, 10);
        const stored = JSON.parse(localStorage.getItem('hk_mission_state') || 'null');
        if (stored && stored.date === today) return stored;
        const seed = parseInt(today.replace(/-/g, ''));
        const pool = [
            { id: 'theme3', desc: 'Muda 3 temas diferentes', goal: 3, xp: 50, type: 'unique' },
            { id: 'snake5', desc: 'Snake score 5', goal: 5, xp: 100, type: 'max' },
            { id: 'ai2', desc: 'Fala com a IA 2 vezes', goal: 2, xp: 30, type: 'count' },
            { id: 'quiz1', desc: 'Completa 1 quiz', goal: 1, xp: 80, type: 'count' },
            { id: 'files3', desc: 'Cria 3 ficheiros/pastas', goal: 3, xp: 40, type: 'count' },
        ];
        const missions = [], used = new Set();
        let s = seed % 233280;
        while (missions.length < 3) {
            s = (s * 9301 + 49297) % 233280;
            const idx = s % pool.length;
            if (!used.has(idx)) { used.add(idx); missions.push({ ...pool[idx] }); }
        }
        const st = { date: today, missions, progress: {} };
        localStorage.setItem('hk_mission_state', JSON.stringify(st));
        return st;
    })(),

    save() { localStorage.setItem('hk_mission_state', JSON.stringify(this.state)); },
    get xp() { return parseInt(localStorage.getItem('hk_xp') || '0'); },
    set xp(v) { localStorage.setItem('hk_xp', String(v)); },

    track(id, value = null) {
        const m = this.state.missions.find(x => x.id === id);
        if (!m) return;
        const p = this.state.progress[id] || { count: 0, unique: [], done: false };
        if (p.done) return;
        if (m.type === 'unique') {
            if (!p.unique) p.unique = [];
            if (!p.unique.includes(value)) p.unique.push(value);
            p.count = p.unique.length;
        } else if (m.type === 'max') {
            p.count = Math.max(p.count || 0, value || 0);
        } else {
            p.count = (p.count || 0) + 1;
        }
        if (p.count >= m.goal) {
            p.done = true;
            this.xp += m.xp;
            if (window.toast) toast(`🎯 ${m.desc} (+${m.xp} XP)`, 'success');
        }
        this.state.progress[id] = p;
        this.save();
        updateXpDisplay();
    },

    render() {
        let t = `<span class="highlight">🎯 MISSÕES DIÁRIAS</span>\n<span class="dim">${this.state.date}</span>\n\n`;
        this.state.missions.forEach(m => {
            const p = this.state.progress[m.id] || { count: 0, done: false };
            const icon = p.done ? '✅' : '☐';
            t += `${icon} ${m.desc} <span class="dim">(${p.count}/${m.goal})</span> <span class="accent">+${m.xp} XP</span>\n`;
        });
        t += `\n<span class="highlight">⭐ Total XP: ${this.xp}</span>\n`;
        t += `<span class="dim">Reset diário automático à meia-noite</span>`;
        return t;
    },
};
window.Mission = Mission;
window.updateMission = (id, value) => Mission.track(id, value);

function updateXpDisplay() {
    const el = document.getElementById('tb-streak');
    if (el) el.textContent = `⭐ ${Mission.xp}`;
}

// ═══════════════════════════════════════════════════════════
//  HACKERSHELL (.hksh) — IDEIA BÓNUS
// ═══════════════════════════════════════════════════════════
const Hksh = {
    vars: {},
    abort: false,

    expand(s) {
        return s
            .replace(/\$@/g, Object.keys(this.vars).filter(k => /^\d+$/.test(k)).sort((a, b) => a - b).map(k => this.vars[k]).join(' '))
            .replace(/\$(\w+)/g, (_, n) => this.vars[n] ?? '');
    },

    async run(name, args = []) {
        const node = getNode(`~/scripts/${name}`);
        if (!node || node.type !== 'file') { typeText(`<span class="alert">Script '${escapeHtml(name)}' não encontrado.</span>`); return; }
        this.abort = false;
        this.vars = { 0: name };
        args.forEach((a, i) => { this.vars[i + 1] = a; });
        const rawLines = node.content.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
        typeText(`<span class="accent">▶️ ${escapeHtml(name)}</span>`);
        await this.execBlock(rawLines, 0, rawLines.length);
        typeText(`<span class="accent">✅ ${escapeHtml(name)} terminado.</span>`);
    },

    async execBlock(lines, start, end) {
        let i = start;
        while (i < end && !this.abort) {
            const line = lines[i];

            if (/^if\s+/.test(line)) {
                const condSrc = line.slice(3);
                let depth = 1, j = i + 1, elseAt = -1;
                while (j < end && depth > 0) {
                    const l = lines[j];
                    if (/^if\s+/.test(l)) depth++;
                    else if (/^(endif|end)$/i.test(l)) depth--;
                    else if (depth === 1 && /^else$/i.test(l)) elseAt = j;
                    j++;
                }
                const endIdx = j - 1;
                if (this.evalCond(condSrc)) await this.execBlock(lines, i + 1, elseAt >= 0 ? elseAt : endIdx);
                else if (elseAt >= 0) await this.execBlock(lines, elseAt + 1, endIdx);
                i = endIdx + 1; continue;
            }

            if (/^for\s+/.test(line)) {
                const m = line.match(/^for\s+(\w+)\s+in\s+(.+)$/);
                if (!m) { i++; continue; }
                const [, varName, listExpr] = m;
                let depth = 1, j = i + 1;
                while (j < end && depth > 0) {
                    if (/^for\s+/.test(lines[j])) depth++;
                    else if (/^(endfor|end)$/i.test(lines[j])) depth--;
                    j++;
                }
                const endIdx = j - 1;
                const items = this.expand(listExpr).trim().split(/\s+/).filter(Boolean);
                for (const item of items) { if (this.abort) break; this.vars[varName] = item; await this.execBlock(lines, i + 1, endIdx); }
                i = endIdx + 1; continue;
            }

            if (/^while\s+/.test(line)) {
                const condSrc = line.slice(6);
                let depth = 1, j = i + 1;
                while (j < end && depth > 0) {
                    if (/^while\s+/.test(lines[j])) depth++;
                    else if (/^(endwhile|end)$/i.test(lines[j])) depth--;
                    j++;
                }
                const endIdx = j - 1;
                let safety = 0;
                while (this.evalCond(condSrc) && safety < 1000 && !this.abort) { await this.execBlock(lines, i + 1, endIdx); safety++; }
                if (safety >= 1000) typeText('<span class="warn">⚠️ Safety limit: 1000 iterações</span>');
                i = endIdx + 1; continue;
            }

            await this.execStmt(line);
            i++;
        }
    },

    async execStmt(line) {
        const assign = line.match(/^(\w+)\s*=\s*(.+)$/);
        if (assign) { this.vars[assign[1]] = this.evalExpr(assign[2]); return; }
        if (/^print\s+/i.test(line)) {
            const rest = line.replace(/^print\s+/i, '');
            typeText(escapeHtml(String(this.evalExpr(rest))));
            return;
        }
        if (/^sleep\s+/i.test(line)) {
            const ms = parseInt(line.slice(6)) || 0;
            await new Promise(r => setTimeout(r, Math.min(ms, 10000)));
            return;
        }
        handleCommand(this.expand(line));
        await new Promise(r => setTimeout(r, 180));
    },

    evalExpr(expr) {
        expr = expr.trim();
        if (/^".*"$/.test(expr) || /^'.*'$/.test(expr)) return expr.slice(1, -1);
        if (/^-?\d+(\.\d+)?$/.test(expr)) return parseFloat(expr);
        const exp = this.expand(expr);
        if (/^-?\d+(\.\d+)?$/.test(exp)) return parseFloat(exp);
        return exp;
    },

    evalCond(expr) {
        const e = this.expand(expr).trim();
        if (/^[a-zA-Z_]\w*$/.test(e)) return Boolean(this.vars[e]);
        try {
            const js = e.replace(/\band\b/g, '&&').replace(/\bor\b/g, '||').replace(/\bnot\b/g, '!')
                        .replace(/==/g, '===').replace(/!=/g, '!==');
            return Boolean(Function('"use strict";return (' + js + ')')());
        } catch (err) { return false; }
    },
};
window.Hksh = Hksh;

// ═══ WORKSPACES (IDEIA 5) ═══
function switchWorkspace(n) {
    n = Math.max(1, Math.min(3, n));
    state.workspace = n;
    localStorage.setItem('hk_workspace', String(n));
    document.querySelectorAll('.window').forEach(w => {
        if (w.dataset.app === 'terminal') return;
        const wsp = w.dataset.workspace || '1';
        w.style.display = (wsp == n) ? '' : 'none';
    });
    const ind = document.getElementById('tb-workspace');
    if (ind) ind.textContent = `🖥️ ${n}`;
    if (window.Apps) Apps.updateTaskbar();
    toast(`🖥️ Workspace ${n}`, 'accent');
}

// ═══ GREP / FIND (IDEIA 4) ═══
function walkFS(node, path, callback) {
    if (!node.children) return;
    for (const [name, child] of Object.entries(node.children)) {
        const fullPath = path === '~' ? `~/${name}` : `${path}/${name}`;
        callback(name, child, fullPath);
        if (child.type === 'dir') walkFS(child, fullPath, callback);
    }
}

// ═══ EDIT HANDLER ═══
function handleEdit(cmd) {
    const e = state.editingFile;
    if (!e) return;
    if (cmd === ':w') {
        const node = getNode(state.currentDir);
        node.children[e.name] = { type: 'file', content: e.content };
        saveFS(); updateFileCount();
        typeText(`💾 '${escapeHtml(e.name)}' guardado.`);
        Mission.track('files3');
    } else if (cmd === ':q') {
        state.editingFile = null; inputEl.placeholder = '';
        typeText('👋 Editor fechado.');
    } else if (cmd === ':wq') {
        const node = getNode(state.currentDir);
        node.children[e.name] = { type: 'file', content: e.content };
        saveFS(); updateFileCount();
        state.editingFile = null; inputEl.placeholder = '';
        typeText(`💾 '${escapeHtml(e.name)}' guardado e fechado.`);
        Mission.track('files3');
    } else if (cmd === ':show') {
        typeText(escapeHtml(e.content));
    } else if (cmd === '') {
        e.content += '\n';
    } else {
        e.content += (e.content ? '\n' : '') + cmd;
        typeText(`<span class="dim">+ ${escapeHtml(cmd)}</span>`);
    }
}

// ═══ JOGOS ═══
function handleGuess(input) {
    const g = state.guessGame; if (!g) return false;
    const c = input.trim().toLowerCase();
    if (c === 'sair' || c === 'exit') { typeText('👋 Jogo cancelado.'); state.guessGame = null; inputEl.placeholder = ''; return true; }
    const n = parseInt(c);
    if (isNaN(n)) { typeText('<span class="warn">Número inválido.</span>'); return true; }
    g.tries++;
    if (n === g.number) { typeText(`🎉 <span class="highlight">ACERTASTE!</span> ${g.number} em ${g.tries} tentativas!`); state.guessGame = null; inputEl.placeholder = ''; }
    else if (n < g.number) typeText(`📈 Muito baixo. Tenta ${g.tries}x`);
    else typeText(`📉 Muito alto. Tenta ${g.tries}x`);
    return true;
}

function startBlackjack() {
    const deck = [];
    for (const s of _CARD_SUITS) for (const r of _CARD_RANKS) deck.push({ r, s });
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    state.blackjackGame = { deck, player: [deck.pop(), deck.pop()], dealer: [deck.pop(), deck.pop()] };
    const g = state.blackjackGame;
    typeText(`🃏 <span class="highlight">BLACKJACK</span>\nPlayer: ${g.player.map(c => c.r + c.s).join(' ')} = ${_handValue(g.player)}\nDealer: ${g.dealer[0].r + g.dealer[0].s} ???`);
    inputEl.placeholder = 'hit | stand | sair';
}
function handleBlackjack(cmd) {
    const g = state.blackjackGame; if (!g) return false;
    const c = cmd.trim().toLowerCase();
    if (c === 'sair' || c === 'exit') { state.blackjackGame = null; inputEl.placeholder = ''; typeText('👋 Fim.'); return true; }
    if (c === 'hit') {
        g.player.push(g.deck.pop());
        const v = _handValue(g.player);
        typeText(`🃏 Player: ${g.player.map(c => c.r + c.s).join(' ')} = ${v}`);
        if (v > 21) { typeText('💥 Bust! Perdes.'); state.blackjackGame = null; inputEl.placeholder = ''; }
        return true;
    }
    if (c === 'stand') {
        while (_handValue(g.dealer) < 17) g.dealer.push(g.deck.pop());
        const pv = _handValue(g.player), dv = _handValue(g.dealer);
        typeText(`🎲 Dealer: ${g.dealer.map(c => c.r + c.s).join(' ')} = ${dv}`);
        if (dv > 21 || pv > dv) typeText('🎉 Ganhaste!');
        else if (pv === dv) typeText('🤝 Empate.');
        else typeText('😢 Perdes.');
        state.blackjackGame = null; inputEl.placeholder = '';
        return true;
    }
    typeText('<span class="warn">→ hit | stand | sair</span>');
    return true;
}

const QUIZ_DATA = [
    { q: 'O que significa "HTML"?', opts: ['HyperText Markup Language', 'High Tech Modern Language', 'Hyper Transfer Markup Link', 'Home Tool Markup Language'], a: 0 },
    { q: 'Qual é o resultado de 2 ** 3 em JS?', opts: ['6', '8', '9', '16'], a: 1 },
    { q: 'Qual destes NÃO é tipo primitivo JS?', opts: ['string', 'number', 'object', 'boolean'], a: 2 },
    { q: 'Operador de igualdade estrita em JS?', opts: ['==', '===', '!=', '='], a: 1 },
    { q: 'O que significa "CSS"?', opts: ['Computer Style Sheets', 'Cascading Style Sheets', 'Creative Style System', 'Coded Style Sheets'], a: 1 },
    { q: 'Método adiciona item ao fim do array?', opts: ['push()', 'pop()', 'shift()', 'unshift()'], a: 0 },
    { q: 'typeof null em JS?', opts: ['null', 'undefined', 'object', 'function'], a: 2 },
    { q: 'O que é Git?', opts: ['Linguagem', 'Controlo de versões', 'Framework CSS', 'BD'], a: 1 },
];
function startQuiz() {
    const questions = [...QUIZ_DATA].sort(() => Math.random() - 0.5).slice(0, 5);
    state.quizGame = { questions, current: 0, score: 0 };
    askQuizQuestion(); inputEl.placeholder = '1-4 | sair';
}
function askQuizQuestion() {
    const g = state.quizGame; if (!g) return;
    if (g.current >= g.questions.length) {
        typeText(`🎉 Quiz terminado! <span class="highlight">${g.score}/${g.questions.length}</span> corretas.`);
        Mission.track('quiz1');
        state.quizGame = null; inputEl.placeholder = ''; return;
    }
    const q = g.questions[g.current];
    let t = `🧠 <span class="highlight">Pergunta ${g.current + 1}/${g.questions.length}</span>\n${q.q}\n`;
    q.opts.forEach((o, i) => t += `  ${i + 1}. ${o}\n`);
    t += '<span class="dim">Número (1-4) ou "sair".</span>';
    typeText(t);
}
function handleQuiz(cmd) {
    const g = state.quizGame; if (!g) return false;
    const c = cmd.trim().toLowerCase();
    if (c === 'sair' || c === 'exit') { state.quizGame = null; inputEl.placeholder = ''; typeText('👋 Quiz cancelado.'); return true; }
    const n = parseInt(c);
    if (isNaN(n) || n < 1 || n > 4) { typeText('<span class="warn">Responde 1-4 ou "sair".</span>'); return true; }
    const q = g.questions[g.current];
    if (n - 1 === q.a) { g.score++; typeText('✅ Correto!'); }
    else typeText(`❌ Errado. Resposta: <span class="highlight">${q.opts[q.a]}</span>`);
    g.current++;
    setTimeout(askQuizQuestion, 500);
    return true;
}

function startSnake() {
    if (state.snakeGame) return;
    const W = 20, H = 14;
    let snake = [{ x: 10, y: 7 }], dir = { x: 1, y: 0 }, food = { x: 15, y: 7 }, score = 0;
    const container = document.createElement('div');
    container.className = 'line';
    container.style.cssText = 'font-family:monospace;line-height:1.1;white-space:pre;color:var(--main-color)';
    outputEl.appendChild(container); scrollBottom();
    const render = () => {
        const grid = Array.from({ length: H }, () => Array(W).fill(' '));
        grid[food.y][food.x] = '*';
        snake.forEach((s, i) => { grid[s.y][s.x] = i === 0 ? '@' : 'o'; });
        container.textContent = `🐍 Score: ${score} | WASD/setas | Q sai\n┌${'─'.repeat(W)}┐\n` + grid.map(r => '│' + r.join('') + '│').join('\n') + `\n└${'─'.repeat(W)}┘`;
    };
    const handler = (e) => {
        const k = e.key;
        if (k === 'q' || k === 'Q') { e.preventDefault(); cleanup(); return; }
        const dirs = { ArrowUp:{x:0,y:-1}, ArrowDown:{x:0,y:1}, ArrowLeft:{x:-1,y:0}, ArrowRight:{x:1,y:0}, w:{x:0,y:-1}, s:{x:0,y:1}, a:{x:-1,y:0}, d:{x:1,y:0} };
        const nd = dirs[k];
        if (nd && !(nd.x === -dir.x && nd.y === -dir.y)) { dir = nd; e.preventDefault(); }
    };
    const iv = setInterval(() => {
        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        if (head.x < 0 || head.x >= W || head.y < 0 || head.y >= H || snake.some(s => s.x === head.x && s.y === head.y)) {
            clearInterval(iv); document.removeEventListener('keydown', handler);
            container.textContent += `\n\n💀 GAME OVER! Score final: ${score}`;
            state.snakeGame = null; inputEl.disabled = false; focusInput(); return;
        }
        snake.unshift(head);
        if (head.x === food.x && head.y === food.y) {
            score++; Mission.track('snake5', score);
            do { food = { x: rand(0, W - 1), y: rand(0, H - 1) }; } while (snake.some(s => s.x === food.x && s.y === food.y));
        } else snake.pop();
        render();
    }, 150);
    const cleanup = () => {
        clearInterval(iv); document.removeEventListener('keydown', handler);
        container.textContent += '\n⏹️ Jogo terminado.';
        state.snakeGame = null; inputEl.disabled = false; focusInput();
    };
    document.addEventListener('keydown', handler);
    state.snakeGame = { cleanup };
    inputEl.blur(); render();
}

function startPong() {
    if (state.pongGame) return;
    const W = 40, H = 14;
    let ball = { x: W / 2, y: H / 2, dx: 1, dy: 0.5 }, paddleL = H / 2 - 2, paddleR = H / 2 - 2, scoreL = 0, scoreR = 0;
    const container = document.createElement('div');
    container.className = 'line';
    container.style.cssText = 'font-family:monospace;line-height:1.1;white-space:pre;color:var(--main-color)';
    outputEl.appendChild(container); scrollBottom();
    const render = () => {
        const grid = Array.from({ length: H }, () => Array(W).fill(' '));
        const by = Math.floor(ball.y), bx = Math.floor(ball.x);
        if (by >= 0 && by < H && bx >= 0 && bx < W) grid[by][bx] = 'o';
        for (let i = 0; i < 4; i++) {
            if (paddleL + i >= 0 && paddleL + i < H) grid[paddleL + i][1] = '|';
            if (paddleR + i >= 0 && paddleR + i < H) grid[paddleR + i][W - 2] = '|';
        }
        container.textContent = `🏓 L:${scoreL} R:${scoreR} | W/S | Q sai\n┌${'─'.repeat(W)}┐\n` + grid.map(r => '│' + r.join('') + '│').join('\n') + `\n└${'─'.repeat(W)}┘`;
    };
    const handler = (e) => {
        const k = e.key.toLowerCase();
        if (k === 'q') { e.preventDefault(); cleanup(); return; }
        if (k === 'w' && paddleL > 0) paddleL--;
        if (k === 's' && paddleL < H - 4) paddleL++;
    };
    const iv = setInterval(() => {
        ball.x += ball.dx; ball.y += ball.dy;
        if (ball.y < 0 || ball.y >= H) { ball.dy *= -1; ball.y = Math.max(0, Math.min(H - 1, ball.y)); }
        if (ball.x < 2) { if (ball.y >= paddleL && ball.y <= paddleL + 3) ball.dx = Math.abs(ball.dx); else { scoreR++; ball = { x: W / 2, y: H / 2, dx: 1, dy: 0.5 }; } }
        if (ball.x >= W - 2) { if (ball.y >= paddleR && ball.y <= paddleR + 3) ball.dx = -Math.abs(ball.dx); else { scoreL++; ball = { x: W / 2, y: H / 2, dx: -1, dy: 0.5 }; } }
        const target = ball.y - 2;
        if (target > paddleR && paddleR < H - 4) paddleR++;
        if (target < paddleR && paddleR > 0) paddleR--;
        render();
        if (scoreL >= 5 || scoreR >= 5) {
            const w = scoreL >= 5 ? 'L' : 'R';
            clearInterval(iv); document.removeEventListener('keydown', handler);
            container.textContent += `\n\n🏆 Vencedor: ${w}!`;
            state.pongGame = null; inputEl.disabled = false; focusInput();
        }
    }, 100);
    const cleanup = () => {
        clearInterval(iv); document.removeEventListener('keydown', handler);
        container.textContent += '\n⏹️ Jogo terminado.';
        state.pongGame = null; inputEl.disabled = false; focusInput();
    };
    document.addEventListener('keydown', handler);
    state.pongGame = { cleanup };
    inputEl.blur(); render();
}

// ═══ HANDLER PRINCIPAL ═══
function handleCommand(rawCmd) {
    let cmdToRun = rawCmd;
    if (cmdToRun.trim().startsWith('!')) {
        const aliasName = cmdToRun.trim().slice(1).trim();
        if (state.aliases[aliasName]) cmdToRun = state.aliases[aliasName];
        else {
            appendOutput(`<div><span class="prompt">${promptTextEl.textContent}</span> ${escapeHtml(rawCmd)}</div>`);
            typeText(`<span class="alert">Alias '${escapeHtml(aliasName)}' não existe.</span>`); return;
        }
    }
    const parts0 = cmdToRun.trim().split(/\s+/);
    if (state.aliases[parts0[0]]) cmdToRun = state.aliases[parts0[0]] + ' ' + parts0.slice(1).join(' ');

    const original = rawCmd;
    const cmd = cmdToRun.trim();
    appendOutput(`<div><span class="prompt">${promptTextEl.textContent}</span> ${escapeHtml(original)}</div>`);

    if (cmd !== '') {
        if (state.history[state.history.length - 1] !== original) state.history.push(original);
        state.historyIndex = state.history.length;
        localStorage.setItem('hk_history', JSON.stringify(state.history.slice(-100)));
        if (state.recording) state.recorded.push(original);
        if (window.AI) AI.learn(cmd);
    }

    if (state.editingFile) { handleEdit(cmd); return; }
    if (state.guessGame && cmd !== '') { if (handleGuess(cmd)) return; }
    if (state.blackjackGame && cmd !== '') { if (handleBlackjack(cmd)) return; }
    if (state.quizGame && cmd !== '') { if (handleQuiz(cmd)) return; }

    const parts = cmd.split(/\s+/);
    const mainCmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    switch (mainCmd) {
        case '': break;

        case 'help': {
            let txt = '<span class="highlight">╔══ COMANDOS ══╗</span><br><br>';
            Object.keys(COMMANDS).sort().forEach(k => { txt += `  <span class="highlight">${k.padEnd(11, ' ')}</span> ${COMMANDS[k]}<br>`; });
            txt += '<br><span class="dim">💡 Tab completa | Ctrl+K paleta | !atalho | Alt+1/2/3 workspaces</span>';
            typeText(txt, null, 3); break;
        }
        case 'about': typeText(`<span class="highlight">SOBRE:</span>\n👤 Alex "Hackerman" Silva\n💼 Full-Stack / Neural\n🟢 Disponível\n🎯 Interfaces retro, cibersegurança, IA`); break;

        case 'skills': {
            let t = '<span class="highlight">SKILLS:</span><br><br>';
            SKILLS_DATA.forEach(s => { const f = Math.round((s.level / 100) * 20); t += `${s.name.padEnd(30, ' ')} [${'█'.repeat(f)}${'░'.repeat(20 - f)}] ${s.level}%<br>`; });
            typeText(t, null, 5); break;
        }
        case 'projects': {
            let t = '<span class="highlight">PROJETOS:</span><br><br>';
            PROJECTS_DATA.forEach((p, i) => { t += `  [0${i + 1}] <span class="highlight">${p.title}</span> — ${p.desc}<br>`; });
            typeText(t, null, 4); break;
        }

        case 'theme': {
            const t = (args[0] || '').toLowerCase();
            const valid = ['matrix','cyberpunk','ice','red','dracula','nord','gruvbox','tokyo','synthwave','solarized','monokai','ocean','forest','sunset','mono'];
            if (valid.includes(t)) {
                document.body.style.cssText = '';
                document.body.className = `theme-${t}`;
                localStorage.setItem('hk_theme', t);
                const el = document.getElementById('tb-theme'); if (el) el.textContent = t.toUpperCase();
                typeText(`🎨 Tema: <span class="highlight">${t.toUpperCase()}</span>`);
                spawnParticles(window.innerWidth / 2, window.innerHeight / 2, 30);
                Mission.track('theme3', t);
            } else typeText(`<span class="alert">Inválido.</span> ${valid.join(', ')}`);
            break;
        }

        case 'themes': openThemeEditor(); break;
        case 'banner': appendOutput(`<div class="ascii-art">${BANNER}</div>`); break;

        case 'matrix': {
            state.matrixActive = !state.matrixActive;
            matrixCanvas.classList.toggle('active', state.matrixActive);
            if (state.matrixActive) { window.setupMatrix(); typeText('🟢 Matrix ON.'); }
            else { clearInterval(state.matrixInterval); typeText('Matrix OFF.'); }
            break;
        }
        case 'stars': {
            state.starsActive = !state.starsActive;
            starCanvas.classList.toggle('active', state.starsActive);
            if (state.starsActive) { window.setupStars(); typeText('🌌 Estrelas ON.'); }
            else { clearInterval(state.starsInterval); typeText('Estrelas OFF.'); }
            break;
        }
        case 'sound': {
            state.soundEnabled = !state.soundEnabled;
            localStorage.setItem('hk_sound', state.soundEnabled ? 'on' : 'off');
            const el = document.getElementById('tk-sound'); if (el) el.textContent = state.soundEnabled ? 'ON' : 'OFF';
            typeText(`🔊 Som: ${state.soundEnabled ? 'ON' : 'OFF'}`);
            break;
        }
        case 'speed': {
            const s = (args[0] || '').toLowerCase();
            if (['slow','normal','turbo'].includes(s)) {
                state.speed = s; localStorage.setItem('hk_speed', s);
                const el = document.getElementById('tk-speed'); if (el) el.textContent = s.toUpperCase();
                typeText(`⚡ Velocidade: ${s.toUpperCase()}`);
            } else typeText('<span class="warn">slow | normal | turbo</span>');
            break;
        }
        case 'turbo': {
            state.speed = state.speed === 'turbo' ? 'normal' : 'turbo';
            localStorage.setItem('hk_speed', state.speed);
            const el = document.getElementById('tk-speed'); if (el) el.textContent = state.speed.toUpperCase();
            typeText(`⚡ ${state.speed.toUpperCase()}`);
            break;
        }
        case 'focus': {
            document.body.classList.toggle('focus-mode');
            typeText(`🎯 Foco: ${document.body.classList.contains('focus-mode') ? 'ON' : 'OFF'}`);
            break;
        }
        case 'clear': outputEl.innerHTML = ''; break;
        case 'echo': typeText(escapeHtml(args.join(' ')) || '<span class="dim">(vazio)</span>'); break;
        case 'date': typeText('📅 ' + new Date().toLocaleString('pt-PT')); break;
        case 'whoami': typeText('<span class="highlight">guest</span> (root 😎)'); break;

        case 'ls': {
            const node = getNode(state.currentDir);
            if (!node?.children || Object.keys(node.children).length === 0) { typeText('<span class="dim">(vazio)</span>'); break; }
            const html = Object.entries(node.children).map(([n, i]) => i.type === 'dir' ? `<span class="accent bold">📁 ${n}/</span>` : `<span class="highlight">📄 ${n}</span>`).join('   ');
            typeText(html); break;
        }
        case 'cd': {
            const target = args[0] || '~';
            if (target === '~') { state.currentDir = '~'; updatePrompt(); break; }
            if (target === '..') {
                if (state.currentDir !== '~') { const parts2 = state.currentDir.split('/'); parts2.pop(); state.currentDir = parts2.join('/') || '~'; updatePrompt(); }
                break;
            }
            const newPath = state.currentDir === '~' ? `~/${target}` : `${state.currentDir}/${target}`;
            const node = getNode(newPath);
            if (node?.type === 'dir') { state.currentDir = newPath; updatePrompt(); }
            else { glitchEffect(); typeText(`<span class="alert">cd: ${escapeHtml(target)}: Não encontrado</span>`); }
            break;
        }
        case 'pwd': typeText(state.currentDir); break;

        case 'cat': {
            const file = args[0];
            if (!file) { typeText('<span class="warn">cat &lt;ficheiro&gt;</span>'); break; }
            const path = state.currentDir === '~' ? `~/${file}` : `${state.currentDir}/${file}`;
            const node = getNode(path);
            if (node?.type === 'file') typeText(escapeHtml(node.content));
            else { glitchEffect(); typeText(`<span class="alert">Não encontrado.</span>`); }
            break;
        }
        case 'mkdir': {
            const name = args[0];
            if (!name) { typeText('<span class="warn">mkdir &lt;nome&gt;</span>'); break; }
            const node = getNode(state.currentDir);
            if (node.children[name]) { typeText('<span class="alert">Já existe.</span>'); break; }
            node.children[name] = { type: 'dir', children: {} };
            saveFS(); updateFileCount(); typeText(`✅ '${escapeHtml(name)}' criado.`);
            Mission.track('files3'); break;
        }
        case 'touch': {
            const name = args[0];
            if (!name) { typeText('<span class="warn">touch &lt;nome&gt;</span>'); break; }
            const node = getNode(state.currentDir);
            if (node.children[name]) { typeText('<span class="warn">Já existe.</span>'); break; }
            node.children[name] = { type: 'file', content: '' };
            saveFS(); updateFileCount(); typeText(`✅ '${escapeHtml(name)}' criado.`);
            Mission.track('files3'); break;
        }
        case 'rm': {
            const name = args[0];
            if (!name) { typeText('<span class="warn">rm &lt;nome&gt;</span>'); break; }
            const node = getNode(state.currentDir);
            if (!node.children[name]) { glitchEffect(); typeText('<span class="alert">Não encontrado.</span>'); break; }
            delete node.children[name]; saveFS(); updateFileCount(); typeText(`🗑️ '${escapeHtml(name)}' removido.`);
            break;
        }
        case 'tree': {
            let t = `<span class="highlight">${state.currentDir}</span><br>`;
            const node = getNode(state.currentDir);
            (function walk(n, prefix = '') {
                if (!n.children) return;
                const entries = Object.entries(n.children);
                entries.forEach(([k, v], i) => {
                    const last = i === entries.length - 1;
                    t += `${prefix}${last ? '└── ' : '├── '}${v.type === 'dir' ? '📁' : '📄'} ${k}<br>`;
                    if (v.type === 'dir') walk(v, prefix + (last ? '    ' : '│   '));
                });
            })(node);
            typeText(t, null, 4); break;
        }
        case 'edit': {
            const name = args[0];
            if (!name) { typeText('<span class="warn">edit &lt;ficheiro&gt;</span>'); break; }
            const node = getNode(state.currentDir);
            if (!node.children[name]) node.children[name] = { type: 'file', content: '' };
            state.editingFile = { name, content: node.children[name].content || '' };
            typeText(`<span class="accent">📝 MODO EDIÇÃO: ${escapeHtml(name)}</span>\n:w guardar | :q sair | :wq ambos | :show`);
            if (state.editingFile.content) typeText('<span class="dim">Atual:</span>\n' + escapeHtml(state.editingFile.content));
            inputEl.placeholder = 'linha... ou :wq'; break;
        }
        case 'sudo': {
            typeText('<span class="warn">[sudo] password para guest:</span> ********');
            setTimeout(() => { typeText('<span class="alert">guest não está no sudoers. 🚨</span>'); glitchEffect(); spawnParticles(window.innerWidth / 2, window.innerHeight / 2, 30, '#ff3333'); }, 800);
            break;
        }
        case 'ping': {
            const host = args[0] || 'localhost';
            typeText(`PING ${escapeHtml(host)}: 56 data bytes`, () => {
                let i = 0;
                const loop = setInterval(() => {
                    appendOutput(`64 bytes from ${escapeHtml(host)}: icmp_seq=${i} ttl=64 time=${(Math.random() * 40 + 5).toFixed(1)} ms`);
                    if (++i >= 4) { clearInterval(loop); setTimeout(() => typeText('\n4 packets, 0% loss'), 300); }
                }, 500);
            }, 4); break;
        }
        case 'neofetch': {
            const up = Math.floor(performance.now() / 1000) + 's';
            appendOutput(`<pre style="color:var(--main-color);white-space:pre;font-family:monospace;line-height:1.2">
<span class="highlight">        ▄▄▄▄▄▄▄▄        </span>  <span class="bold">guest@hackerman</span>
<span class="highlight">      ▄██████████▄      </span>  ─────────────────
<span class="highlight">    ▄██████████████▄    </span>  OS      : HackermanOS v10.2
<span class="highlight">   ██████████████████   </span>  Kernel  : JS-Singularity
<span class="highlight">  ████████████████████  </span>  Shell   : hksh v10.2
<span class="highlight">  ████████████████████  </span>  Uptime  : ${up}
<span class="highlight">   ██████████████████   </span>  Theme   : ${document.body.className.replace('theme-', '')}
<span class="highlight">    ▀██████████████▀    </span>  Sound   : ${state.soundEnabled ? 'on' : 'off'}
<span class="highlight">      ▀██████████▀      </span>  Speed   : ${state.speed}
<span class="highlight">        ▀▀▀▀▀▀▀▀        </span>  Apps    : ${window.Apps ? Apps.running.size : 0}
                              Workspace : ${state.workspace}
                              XP      : ${Mission.xp}
</pre>`); break;
        }
        case 'weather': {
            if (args[0] === 'real') {
                typeText('🌦️ A obter...', async () => {
                    const w = await fetchWeatherReal(args[1] || 'Lisbon');
                    if (w) {
                        const emoji = w.weathercode < 3 ? '☀️' : w.weathercode < 50 ? '⛅' : w.weathercode < 70 ? '🌧️' : '❄️';
                        typeText(`${emoji} <span class="highlight">${escapeHtml(w.name)}, ${escapeHtml(w.country)}</span>\n🌡️  ${w.temperature}°C\n💨 ${w.windspeed} km/h`);
                    } else typeText('<span class="alert">Erro.</span>');
                });
            } else typeText(WEATHER_FAKE[rand(0, WEATHER_FAKE.length - 1)]);
            break;
        }
        case 'joke': typeText('😂 ' + JOKES[rand(0, JOKES.length - 1)]); break;
        case 'ip': typeText(`🌐 <span class="highlight">${rand(1,255)}.${rand(0,255)}.${rand(0,255)}.${rand(1,255)}</span>`); break;

        case 'scan': {
            const host = args[0];
            if (!host) { typeText('<span class="warn">scan &lt;host&gt;</span>'); break; }
            typeText(`🔍 A escanear ${escapeHtml(host)}...`, () => {
                const ports = [22, 80, 443, 3306, 8080, 1337]; let i = 0;
                const loop = setInterval(() => {
                    if (i >= ports.length) { clearInterval(loop); setTimeout(() => typeText('\n✅ Completo.'), 200); return; }
                    const open = Math.random() > 0.5;
                    appendOutput(`Porta ${ports[i].toString().padEnd(5)} → <span class="${open ? 'highlight' : 'dim'}">${open ? 'OPEN' : 'closed'}</span>`);
                    i++;
                }, 200);
            }, 4); break;
        }
        case 'decrypt': {
            const msg = args.join(' ');
            if (!msg) { typeText('<span class="warn">decrypt &lt;msg&gt;</span>'); break; }
            typeText('🔐 A desencriptar...', () => {
                const chars = '█▓▒░@#$%&*!?'; let it = 0;
                const lineEl = document.createElement('div'); lineEl.className = 'line'; outputEl.appendChild(lineEl);
                const iv = setInterval(() => {
                    let d = '';
                    for (let i = 0; i < msg.length; i++) d += i < it / 3 ? msg[i] : chars[rand(0, chars.length - 1)];
                    lineEl.innerHTML = `<span class="highlight">${d}</span>`;
                    if (++it / 3 >= msg.length) { clearInterval(iv); lineEl.innerHTML = `<span class="highlight">${escapeHtml(msg)}</span>`; typeText('\n🔓 Completo!'); }
                }, 40);
            }, 4); break;
        }
        case 'encrypt': {
            const msg = args.join(' ');
            if (!msg) { typeText('<span class="warn">encrypt &lt;msg&gt;</span>'); break; }
            try { typeText(`🔒 ${btoa(unescape(encodeURIComponent(msg)))}`); } catch (e) { typeText('<span class="alert">Erro.</span>'); }
            break;
        }
        case 'base64': {
            const mode = args[0], txt = args.slice(1).join(' ');
            if (!mode || !txt) { typeText('<span class="warn">base64 enc|dec &lt;txt&gt;</span>'); break; }
            try {
                if (mode === 'enc') typeText(`📤 ${btoa(unescape(encodeURIComponent(txt)))}`);
                else if (mode === 'dec') typeText(`📥 ${decodeURIComponent(escape(atob(txt)))}`);
                else typeText('<span class="warn">enc ou dec</span>');
            } catch (e) { typeText('<span class="alert">Erro.</span>'); }
            break;
        }
        case 'coffee': {
            appendOutput(`<pre style="color:var(--main-color)">\n       ( (\n        ) )\n     ........\n     |      |]\n     \\      /\n      \`----'</pre>`);
            typeText('☕ Café! 💪'); break;
        }

        case 'guess': state.guessGame = { number: rand(1, 100), tries: 0 }; inputEl.placeholder = '1-100 | sair'; typeText('🎮 Adivinha (1-100). Ou "sair".'); break;
        case 'snake': startSnake(); break;
        case 'pong': startPong(); break;
        case 'blackjack': startBlackjack(); break;
        case 'quiz': startQuiz(); break;

        case 'play': {
            typeText('🎵 A tocar...', null, 20);
            const n = ['♪','♫','♩','♬']; let i = 0;
            const iv = setInterval(() => { appendOutput(`<span class="accent">${n.map(() => n[rand(0, 3)]).join(' ')}</span>`, false); if (++i > 8) clearInterval(iv); }, 180);
            break;
        }
        case 'synth': {
            const mel = [{ n: 'C4', f: 261.63 }, { n: 'D4', f: 293.66 }, { n: 'E4', f: 329.63 }, { n: 'G4', f: 392 }, { n: 'A4', f: 440 }, { n: 'C5', f: 523.25 }];
            typeText('🎵 Escala...', () => {
                mel.forEach((m, i) => setTimeout(() => { appendOutput(`<span class="accent">♪ ${m.n} (${m.f} Hz)</span>`, false); window.playNote(m.f, 0.4); }, i * 350));
                setTimeout(() => typeText('\n🎼 Fim!'), mel.length * 350 + 500);
            }, 15); break;
        }
        case 'chart': {
            const chartEl = document.createElement('div'); chartEl.className = 'line'; outputEl.appendChild(chartEl);
            const bars = Array.from({ length: 20 }, () => Math.random()); let f = 0;
            const iv = setInterval(() => {
                let t = '<span class="highlight">📊 LIVE</span><br>';
                bars.forEach((b, i) => { const h = Math.floor(Math.abs(Math.sin((f + i) / 3)) * 20) + 1; t += `<span class="${h > 15 ? 'alert' : h > 10 ? 'warn' : 'accent'}">${'█'.repeat(h)}</span> ${h * 5}%<br>`; });
                chartEl.innerHTML = t; scrollBottom();
                if (++f > 30) { clearInterval(iv); typeText('<span class="dim">📊 Fim.</span>'); }
            }, 150); break;
        }
        case 'cpu': {
            if (state.cpuInterval) { clearInterval(state.cpuInterval); state.cpuInterval = null; if (state.cpuEl) state.cpuEl.innerHTML += '\n<span class="dim">⏹️ CPU parado.</span>'; state.cpuEl = null; break; }
            typeText('🖥️ Monitor ON. "cpu" para parar.');
            const c = document.createElement('div'); c.className = 'line'; outputEl.appendChild(c); state.cpuEl = c;
            state.cpuInterval = setInterval(() => {
                const cpu = rand(5, 95), mem = rand(20, 80);
                const bar = v => { const f = Math.round(v / 5); return '█'.repeat(f) + '░'.repeat(20 - f); };
                c.innerHTML = `CPU: [${bar(cpu)}] ${cpu}%\nRAM: [${bar(mem)}] ${mem}%\n🌡️ ${rand(40, 75)}°C  ⚡ ${rand(1, 5)}.${rand(0, 9)} GHz`;
                scrollBottom();
            }, 800); break;
        }
        case 'spy': {
            if (state.spyInterval) { clearInterval(state.spyInterval); state.spyInterval = null; typeText('🕵️ Parado.'); break; }
            typeText('🕵️ <span class="highlight">VIGILÂNCIA ON</span> (Ctrl+C ou "spy" para parar)');
            const ips = ['192.168.1.1','10.0.0.42','172.16.0.8','8.8.8.8','1.1.1.1'];
            state.spyInterval = setInterval(() => {
                appendOutput(`<span class="dim">[${new Date().toLocaleTimeString()}]</span> ${['TCP','UDP','HTTPS','DNS'][rand(0, 3)].padEnd(6)} ${ips[rand(0, 4)]}:${rand(1024, 65535)} ${Math.random() > 0.9 ? '<span class="alert">⚠️</span>' : ''}`, false);
            }, 600); break;
        }

        // ═══ AI (com memória) ═══
        case 'ai': {
            if (!window.AI) { typeText('<span class="alert">Módulo IA não carregado.</span>'); break; }
            if (args[0] === 'persona') {
                const p = args[1];
                if (AI.personalities[p]) { AI.personality = p; localStorage.setItem('hk_ai_pers', p); typeText(`🤖 Personalidade: <span class="highlight">${p.toUpperCase()}</span>`); }
                else typeText(`<span class="warn">${Object.keys(AI.personalities).join(', ')}</span>`);
                break;
            }
            if (args[0] === 'forget') { AI.forget(); typeText('🧹 Memória de IA limpa (mensagens + tópicos).'); break; }
            if (args[0] === 'topics') {
                if (!AI.topics || !AI.topics.length) typeText('<span class="dim">Sem tópicos guardados.</span>');
                else typeText(`🧠 Tópicos: <span class="accent">${AI.topics.join(', ')}</span>`);
                break;
            }
            const msg = args.join(' ');
            if (!msg) { typeText('<span class="warn">ai &lt;msg&gt; | ai persona &lt;nome&gt; | ai forget | ai topics</span>'); break; }
            typeText('<span class="dim">🤖 IA a pensar...</span>', async () => {
                const resp = await AI.think(msg);
                const safe = escapeHtml(resp).replace(/&lt;b&gt;/g, '<span class="accent">').replace(/&lt;\/b&gt;/g, '</span>');
                typeText(`<span class="accent">🤖 ${safe}</span>`, null, 20);
                Mission.track('ai2');
            });
            break;
        }

        case 'alias': {
            const m = args.join(' ').match(/^(\w+)=(.+)$/);
            if (!m) { typeText('<span class="warn">alias nome=comando</span>'); break; }
            state.aliases[m[1]] = m[2]; localStorage.setItem('hk_aliases', JSON.stringify(state.aliases));
            typeText(`✅ ${m[1]} → ${escapeHtml(m[2])}`); break;
        }
        case 'unalias': {
            if (state.aliases[args[0]]) { delete state.aliases[args[0]]; localStorage.setItem('hk_aliases', JSON.stringify(state.aliases)); typeText('🗑️ Removido.'); }
            else typeText('<span class="warn">Não existe.</span>'); break;
        }
        case 'aliases': {
            const keys = Object.keys(state.aliases);
            if (!keys.length) { typeText('<span class="dim">Nenhum.</span>'); break; }
            let t = '<span class="highlight">ALIASES:</span><br>';
            keys.forEach(k => t += `  <span class="accent">!${k}</span> → ${escapeHtml(state.aliases[k])}<br>`);
            typeText(t); break;
        }

        // ═══ HISTORY + SEARCH (IDEIA 4) ═══
        case 'history': {
            if (args[0] === 'search') {
                const q = args.slice(1).join(' ').toLowerCase();
                if (!q) { typeText('<span class="warn">history search &lt;termo&gt;</span>'); break; }
                const matches = state.history.filter(h => h.toLowerCase().includes(q));
                if (!matches.length) { typeText('<span class="dim">Sem resultados.</span>'); break; }
                let t = `<span class="highlight">🔍 "${escapeHtml(q)}" (${matches.length} resultados):</span><br>`;
                matches.slice(-20).forEach((c, i) => t += `  ${(i + 1).toString().padStart(3)}  ${escapeHtml(c)}<br>`);
                typeText(t, null, 3);
                break;
            }
            if (!state.history.length) { typeText('<span class="dim">Vazio.</span>'); break; }
            let t = '<span class="highlight">HISTÓRICO:</span><br>';
            state.history.slice(-20).forEach((c, i) => { t += `  ${(state.history.length - Math.min(20, state.history.length) + i + 1).toString().padStart(3)}  ${escapeHtml(c)}<br>`; });
            typeText(t, null, 3); break;
        }

        case 'palette': openPalette(); break;

        case 'snapshot': {
            const s = `\n┌────────────────────────────────────────┐\n│  HACKERMAN v10.2 SNAPSHOT              │\n├────────────────────────────────────────┤\n│  📅 ${new Date().toLocaleString('pt-PT').padEnd(35)}│\n│  🎨 Tema : ${document.body.className.replace('theme-', '').padEnd(27)}│\n│  📁 Dir  : ${state.currentDir.padEnd(27)}│\n│  🔊 Som  : ${(state.soundEnabled ? 'ON' : 'OFF').padEnd(27)}│\n│  ⭐ XP   : ${String(Mission.xp).padEnd(27)}│\n│  🖥️ WS   : ${String(state.workspace).padEnd(27)}│\n│  🪟 Apps : ${(window.Apps ? Apps.running.size : 0).toString().padEnd(27)}│\n└────────────────────────────────────────┘`;
            appendOutput(`<pre style="color:var(--main-color)">${s}</pre>`); toast('📸 Snapshot', 'accent'); break;
        }
        case 'fortune': typeText('🔮 ' + FORTUNES[rand(0, FORTUNES.length - 1)]); break;
        case 'roll': {
            const m = (args[0] || '1d6').match(/^(\d+)d(\d+)$/i);
            if (!m) { typeText('<span class="warn">roll 2d20</span>'); break; }
            const n = +m[1], f = +m[2];
            if (n > 100 || f > 1000) { typeText('<span class="alert">Valores muito grandes.</span>'); break; }
            const rolls = Array.from({ length: n }, () => rand(1, f));
            typeText(`🎲 ${n}d${f} → [${rolls.join(', ')}] = <span class="highlight">${rolls.reduce((a, b) => a + b, 0)}</span>`); break;
        }
        case 'calc': {
            const e = args.join(' ');
            if (!e || !/^[\d\s+\-*/().%]+$/.test(e)) { typeText('<span class="alert">Inválido.</span>'); break; }
            try { typeText(`= <span class="highlight">${Function('"use strict";return (' + e + ')')()}</span>`); }
            catch { typeText('<span class="alert">Erro.</span>'); } break;
        }
        case 'crypto': {
            const coin = (args[0] || 'bitcoin').toLowerCase();
            typeText(`🌐 A obter ${coin}...`, async () => {
                const d = await fetchCrypto(coin);
                if (!d) { typeText('<span class="alert">Inválida ou API em baixo.</span>'); return; }
                const ch = d.usd_24h_change?.toFixed(2);
                typeText(`💰 <span class="highlight">${coin.toUpperCase()}</span>\n💵 $${d.usd?.toLocaleString()}\n💶 €${d.eur?.toLocaleString()}\n${ch > 0 ? '📈' : '📉'} 24h: ${ch}%`);
            }); break;
        }
        case 'record': {
            if (args[0] === 'save') {
                const name = args[1] || `sessao-${Date.now()}.hksh`;
                if (!state.recorded.length) { typeText('<span class="warn">Nada gravado.</span>'); break; }
                const root = getNode('~');
                if (!root.children['scripts']) root.children['scripts'] = { type: 'dir', children: {} };
                root.children['scripts'].children[name] = { type: 'file', content: '# Sessão gravada\n' + state.recorded.join('\n') };
                saveFS(); updateFileCount();
                typeText(`💾 <span class="accent">~/scripts/${escapeHtml(name)}</span>`); break;
            }
            state.recording = !state.recording;
            if (state.recording) { state.recorded = []; typeText('🎬 <span class="alert">REC</span> ON'); }
            else typeText(`⏹️ Parado. ${state.recorded.length} comandos. "record save <nome>" guarda como script.`);
            break;
        }
        case 'replay': {
            if (!state.recorded.length) { typeText('<span class="warn">Nada gravado.</span>'); break; }
            typeText(`▶️ A reproduzir ${state.recorded.length} comandos...`);
            let i = 0;
            const iv = setInterval(() => {
                if (i >= state.recorded.length) { clearInterval(iv); typeText('⏹️ Fim.'); return; }
                handleCommand(state.recorded[i++]);
            }, 1200); break;
        }
        case 'export': {
            const blob = new Blob([JSON.stringify(window.FS, null, 2)], { type: 'application/json' });
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `hackerman-fs-${Date.now()}.json`; a.click();
            typeText('📤 Exportado!'); toast('Exportado', 'accent'); break;
        }
        case 'import': {
            try {
                const p = JSON.parse(args.join(' '));
                if (p['~']) { window.FS = p; saveFS(); updateFileCount(); typeText('📥 Importado!'); }
                else typeText('<span class="alert">Inválido.</span>');
            } catch { typeText('<span class="alert">JSON inválido.</span>'); } break;
        }
        case 'imgascii': { const fi = document.getElementById('file-input'); if (fi) fi.click(); typeText('🖼️ Abre seletor...'); break; }
        case 'png': captureAsPNG(); break;
        case 'gallery': {
            const G = {
                cat: ` /\\_/\\  \n( o.o ) \n > ^ <  `,
                skull: `   _____\n  /     \\\n | () () |\n  \\  ^  /\n   |||||\n   |||||`,
                rocket: `    /\\\n   /  \\\n  |    |\n  |NASA|\n  |    |\n /|    |\\\n/ |    | \\\n  |    |\n  |____|`,
                heart: `  **   **\n **** ****\n************\n **********\n  ********\n   ******\n    ****\n     **`,
            };
            if (!args[0]) { typeText(`🎪 Disponíveis: ${Object.keys(G).join(', ')}`); break; }
            if (G[args[0]]) appendOutput(`<pre style="color:var(--main-color)">${G[args[0]]}</pre>`);
            else typeText('<span class="alert">Não existe.</span>');
            break;
        }
        case 'dash': {
            const stats = window.AI ? AI.commandStats : {};
            const top = Object.entries(stats).sort((a, b) => b[1] - a[1]).slice(0, 5);
            const total = Object.values(stats).reduce((a, b) => a + b, 0);
            let t = '<span class="highlight">📊 DASHBOARD</span><br><br>';
            t += `  🕒 ${new Date().toLocaleString('pt-PT')}<br>`;
            t += `  🎨 Tema: ${document.body.className.replace('theme-', '')}<br>`;
            t += `  📁 Dir: ${state.currentDir}<br>`;
            t += `  ⭐ XP: ${Mission.xp}<br>`;
            t += `  🖥️ Workspace: ${state.workspace}<br>`;
            t += `  📝 Comandos: ${total}<br>`;
            t += `  📜 Histórico: ${state.history.length}<br>`;
            t += `  ⚡ Velocidade: ${state.speed}<br>`;
            t += `  🔊 Som: ${state.soundEnabled ? 'ON' : 'OFF'}<br>`;
            t += `  🪟 Apps: ${window.Apps ? Apps.running.size : 0}<br><br>`;
            if (top.length) {
                t += '<span class="accent">TOP:</span><br>';
                top.forEach(([cmd, count]) => { t += `  ${cmd.padEnd(12)} ${'▮'.repeat(Math.min(count, 15))} ${count}<br>`; });
            }
            typeText(t, null, 4); break;
        }
        case 'apps': {
            const list = window.Apps ? Object.entries(Apps.apps) : [];
            let t = '<span class="highlight">APPS:</span><br>';
            list.forEach(([id, app]) => { t += `  ${app.icon} <span class="accent">${id}</span> — ${app.name}<br>`; });
            typeText(t); break;
        }
        case 'open': {
            const id = args[0]?.toLowerCase();
            if (!id) { typeText('<span class="warn">open &lt;app&gt;</span>'); break; }
            if (id === 'terminal') { const tw = document.getElementById('terminal-window'); if (tw) { tw.classList.remove('minimized'); if (window.Apps) Apps.bringToFront(tw); } break; }
            const app = window.Apps?.apps?.[id];
            if (app?.open) app.open();
            else typeText(`<span class="alert">App '${escapeHtml(id)}' não existe.</span>`);
            break;
        }
        case 'players': { if (window.Apps) Apps.openChat(); break; }
        case 'tut': {
            typeText('🎓 <span class="highlight">TUTORIAL RÁPIDO</span>\n\n1. help — lista comandos\n2. missions — vê missões diárias\n3. theme cyberpunk — muda tema\n4. matrix — chuva verde\n5. snake — joga (dá XP!)\n6. ai olá — fala com IA (com memória!)\n7. script new hack.hksh — cria script\n8. script run hack.hksh — executa\n9. grep "API" — procura em ficheiros\n10. workspace 2 — muda workspace\n\nExperimenta! 🚀');
            break;
        }
        case 'exit': { typeText('👋 Até à próxima, hacker! Volta sempre.'); break; }

        // ═══ MISSÕES (IDEIA 3) ═══
        case 'missions': {
            if (args[0] === 'reset') {
                if (confirm('Resetar missões de hoje?')) { Mission.state.progress = {}; Mission.save(); typeText('🔄 Missões resetadas.'); }
                break;
            }
            typeText(Mission.render(), null, 4);
            break;
        }

        // ═══ HACKERSHELL (IDEIA BÓNUS) ═══
        case 'script': {
            const sub = (args[0] || '').toLowerCase();
            if (sub === 'list' || sub === 'ls') {
                const dir = getNode('~/scripts');
                if (!dir?.children || !Object.keys(dir.children).length) { typeText('<span class="dim">Nenhum script. "script new nome.hksh"</span>'); break; }
                let t = '<span class="highlight">📜 SCRIPTS (~/scripts/):</span><br>';
                Object.keys(dir.children).forEach(n => {
                    const size = (dir.children[n].content || '').split('\n').length;
                    t += `  <span class="accent">${escapeHtml(n)}</span> <span class="dim">(${size} linhas)</span><br>`;
                });
                typeText(t); break;
            }
            if (sub === 'new') {
                const name = args[1] || 'novo.hksh';
                if (!name.endsWith('.hksh')) { typeText('<span class="warn">Nome deve terminar em .hksh</span>'); break; }
                const root = getNode('~');
                if (!root.children['scripts']) root.children['scripts'] = { type: 'dir', children: {} };
                const sd = root.children['scripts'];
                if (!sd.children[name]) {
                    sd.children[name] = { type: 'file', content: '# Script novo — escreve comandos HackerShell\nprint "Olá do script!"\n# Exemplo:\n# for i in 1 2 3\n#   print "Passo $i"\n# end\n' };
                    saveFS(); updateFileCount();
                }
                state.currentDir = '~/scripts'; updatePrompt();
                handleCommand(`edit ${name}`);
                break;
            }
            if (sub === 'del' || sub === 'rm') {
                const name = args[1];
                const dir = getNode('~/scripts');
                if (!name || !dir?.children?.[name]) { typeText('<span class="alert">Não existe.</span>'); break; }
                delete dir.children[name]; saveFS(); updateFileCount();
                typeText(`🗑️ '${escapeHtml(name)}' removido.`); break;
            }
            if (sub === 'run' || sub === 'exec') {
                const name = args[1];
                if (!name) { typeText('<span class="warn">script run &lt;nome&gt; [args]</span>'); break; }
                Hksh.run(name, args.slice(2)); break;
            }
            typeText('<span class="warn">script list | new &lt;nome&gt; | run &lt;nome&gt; [args] | del &lt;nome&gt;</span>');
            break;
        }

        // ═══ GREP (IDEIA 4) ═══
        case 'grep': {
            let pattern = '', path = '~', listOnly = false, recursive = true;
            for (let i = 0; i < args.length; i++) {
                if (args[i] === '-l') listOnly = true;
                else if (args[i] === '-r') recursive = true;
                else if (args[i].startsWith('-')) continue;
                else if (!pattern) pattern = args[i];
                else path = args[i];
            }
            if (!pattern) { typeText('<span class="warn">grep [-l] "pattern" [path]</span>'); break; }
            const startNode = getNode(path);
            if (!startNode) { typeText('<span class="alert">Caminho não encontrado.</span>'); break; }
            const results = [];
            const searchIn = (node, basePath) => {
                if (!node.children) return;
                for (const [name, child] of Object.entries(node.children)) {
                    const fullPath = basePath === '~' ? `~/${name}` : `${basePath}/${name}`;
                    if (child.type === 'dir' && recursive) searchIn(child, fullPath);
                    else if (child.type === 'file' && child.content) {
                        const lines = child.content.split('\n');
                        const matches = lines.map((l, idx) => l.includes(pattern) ? { line: idx + 1, text: l } : null).filter(Boolean);
                        if (matches.length) results.push({ path: fullPath, matches });
                    }
                }
            };
            if (startNode.type === 'file') {
                const lines = (startNode.content || '').split('\n');
                const matches = lines.map((l, idx) => l.includes(pattern) ? { line: idx + 1, text: l } : null).filter(Boolean);
                if (matches.length) results.push({ path, matches });
            } else searchIn(startNode, path);
            if (!results.length) { typeText(`<span class="dim">Sem resultados para '${escapeHtml(pattern)}'.</span>`); break; }
            let t = '';
            if (listOnly) {
                results.forEach(r => t += `<span class="accent">${escapeHtml(r.path)}</span>\n`);
            } else {
                results.forEach(r => {
                    t += `<span class="highlight">🔍 ${escapeHtml(r.path)}</span>\n`;
                    r.matches.forEach(m => {
                        const highlighted = escapeHtml(m.text).replace(new RegExp(escapeHtml(pattern), 'gi'), (s) => `<span class="accent bold">${s}</span>`);
                        t += `  <span class="dim">${m.line}:</span> ${highlighted}\n`;
                    });
                    t += '\n';
                });
            }
            typeText(t, null, 3); break;
        }

        // ═══ FIND (IDEIA 4) ═══
        case 'find': {
            const pattern = args[0] || '*';
            const startPath = args[1] || state.currentDir;
            const startNode = getNode(startPath);
            if (!startNode) { typeText('<span class="alert">Caminho não encontrado.</span>'); break; }
            const re = new RegExp('^' + pattern.replace(/\./g, '\\.').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
            const found = [];
            const walk = (node, basePath) => {
                if (!node.children) return;
                for (const [name, child] of Object.entries(node.children)) {
                    const fullPath = basePath === '~' ? `~/${name}` : `${basePath}/${name}`;
                    if (re.test(name)) found.push({ path: fullPath, type: child.type });
                    if (child.type === 'dir') walk(child, fullPath);
                }
            };
            walk(startNode, startPath);
            if (!found.length) { typeText(`<span class="dim">Nenhum ficheiro para '${escapeHtml(pattern)}'.</span>`); break; }
            let t = `<span class="highlight">🔎 ${found.length} resultado(s) para "${escapeHtml(pattern)}":</span>\n`;
            found.forEach(f => {
                const icon = f.type === 'dir' ? '📁' : '📄';
                t += `  ${icon} ${escapeHtml(f.path)}\n`;
            });
            typeText(t, null, 3); break;
        }

        // ═══ WORKSPACES (IDEIA 5) ═══
        case 'workspace': {
            const n = parseInt(args[0]);
            if (!n || n < 1 || n > 3) { typeText('<span class="warn">workspace 1|2|3</span>'); break; }
            switchWorkspace(n);
            typeText(`🖥️ Workspace ${n} ativo.`);
            break;
        }
        case 'wmove': {
            const target = parseInt(args[0]);
            if (!target || target < 1 || target > 3) { typeText('<span class="warn">wmove 1|2|3</span>'); break; }
            const active = document.querySelector('.window.active');
            if (!active || active.dataset.app === 'terminal') { typeText('<span class="warn">Nenhuma janela ativa para mover.</span>'); break; }
            active.dataset.workspace = String(target);
            if (target !== state.workspace) active.style.display = 'none';
            typeText(`🖥️ Janela movida para workspace ${target}.`);
            if (window.Apps) Apps.updateTaskbar();
            break;
        }

        default:
            glitchEffect();
            typeText(`<span class="alert">Comando desconhecido: '${escapeHtml(mainCmd)}'.</span> Escreve 'help'.`);
    }
}

// ═══ TEMA EDITOR ═══
function openThemeEditor() {
    themeEditorOv.classList.add('active');
    renderThemeEditor('colors');
}
function renderThemeEditor(tab) {
    const body = document.getElementById('te-body'); if (!body) return;
    if (tab === 'colors') {
        const vars = ['--main-color', '--accent-color', '--alert-color', '--warn-color', '--dim-color', '--bg-color'];
        const labels = { '--main-color': 'Main', '--accent-color': 'Accent', '--alert-color': 'Alert', '--warn-color': 'Warning', '--dim-color': 'Dim', '--bg-color': 'Background' };
        body.innerHTML = vars.map(c => {
            let v = getComputedStyle(document.body).getPropertyValue(c).trim();
            if (!/^#[0-9a-fA-F]{6}$/.test(v)) v = '#00ff66';
            return `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--dim-color);align-items:center">
                <span style="color:var(--main-color)">${labels[c]}</span>
                <input type="color" data-var="${c}" value="${v}" style="background:transparent;border:none;width:60px;height:30px;cursor:pointer">
            </div>`;
        }).join('');
        body.querySelectorAll('input[type="color"]').forEach(inp => inp.addEventListener('input', () => document.body.style.setProperty(inp.dataset.var, inp.value)));
    } else if (tab === 'presets') {
        const themes = ['matrix','cyberpunk','ice','red','dracula','nord','gruvbox','tokyo','synthwave','solarized','monokai','ocean','forest','sunset','mono'];
        body.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:6px;padding:8px 0">` + themes.map(t => `<button class="te-preset" data-theme="${t}" style="background:transparent;border:1px solid var(--dim-color);color:var(--main-color);padding:8px 12px;border-radius:4px;cursor:pointer;font-family:var(--font-family);font-size:12px">${t}</button>`).join('') + `</div>`;
        body.querySelectorAll('.te-preset').forEach(b => b.addEventListener('click', () => {
            document.body.style.cssText = '';
            document.body.className = `theme-${b.dataset.theme}`;
            localStorage.setItem('hk_theme', b.dataset.theme);
            const el = document.getElementById('tb-theme'); if (el) el.textContent = b.dataset.theme.toUpperCase();
        }));
    } else if (tab === 'effects') {
        body.innerHTML = `<div style="color:var(--dim-color);padding:8px 0;font-size:13px;line-height:1.8">Usa no terminal:<br>• <span class="accent">matrix</span> — chuva<br>• <span class="accent">stars</span> — estrelas<br>• <span class="accent">sound</span> — som<br>• <span class="accent">speed slow|normal|turbo</span><br>• <span class="accent">focus</span> — modo foco</div>`;
    } else if (tab === 'export') {
        const styles = {};
        const cs = getComputedStyle(document.body);
        ['--main-color', '--accent-color', '--alert-color', '--warn-color', '--dim-color', '--bg-color'].forEach(c => { styles[c] = cs.getPropertyValue(c).trim(); });
        body.innerHTML = `<pre style="white-space:pre-wrap;font-family:monospace;font-size:12px;color:var(--main-color);padding:8px 0">${JSON.stringify(styles, null, 2)}</pre>`;
    }
}

// ═══ PALETA ═══
function openPalette() { paletteOv.classList.add('active'); paletteInput.value = ''; paletteInput.focus(); renderPalette(''); }
function renderPalette(query) {
    const q = query.toLowerCase();
    const matches = Object.keys(COMMANDS).filter(c => c.toLowerCase().includes(q));
    paletteRes.innerHTML = matches.slice(0, 12).map((c, i) => `<div class="palette-item" data-cmd="${c}" style="padding:8px 12px;cursor:pointer;border-bottom:1px solid var(--dim-color);${i === 0 ? 'background:rgba(0,255,102,0.1)' : ''}"><span class="highlight">${c}</span> <span class="dim">— ${COMMANDS[c]}</span></div>`).join('');
    paletteRes.querySelectorAll('.palette-item').forEach(el => el.addEventListener('click', () => { paletteOv.classList.remove('active'); handleCommand(el.dataset.cmd); }));
}

// ═══ PNG CAPTURE ═══
function captureAsPNG() {
    const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d');
    canvas.width = 1200; canvas.height = 800;
    const bg = getComputedStyle(document.body).backgroundColor || '#000';
    const fg = getComputedStyle(document.body).getPropertyValue('--main-color').trim() || '#00ff66';
    ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = fg; ctx.font = '13px monospace';
    const lines = outputEl.innerText.split('\n');
    let y = 30;
    lines.forEach(line => { if (y > canvas.height - 10) return; ctx.fillText(line.slice(0, 120), 20, y); y += 18; });
    canvas.toBlob(blob => {
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `terminal-${Date.now()}.png`; a.click();
        URL.revokeObjectURL(a.href);
    });
    toast('📸 PNG guardado', 'accent');
}

// ═══ TAB ═══
function handleTab() {
    const val = inputEl.value; if (!val) return;
    const parts = val.split(' '); const last = parts[parts.length - 1];
    if (parts.length === 1) {
        const matches = Object.keys(COMMANDS).filter(c => c.startsWith(last));
        if (matches.length === 1) inputEl.value = matches[0] + ' ';
        else if (matches.length > 1) typeText(`<span class="dim">${matches.join('  ')}</span>`);
    } else {
        const node = getNode(state.currentDir);
        if (node?.children) {
            const matches = Object.keys(node.children).filter(k => k.startsWith(last));
            if (matches.length === 1) { parts[parts.length - 1] = matches[0]; inputEl.value = parts.join(' '); }
            else if (matches.length > 1) typeText(`<span class="dim">${matches.join('  ')}</span>`);
        }
    }
}

// ═══ BOOT & INIT ═══
async function boot() {
    const lines = [
        'HACKERMAN OS v10.2 [SINGULARITY]',
        'Initializing neural core...',
        'Loading filesystem...',
        'Mounting security layers...',
        'Connecting to matrix...',
        'Loading missions...',
        'HackerShell ready.',
        'All systems online.',
    ];
    for (let i = 0; i < lines.length; i++) {
        if (bootText) bootText.innerHTML += lines[i] + '<br>';
        if (bootBar) bootBar.style.width = ((i + 1) / lines.length * 100) + '%';
        await new Promise(r => setTimeout(r, 250));
    }
    await new Promise(r => setTimeout(r, 400));
    if (bootScreen) {
        bootScreen.style.transition = 'opacity 0.5s';
        bootScreen.style.opacity = '0';
        setTimeout(() => bootScreen.remove(), 600);
    }
    initTerminal();
}

function initTerminal() {
    appendOutput(`<div class="ascii-art">${BANNER}</div>`);

    // Tema guardado
    const savedTheme = localStorage.getItem('hk_theme') || 'matrix';
    document.body.className = `theme-${savedTheme}`;
    const tbTheme = document.getElementById('tb-theme'); if (tbTheme) tbTheme.textContent = savedTheme.toUpperCase();

    try {
        const custom = JSON.parse(localStorage.getItem('hk_custom_theme') || 'null');
        if (custom) Object.entries(custom).forEach(([k, v]) => document.body.style.setProperty(k, v));
    } catch (e) {}

    // Indicadores
    const tkSound = document.getElementById('tk-sound'); if (tkSound) tkSound.textContent = state.soundEnabled ? 'ON' : 'OFF';
    const tkSpeed = document.getElementById('tk-speed'); if (tkSpeed) tkSpeed.textContent = state.speed.toUpperCase();
    updateXpDisplay();

    // Workspace indicator (criar se não existir)
    const tbRight = document.querySelector('.tb-right');
    if (tbRight && !document.getElementById('tb-workspace')) {
        const span = document.createElement('span');
        span.className = 'tb-item';
        span.id = 'tb-workspace';
        tbRight.insertBefore(span, tbRight.firstChild);
    }
    const wsInd = document.getElementById('tb-workspace');
    if (wsInd) wsInd.textContent = `🖥️ ${state.workspace}`;

    // Aplicar workspace inicial
    switchWorkspace(state.workspace);

    updatePrompt();
    updateFileCount();
    focusInput();

    if (window.Apps) Apps.init();

    // Relógio
    const updateClock = () => { const el = document.getElementById('tb-clock'); if (el) el.textContent = new Date().toLocaleTimeString('pt-PT'); };
    updateClock();
    setInterval(updateClock, 1000);

    // Partículas
    resizeParticles();
    renderParticles();
    window.addEventListener('resize', () => {
        resizeParticles();
        if (state.matrixActive) window.setupMatrix();
        if (state.starsActive) window.setupStars();
    });

    // Power
    const shutdownEl = document.getElementById('shutdown-screen');
    const tbPower = document.getElementById('tb-power');
    if (tbPower) {
        tbPower.addEventListener('click', () => {
            if (shutdownEl) {
                const text = document.getElementById('shutdown-text');
                if (text) text.textContent = 'A encerrar...';
                shutdownEl.classList.add('active');
                setTimeout(() => location.reload(), 2000);
            }
        });
    }
}

// ═══ EVENTOS ═══
inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !state.isTyping && !state.snakeGame && !state.pongGame) {
        e.preventDefault();
        const cmd = inputEl.value;
        inputEl.value = ''; ghostEl.textContent = '';
        if (cmd.trim()) handleCommand(cmd);
        else appendOutput(`<div><span class="prompt">${promptTextEl.textContent}</span></div>`);
        scrollBottom();
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (state.historyIndex > 0) { state.historyIndex--; inputEl.value = state.history[state.historyIndex] || ''; }
    } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (state.historyIndex < state.history.length - 1) { state.historyIndex++; inputEl.value = state.history[state.historyIndex] || ''; }
        else { state.historyIndex = state.history.length; inputEl.value = ''; }
    } else if (e.key === 'Tab') {
        e.preventDefault(); handleTab();
    } else if (e.ctrlKey && e.key === 'l') {
        e.preventDefault(); outputEl.innerHTML = '';
    } else if (e.ctrlKey && e.key === 'c') {
        e.preventDefault();
        Hksh.abort = true;
        if (state.spyInterval) { clearInterval(state.spyInterval); state.spyInterval = null; }
        if (state.cpuInterval) { clearInterval(state.cpuInterval); state.cpuInterval = null; state.cpuEl = null; }
        appendOutput('^C');
    } else if (e.ctrlKey && e.key === 'u') {
        e.preventDefault(); inputEl.value = ''; ghostEl.textContent = '';
    }
});

// Ghost text
inputEl.addEventListener('input', () => {
    const val = inputEl.value;
    ghostEl.style.left = val.length + 'ch';
    if (!val) { ghostEl.textContent = ''; return; }
    const parts = val.split(' ');
    if (parts.length === 1) {
        const match = Object.keys(COMMANDS).find(c => c.startsWith(val) && c !== val);
        ghostEl.textContent = match ? match.slice(val.length) : '';
    } else ghostEl.textContent = '';
});

// Atalhos globais
document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'k') {
        e.preventDefault();
        if (paletteOv.classList.contains('active')) paletteOv.classList.remove('active'); else openPalette();
    }
    if (e.ctrlKey && e.key === 't') {
        e.preventDefault();
        const tw = document.getElementById('terminal-window');
        if (tw) {
            tw.classList.toggle('minimized');
            if (!tw.classList.contains('minimized')) { if (window.Apps) Apps.bringToFront(tw); focusInput(); }
        }
    }
    if (e.altKey && ['1', '2', '3'].includes(e.key)) { e.preventDefault(); switchWorkspace(parseInt(e.key)); }
    if (e.key === 'Escape') {
        if (paletteOv.classList.contains('active')) paletteOv.classList.remove('active');
        if (themeEditorOv.classList.contains('active')) themeEditorOv.classList.remove('active');
        if (startMenuEl.classList.contains('active')) startMenuEl.classList.remove('active');
    }
});

if (paletteInput) {
    paletteInput.addEventListener('input', () => renderPalette(paletteInput.value));
    paletteInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') paletteOv.classList.remove('active');
        if (e.key === 'Enter') {
            const first = paletteRes.querySelector('.palette-item');
            if (first) { paletteOv.classList.remove('active'); handleCommand(first.dataset.cmd); }
        }
    });
}

document.querySelectorAll('.te-tab').forEach(t => t.addEventListener('click', () => {
    document.querySelectorAll('.te-tab').forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    renderThemeEditor(t.dataset.te);
}));
document.getElementById('te-close')?.addEventListener('click', () => themeEditorOv.classList.remove('active'));
document.getElementById('te-reset')?.addEventListener('click', () => { localStorage.removeItem('hk_theme'); localStorage.removeItem('hk_custom_theme'); location.reload(); });
document.getElementById('te-save')?.addEventListener('click', () => {
    const styles = {};
    const cs = getComputedStyle(document.body);
    ['--main-color', '--accent-color', '--alert-color', '--warn-color', '--dim-color', '--bg-color'].forEach(c => { styles[c] = cs.getPropertyValue(c).trim(); });
    localStorage.setItem('hk_custom_theme', JSON.stringify(styles));
    toast('💾 Tema guardado!', 'success');
    themeEditorOv.classList.remove('active');
});

const tkStart = document.getElementById('tk-start');
if (tkStart) tkStart.addEventListener('click', () => startMenuEl.classList.toggle('active'));
document.addEventListener('click', (e) => {
    if (startMenuEl && startMenuEl.classList.contains('active') && !startMenuEl.contains(e.target) && e.target !== tkStart) startMenuEl.classList.remove('active');
});

document.getElementById('sm-lock')?.addEventListener('click', () => { startMenuEl.classList.remove('active'); toast('🔒 Bloqueado (simulação)', 'warn'); });
document.getElementById('sm-restart')?.addEventListener('click', () => location.reload());
document.getElementById('sm-shutdown')?.addEventListener('click', () => {
    const shutdownEl = document.getElementById('shutdown-screen');
    if (shutdownEl) {
        const text = document.getElementById('shutdown-text'); if (text) text.textContent = 'A encerrar...';
        shutdownEl.classList.add('active'); setTimeout(() => location.reload(), 2000);
    }
});

const fileInput = document.getElementById('file-input');
if (fileInput) {
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files?.[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const w = 60, h = Math.round(img.height / img.width * w * 0.5);
                const c = document.createElement('canvas'); c.width = w; c.height = h;
                const cx = c.getContext('2d'); cx.drawImage(img, 0, 0, w, h);
                const data = cx.getImageData(0, 0, w, h).data;
                const chars = ' .:-=+*#%@'; let out = '';
                for (let y = 0; y < h; y++) {
                    for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; const g = (data[i] + data[i + 1] + data[i + 2]) / 3; out += chars[Math.floor(g / 255 * (chars.length - 1))]; }
                    out += '\n';
                }
                appendOutput(`<pre style="color:var(--main-color);font-size:8px;line-height:1">${out}</pre>`);
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

window.addEventListener('load', boot);