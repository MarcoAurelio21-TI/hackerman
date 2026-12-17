# 🔥 Hackerman Singularity Terminal v10.2

Terminal web retro-futurista com janelas flutuantes, IA com memória,
missões diárias, HackerShell (.hksh), workspaces, snap de janelas e muito mais — HTML/CSS/JS puro.

## 🚀 Quick Start

Abre `index.html` num browser moderno. Sem build, sem servidor, sem dependências.
index.html → estrutura da UI
style.css → temas + estilos
script.js → motor principal (comandos, jogos, FS, missões, HackerShell)
ai.js → módulo de IA (memória + OpenAI/Gemini)
apps.js → gestor de janelas + apps visuais + music player + snap

text

## ⌨️ Atalhos Globais

| Atalho | Ação |
|--------|------|
| `Ctrl+L` | Limpa ecrã |
| `Ctrl+K` | Paleta de comandos |
| `Ctrl+T` | Mostra/esconde terminal |
| `Ctrl+C` | Cancela operação (spy/cpu/scripts) |
| `Ctrl+U` | Apaga linha |
| `Alt+1/2/3` | Muda workspace |
| `Tab` | Autocompleta comando/ficheiro |
| `↑` / `↓` | Histórico |
| `Esc` | Fecha overlays |

## 📜 Comandos

### 🧭 Sistema
help Lista todos os comandos
about Sobre o desenvolvedor
skills Competências técnicas
projects Projetos
banner Logótipo ASCII
clear Limpa ecrã (Ctrl+L)
date Data e hora
whoami Quem sou eu
echo <texto> Repete texto
exit Despedida

text

### 🎨 Temas & Efeitos
theme <nome> Muda tema (15 disponíveis)
themes Editor visual de temas
matrix Toggle chuva Matrix
stars Toggle campo de estrelas
sound Toggle som de teclado
speed <modo> slow | normal | turbo
turbo Alterna velocidade turbo
focus Modo foco (esconde UI)

text

**Temas:** `matrix`, `cyberpunk`, `ice`, `red`, `dracula`, `nord`, `gruvbox`, `tokyo`, `synthwave`, `solarized`, `monokai`, `ocean`, `forest`, `sunset`, `mono`

### 📁 Sistema de Ficheiros
ls Lista ficheiros
cd <dir> Muda diretório (cd .. | cd ~)
pwd Diretório atual
tree Árvore de ficheiros
cat <ficheiro> Mostra conteúdo
mkdir <nome> Cria pasta
touch <nome> Cria ficheiro vazio
rm <nome> Apaga
edit <ficheiro> Editor inline (:w :q :wq :show)
export Exporta FS em JSON
import {json} Importa FS

text

### 🔍 Pesquisa (NOVO v10.2)
grep "pattern" Procura em todos os ficheiros
grep -l "pattern" Lista só ficheiros (sem conteúdo)
grep "pattern" ~/dir Procura numa pasta específica
find ".md" Lista ficheiros por padrão
find ".txt" ~/scripts Procura por padrão numa pasta
history search <termo> Filtra histórico

text

### 🎯 Missões + XP (NOVO v10.2)
missions Vê missões diárias + XP total
missions reset (re)inicia missões de hoje

text

Missões diárias (resetam à meia-noite):
- 🎨 Mudar 3 temas diferentes (+50 XP)
- 🐍 Snake score 5 (+100 XP)
- 🤖 Falar 2x com a IA (+30 XP)
- 🧠 Completar 1 quiz (+80 XP)
- 📄 Criar 3 ficheiros/pastas (+40 XP)

**XP total** aparece no topbar como `⭐ N` e é persistido em localStorage.

### 📜 HackerShell (.hksh) (NOVO v10.2)
script list Lista scripts em ~/scripts/
script new nome.hksh Cria e abre editor
script run nome.hksh Executa
script run nome.hksh arg1 arg2 Com argumentos
script del nome.hksh Apaga

text

**Sintaxe da linguagem:**
comentário
nome=valor Atribuição
print "texto 
v
a
r
"
O
u
t
p
u
t
c
o
m
i
n
t
e
r
p
o
l
a
c
\c
a
~
o
s
l
e
e
p
500
P
a
u
s
a
(
m
s
)
i
f
var"Outputcominterpola 
c
\c
​
  
a
~
 osleep500Pausa(ms)ifx == 10 Condicional
print "dez"
else
print "outro"
endif
for i in 1 2 3 Loop sobre lista
print "Passo 
i
"
e
n
d
w
h
i
l
e
i"endwhilex < 5 Loop enquanto verdadeiro
x=$x+1
end

text

**Variáveis especiais:** `$1`, `$2`, … `$@` (todos os args).

**Comandos do terminal funcionam dentro do script** — qualquer linha que não seja `print/sleep/if/for/while/atribuição` é executada como comando normal.

**Exemplo (`~/scripts/hello.hksh`):**
print "Olá do HackerShell!"
for i in 1 2 3
print "Passo $i"
end
print "Fim!"

text

**Gravar sessão como script:**
record # inicia gravação
ls # comando 1
theme cyberpunk # comando 2
record # para
record save demo.hksh # guarda em ~/scripts/demo.hksh
script run demo.hksh # reexecuta

text

### 🖥️ Workspaces (NOVO v10.2)
workspace 1 Muda para workspace 1 (Alt+1)
workspace 2 Muda para workspace 2 (Alt+2)
workspace 3 Muda para workspace 3 (Alt+3)
wmove 2 Move janela ativa para workspace 2

text

3 workspaces independentes. Cada janela pertence a um workspace. O indicador `🖥️ N` no topbar é clicável (cicla 1→2→3→1).

### 🎮 Jogos
guess Adivinha (1-100) — "sair" cancela
snake Snake (WASD/setas, Q sai) — dá XP!
pong Pong (W/S, Q sai)
blackjack Blackjack (hit / stand / sair)
quiz Quiz de programação (5 perguntas) — dá XP!

text

### 💰 APIs Reais
crypto <coin> Preço real (bitcoin, ethereum, solana, dogecoin,
cardano, polkadot, ripple, litecoin)
weather real Tempo real de Lisboa
weather real <cidade> Tempo real de outra cidade
weather Tempo fake (offline)

text

### 🤖 IA (com memória — MELHORADO v10.2)
ai <mensagem> Fala com a IA
ai persona <nome> Muda personalidade
ai forget Limpa memória (mensagens + tópicos)
ai topics Lista tópicos guardados

text

**Personalidades:** `wise`, `sarcastic`, `hacker`, `philosopher`, `teacher`

**Memória de tópicos:** A IA extrai e guarda tópicos automaticamente:
ai gosto de python
→ 🤖 Anotado: python. Continua...

ai uso react
→ 🤖 Anotado: react. Continua...

ai o que sabes sobre mim?
→ 🤖 Sei que falaste de: python, react. 🧠

text

Deteta padrões: "gosto de X", "uso X", "odeio X", "prefiro X", "trabalho com X".

> Configura API key (OpenAI ou Gemini) em **Definições → IA**.
> Sem key, usa respostas locais com memória de tópicos.

### 🎵 Som & Síntese
synth Escala de notas com som
play Melodia ASCII animada
coffee Café ASCII

text

### 📊 Monitorização
cpu Monitor CPU em tempo real (toggle)
chart Gráfico animado
spy Vigilância fake (toggle)
ping <host> Ping a um host
scan <host> Scan de portas
ip IP fake
neofetch Info do sistema
snapshot Snapshot do sistema
dash Dashboard com estatísticas

text

### 🔐 Criptografia
encrypt <msg> Encripta em base64
decrypt <msg> Efeito de desencriptação
base64 enc <txt> Codifica base64
base64 dec <b64> Descodifica base64
sudo <cmd> Tenta root (falha sempre 😎)

text

### 🧮 Utilidades
calc <expr> Calculadora (ex: calc 2+2*3)
roll <NdM> Lança dados (ex: roll 2d20)
fortune Frase de sabedoria
joke Piada de programador
gallery [nome] Galeria ASCII (cat, skull, rocket, heart)

text

### 📜 Histórico & Aliases
history Últimos 20 comandos
history search <termo> Filtra histórico
alias nome=cmd Cria atalho
unalias nome Remove atalho
aliases Lista atalhos
!nome Executa atalho

text

### 🎬 Sessão
record Grava sessão (toggle)
record save <nome> Guarda gravação como script .hksh
replay Reproduz gravação
imgascii Imagem → ASCII
png Screenshot do terminal em PNG

text

### 🪟 Apps Visuais
apps Lista as apps disponíveis
open <nome> Abre app
players Chat multiplayer
palette Paleta de comandos (Ctrl+K)
tut Tutorial interativo

text

## 🪟 Apps Visuais

| App | Descrição |
|-----|-----------|
| ⌨️ **Terminal** | Este terminal |
| 📁 **Ficheiros** | Explorador visual (com pasta scripts) |
| 📝 **Editor** | Editor de código JS com execução |
| 🌐 **Navegador** | Fetch de URLs (limitado por CORS) |
| 🎵 **Música** | Piano + **Music Player com playlist** (NOVO) |
| ⚙️ **Definições** | Tema, velocidade, som, IA, wipe |
| 🔐 **Cofre** | Passwords encriptadas |
| 💬 **Chat** | Multiplayer via BroadcastChannel |
| 📅 **Calendário** | Calendário do mês |
| 📊 **Analytics** | Gráfico de comandos mais usados |

## 🎵 Music Player (NOVO v10.2)

Na app **Música**:
- Piano clicável (9 notas)
- **Player com playlist**: Mario, Star Wars, Happy, Sad, Beethoven
- Controlos: ⏮ ⏸/▶️ ⏭
- **Barra de progresso em ASCII**: `[████████░░░░░░░░░░░░] 45%`
- Clica no nome da track para a tocar diretamente

## 🪟 Snap de Janelas (NOVO v10.2)

Ao arrastar uma janela:
- **Borda esquerda** → snap para metade esquerda
- **Borda direita** → snap para metade direita
- **Topo** → maximizar
- Preview visual pulsante mostra onde vai encaixar

## 🎨 Editor de Temas (comando `themes`)

- **Cores** — altera variáveis CSS individualmente
- **Efeitos** — atalhos para matrix/stars/sound/speed/focus
- **Presets** — aplica um dos 15 temas
- **Exportar** — JSON das cores atuais
- **Reset** — volta ao matrix
- **Guardar** — persiste tema custom

## 💾 Persistência (localStorage)

| Chave | Conteúdo |
|-------|----------|
| `hk_fs_v5` | FS virtual |
| `hk_history` | Últimos 100 comandos |
| `hk_aliases` | Aliases |
| `hk_theme` | Tema atual |
| `hk_custom_theme` | Tema custom |
| `hk_sound`, `hk_speed` | Preferências |
| `hk_vault` | Cofre encriptado |
| `hk_ai_pers`, `hk_ai_key`, `hk_ai_provider` | Config IA |
| `hk_ai_memory` | Memória IA (últimas 50) |
| `hk_ai_topics` | **Tópicos extraídos (NOVO)** |
| `hk_cmd_stats` | Estatísticas de comandos |
| `hk_mission_state` | **Missões + progresso do dia (NOVO)** |
| `hk_xp` | **XP total (NOVO)** |
| `hk_workspace` | **Workspace atual (NOVO)** |

## 🆕 Novidades v10.2

- ✅ **Missões diárias + XP** (gamificação com 3 missões/dia, reset à meia-noite)
- ✅ **HackerShell (.hksh)** — mini-linguagem com `if/for/while/print/sleep`, variáveis, args
- ✅ **grep / find** no FS virtual
- ✅ **history search <termo>**
- ✅ **Workspaces** (Alt+1/2/3) + `workspace` / `wmove` + indicador clicável no topbar
- ✅ **Snap de janelas** (esquerda/direita/maximizar) com preview pulsante
- ✅ **Music Player** com playlist + barra de progresso ASCII
- ✅ **IA com memória de tópicos** ("gosto de X", "uso X") + `ai forget` + `ai topics`
- ✅ **`record save <nome>`** — grava sessão como script HackerShell
- ✅ Terminal estático com drag/resize/close funcionais
- ✅ Start menu populado com apps + pesquisa
- ✅ Botão X do terminal minimiza (Ctrl+T reabrir)
- ✅ `!alias` executa atalhos
- ✅ Histórico ↑/↓ corrigido
- ✅ `typeText` com fila
- ✅ `cpu`/`spy` com cleanup
- ✅ Memory leak de drag/resize resolvido
- ✅ Janela em fecho não bloqueia reabertura
- ✅ API com timeout + `r.ok`
- ✅ Jogos completos
- ✅ Editor de temas, paleta, PNG capture
- ✅ Boot sequence com progresso
- ✅ Ghost text alinhado

## 🐛 Bugs Conhecidos

- Navegador não funciona com sites sem CORS
- Chat multiplayer só entre abas do mesmo browser
- Cofre usa base64 + password (não é cripto forte — demo)
- `imgascii` pode falhar em imagens grandes
- HackerShell: `while` tem safety limit de 1000 iterações
- HackerShell: `evalCond` só suporta comparações simples (`==`, `!=`, `>`, `<`, `>=`, `<=`, `and`, `or`, `not`)

## 📝 Licença

MIT — usa, modifica, distribui. Feito com 💚 e muitos bugs corrigidos.

---

**Hackerman v10.2** — *Singularity Edition* 🚀
