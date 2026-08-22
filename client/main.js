// Archipelago client for Boulette
let Archipelago = null;
let apClient = null;
let apConnected = false;

let isMuted = localStorage.getItem('boulette_muted') === 'true';

const sounds = {
    level: new Audio('sound effect/level.wav'),
    item: new Audio('sound effect/item.wav'),
    miss: new Audio('sound effect/miss.wav'),
    gameover: new Audio('sound effect/gameover.wav')
};

let state = {
    distance: 1,
    maxDistance: 50,
    currentBalls: 1,
    maxBalls: 1,
    bestDistance: 0,
    strengthTraining: 0,
    precisionTraining: 0,
    lowGravity: 0,
    lynxEye: 0,
    luck: 0,
    extraBalls: 0,
    paperScraps: 0,
    checkpoints: 0,
    isThrowing: false,
    currentStep: 'strength',
    strengthCursorPos: 0,
    precisionCursorPos: 0,
    strengthDirection: 1,
    precisionDirection: 1,
    strengthTarget: { top: 120, height: 60, yTop: 90, yHeight: 120 },
    precisionTarget: { left: 120, width: 60, yLeft: 90, yWidth: 120 },
    isSolo: false,
    isDebug: false,
    soloItems: [],
    soloPool: [],
    isPaused: false,
    processedItemsCount: 0,
    telemetryHistory: [],
    gameStarted: false,
    checkedLocations: new Set(),
    allReceivedItems: [],
    lastItemIndex: -1,
    pendingInventoryUpdate: false,
    pendingResumeLevel: null,
    msgQueue: [],
    isShowingMsg: false,
    reconnectTimer: null
};

const ITEM_MAP = {
    8000000: "Victory",
    8000001: "Strength Training",
    8000002: "Precision Training",
    8000003: "Low Gravity",
    8000004: "Lynx Eye",
    8000005: "Luck",
    8000006: "Extra Ball",
    8000007: "Paper Scrap",
    8000008: "Checkpoint"
};

const throwBtn = document.getElementById('throw-btn');
const soloBtn = document.getElementById('solo-btn');
const connectBtn = document.getElementById('connect-btn');
const resetBtn = document.getElementById('reset-btn');
const muteBtn = document.getElementById('mute-btn');
const gameContainer = document.getElementById('game-container');

function playSound(name) {
    if (isMuted) return;
    if (sounds[name]) {
        sounds[name].currentTime = 0;
        sounds[name].play().catch(e => console.log('Audio blocked:', e));
    }
}

function updateMuteUI() {
    if (muteBtn) {
        muteBtn.textContent = isMuted ? '🔇' : '🔊';
        muteBtn.classList.toggle('muted', isMuted);
    }
}

if (muteBtn) {
    updateMuteUI();
    muteBtn.addEventListener('click', () => {
        isMuted = !isMuted;
        localStorage.setItem('boulette_muted', isMuted.toString());
        updateMuteUI();
        muteBtn.blur();
    });
}

function updateStatsUI() {
    const distEl = document.getElementById('dist-val');
    const ballsEl = document.getElementById('balls-val');
    const bestEl = document.getElementById('best-val');
    const cpEl = document.getElementById('cp-val');
    const currentCp = getActiveCheckpoint();
    
    if (distEl) distEl.textContent = `${state.distance}m`;
    if (ballsEl) ballsEl.textContent = `${state.currentBalls} / ${state.maxBalls}`;
    if (bestEl) bestEl.textContent = `${state.bestDistance}m`;
    if (cpEl) cpEl.textContent = `Checkpoint: ${currentCp}m`;
}

function updateAPStatus(connected, connecting = false) {
    const indicators = [
        { dot: 'ap-status-dot', text: 'ap-status-text' },
        { dot: 'ap-status-dot-top', text: 'ap-status-text-top' }
    ];
    
    indicators.forEach(ids => {
        const dot = document.getElementById(ids.dot);
        const text = document.getElementById(ids.text);
        if (!dot || !text) return;
        
        if (state.isSolo || state.isDebug) {
            dot.className = `status-indicator`;
            dot.style.backgroundColor = '#64748b'; // Gray for offline
            text.textContent = 'Offline';
            return;
        }

        if (connecting) {
            dot.className = `status-indicator`;
            dot.style.backgroundColor = 'var(--accent)';
            text.textContent = 'Connecting...';
        } else {
            dot.className = `status-indicator ${connected ? 'status-connected' : 'status-disconnected'}`;
            dot.style.backgroundColor = '';
            text.textContent = connected ? 'Connected' : 'Disconnected';
        }
    });
}

function updateTargetZones() {
    const baseG = Math.max(6, (53.2 - (state.distance * 0.88)) * 0.7);
    const gPct = Math.max(6, baseG * (1 + state.lowGravity * 0.15));
    const pPct = Math.max(6, baseG * (1 + state.lynxEye * 0.15));
    const yS = gPct * 2.2, yP = pPct * 2.2;

    state.strengthTarget = { height: gPct, top: 50 - (gPct/2), yHeight: yS, yTop: 50 - (yS/2) };
    state.precisionTarget = { width: pPct, left: 50 - (pPct/2), yWidth: yP, yLeft: 50 - (yP/2) };
    
    const sg = document.getElementById('strength-green'), sy = document.getElementById('strength-yellow');
    if (sg) { sg.style.height = `${gPct}%`; sg.style.top = `${state.strengthTarget.top}%`; }
    if (sy) { sy.style.height = `${yS}%`; sy.style.top = `${state.strengthTarget.yTop}%`; }
    
    const pg = document.getElementById('precision-green'), py = document.getElementById('precision-yellow');
    if (pg) { pg.style.width = `${pPct}%`; pg.style.left = `${state.precisionTarget.left}%`; }
    if (py) { py.style.width = `${yP}%`; py.style.left = `${state.precisionTarget.yLeft}%`; }
}

function showMessage(text, duration = 1500, priority = false) {
    if (priority) state.msgQueue.unshift({ text, duration });
    else state.msgQueue.push({ text, duration });
    processMessageQueue();
}

function processMessageQueue() {
    if (state.isShowingMsg || state.msgQueue.length === 0) return;
    
    state.isShowingMsg = true;
    const msg = state.msgQueue.shift();
    const overlay = document.getElementById('msg-overlay');
    const content = document.getElementById('msg-content');
    if (!overlay || !content) return;
    
    content.textContent = msg.text;
    overlay.style.display = 'flex';
    state.isPaused = true;
    
    setTimeout(() => {
        overlay.style.display = 'none';
        state.isPaused = false;
        state.isShowingMsg = false;
        processMessageQueue();
    }, msg.duration);
}

function addLog(msg, type = 'system') {
    const content = document.getElementById('chat-log');
    if (!content) return;
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    
    if (typeof msg === 'string') {
        entry.textContent = msg;
    } else if (Array.isArray(msg)) {
        // Handle Archipelago JSON segments
        msg.forEach(part => {
            const span = document.createElement('span');
            let text = part.text || "";
            
            if (part.type === 'player_id' && apClient) {
                const pid = Number(text);
                text = apClient.players.alias(pid);
                span.className = 'ap-player';
            } else if (part.type === 'item_id') {
                const itemId = Number(text);
                const player = Number(part.player || 0);
                const game = (apClient && player) ? apClient.players.game(player) : 'Boulette';
                
                let resolvedName = (apClient && apClient.dataPackage) ? apClient.items.name(game, itemId) : "";
                if (!resolvedName || resolvedName.startsWith('Item ')) {
                    // Fallback: search all games in datapackage
                    if (apClient && apClient.dataPackage) {
                        for (const g in apClient.dataPackage.games) {
                            const n = apClient.items.name(g, itemId);
                            if (n && !n.startsWith('Item ')) { resolvedName = n; break; }
                        }
                    }
                    resolvedName = ITEM_MAP[itemId] || resolvedName || text;
                }
                text = resolvedName;
                
                const flags = part.flags || 0;
                if (flags & 1) span.className = 'ap-item-progression';
                else if (flags & 2) span.className = 'ap-item-useful';
                else if (flags & 4) span.className = 'ap-item-trap';
                else span.className = 'ap-item-normal';
            } else if (part.type === 'location_id') {
                const locId = Number(text);
                const player = Number(part.player || 0);
                const game = (apClient && player) ? apClient.players.game(player) : 'Boulette';
                
                let resolvedName = (apClient && apClient.dataPackage) ? apClient.locations.name(game, locId) : "";
                if (!resolvedName || resolvedName.startsWith('Location ')) {
                    // Fallback: search all games in datapackage
                    if (apClient && apClient.dataPackage) {
                        for (const g in apClient.dataPackage.games) {
                            const n = apClient.locations.name(g, locId);
                            if (n && !n.startsWith('Location ')) { resolvedName = n; break; }
                        }
                    }
                    if (!resolvedName || resolvedName.startsWith('Location ')) {
                        if (locId >= 8000001 && locId <= 8000050) resolvedName = `Level ${locId - 8000000}`;
                        else resolvedName = resolvedName || text;
                    }
                }
                text = resolvedName;
                span.className = 'ap-location';
            }
 else {
                span.className = 'ap-text';
            }
            
            span.textContent = text;
            entry.appendChild(span);
        });
    }
    
    content.appendChild(entry);
    if (content.children.length > 100) content.removeChild(content.firstChild);
    content.scrollTop = content.scrollHeight;
}

function saveState() {
    // 1. Connection inputs (convenience)
    const apConfig = { 
        host: document.getElementById('ap-host')?.value || '', 
        slot: document.getElementById('ap-slot')?.value || '' 
    };
    localStorage.setItem('boulette_ap_config', JSON.stringify(apConfig));

    // 2. Solo Mode persistence ONLY
    if (state.isSolo && state.gameStarted) {
        const soloData = {
            distance: state.distance,
            bestDistance: state.bestDistance,
            soloItems: state.soloItems,
            soloPool: state.soloPool,
            checkedLocations: Array.from(state.checkedLocations)
        };
        localStorage.setItem('boulette_solo_state', JSON.stringify(soloData));
    }
}

function loadState() {
    // Restore connection convenience fields
    const savedConfig = localStorage.getItem('boulette_ap_config');
    if (savedConfig) {
        try {
            const config = JSON.parse(savedConfig);
            if (config.host && document.getElementById('ap-host')) document.getElementById('ap-host').value = config.host;
            if (config.slot && document.getElementById('ap-slot')) document.getElementById('ap-slot').value = config.slot;
        } catch (e) { console.error("Config load failed", e); }
    }

    // Restore Solo Mode state if it exists
    const savedSolo = localStorage.getItem('boulette_solo_state');
    if (savedSolo) {
        try {
            const data = JSON.parse(savedSolo);
            if (data.soloPool && data.soloPool.length > 0) {
                state.isSolo = true;
                state.gameStarted = true;
                state.bestDistance = data.bestDistance || 0;
                state.soloPool = data.soloPool || [];
                state.soloItems = data.soloItems || [];
                state.checkedLocations = new Set(data.checkedLocations || []);
                
                // Find highest level passed from checked locations
                let maxPassed = 0;
                state.checkedLocations.forEach(id => {
                    if (id >= 8000001 && id <= 8000050) {
                        const lvl = id - 8000000;
                        if (lvl > maxPassed) maxPassed = lvl;
                    }
                });
                
                // Process items to have accurate checkpoint count
                handleItems([], 0);
                
                // Calculate checkpoint resumption floor based on progress
                if (maxPassed > 0) {
                    state.distance = maxPassed + 1;
                    state.distance = getActiveCheckpoint();
                } else {
                    state.distance = 1;
                }
                
                // Refill balls to full capacity for new run attempt
                state.currentBalls = state.maxBalls;
                
                // Hide menu overlay and activate throw
                const overlay = document.getElementById('menu-overlay');
                if (overlay) overlay.style.display = 'none';
                const badge = document.getElementById('solo-badge');
                if (badge) badge.style.display = 'block';
                if (throwBtn) {
                    throwBtn.disabled = false;
                    throwBtn.textContent = "Throw!";
                }
                updateAPStatus(false);
                addLog(`Solo game restored at Checkpoint ${state.distance}m (Progress: ${maxPassed}m)`, "success");
            }
        } catch (e) {
            console.error("Solo load failed", e);
        }
    }
}

function handleItems(items, index = 0) {
    const oldMax = state.maxBalls;
    if (state.isSolo) {
        state.allReceivedItems = state.soloItems.map(name => ({ item: name }));
    } else {
        state.allReceivedItems.splice(index, state.allReceivedItems.length - index, ...items);
    }

    state.strengthTraining = state.precisionTraining = state.lowGravity = state.lynxEye = state.luck = state.extraBalls = state.paperScraps = state.checkpoints = 0;
    
    state.allReceivedItems.forEach(item => {
        let name = "";
        if (state.isSolo) {
            name = item.item;
        } else {
            const itemId = Number(item.item);
            // Always try ITEM_MAP first for Boulette items to ensure reliability
            name = ITEM_MAP[itemId];
            if (!name && apClient && apClient.dataPackage) {
                name = apClient.items.name('Boulette', itemId);
            }
            if (!name) name = `Item ${itemId}`;
        }

        if (name) {
            const n = name.toLowerCase();
            if (n.includes('extra ball')) state.extraBalls++;
            else if (n.includes('strength training')) state.strengthTraining++;
            else if (n.includes('precision training')) state.precisionTraining++;
            else if (n.includes('low gravity')) state.lowGravity++;
            else if (n.includes('lynx eye')) state.lynxEye++;
            else if (n.includes('luck')) state.luck++;
            else if (n.includes('paper scrap')) state.paperScraps++;
            else if (n.includes('checkpoint')) state.checkpoints++;
        }
    });
    state.maxBalls = 1 + state.extraBalls;
    if (state.maxBalls > oldMax) {
        state.currentBalls += (state.maxBalls - oldMax);
    }
    state.currentBalls = Math.min(state.currentBalls, state.maxBalls);
    
    if (state.allReceivedItems.length > state.processedItemsCount) {
        state.pendingInventoryUpdate = true;
    }
    state.processedItemsCount = state.allReceivedItems.length;
    
    updateStatsUI();
    updateInventoryUI();
    updateTargetZones();

    if (state.pendingResumeLevel !== null && state.allReceivedItems.length > 0) {
        const maxLevel = state.pendingResumeLevel;
        state.distance = maxLevel + 1;
        const floor = getActiveCheckpoint();
        state.distance = floor;
        addLog(`Resuming from level ${state.distance} (Progress: ${maxLevel}m)`, "system");
        state.pendingResumeLevel = null;
        updateStatsUI();
        updateTargetZones();
    }
}

function updateInventoryUI() {
    const map = { strength: 'strengthTraining', precision: 'precisionTraining', gravity: 'lowGravity', lynx: 'lynxEye', luck: 'luck', checkpoint: 'checkpoints' };
    for (const [id, key] of Object.entries(map)) {
        const el = document.getElementById(`inv-${id}`);
        if (el) el.textContent = `${state[key]}/${id === 'checkpoint' ? 4 : 6}`;
    }
}

function success() {
    const locId = 8000000 + state.distance;
    const locName = `Level ${state.distance}`;
    const isNew = !state.checkedLocations.has(locId);
    
    console.log(`Success at ${state.distance}m. locId: ${locId}, isNew: ${isNew}, checkedCount: ${state.checkedLocations.size}`);
    
    // Basket animation
    const basket = document.getElementById('basket');
    if (basket) {
        basket.classList.remove('basket-hit');
        // Force reflow
        void basket.offsetWidth;
        basket.classList.add('basket-hit');
    }
    
    if (isNew) {
        playSound('item');
        addLog(`Success at ${state.distance}m! Found something new!`, "success");
    } else {
        playSound('level');
        addLog(`Success at ${state.distance}m!`, "success");
    }

    if (state.isSolo) {
        if (isNew) {
            state.checkedLocations.add(locId);
            const item = state.soloPool[state.distance - 1];
            if (item) {
                state.soloItems.push(item);
                addLog(`Solo: Found ${item}!`, "item");
                handleItems([], 0);
            }
        }
    } else if (apConnected && apClient) {
        apClient.locations.check(locName);
        // Optimistic update
        state.checkedLocations.add(locId);
    }
    state.distance++;
    if (state.distance > state.bestDistance) state.bestDistance = state.distance - 1;
    state.currentBalls = state.maxBalls;
    if (state.distance > 50) {
        showMessage("VICTORY!", 5000);
        if (!state.isSolo && apConnected && apClient) apClient.socket.send(JSON.stringify([{ cmd: 'StatusUpdate', status: 30 }]));
        state.distance = 50;
    }
    saveState();
    updateStatsUI(); updateTargetZones();
}

function fail() {
    state.currentBalls--;
    addLog(`Miss at ${state.distance}m`, "fail");
    if (state.currentBalls <= 0) {
        playSound('gameover');
        const cp = getActiveCheckpoint();
        showMessage(`GAME OVER! Back to ${cp}m`, 2500);
        state.distance = Math.max(1, cp);
        state.currentBalls = state.maxBalls;
        saveState();
    } else {
        playSound('miss');
        showMessage("Missed!");
    }
    updateStatsUI(); updateTargetZones();
}

function getActiveCheckpoint() {
    if (state.checkpoints >= 4 && state.distance > 40) return 40;
    if (state.checkpoints >= 3 && state.distance > 30) return 30;
    if (state.checkpoints >= 2 && state.distance > 20) return 20;
    if (state.checkpoints >= 1 && state.distance > 10) return 10;
    return 1;
}

function executeThrow() {
    const ball = document.getElementById('paper-ball');
    ball.classList.add('throwing');
    const sP = state.strengthCursorPos * 100, pP = state.precisionCursorPos * 100;
    const sH = sP >= state.strengthTarget.top && sP <= (state.strengthTarget.top + state.strengthTarget.height);
    const pH = pP >= state.precisionTarget.left && pP <= (state.precisionTarget.left + state.precisionTarget.width);
    const sY = sP >= state.strengthTarget.yTop && sP <= (state.strengthTarget.yTop + state.strengthTarget.yHeight);
    const pY = pP >= state.precisionTarget.yLeft && pP <= (state.precisionTarget.yLeft + state.precisionTarget.yWidth);

    setTimeout(() => {
        ball.classList.remove('throwing');
        state.isThrowing = false;
        let outcome = (sH && pH) ? 'success' : 'fail';
        if (outcome === 'fail' && ((sH && (pY && !pH)) || (pH && (sY && !sH)))) {
            if (state.luck > 0 && Math.random() * 100 < (state.luck * 10)) outcome = 'lucky';
        }
        
        if (outcome === 'success') success();
        else if (outcome === 'lucky') { playSound('success'); showMessage("Lucky!", 400); success(); }
        else fail();
        
        // Ensure inventory is up to date after each try
        if (!state.isSolo && apConnected && apClient) {
            apClient.sync();
        }
        
        state.currentStep = 'strength';
        if (state.pendingInventoryUpdate && !state.isPaused) {
            showMessage("INVENTORY UPDATED", 1000);
            state.pendingInventoryUpdate = false;
        }
    }, 800);
}

function gameLoop() {
    if (state.gameStarted && !state.isThrowing && !state.isPaused) {
        const speed = (0.026 + (state.distance * 0.00096)) * 1.5;
        if (state.currentStep === 'strength') {
            const s = speed * Math.max(0.2, 1 - (state.strengthTraining * 0.1));
            state.strengthCursorPos += s * state.strengthDirection;
            if (state.strengthCursorPos >= 1 || state.strengthCursorPos <= 0) state.strengthDirection *= -1;
            document.getElementById('strength-cursor').style.top = `${state.strengthCursorPos * 100}%`;
        } else if (state.currentStep === 'precision') {
            const p = speed * Math.max(0.2, 1 - (state.precisionTraining * 0.1));
            state.precisionCursorPos += p * state.precisionDirection;
            if (state.precisionCursorPos >= 1 || state.precisionCursorPos <= 0) state.precisionDirection *= -1;
            document.getElementById('precision-cursor').style.left = `${state.precisionCursorPos * 100}%`;
        }
    }
    requestAnimationFrame(gameLoop);
}

document.addEventListener('DOMContentLoaded', () => { loadState(); updateStatsUI(); updateTargetZones(); gameLoop(); });

function canPassLevel(inv, level) {
    const counts = {
        "Strength Training": 0, "Precision Training": 0, "Low Gravity": 0,
        "Lynx Eye": 0, "Luck": 0, "Extra Ball": 0, "Checkpoint": 0
    };
    inv.forEach(i => { if (counts[i] !== undefined) counts[i]++; });

    const b_speed = (0.026 + level * 0.00096) * 1.5;
    const b_size = Math.max(6.0, (53.2 - level * 0.88) * 0.7);

    const s_speed = b_speed * Math.max(0.2, 1.0 - counts["Strength Training"] * 0.1) * 100;
    const p_speed = b_speed * Math.max(0.2, 1.0 - counts["Precision Training"] * 0.1) * 100;
    
    // Luck increases effective success window by adding chance in yellow zone
    const luckFactor = 1.0 + (0.12 * counts["Luck"]);
    const s_size = Math.max(6.0, b_size * (1.0 + counts["Low Gravity"] * 0.15)) * luckFactor;
    const p_size = Math.max(6.0, b_size * (1.0 + counts["Lynx Eye"] * 0.15)) * luckFactor;

    const s_win = s_size / s_speed;
    const p_win = p_size / p_speed;
    const min_win = Math.min(s_win, p_win);

    const single_p = Math.min(0.99, Math.max(0.01, min_win / 10.0));
    const total_p = 1.0 - Math.pow(1.0 - single_p, 1 + counts["Extra Ball"]);

    if (total_p < 0.6) return false;

    // Checkpoint Pacing
    if (level >= 11 && level <= 20 && counts["Checkpoint"] < 1) return false;
    if (level >= 21 && level <= 30 && counts["Checkpoint"] < 2) return false;
    if (level >= 31 && level <= 40 && counts["Checkpoint"] < 3) return false;
    if (level >= 41 && level <= 50 && counts["Checkpoint"] < 4) return false;

    return true;
}

soloBtn.addEventListener('click', () => {
    state.isSolo = true; 
    state.gameStarted = true; 
    state.distance = 1; 
    state.currentBalls = state.maxBalls = 1;
    state.checkedLocations.clear();
    state.allReceivedItems = [];
    state.soloItems = [];
    
    // --- Pool generation (all 49 slots at once) ---
    const pool = Array(49).fill(null);

    // Step 1: Pre-place 1 Checkpoint per decade zone to guarantee pacing
    // This fixes the bug where the logical fill could run out of empty slots
    // before reaching a Checkpoint in the shuffled array.
    const zones = [[0, 9], [10, 19], [20, 29], [30, 39]];
    zones.forEach(([start, end]) => {
        let slot;
        do { slot = start + Math.floor(Math.random() * (end - start + 1)); }
        while (pool[slot] !== null);
        pool[slot] = "Checkpoint";
    });

    // Step 2: Shuffle the remaining non-checkpoint items
    const remainingItems = [
        ...Array(6).fill("Strength Training"),
        ...Array(6).fill("Precision Training"),
        ...Array(6).fill("Low Gravity"),
        ...Array(6).fill("Lynx Eye"),
        ...Array(6).fill("Luck"),
        ...Array(4).fill("Extra Ball")
    ];
    for (let i = remainingItems.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [remainingItems[i], remainingItems[j]] = [remainingItems[j], remainingItems[i]];
    }

    // Step 3: Logical Fill — enforce canPassLevel (60% rule) level by level.
    // At each level, currentInv reflects exactly what is already in pool[0..level-1].
    // Pre-placed checkpoints are already visible here, so pacing is always satisfied.
    for (let level = 1; level <= 49; level++) {
        const currentInv = [];
        for (let i = 0; i < level; i++) {
            if (pool[i] !== null) currentInv.push(pool[i]);
        }

        while (!canPassLevel(currentInv, level) && remainingItems.length > 0) {
            const emptyIndices = [];
            for (let i = 0; i < level; i++) if (pool[i] === null) emptyIndices.push(i);

            if (emptyIndices.length === 0) break;

            const item = remainingItems.shift();
            const targetIdx = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
            pool[targetIdx] = item;
            currentInv.push(item);
        }
    }

    // Step 4: Fill remaining empty slots with leftover items, then Paper Scraps
    for (let i = 0; i < 49; i++) {
        if (pool[i] === null) {
            pool[i] = remainingItems.length > 0 ? remainingItems.shift() : "Paper Scrap";
        }
    }

    state.soloPool = pool;
    state.soloItems = [];
    
    document.getElementById('menu-overlay').style.display = 'none';
    document.getElementById('solo-badge').style.display = 'block';
    throwBtn.disabled = false; 
    throwBtn.textContent = "Throw!";
    
    addLog("Solo Mode Active (Logical Distribution)", "success"); 
    handleItems([], 0); 
    saveState();
    updateStatsUI(); 
    updateTargetZones();
    updateAPStatus(false);
    soloBtn.blur();
});

async function connectToArchipelago() {
    if (apConnected) return;
    
    if (!Archipelago) {
        const module = await import('./archipelago.js');
        Archipelago = module.default || module;
    }

    const host = document.getElementById('ap-host').value.trim();
    const slot = document.getElementById('ap-slot').value.trim();
    const pass = document.getElementById('ap-pass').value.trim();
    
    if (!host || !slot) {
        addLog("Host and Slot Name are required", "fail");
        return;
    }

    if (state.reconnectTimer) {
        clearTimeout(state.reconnectTimer);
        state.reconnectTimer = null;
    }

    updateAPStatus(false, true);
    addLog(`Connecting to ${host}...`, "system");
    
    if (apClient) apClient.disconnect();
    apClient = Archipelago.createClient();
    
    apClient.addListener('Connected', (data) => {
        apConnected = true; 
        state.gameStarted = true; 
        updateAPStatus(true);
        document.getElementById('menu-overlay').style.display = 'none';
        document.getElementById('solo-badge').style.display = 'none';
        throwBtn.disabled = false; throwBtn.textContent = "Throw!";
        addLog(`Connected to Archipelago as ${data.name || slot}`, "success");
        
        // Synchronize checked locations
        let maxLevel = 0;
        state.checkedLocations.clear();
        state.pendingResumeLevel = null;
        if (data.checked_locations) {
            data.checked_locations.forEach(id => {
                state.checkedLocations.add(id);
                if (id >= 8000001 && id <= 8000050) {
                    const level = id - 8000000;
                    if (level > maxLevel) maxLevel = level;
                }
            });
        }
        
        // Synchronize items
        if (data.items) {
            handleItems(data.items, 0);
        }
        
        // Mark progress for resumption once items are fully processed
        if (maxLevel > 0) {
            state.pendingResumeLevel = maxLevel;
            // Trigger resume logic without clearing items
            if (state.allReceivedItems.length > 0) {
                handleItems([], state.allReceivedItems.length); // Append nothing at the end to trigger logic
            } else {
                handleItems([], 0); 
            }
        }
        
        // Ensure full balls on connection
        state.maxBalls = 1 + state.extraBalls;
        state.currentBalls = state.maxBalls;
        
        saveState();
        updateStatsUI();
        updateTargetZones();
    });
    
    apClient.addListener('Disconnected', () => {
        apConnected = false;
        updateAPStatus(false);
        addLog("Disconnected from server. Reconnecting in 10s...", "system");
        state.reconnectTimer = setTimeout(connectToArchipelago, 10000);
    });

    apClient.addListener('RoomUpdate', (packet) => {
        if (packet.checked_locations) {
            packet.checked_locations.forEach(id => state.checkedLocations.add(id));
        }
    });

    apClient.addListener('ReceivedItems', (packet) => {
        handleItems(packet.items, packet.index);
    });
    
    apClient.addListener('PrintJSON', (packet) => {
        if (packet.data) addLog(packet.data, 'item');
        else if (packet.text) addLog(packet.text, 'item');
    });

    apClient.addListener('Log', (msg, type) => {
        addLog(msg, type);
    });
    
    try {
        const parts = host.split(':');
        const h = parts[0] || 'localhost', p = parseInt(parts[1]) || 38281;
        await apClient.connect({ hostname: h, port: p, game: 'Boulette', name: slot, password: pass, items_handling: 7 });
    } catch (e) { 
        apConnected = false;
        updateAPStatus(false);
        addLog(`Connection failed: ${e.message}`, "fail"); 
        if (!state.reconnectTimer) {
            state.reconnectTimer = setTimeout(connectToArchipelago, 10000);
        }
    }
}

connectBtn.addEventListener('click', () => {
    connectToArchipelago();
    connectBtn.blur();
});

// Support Enter key on Archipelago connection inputs
['ap-host', 'ap-slot', 'ap-pass'].forEach(id => {
    const input = document.getElementById(id);
    if (input) {
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                connectToArchipelago();
            }
        });
    }
});

throwBtn.addEventListener('click', () => { handleThrowAction(); throwBtn.blur(); });

if (gameContainer) {
    gameContainer.addEventListener('click', (e) => {
        // Prevent click if menu overlay is open
        const overlay = document.getElementById('menu-overlay');
        if (overlay && overlay.style.display !== 'none') return;
        handleThrowAction();
    });
}

window.addEventListener('keydown', (e) => { 
    if (e.code === 'Space') { 
        if (document.activeElement.tagName === 'BUTTON' || document.activeElement.tagName === 'INPUT') return; 
        e.preventDefault(); 
        handleThrowAction(); 
    } 
});

function handleThrowAction() {
    if (state.isPaused || !state.gameStarted) return;
    if (state.currentStep === 'strength') state.currentStep = 'precision';
    else if (state.currentStep === 'precision') { state.isThrowing = true; state.currentStep = 'idle'; executeThrow(); }
}

resetBtn.addEventListener('click', () => { 
    state.distance = getActiveCheckpoint(); 
    state.currentBalls = state.maxBalls; 
    updateStatsUI(); updateTargetZones(); 
    resetBtn.blur();
});


