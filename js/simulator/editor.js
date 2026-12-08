// ============================================================
// Circuitify Simulator — Editor Engine
// Full canvas-based circuit simulator with multi-file tabs,
// HTML5 drag-and-drop, smooth component dragging, and Ctrl-pan.
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
    // ========================================
    // CANVAS SETUP
    // ========================================
    const canvas = document.getElementById('sim-canvas');
    const ctx = canvas.getContext('2d');

    // ========================================
    // ACTIVE CIRCUIT STATE
    // (synced with whichever tab is active)
    // ========================================
    const state = {
        components: [],
        wires: [],
        selectedComponentIds: [],
        selectedWireId: null,
        selectedWireIds: [],

        // Active canvas tool ('pan' = left-drag pans empty canvas, 'lasso' = freehand selection)
        activeTool: 'pan',

        // Simulation
        isRunning: true,
        simSpeedHz: 10,
        tickCount: 0,

        // Canvas viewport
        zoom: 1.0,
        panX: 40,
        panY: 40,
        gridSize: 20,
        snapToGrid: true,

        // Pan interaction
        isPanning: false,
        panMoved: false,
        panDownX: 0,
        panDownY: 0,
        panStartX: 0,
        panStartY: 0,
        panStartedOnEmpty: false,

        // Component drag interaction (total-displacement approach)
        isDraggingComponents: false,
        dragMouseStartX: 0,
        dragMouseStartY: 0,
        dragOrigPositions: {},  // { compId: {x, y} }

        // Wire drawing
        wireStartPin: null,
        mouseWorldX: 0,
        mouseWorldY: 0,

        // Box, Lasso & Right-Drag selection
        isBoxSelecting: false,
        boxSelectStart: { x: 0, y: 0 },
        boxSelectCurrent: { x: 0, y: 0 },
        isLassoSelecting: false,
        lassoPoints: [],
        isRightDragSelecting: false,
        rightDragMoved: false,
        rightDragDownX: 0,
        rightDragDownY: 0,
        rightDragStartWorld: { x: 0, y: 0 },
        rightDragShift: false,
        suppressNextContextMenu: false,

        // Undo / Redo
        history: [],
        historyIndex: -1,
        maxHistory: 40,

        // Theme & Truth Table
        theme: (() => {
            const saved = localStorage.getItem('circuitflow_theme') || localStorage.getItem('circuitflow_sim_theme') || 'light';
            if (saved === 'system') {
                return (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
            }
            return saved;
        })(),
        truthMode: 'circuit', // 'circuit' or 'gate'
        gridStyle: localStorage.getItem('circuitflow_canvas_grid') || 'dots',
        highlightedIslandIdx: -1
    };

    // Clipboard for Ctrl+C / Ctrl+V
    let clipboard = null;

    // Keyboard modifier tracking
    let ctrlDown = false;
    let spaceDown = false;

    // ========================================
    // MULTI-FILE TAB SYSTEM
    // ========================================
    let tabs = [];
    let activeTabId = null;
    let nextTabId = 1;

    function getNextCircuitName() {
        let maxNum = 0;
        tabs.forEach(t => {
            const m = t.name.match(/^Circuit\s+(\d+)$/i);
            if (m) {
                const n = parseInt(m[1], 10);
                if (n > maxNum) maxNum = n;
            }
        });
        return `Circuit ${maxNum + 1}`;
    }

    function createTab(name) {
        const tab = {
            id: nextTabId++,
            name: name || getNextCircuitName(),
            cloudId: null,
            description: '',
            isPublic: false,
            components: [],
            wires: [],
            selectedComponentIds: [],
            selectedWireId: null,
            selectedWireIds: [],
            zoom: 1.0,
            panX: 40,
            panY: 40,
            isRunning: true,
            simSpeedHz: 10,
            tickCount: 0,
            history: [],
            historyIndex: -1
        };
        tabs.push(tab);
        return tab;
    }

    function addNewTab(name) {
        saveCurrentTabState();
        const newTab = createTab(name);
        loadTabState(newTab.id);
        renderTabs();
        updateInspector();
        updateStats();
        updateSimControls();
        const zoomLabel = document.getElementById('zoom-label');
        if (zoomLabel) zoomLabel.textContent = `${Math.round(state.zoom * 100)}%`;
        showToast(`Created ${newTab.name}`);
        return newTab;
    }

    function saveCurrentTabState() {
        const tab = tabs.find(t => t.id === activeTabId);
        if (!tab) return;
        tab.components = state.components;
        tab.wires = state.wires;
        tab.selectedComponentIds = [...state.selectedComponentIds];
        tab.selectedWireId = state.selectedWireId;
        tab.selectedWireIds = [...state.selectedWireIds];
        tab.zoom = state.zoom;
        tab.panX = state.panX;
        tab.panY = state.panY;
        tab.isRunning = state.isRunning;
        tab.simSpeedHz = state.simSpeedHz;
        tab.tickCount = state.tickCount;
        tab.history = state.history;
        tab.historyIndex = state.historyIndex;
    }

    function loadTabState(tabId) {
        const tab = tabs.find(t => t.id === tabId);
        if (!tab) return;
        state.components = tab.components;
        state.wires = tab.wires;
        state.selectedComponentIds = [...tab.selectedComponentIds];
        state.selectedWireId = tab.selectedWireId;
        state.selectedWireIds = [...(tab.selectedWireIds || [])];
        state.zoom = tab.zoom;
        state.panX = tab.panX;
        state.panY = tab.panY;
        state.isRunning = tab.isRunning;
        state.simSpeedHz = tab.simSpeedHz;
        state.tickCount = tab.tickCount;
        state.history = tab.history;
        state.historyIndex = tab.historyIndex;
        activeTabId = tabId;
    }

    function switchTab(tabId) {
        if (tabId === activeTabId) return;
        saveCurrentTabState();
        loadTabState(tabId);
        renderTabs();
        updateInspector();
        updateStats();
        updateSimControls();
        document.getElementById('zoom-label').textContent = `${Math.round(state.zoom * 100)}%`;
    }

    function closeTab(tabId) {
        if (tabs.length <= 1) return;
        const idx = tabs.findIndex(t => t.id === tabId);
        tabs.splice(idx, 1);
        if (activeTabId === tabId) {
            const newIdx = Math.min(idx, tabs.length - 1);
            loadTabState(tabs[newIdx].id);
        }
        renderTabs();
        updateInspector();
        updateStats();
    }

    function renderTabs() {
        const container = document.getElementById('tab-bar');
        if (!container) return;
        container.innerHTML = '';

        tabs.forEach(tab => {
            const el = document.createElement('div');
            el.className = `tab-pill${tab.id === activeTabId ? ' active' : ''}`;

            const nameSpan = document.createElement('span');
            nameSpan.className = 'tab-name';
            nameSpan.textContent = tab.name;
            if (tab.cloudId) {
                el.title = 'Linked to Cloud Project (double-click to rename)';
                const dot = document.createElement('span');
                dot.className = 'w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0';
                dot.title = 'Cloud synced project';
                el.appendChild(dot);
            }
            nameSpan.addEventListener('click', () => switchTab(tab.id));
            nameSpan.addEventListener('dblclick', (e) => {
                e.stopPropagation();
                const input = document.createElement('input');
                input.type = 'text';
                input.value = tab.name;
                input.className = 'tab-rename-input';
                nameSpan.replaceWith(input);
                input.focus();
                input.select();
                const finish = async () => {
                    const nextName = input.value.trim();
                    if (nextName && nextName !== tab.name) {
                        tab.name = nextName;
                        renderTabs();
                        if (tab.cloudId && window.CircuitFlowAuth?.getCurrentUser?.() && window.CircuitFlowProject?.updateCircuit) {
                            await window.CircuitFlowProject.updateCircuit(tab.cloudId, { name: nextName });
                        }
                    } else {
                        renderTabs();
                    }
                };
                input.addEventListener('blur', finish);
                input.addEventListener('keydown', (ke) => {
                    if (ke.key === 'Enter') finish();
                    if (ke.key === 'Escape') { renderTabs(); }
                });
            });
            el.appendChild(nameSpan);

            if (tabs.length > 1) {
                const closeBtn = document.createElement('button');
                closeBtn.className = 'tab-close';
                closeBtn.innerHTML = '&times;';
                closeBtn.title = 'Close Tab';
                closeBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    closeTab(tab.id);
                });
                el.appendChild(closeBtn);
            }

            container.appendChild(el);
        });

        // "+" add tab button
        const addBtn = document.createElement('button');
        addBtn.className = 'tab-add-btn';
        addBtn.textContent = '+';
        addBtn.title = 'New Circuit Tab';
        addBtn.addEventListener('click', () => {
            addNewTab();

        });
        container.appendChild(addBtn);
    }

    // ========================================
    // COMPONENT DEFINITIONS (clean set only)
    // ========================================
    const COMPONENT_SPECS = {
        SWITCH: { title: 'Toggle Switch', inputs: 0, outputs: 1, width: 64, height: 42 },
        BUTTON: { title: 'Push Button', inputs: 0, outputs: 1, width: 64, height: 42 },

        AND: { title: 'AND Gate', inputs: 2, outputs: 1, width: 80, height: 50 },
        OR: { title: 'OR Gate', inputs: 2, outputs: 1, width: 80, height: 50 },
        NOT: { title: 'NOT Inverter', inputs: 1, outputs: 1, width: 70, height: 40 },
        NAND: { title: 'NAND Gate', inputs: 2, outputs: 1, width: 84, height: 50 },
        NOR: { title: 'NOR Gate', inputs: 2, outputs: 1, width: 84, height: 50 },
        XOR: { title: 'XOR Gate', inputs: 2, outputs: 1, width: 84, height: 50 },
        XNOR: { title: 'XNOR Gate', inputs: 2, outputs: 1, width: 88, height: 50 },
        BUFFER: { title: 'Buffer', inputs: 1, outputs: 1, width: 70, height: 40 },

        MUX: { title: '2:1 Multiplexer (MUX)', inputs: 3, outputs: 1, width: 84, height: 68 },
        DEMUX: { title: '1:2 Demultiplexer (DEMUX)', inputs: 2, outputs: 2, width: 84, height: 68 },

        LED: { title: 'LED Light', inputs: 1, outputs: 0, width: 50, height: 50 },

        // Annotations & Documentation
        TEXT: { title: 'Text Label', inputs: 0, outputs: 0, width: 140, height: 34, isAnnotation: true },
        NOTE_BOX: { title: 'Note Box', inputs: 0, outputs: 0, width: 220, height: 130, isAnnotation: true },
        SECTION_FRAME: { title: 'Section Frame', inputs: 0, outputs: 0, width: 320, height: 200, isAnnotation: true }
    };

    // ========================================
    // THEME MANAGEMENT (System / Light / Dark Mode)
    // ========================================
    function applyTheme(newTheme) {
        let effective = newTheme;
        if (newTheme === 'system') {
            effective = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
        }
        state.theme = effective === 'dark' ? 'dark' : 'light';
        try {
            localStorage.setItem('circuitflow_sim_theme', newTheme);
            if (newTheme === 'system' || newTheme === 'dark' || newTheme === 'light') {
                localStorage.setItem('circuitflow_theme', newTheme);
            }
        } catch (_) {}

        const isDark = state.theme === 'dark';
        document.documentElement.classList.toggle('dark', isDark);
        document.documentElement.setAttribute('data-theme', state.theme);

        const sunIcon = document.getElementById('theme-icon-sun');
        const moonIcon = document.getElementById('theme-icon-moon');
        const label = document.getElementById('theme-label');
        if (sunIcon) sunIcon.classList.toggle('hidden', isDark);
        if (moonIcon) moonIcon.classList.toggle('hidden', !isDark);
        if (label) label.textContent = isDark ? 'Dark' : 'Light';
        if (typeof window.syncThemeSwitchers === 'function') {
            window.syncThemeSwitchers();
        }
        updateInspector();
        render();
    }
    window.applySimTheme = applyTheme;

    function toggleTheme() {
        applyTheme(state.theme === 'dark' ? 'light' : 'dark');
        showToast(`Switched to ${state.theme === 'dark' ? 'Dark' : 'Light'} Mode`);
    }

    // ========================================
    // TOAST & MODAL HELPERS
    // ========================================
    function showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const toast = document.createElement('div');
        toast.className = `pointer-events-auto px-4 py-2.5 rounded-xl text-xs font-semibold text-white shadow-xl flex items-center gap-2 transition-all transform translate-y-2 opacity-0 border ${type === 'success'
            ? 'bg-emerald-900/90 border-emerald-500 text-emerald-200'
            : 'bg-rose-900/90 border-rose-500 text-rose-200'
            }`;
        toast.innerHTML = `<span>${message}</span>`;
        container.appendChild(toast);
        requestAnimationFrame(() => {
            toast.classList.remove('translate-y-2', 'opacity-0');
        });
        setTimeout(() => {
            toast.classList.add('opacity-0', 'translate-y-2');
            setTimeout(() => toast.remove(), 300);
        }, 2800);
    }

    function openModal(id) {
        const el = document.getElementById(id);
        if (el) el.classList.remove('hidden');
    }

    function closeModal(id) {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    }

    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.target.closest('.fixed').classList.add('hidden');
        });
    });

    // ========================================
    // COMPONENT & WIRE DATA FACTORY
    // ========================================
    function createComponent(type, x, y) {
        const spec = COMPONENT_SPECS[type];
        if (!spec) return null;

        const comp = {
            id: 'comp_' + Math.random().toString(36).substr(2, 9),
            type: type,
            label: '',
            x: state.snapToGrid ? Math.round(x / state.gridSize) * state.gridSize : x,
            y: state.snapToGrid ? Math.round(y / state.gridSize) * state.gridSize : y,
            width: spec.width,
            height: spec.height,
            rotation: 0,
            numInputs: spec.inputs,
            numOutputs: spec.outputs,
            state: {
                toggle: false,
                pressed: false,
                clockVal: 0,
                clockFreq: 2,
                lastClock: 0
            },
            pins: {
                inputs: [],
                outputs: []
            }
        };

        if (spec.isAnnotation) {
            comp.text = type === 'TEXT' ? 'Text Label' : (type === 'NOTE_BOX' ? 'Note: Add circuit notes or documentation here.' : 'Circuit Section');
            comp.color = '#10b981';
            comp.fontSize = type === 'TEXT' ? 16 : 13;
        }

        updateComponentPins(comp);
        return comp;
    }

    function getMuxSelectCount(inCount) {
        if (inCount <= 1) return 0;
        if (inCount <= 4) return 1;
        if (inCount <= 6) return 2;
        if (inCount <= 11) return 3;
        return 4;
    }

    function evaluateGateOutputs(type, inVals, outCount) {
        switch (type) {
            case 'AND':
                return [inVals.every(v => v === 1) ? 1 : 0];
            case 'OR':
                return [inVals.some(v => v === 1) ? 1 : 0];
            case 'NOT':
                return [inVals[0] === 1 ? 0 : 1];
            case 'NAND':
                return [inVals.every(v => v === 1) ? 0 : 1];
            case 'NOR':
                return [inVals.some(v => v === 1) ? 0 : 1];
            case 'XOR': {
                const highCount = inVals.filter(v => v === 1).length;
                return [(highCount % 2 === 1) ? 1 : 0];
            }
            case 'XNOR': {
                const highCountX = inVals.filter(v => v === 1).length;
                return [(highCountX % 2 === 1) ? 0 : 1];
            }
            case 'BUFFER':
                return [inVals[0] === 1 ? 1 : 0];
            case 'MUX': {
                const selCount = getMuxSelectCount(inVals.length);
                const dataCount = Math.max(1, inVals.length - selCount);
                let selIdx = 0;
                for (let s = 0; s < selCount; s++) {
                    selIdx = (selIdx << 1) | (inVals[dataCount + s] === 1 ? 1 : 0);
                }
                const selectedVal = selIdx < dataCount && inVals[selIdx] === 1 ? 1 : 0;
                return Array.from({ length: Math.max(1, outCount) }, () => selectedVal);
            }
            case 'DEMUX': {
                const dataBit = inVals[0] === 1 ? 1 : 0;
                let selIdx = 0;
                for (let s = 1; s < inVals.length; s++) {
                    selIdx = (selIdx << 1) | (inVals[s] === 1 ? 1 : 0);
                }
                return Array.from({ length: Math.max(1, outCount) }, (_, idx) => (idx === selIdx ? dataBit : 0));
            }
            default:
                return [];
        }
    }

    function updateComponentPins(comp) {
        const spec = COMPONENT_SPECS[comp.type];
        if (!spec) return;
        comp.pins.inputs = [];
        comp.pins.outputs = [];

        const isMuxOrDemux = comp.type === 'MUX' || comp.type === 'DEMUX';
        const inCount = isMuxOrDemux ? Math.max(1, Math.min(16, comp.numInputs || spec.inputs)) : comp.numInputs;
        const outCount = isMuxOrDemux
            ? Math.max(1, Math.min(16, typeof comp.numOutputs === 'number' ? comp.numOutputs : spec.outputs))
            : spec.outputs;

        if (isMuxOrDemux) {
            comp.numInputs = inCount;
            comp.numOutputs = outCount;
            const maxPins = Math.max(inCount, outCount);
            comp.height = Math.max(68, maxPins * 18 + 14);
        }

        const muxSelCount = comp.type === 'MUX' ? getMuxSelectCount(inCount) : 0;
        const muxDataCount = comp.type === 'MUX' ? Math.max(1, inCount - muxSelCount) : 0;

        for (let i = 0; i < inCount; i++) {
            const spacing = comp.height / (inCount + 1);
            let pinName = `In ${i + 1}`;
            if (comp.type === 'MUX') {
                if (i < muxDataCount) {
                    pinName = `D${i}`;
                } else {
                    const selIdx = i - muxDataCount;
                    pinName = muxSelCount === 1 ? 'S' : `S${selIdx}`;
                }
            } else if (comp.type === 'DEMUX') {
                if (i === 0) {
                    pinName = 'D';
                } else {
                    pinName = (inCount - 1) === 1 ? 'S' : `S${i - 1}`;
                }
            }
            comp.pins.inputs.push({
                id: `pin_in_${i}`,
                name: pinName,
                relX: 0,
                relY: Math.round(spacing * (i + 1)),
                value: 0
            });
        }

        for (let i = 0; i < outCount; i++) {
            const spacing = comp.height / (outCount + 1);
            let pinName = 'OUT';
            if (comp.type === 'MUX') {
                pinName = outCount === 1 ? 'Y' : `Y${i}`;
            } else if (comp.type === 'DEMUX') {
                pinName = outCount === 1 ? 'Y' : `Y${i}`;
            }
            comp.pins.outputs.push({
                id: `pin_out_${i}`,
                name: pinName,
                relX: comp.width,
                relY: Math.round(spacing * (i + 1)),
                value: 0
            });
        }

        // Remove any wires pointing to pins that no longer exist
        if (state && Array.isArray(state.wires)) {
            state.wires = state.wires.filter(w => {
                if (w.toCompId === comp.id && w.toPinIdx >= inCount) return false;
                if (w.fromCompId === comp.id && w.fromPinIdx >= outCount) return false;
                return true;
            });
        }
    }

    function hydrateComponent(comp) {
        if (!comp || !comp.type) return null;
        const spec = COMPONENT_SPECS[comp.type];
        if (!spec) return null;

        comp.id = comp.id || ('comp_' + Math.random().toString(36).substr(2, 9));
        comp.label = comp.label || '';
        comp.x = typeof comp.x === 'number' ? comp.x : 100;
        comp.y = typeof comp.y === 'number' ? comp.y : 100;
        comp.width = comp.width || spec.width;
        comp.height = comp.height || spec.height;
        comp.rotation = comp.rotation || 0;
        comp.numInputs = typeof comp.numInputs === 'number' ? comp.numInputs : spec.inputs;
        comp.numOutputs = typeof comp.numOutputs === 'number' ? comp.numOutputs : spec.outputs;
        if (comp.type === 'MUX' || comp.type === 'DEMUX') {
            comp.numInputs = Math.max(1, Math.min(16, comp.numInputs || spec.inputs));
            comp.numOutputs = Math.max(1, Math.min(16, comp.numOutputs || spec.outputs));
        }

        comp.state = comp.state || {};
        if (typeof comp.state.toggle === 'undefined') comp.state.toggle = false;
        if (typeof comp.state.pressed === 'undefined') comp.state.pressed = false;
        if (typeof comp.state.clockVal === 'undefined') comp.state.clockVal = 0;
        if (typeof comp.state.clockFreq === 'undefined') comp.state.clockFreq = 2;
        if (typeof comp.state.lastClock === 'undefined') comp.state.lastClock = 0;

        comp.pins = { inputs: [], outputs: [] };
        if (spec.isAnnotation) {
            comp.text = typeof comp.text === 'string' ? comp.text : (comp.type === 'TEXT' ? 'Text Label' : (comp.type === 'NOTE_BOX' ? 'Note: Add circuit notes or documentation here.' : 'Circuit Section'));
            comp.color = comp.color || '#10b981';
            comp.fontSize = comp.fontSize || (comp.type === 'TEXT' ? 16 : 13);
        }
        updateComponentPins(comp);
        return comp;
    }

    function hydrateWire(wire) {
        if (!wire || !wire.fromCompId || !wire.toCompId) return null;
        return {
            id: wire.id || ('wire_' + Math.random().toString(36).substr(2, 9)),
            fromCompId: wire.fromCompId,
            fromPinIdx: typeof wire.fromPinIdx === 'number' ? wire.fromPinIdx : 0,
            toCompId: wire.toCompId,
            toPinIdx: typeof wire.toPinIdx === 'number' ? wire.toPinIdx : 0,
            value: wire.value || 0
        };
    }


    // ========================================
    // UNDO / REDO HISTORY
    // ========================================
    function saveHistory() {
        if (state.historyIndex < state.history.length - 1) {
            state.history = state.history.slice(0, state.historyIndex + 1);
        }
        const snapshot = JSON.stringify({
            components: state.components,
            wires: state.wires
        });
        state.history.push(snapshot);
        if (state.history.length > state.maxHistory) {
            state.history.shift();
        } else {
            state.historyIndex++;
        }
        updateUndoRedoButtons();
    }

    function undo() {
        if (state.historyIndex > 0) {
            state.historyIndex--;
            loadSnapshot(state.history[state.historyIndex]);
            updateUndoRedoButtons();
            showToast('Undo');
        }
    }

    function redo() {
        if (state.historyIndex < state.history.length - 1) {
            state.historyIndex++;
            loadSnapshot(state.history[state.historyIndex]);
            updateUndoRedoButtons();
            showToast('Redo');
        }
    }

    function updateUndoRedoButtons() {
        const undoBtn = document.getElementById('btn-undo');
        const redoBtn = document.getElementById('btn-redo');
        if (undoBtn) undoBtn.disabled = state.historyIndex <= 0;
        if (redoBtn) redoBtn.disabled = state.historyIndex >= state.history.length - 1;
    }

    function loadSnapshot(jsonStr) {
        try {
            const data = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
            const rawComps = Array.isArray(data) ? data : (data.components || []);
            const rawWires = data.wires || [];

            state.components = rawComps.map(hydrateComponent).filter(Boolean);
            state.wires = rawWires.map(hydrateWire).filter(Boolean);

            state.selectedComponentIds = [];
            state.selectedWireId = null;
            state.selectedWireIds = [];



            // Synchronize with active tab
            const tab = tabs.find(t => t.id === activeTabId);
            if (tab) {
                tab.components = state.components;
                tab.wires = state.wires;
                if (data.name) tab.name = data.name;
            }

            updateInspector();
            updateStats();
            renderTabs();
        } catch (err) {
            console.error('Failed to parse circuit state', err);

        }
    }

    // ========================================
    // SIMULATION LOGIC ENGINE
    // ========================================
    function stepSimulation() {
        state.tickCount++;

        // 1. Process signal sources
        state.components.forEach(comp => {
            if (!comp.pins) hydrateComponent(comp);
            if (!comp.pins || !comp.pins.outputs) return;
            if (comp.type === 'VCC') {
                if (comp.pins.outputs[0]) comp.pins.outputs[0].value = 1;

            } else if (comp.type === 'GND') {
                if (comp.pins.outputs[0]) comp.pins.outputs[0].value = 0;

            } else if (comp.type === 'SWITCH') {
                if (comp.pins.outputs[0]) comp.pins.outputs[0].value = comp.state && comp.state.toggle ? 1 : 0;

            } else if (comp.type === 'BUTTON') {
                if (comp.pins.outputs[0]) comp.pins.outputs[0].value = comp.state && comp.state.pressed ? 1 : 0;

            } else if (comp.type === 'CLOCK') {
                const freq = (comp.state && comp.state.clockFreq) || 2;
                const ticksPerHalfCycle = Math.max(1, Math.round(state.simSpeedHz / (freq * 2)));

                if (state.tickCount % ticksPerHalfCycle === 0) {
                    comp.state.clockVal = comp.state.clockVal === 1 ? 0 : 1;
                }
                if (comp.pins.outputs[0]) comp.pins.outputs[0].value = comp.state.clockVal;

            }
        });

        // 2. Iterative propagation
        const MAX_ITER = 10;
        for (let iter = 0; iter < MAX_ITER; iter++) {
            // Transfer wire values
            state.wires.forEach(wire => {
                const srcComp = state.components.find(c => c.id === wire.fromCompId);
                const tgtComp = state.components.find(c => c.id === wire.toCompId);
                if (srcComp && tgtComp &&
                    srcComp.pins && srcComp.pins.outputs && srcComp.pins.outputs[wire.fromPinIdx] &&
                    tgtComp.pins && tgtComp.pins.inputs && tgtComp.pins.inputs[wire.toPinIdx]) {

                    const val = srcComp.pins.outputs[wire.fromPinIdx].value;
                    tgtComp.pins.inputs[wire.toPinIdx].value = val;
                    wire.value = val;
                }
            });

            // Evaluate gate logic
            state.components.forEach(comp => {
                if (!comp.pins || !comp.pins.inputs || !comp.pins.outputs || comp.pins.outputs.length === 0) return;
                const inVals = comp.pins.inputs.map(p => p.value);
                const outVals = evaluateGateOutputs(comp.type, inVals, comp.pins.outputs.length);
                outVals.forEach((val, idx) => {
                    if (comp.pins.outputs[idx]) comp.pins.outputs[idx].value = val;
                });
            });
        }
    }

    // ========================================
    // CANVAS RENDERING ENGINE
    // ========================================
    function render() {
        ctx.save();
        ctx.fillStyle = state.theme === 'light' ? '#f8fafc' : '#090d16';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.translate(state.panX, state.panY);
        ctx.scale(state.zoom, state.zoom);

        drawGrid();

        // Layer 1: Background Section Frames
        state.components.filter(c => c.type === 'SECTION_FRAME').forEach(comp => drawComponent(comp));

        // Layer 2: Note Boxes
        state.components.filter(c => c.type === 'NOTE_BOX').forEach(comp => drawComponent(comp));

        // Layer 3: Connection Wires
        state.wires.forEach(wire => drawWire(wire));

        if (state.wireStartPin) {
            drawTempWire();
        }

        if (state.isBoxSelecting) {
            drawSelectionBox();
        }

        if (state.isLassoSelecting && state.lassoPoints.length > 1) {
            drawLassoPath();
        }

        // Layer 4: Interactive Logic Gates, Inputs, Outputs, and Text Labels
        state.components.filter(c => c.type !== 'SECTION_FRAME' && c.type !== 'NOTE_BOX').forEach(comp => drawComponent(comp));

        // Layer 5: Truth Table Circuit Identification Overlays
        drawCircuitIslandOverlays();

        ctx.restore();
    }

    function drawGrid() {
        const gridStyle = state.gridStyle || localStorage.getItem('circuitflow_canvas_grid') || 'dots';
        if (gridStyle === 'blank') return; // Blank canvas

        const step = state.gridSize;
        const startX = Math.floor(-state.panX / state.zoom / step) * step - step;
        const endX = startX + (canvas.width / state.zoom) + step * 2;
        const startY = Math.floor(-state.panY / state.zoom / step) * step - step;
        const endY = startY + (canvas.height / state.zoom) + step * 2;
        const isLight = state.theme === 'light';

        if (gridStyle === 'graph') {
            // Coordinate Graph Paper Grid Lines
            ctx.save();
            ctx.lineWidth = Math.max(0.75, 1 / state.zoom);
            ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.07)';
            ctx.beginPath();
            for (let x = startX; x < endX; x += step) {
                ctx.moveTo(x, startY);
                ctx.lineTo(x, endY);
            }
            for (let y = startY; y < endY; y += step) {
                ctx.moveTo(startX, y);
                ctx.lineTo(endX, y);
            }
            ctx.stroke();
            ctx.restore();
        } else if (gridStyle === 'table') {
            // Small United Table / Blueprint Grid with Major Table Dividers
            ctx.save();
            const majorStep = step * 4;
            // Minor grid cell lines
            ctx.lineWidth = Math.max(0.65, 0.85 / state.zoom);
            ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(255, 255, 255, 0.05)';
            ctx.beginPath();
            for (let x = startX; x < endX; x += step) {
                ctx.moveTo(x, startY);
                ctx.lineTo(x, endY);
            }
            for (let y = startY; y < endY; y += step) {
                ctx.moveTo(startX, y);
                ctx.lineTo(endX, y);
            }
            ctx.stroke();

            // Major united table borders (every 4 cells)
            const majorStartX = Math.floor(startX / majorStep) * majorStep;
            const majorStartY = Math.floor(startY / majorStep) * majorStep;
            ctx.lineWidth = Math.max(1.2, 1.6 / state.zoom);
            ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.14)';
            ctx.beginPath();
            for (let x = majorStartX; x < endX; x += majorStep) {
                ctx.moveTo(x, startY);
                ctx.lineTo(x, endY);
            }
            for (let y = majorStartY; y < endY; y += majorStep) {
                ctx.moveTo(startX, y);
                ctx.lineTo(endX, y);
            }
            ctx.stroke();
            ctx.restore();
        } else {
            // Standard Circuit Dot Grid
            ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.09)';
            for (let x = startX; x < endX; x += step) {
                for (let y = startY; y < endY; y += step) {
                    ctx.fillRect(x, y, 1.5, 1.5);
                }
            }
        }
    }

    window.setSimulatorGridStyle = function(newStyle) {
        state.gridStyle = newStyle;
        localStorage.setItem('circuitflow_canvas_grid', newStyle);
        render();
    };

    function getPinWorldPos(comp, pinType, pinIdx) {
        if (!comp) return { x: 0, y: 0 };
        if (!comp.pins) hydrateComponent(comp);
        const pins = pinType === 'input' ? comp.pins?.inputs : comp.pins?.outputs;
        const pin = pins ? pins[pinIdx] : null;

        if (!pin) return { x: comp.x, y: comp.y };

        if (!comp.rotation) {
            return {
                x: comp.x + pin.relX,
                y: comp.y + pin.relY
            };
        }

        // Center of component for rotation
        const cx = comp.x + comp.width / 2;
        const cy = comp.y + comp.height / 2;
        const rad = (comp.rotation * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        const dx = (comp.x + pin.relX) - cx;
        const dy = (comp.y + pin.relY) - cy;

        return {
            x: cx + dx * cos - dy * sin,
            y: cy + dx * sin + dy * cos
        };
    }

    function drawWire(wire) {
        const srcComp = state.components.find(c => c.id === wire.fromCompId);
        const tgtComp = state.components.find(c => c.id === wire.toCompId);
        if (!srcComp || !tgtComp) return;

        const start = getPinWorldPos(srcComp, 'output', wire.fromPinIdx);
        const end = getPinWorldPos(tgtComp, 'input', wire.toPinIdx);

        const isHigh = wire.value === 1;
        const isSelected = wire.id === state.selectedWireId || state.selectedWireIds.includes(wire.id);
        const isLight = state.theme === 'light';

        ctx.beginPath();
        const midX = start.x + (end.x - start.x) / 2;
        ctx.moveTo(start.x, start.y);
        ctx.bezierCurveTo(midX, start.y, midX, end.y, end.x, end.y);

        if (isSelected) {
            // Selected wire aura
            ctx.save();
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 7;
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 10;
            ctx.stroke();
            ctx.restore();
        } else if (isHigh) {
            ctx.strokeStyle = isLight ? 'rgba(16, 185, 129, 0.25)' : 'rgba(16, 185, 129, 0.35)';
            ctx.lineWidth = 6;
            ctx.stroke();
        }

        ctx.strokeStyle = isSelected
            ? '#fbbf24'
            : (isHigh ? '#10b981' : (isLight ? '#94a3b8' : '#475569'));
        ctx.lineWidth = isSelected ? 3.5 : 2;
        ctx.stroke();

        // Signal pulse dot along active wire
        if (isHigh) {
            const t = (Date.now() / 1000) % 1.5 / 1.5;
            const px = Math.pow(1 - t, 3) * start.x + 3 * Math.pow(1 - t, 2) * t * midX + 3 * (1 - t) * Math.pow(t, 2) * midX + Math.pow(t, 3) * end.x;
            const py = Math.pow(1 - t, 3) * start.y + 3 * Math.pow(1 - t, 2) * t * start.y + 3 * (1 - t) * Math.pow(t, 2) * end.y + Math.pow(t, 3) * end.y;
            ctx.beginPath();
            ctx.arc(px, py, 3.5, 0, Math.PI * 2);
            ctx.fillStyle = isLight ? '#059669' : '#34d399';
            ctx.fill();
        }
    }

    function drawTempWire() {
        const comp = state.components.find(c => c.id === state.wireStartPin.compId);
        if (!comp) return;

        const start = getPinWorldPos(comp, state.wireStartPin.type, state.wireStartPin.pinIdx);
        const end = { x: state.mouseWorldX, y: state.mouseWorldY };

        ctx.beginPath();
        const midX = start.x + (end.x - start.x) / 2;
        ctx.moveTo(start.x, start.y);
        ctx.bezierCurveTo(midX, start.y, midX, end.y, end.x, end.y);
        ctx.strokeStyle = state.theme === 'light' ? '#059669' : '#10b981';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    function drawSelectionBox() {
        const x = Math.min(state.boxSelectStart.x, state.boxSelectCurrent.x);
        const y = Math.min(state.boxSelectStart.y, state.boxSelectCurrent.y);
        const w = Math.abs(state.boxSelectCurrent.x - state.boxSelectStart.x);
        const h = Math.abs(state.boxSelectCurrent.y - state.boxSelectStart.y);

        ctx.save();
        ctx.fillStyle = state.theme === 'light'
            ? 'rgba(16, 185, 129, 0.14)'
            : 'rgba(16, 185, 129, 0.16)';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = Math.max(1.5, 2 / state.zoom);
        ctx.setLineDash([6 / state.zoom, 4 / state.zoom]);
        ctx.strokeRect(x, y, w, h);
        ctx.setLineDash([]);
        ctx.restore();
    }

    function drawLassoPath() {
        const pts = state.lassoPoints;
        if (!pts || pts.length < 2) return;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.closePath();

        ctx.fillStyle = state.theme === 'light'
            ? 'rgba(16, 185, 129, 0.14)'
            : 'rgba(16, 185, 129, 0.16)';
        ctx.fill();

        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = Math.max(1.5, 2 / state.zoom);
        ctx.setLineDash([6 / state.zoom, 4 / state.zoom]);
        ctx.stroke();

        // Start point anchor dot
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, Math.max(3, 4 / state.zoom), 0, Math.PI * 2);
        ctx.fillStyle = '#10b981';
        ctx.fill();
        ctx.restore();
    }

    // ========================================
    // DEDICATED LOGIC GATE SYMBOLS DRAWING
    // ========================================
    function drawGateAND(comp, isLight, strokeColor, strokeWidth, bodyFill) {
        const left = 16;
        const right = comp.width - 16;
        const top = 6;
        const bottom = comp.height - 6;
        const midY = comp.height / 2;

        // Input leads
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.5;
        comp.pins.inputs.forEach(p => {
            ctx.beginPath();
            ctx.moveTo(0, p.relY);
            ctx.lineTo(left, p.relY);
            ctx.stroke();
        });

        // Output lead
        ctx.beginPath();
        ctx.moveTo(right, midY);
        ctx.lineTo(comp.width, midY);
        ctx.stroke();

        // AND body: flat vertical back, straight top/bottom, semicircular front
        ctx.fillStyle = bodyFill;
        ctx.lineWidth = strokeWidth;
        ctx.beginPath();
        ctx.moveTo(left, top);
        ctx.lineTo(left + (right - left) * 0.45, top);
        ctx.bezierCurveTo(right + 2, top, right + 2, bottom, left + (right - left) * 0.45, bottom);
        ctx.lineTo(left, bottom);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }

    function drawGateNAND(comp, isLight, strokeColor, strokeWidth, bodyFill) {
        const left = 16;
        const right = comp.width - 22;
        const top = 6;
        const bottom = comp.height - 6;
        const midY = comp.height / 2;
        const bubbleR = 3.5;

        // Input leads
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.5;
        comp.pins.inputs.forEach(p => {
            ctx.beginPath();
            ctx.moveTo(0, p.relY);
            ctx.lineTo(left, p.relY);
            ctx.stroke();
        });

        // Output lead
        ctx.beginPath();
        ctx.moveTo(right + bubbleR * 2, midY);
        ctx.lineTo(comp.width, midY);
        ctx.stroke();

        // AND body
        ctx.fillStyle = bodyFill;
        ctx.lineWidth = strokeWidth;
        ctx.beginPath();
        ctx.moveTo(left, top);
        ctx.lineTo(left + (right - left) * 0.45, top);
        ctx.bezierCurveTo(right + 2, top, right + 2, bottom, left + (right - left) * 0.45, bottom);
        ctx.lineTo(left, bottom);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inversion bubble
        ctx.beginPath();
        ctx.arc(right + bubbleR, midY, bubbleR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }

    function drawGateOR(comp, isLight, strokeColor, strokeWidth, bodyFill) {
        const left = 16;
        const right = comp.width - 16;
        const top = 6;
        const bottom = comp.height - 6;
        const midY = comp.height / 2;
        const bodyW = right - left;
        const halfH = (bottom - top) / 2;

        // Input leads reaching curved back
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.5;
        comp.pins.inputs.forEach(p => {
            const dy = (p.relY - midY) / halfH;
            const curveX = left + bodyW * 0.28 * (1 - dy * dy);
            ctx.beginPath();
            ctx.moveTo(0, p.relY);
            ctx.lineTo(curveX, p.relY);
            ctx.stroke();
        });

        // Output lead
        ctx.beginPath();
        ctx.moveTo(right, midY);
        ctx.lineTo(comp.width, midY);
        ctx.stroke();

        // OR body
        ctx.fillStyle = bodyFill;
        ctx.lineWidth = strokeWidth;
        ctx.beginPath();
        ctx.moveTo(left, top);
        ctx.quadraticCurveTo(left + bodyW * 0.65, top + 2, right, midY);
        ctx.quadraticCurveTo(left + bodyW * 0.65, bottom - 2, left, bottom);
        ctx.quadraticCurveTo(left + bodyW * 0.28, midY, left, top);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }

    function drawGateNOR(comp, isLight, strokeColor, strokeWidth, bodyFill) {
        const left = 16;
        const right = comp.width - 22;
        const top = 6;
        const bottom = comp.height - 6;
        const midY = comp.height / 2;
        const bodyW = right - left;
        const halfH = (bottom - top) / 2;
        const bubbleR = 3.5;

        // Input leads
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.5;
        comp.pins.inputs.forEach(p => {
            const dy = (p.relY - midY) / halfH;
            const curveX = left + bodyW * 0.28 * (1 - dy * dy);
            ctx.beginPath();
            ctx.moveTo(0, p.relY);
            ctx.lineTo(curveX, p.relY);
            ctx.stroke();
        });

        // Output lead
        ctx.beginPath();
        ctx.moveTo(right + bubbleR * 2, midY);
        ctx.lineTo(comp.width, midY);
        ctx.stroke();

        // OR body
        ctx.fillStyle = bodyFill;
        ctx.lineWidth = strokeWidth;
        ctx.beginPath();
        ctx.moveTo(left, top);
        ctx.quadraticCurveTo(left + bodyW * 0.65, top + 2, right, midY);
        ctx.quadraticCurveTo(left + bodyW * 0.65, bottom - 2, left, bottom);
        ctx.quadraticCurveTo(left + bodyW * 0.28, midY, left, top);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inversion bubble
        ctx.beginPath();
        ctx.arc(right + bubbleR, midY, bubbleR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }

    function drawGateXOR(comp, isLight, strokeColor, strokeWidth, bodyFill) {
        const left = 22;
        const right = comp.width - 16;
        const top = 6;
        const bottom = comp.height - 6;
        const midY = comp.height / 2;
        const bodyW = right - left;
        const halfH = (bottom - top) / 2;
        const arcOffset = 6;

        // Extra back arc
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.beginPath();
        ctx.moveTo(left - arcOffset, top);
        ctx.quadraticCurveTo(left - arcOffset + bodyW * 0.28, midY, left - arcOffset, bottom);
        ctx.stroke();

        // Input leads
        ctx.lineWidth = 1.5;
        comp.pins.inputs.forEach(p => {
            const dy = (p.relY - midY) / halfH;
            const arc1X = left - arcOffset + bodyW * 0.28 * (1 - dy * dy);
            const arc2X = left + bodyW * 0.28 * (1 - dy * dy);
            ctx.beginPath();
            ctx.moveTo(0, p.relY);
            ctx.lineTo(arc1X, p.relY);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(arc1X, p.relY);
            ctx.lineTo(arc2X, p.relY);
            ctx.stroke();
        });

        // Output lead
        ctx.beginPath();
        ctx.moveTo(right, midY);
        ctx.lineTo(comp.width, midY);
        ctx.stroke();

        // OR body
        ctx.fillStyle = bodyFill;
        ctx.lineWidth = strokeWidth;
        ctx.beginPath();
        ctx.moveTo(left, top);
        ctx.quadraticCurveTo(left + bodyW * 0.65, top + 2, right, midY);
        ctx.quadraticCurveTo(left + bodyW * 0.65, bottom - 2, left, bottom);
        ctx.quadraticCurveTo(left + bodyW * 0.28, midY, left, top);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }

    function drawGateXNOR(comp, isLight, strokeColor, strokeWidth, bodyFill) {
        const left = 22;
        const right = comp.width - 22;
        const top = 6;
        const bottom = comp.height - 6;
        const midY = comp.height / 2;
        const bodyW = right - left;
        const halfH = (bottom - top) / 2;
        const arcOffset = 6;
        const bubbleR = 3.5;

        // Extra back arc
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.beginPath();
        ctx.moveTo(left - arcOffset, top);
        ctx.quadraticCurveTo(left - arcOffset + bodyW * 0.28, midY, left - arcOffset, bottom);
        ctx.stroke();

        // Input leads
        ctx.lineWidth = 1.5;
        comp.pins.inputs.forEach(p => {
            const dy = (p.relY - midY) / halfH;
            const arc1X = left - arcOffset + bodyW * 0.28 * (1 - dy * dy);
            const arc2X = left + bodyW * 0.28 * (1 - dy * dy);
            ctx.beginPath();
            ctx.moveTo(0, p.relY);
            ctx.lineTo(arc1X, p.relY);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(arc1X, p.relY);
            ctx.lineTo(arc2X, p.relY);
            ctx.stroke();
        });

        // Output lead
        ctx.beginPath();
        ctx.moveTo(right + bubbleR * 2, midY);
        ctx.lineTo(comp.width, midY);
        ctx.stroke();

        // OR body
        ctx.fillStyle = bodyFill;
        ctx.lineWidth = strokeWidth;
        ctx.beginPath();
        ctx.moveTo(left, top);
        ctx.quadraticCurveTo(left + bodyW * 0.65, top + 2, right, midY);
        ctx.quadraticCurveTo(left + bodyW * 0.65, bottom - 2, left, bottom);
        ctx.quadraticCurveTo(left + bodyW * 0.28, midY, left, top);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inversion bubble
        ctx.beginPath();
        ctx.arc(right + bubbleR, midY, bubbleR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }

    function drawGateNOT(comp, isLight, strokeColor, strokeWidth, bodyFill) {
        const left = 16;
        const right = comp.width - 20;
        const midY = comp.height / 2;
        const bubbleR = 3.5;

        // Input lead
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, midY);
        ctx.lineTo(left, midY);
        ctx.stroke();

        // Output lead
        ctx.beginPath();
        ctx.moveTo(right + bubbleR * 2, midY);
        ctx.lineTo(comp.width, midY);
        ctx.stroke();

        // Triangle body
        ctx.fillStyle = bodyFill;
        ctx.lineWidth = strokeWidth;
        ctx.beginPath();
        ctx.moveTo(left, 6);
        ctx.lineTo(right, midY);
        ctx.lineTo(left, comp.height - 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inversion bubble
        ctx.beginPath();
        ctx.arc(right + bubbleR, midY, bubbleR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }

    function drawGateBUFFER(comp, isLight, strokeColor, strokeWidth, bodyFill) {
        const left = 16;
        const right = comp.width - 16;
        const midY = comp.height / 2;

        // Input lead
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, midY);
        ctx.lineTo(left, midY);
        ctx.stroke();

        // Output lead
        ctx.beginPath();
        ctx.moveTo(right, midY);
        ctx.lineTo(comp.width, midY);
        ctx.stroke();

        // Triangle body
        ctx.fillStyle = bodyFill;
        ctx.lineWidth = strokeWidth;
        ctx.beginPath();
        ctx.moveTo(left, 6);
        ctx.lineTo(right, midY);
        ctx.lineTo(left, comp.height - 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }

    function drawGateMUX(comp, isLight, strokeColor, strokeWidth, bodyFill) {
        const left = 14;
        const right = comp.width - 14;
        const inset = 12;

        // Input leads
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.5;
        comp.pins.inputs.forEach(pin => {
            ctx.beginPath();
            ctx.moveTo(0, pin.relY);
            ctx.lineTo(left, pin.relY);
            ctx.stroke();
        });

        // Output lead
        comp.pins.outputs.forEach(pin => {
            ctx.beginPath();
            ctx.moveTo(right, pin.relY);
            ctx.lineTo(comp.width, pin.relY);
            ctx.stroke();
        });

        // Trapezoid body (wider on left, narrower on right)
        ctx.fillStyle = bodyFill;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.beginPath();
        ctx.moveTo(left, 4);
        ctx.lineTo(right, inset);
        ctx.lineTo(right, comp.height - inset);
        ctx.lineTo(left, comp.height - 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Center title & pin labels
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isLight ? '#059669' : '#34d399';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.fillText('MUX', comp.width / 2, comp.height / 2);

        ctx.font = 'bold 8px "Fira Code", monospace';
        ctx.fillStyle = isLight ? '#475569' : '#94a3b8';
        ctx.textAlign = 'left';
        comp.pins.inputs.forEach((pin, idx) => {
            const lbl = pin.name || `I${idx}`;
            ctx.fillText(lbl, left + 4, pin.relY);
        });
        ctx.textAlign = 'right';
        comp.pins.outputs.forEach((pin, idx) => {
            ctx.fillText(pin.name || (comp.pins.outputs.length > 1 ? `Y${idx}` : 'Y'), right - 4, pin.relY);
        });
    }

    function drawGateDEMUX(comp, isLight, strokeColor, strokeWidth, bodyFill) {
        const left = 14;
        const right = comp.width - 14;
        const inset = 12;

        // Input leads
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.5;
        comp.pins.inputs.forEach(pin => {
            ctx.beginPath();
            ctx.moveTo(0, pin.relY);
            ctx.lineTo(left, pin.relY);
            ctx.stroke();
        });

        // Output leads
        comp.pins.outputs.forEach(pin => {
            ctx.beginPath();
            ctx.moveTo(right, pin.relY);
            ctx.lineTo(comp.width, pin.relY);
            ctx.stroke();
        });

        // Reverse trapezoid body (narrower on left, wider on right)
        ctx.fillStyle = bodyFill;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.beginPath();
        ctx.moveTo(left, inset);
        ctx.lineTo(right, 4);
        ctx.lineTo(right, comp.height - 4);
        ctx.lineTo(left, comp.height - inset);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Center title & pin labels
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isLight ? '#059669' : '#34d399';
        ctx.font = 'bold 9px Inter, sans-serif';
        ctx.fillText('DEMUX', comp.width / 2, comp.height / 2);

        ctx.font = 'bold 8px "Fira Code", monospace';
        ctx.fillStyle = isLight ? '#475569' : '#94a3b8';
        ctx.textAlign = 'left';
        comp.pins.inputs.forEach((pin, idx) => {
            ctx.fillText(pin.name || `I${idx}`, left + 4, pin.relY);
        });
        ctx.textAlign = 'right';
        comp.pins.outputs.forEach((pin, idx) => {
            ctx.fillText(pin.name || `Y${idx}`, right - 4, pin.relY);
        });
    }

    function drawSwitch(comp, isLight, strokeColor, strokeWidth, bodyFill) {
        const isOn = comp.state.toggle;
        const midY = comp.height / 2;
        const w = comp.width - 14;
        const h = comp.height - 12;

        // Output lead
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(w + 4, midY);
        ctx.lineTo(comp.width, midY);
        ctx.stroke();

        // Switch housing
        ctx.fillStyle = bodyFill;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.beginPath();
        ctx.roundRect(4, 6, w, h, 6);
        ctx.fill();
        ctx.stroke();

        // Track
        const trackW = w - 16;
        const trackH = 14;
        const trackX = 12;
        const trackY = midY - trackH / 2;
        ctx.fillStyle = isOn ? (isLight ? '#d1fae5' : '#064e3b') : (isLight ? '#e2e8f0' : '#334155');
        ctx.beginPath();
        ctx.roundRect(trackX, trackY, trackW, trackH, 7);
        ctx.fill();

        // Knob
        const knobR = 6;
        const knobX = isOn ? trackX + trackW - knobR - 2 : trackX + knobR + 2;
        ctx.fillStyle = isOn ? '#10b981' : (isLight ? '#94a3b8' : '#64748b');
        ctx.beginPath();
        ctx.arc(knobX, midY, knobR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // State indicator text
        ctx.font = 'bold 9px "Fira Code", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isOn ? (isLight ? '#065f46' : '#a7f3d0') : (isLight ? '#64748b' : '#94a3b8');
        ctx.fillText(isOn ? '1' : '0', isOn ? trackX + 7 : trackX + trackW - 7, midY);
    }

    function drawButton(comp, isLight, strokeColor, strokeWidth, bodyFill) {
        const isPressed = comp.state.pressed;
        const midX = (comp.width - 12) / 2 + 4;
        const midY = comp.height / 2;

        // Output lead
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(comp.width - 10, midY);
        ctx.lineTo(comp.width, midY);
        ctx.stroke();

        // Outer bezel
        ctx.fillStyle = bodyFill;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.beginPath();
        ctx.arc(midX, midY, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Actuator
        ctx.fillStyle = isPressed ? '#10b981' : (isLight ? '#e2e8f0' : '#334155');
        ctx.beginPath();
        ctx.arc(midX, midY, isPressed ? 9 : 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isPressed ? '#34d399' : (isLight ? '#cbd5e1' : '#475569');
        ctx.lineWidth = 1.5;
        ctx.stroke();
    }

    function drawLED(comp, isLight, strokeColor, strokeWidth, bodyFill) {
        const isOn = comp.pins.inputs[0] && comp.pins.inputs[0].value === 1;
        const cx = comp.width / 2 + 4;
        const cy = comp.height / 2;

        // Input lead
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, cy);
        ctx.lineTo(cx - 15, cy);
        ctx.stroke();

        // Outer bezel
        ctx.fillStyle = bodyFill;
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.beginPath();
        ctx.arc(cx, cy, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (isOn) {
            // Glow
            const glowGrad = ctx.createRadialGradient(cx, cy, 5, cx, cy, 22);
            glowGrad.addColorStop(0, 'rgba(16, 185, 129, 0.7)');
            glowGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
            ctx.fillStyle = glowGrad;
            ctx.beginPath();
            ctx.arc(cx, cy, 22, 0, Math.PI * 2);
            ctx.fill();

            // Lit lens
            const lensGrad = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, 11);
            lensGrad.addColorStop(0, '#a7f3d0');
            lensGrad.addColorStop(0.6, '#10b981');
            lensGrad.addColorStop(1, '#047857');
            ctx.fillStyle = lensGrad;
            ctx.beginPath();
            ctx.arc(cx, cy, 11, 0, Math.PI * 2);
            ctx.fill();
        } else {
            // Unlit lens
            ctx.fillStyle = isLight ? '#e2e8f0' : '#1e293b';
            ctx.beginPath();
            ctx.arc(cx, cy, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = isLight ? '#cbd5e1' : '#334155';
            ctx.lineWidth = 1;
            ctx.stroke();

            // Specular reflection arc
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
            ctx.beginPath();
            ctx.arc(cx, cy, 8, -Math.PI * 0.75, -Math.PI * 0.25);
            ctx.stroke();
        }
    }

    function hexToRgba(hex, alpha = 1) {
        if (!hex) return `rgba(16, 185, 129, ${alpha})`;
        let c = hex.replace('#', '').trim();
        if (c.length === 3) c = c.split('').map(x => x + x).join('');
        const num = parseInt(c, 16);
        if (isNaN(num)) return `rgba(16, 185, 129, ${alpha})`;
        const r = (num >> 16) & 255;
        const g = (num >> 8) & 255;
        const b = num & 255;
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    function drawTextLabel(comp, isLight, strokeColor, strokeWidth, bodyFill) {
        const text = comp.text || comp.label || 'Text Label';
        const fontSize = comp.fontSize || 15;
        const color = comp.color || (isLight ? '#0f172a' : '#f8fafc');
        const lines = text.split('\n');
        const lineHeight = Math.round(fontSize * 1.35);

        ctx.font = `600 ${fontSize}px Inter, -apple-system, BlinkMacSystemFont, sans-serif`;

        let maxLineWidth = 0;
        lines.forEach(line => {
            const w = ctx.measureText(line).width;
            if (w > maxLineWidth) maxLineWidth = w;
        });

        const padX = 8;
        const padY = 6;
        const calculatedWidth = Math.max(60, Math.ceil(maxLineWidth + padX * 2));
        const calculatedHeight = Math.max(28, Math.ceil(lines.length * lineHeight + padY * 2));

        comp.width = Math.max(comp.width || 0, calculatedWidth);
        comp.height = Math.max(comp.height || 0, calculatedHeight);

        const isSelected = state.selectedComponentIds.includes(comp.id);
        if (isSelected) {
            ctx.fillStyle = hexToRgba(color, isLight ? 0.08 : 0.12);
            ctx.beginPath();
            ctx.roundRect(0, 0, comp.width, comp.height, 6);
            ctx.fill();
        }

        ctx.fillStyle = color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        lines.forEach((line, idx) => {
            ctx.fillText(line, padX, padY + idx * lineHeight);
        });
    }

    function drawNoteBox(comp, isLight, strokeColor, strokeWidth, bodyFill) {
        const color = comp.color || '#f59e0b';
        const w = comp.width || 220;
        const h = comp.height || 130;
        const isSelected = state.selectedComponentIds.includes(comp.id);

        // Card background
        ctx.fillStyle = hexToRgba(color, isLight ? 0.14 : 0.16);
        ctx.beginPath();
        ctx.roundRect(0, 0, w, h, 8);
        ctx.fill();

        // Card border
        ctx.strokeStyle = isSelected ? strokeColor : hexToRgba(color, 0.7);
        ctx.lineWidth = isSelected ? 2 : 1.5;
        ctx.stroke();

        // Header banner
        ctx.fillStyle = hexToRgba(color, isLight ? 0.28 : 0.35);
        ctx.beginPath();
        ctx.roundRect(0, 0, w, 26, [8, 8, 0, 0]);
        ctx.fill();

        // Header Title / Label
        ctx.fillStyle = isLight ? '#0f172a' : '#ffffff';
        ctx.font = 'bold 11px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const title = comp.label || 'Note';
        ctx.fillText(title, 10, 13);

        // Body Text
        const text = comp.text || 'Add notes or documentation here...';
        ctx.fillStyle = isLight ? '#1e293b' : '#f1f5f9';
        ctx.font = '12px Inter, sans-serif';
        ctx.textBaseline = 'top';

        const padX = 10;
        const padY = 34;
        const maxTextWidth = w - padX * 2;
        const lineHeight = 16;
        const maxLines = Math.max(1, Math.floor((h - padY - 6) / lineHeight));

        const words = text.split(/\s+/);
        let currentLine = '';
        let lineCount = 0;

        for (let i = 0; i < words.length; i++) {
            const testLine = currentLine ? currentLine + ' ' + words[i] : words[i];
            const testWidth = ctx.measureText(testLine).width;
            if (testWidth > maxTextWidth && currentLine) {
                ctx.fillText(currentLine, padX, padY + lineCount * lineHeight);
                lineCount++;
                currentLine = words[i];
                if (lineCount >= maxLines - 1) {
                    currentLine += '...';
                    break;
                }
            } else {
                currentLine = testLine;
            }
        }
        if (currentLine && lineCount < maxLines) {
            ctx.fillText(currentLine, padX, padY + lineCount * lineHeight);
        }
    }

    function drawSectionFrame(comp, isLight, strokeColor, strokeWidth, bodyFill) {
        const color = comp.color || '#10b981';
        const w = comp.width || 320;
        const h = comp.height || 200;
        const isSelected = state.selectedComponentIds.includes(comp.id);

        // Frame interior tint
        ctx.fillStyle = hexToRgba(color, isLight ? 0.04 : 0.06);
        ctx.beginPath();
        ctx.roundRect(0, 0, w, h, 8);
        ctx.fill();

        // Frame border (dashed when idle, solid when selected)
        ctx.save();
        ctx.strokeStyle = isSelected ? strokeColor : hexToRgba(color, 0.6);
        ctx.lineWidth = isSelected ? 2.5 : 1.8;
        if (!isSelected) {
            ctx.setLineDash([8, 5]);
        }
        ctx.beginPath();
        ctx.roundRect(0, 0, w, h, 8);
        ctx.stroke();
        ctx.restore();

        // Header tab badge at top-left
        const tabTitle = comp.label || comp.text || 'Section';
        ctx.font = 'bold 11px Inter, sans-serif';
        const titleWidth = ctx.measureText(tabTitle).width;
        const tabWidth = Math.max(80, titleWidth + 24);
        const tabHeight = 22;

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(0, 0, tabWidth, tabHeight, [8, 0, 8, 0]);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tabTitle, tabWidth / 2, tabHeight / 2);
    }

    function drawComponent(comp) {
        const isSelected = state.selectedComponentIds.includes(comp.id);
        const isLight = state.theme === 'light';

        ctx.save();
        ctx.translate(comp.x, comp.y);

        if (comp.rotation) {
            ctx.translate(comp.width / 2, comp.height / 2);
            ctx.rotate((comp.rotation * Math.PI) / 180);
            ctx.translate(-comp.width / 2, -comp.height / 2);
        }

        // Selection outline
        if (isSelected) {
            ctx.save();
            ctx.strokeStyle = isLight ? '#059669' : '#10b981';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 3]);
            ctx.strokeRect(-4, -4, comp.width + 8, comp.height + 8);
            ctx.restore();
        }

        const baseStroke = isLight ? '#64748b' : '#64748b';
        const bodyFill = isLight ? '#ffffff' : '#161b22';
        const strokeColor = isSelected ? (isLight ? '#059669' : '#10b981') : baseStroke;
        const strokeWidth = isSelected ? 2.5 : 1.8;

        switch (comp.type) {
            case 'AND':
                drawGateAND(comp, isLight, strokeColor, strokeWidth, bodyFill);
                break;
            case 'NAND':
                drawGateNAND(comp, isLight, strokeColor, strokeWidth, bodyFill);
                break;
            case 'OR':
                drawGateOR(comp, isLight, strokeColor, strokeWidth, bodyFill);
                break;
            case 'NOR':
                drawGateNOR(comp, isLight, strokeColor, strokeWidth, bodyFill);
                break;
            case 'XOR':
                drawGateXOR(comp, isLight, strokeColor, strokeWidth, bodyFill);
                break;
            case 'XNOR':
                drawGateXNOR(comp, isLight, strokeColor, strokeWidth, bodyFill);
                break;
            case 'NOT':
                drawGateNOT(comp, isLight, strokeColor, strokeWidth, bodyFill);
                break;
            case 'BUFFER':
                drawGateBUFFER(comp, isLight, strokeColor, strokeWidth, bodyFill);
                break;
            case 'MUX':
                drawGateMUX(comp, isLight, strokeColor, strokeWidth, bodyFill);
                break;
            case 'DEMUX':
                drawGateDEMUX(comp, isLight, strokeColor, strokeWidth, bodyFill);
                break;
            case 'SWITCH':
                drawSwitch(comp, isLight, strokeColor, strokeWidth, bodyFill);
                break;
            case 'BUTTON':
                drawButton(comp, isLight, strokeColor, strokeWidth, bodyFill);
                break;
            case 'LED':
                drawLED(comp, isLight, strokeColor, strokeWidth, bodyFill);
                break;
            case 'TEXT':
                drawTextLabel(comp, isLight, strokeColor, strokeWidth, bodyFill);
                break;
            case 'NOTE_BOX':
                drawNoteBox(comp, isLight, strokeColor, strokeWidth, bodyFill);
                break;
            case 'SECTION_FRAME':
                drawSectionFrame(comp, isLight, strokeColor, strokeWidth, bodyFill);
                break;
            default:
                ctx.fillStyle = bodyFill;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = strokeWidth;
                ctx.beginPath();
                ctx.roundRect(0, 0, comp.width, comp.height, 8);
                ctx.fill();
                ctx.stroke();
                break;
        }

        const isAnnotation = !!COMPONENT_SPECS[comp.type]?.isAnnotation;

        // Custom label above component if specified (for non-annotation components)
        if (comp.label && !isAnnotation) {
            ctx.fillStyle = isLight ? '#334155' : '#94a3b8';
            ctx.font = '10px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(comp.label, comp.width / 2, -6);
        }

        // Draw pin connection terminals (annotations do not have pins)
        if (!isAnnotation) {
            drawComponentPins(comp);
        }

        ctx.restore();
    }

    function drawComponentPins(comp) {
        if (!comp) return;
        if (!comp.pins) hydrateComponent(comp);
        if (!comp.pins) return;
        const isLight = state.theme === 'light';
        (comp.pins.inputs || []).forEach(pin => {


            const isHigh = pin.value === 1;
            ctx.beginPath();
            ctx.arc(pin.relX, pin.relY, 4, 0, Math.PI * 2);
            ctx.fillStyle = isHigh ? '#10b981' : (isLight ? '#94a3b8' : '#475569');
            ctx.fill();
            ctx.strokeStyle = isLight ? '#ffffff' : '#0f172a';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            // Note: pin name text ("In 1", "In 2") intentionally removed for clean schematic look
        });

        (comp.pins.outputs || []).forEach(pin => {


            const isHigh = pin.value === 1;
            ctx.beginPath();
            ctx.arc(pin.relX, pin.relY, 4, 0, Math.PI * 2);
            ctx.fillStyle = isHigh ? '#10b981' : (isLight ? '#94a3b8' : '#475569');
            ctx.fill();
            ctx.strokeStyle = isLight ? '#ffffff' : '#0f172a';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            // Note: pin name text ("OUT") intentionally removed for clean schematic look
        });
    }

    // ========================================
    // EVENT HANDLING — COORDINATES
    // ========================================
    function screenToWorld(sx, sy) {
        const rect = canvas.getBoundingClientRect();
        return {
            x: (sx - rect.left - state.panX) / state.zoom,
            y: (sy - rect.top - state.panY) / state.zoom
        };
    }

    function findPinAt(worldX, worldY) {
        const HIT_R = 10;
        for (const comp of state.components) {
            for (let i = 0; i < comp.pins.inputs.length; i++) {
                const pos = getPinWorldPos(comp, 'input', i);
                if (Math.hypot(pos.x - worldX, pos.y - worldY) <= HIT_R) {
                    return { compId: comp.id, pinIdx: i, type: 'input' };
                }
            }
            for (let i = 0; i < comp.pins.outputs.length; i++) {
                const pos = getPinWorldPos(comp, 'output', i);
                if (Math.hypot(pos.x - worldX, pos.y - worldY) <= HIT_R) {
                    return { compId: comp.id, pinIdx: i, type: 'output' };
                }
            }
        }
        return null;
    }

    function findComponentAt(worldX, worldY) {
        // Pass 1: Check interactive gates, pins, notes, and text labels first
        for (let i = state.components.length - 1; i >= 0; i--) {
            const c = state.components[i];
            if (c.type !== 'SECTION_FRAME' && worldX >= c.x && worldX <= c.x + c.width && worldY >= c.y && worldY <= c.y + c.height) {
                return c;
            }
        }
        // Pass 2: Check grouping section frames
        for (let i = state.components.length - 1; i >= 0; i--) {
            const c = state.components[i];
            if (c.type === 'SECTION_FRAME' && worldX >= c.x && worldX <= c.x + c.width && worldY >= c.y && worldY <= c.y + c.height) {
                return c;
            }
        }
        return null;
    }

    function findWireAt(worldX, worldY, hitDist = 9) {
        for (let i = state.wires.length - 1; i >= 0; i--) {
            const wire = state.wires[i];
            const srcComp = state.components.find(c => c.id === wire.fromCompId);
            const tgtComp = state.components.find(c => c.id === wire.toCompId);
            if (!srcComp || !tgtComp) continue;

            const start = getPinWorldPos(srcComp, 'output', wire.fromPinIdx);
            const end = getPinWorldPos(tgtComp, 'input', wire.toPinIdx);
            const midX = start.x + (end.x - start.x) / 2;

            // Sample points along the cubic bezier curve to test distance
            const SAMPLES = 28;
            for (let s = 0; s <= SAMPLES; s++) {
                const t = s / SAMPLES;
                const mt = 1 - t;
                const px = mt * mt * mt * start.x + 3 * mt * mt * t * midX + 3 * mt * t * t * midX + t * t * t * end.x;
                const py = mt * mt * mt * start.y + 3 * mt * mt * t * start.y + 3 * mt * t * t * end.y + t * t * t * end.y;
                if (Math.hypot(px - worldX, py - worldY) <= hitDist) {
                    return wire;
                }
            }
        }
        return null;
    }

    // ========================================
    // SELECTION, LASSO, WIRE SYNC & LIQUID GLASS MENUS
    // ========================================
    function syncSelectedWiresForComponents(extraWireIds = []) {
        const compSet = new Set(state.selectedComponentIds);
        const wireSet = new Set(extraWireIds.filter(Boolean));
        if (compSet.size > 0) {
            state.wires.forEach(w => {
                if (compSet.has(w.fromCompId) && compSet.has(w.toCompId)) {
                    wireSet.add(w.id);
                }
            });
        }
        state.selectedWireIds = Array.from(wireSet);
        if (state.selectedComponentIds.length > 0) {
            state.selectedWireId = null;
        } else if (state.selectedWireIds.length === 1) {
            state.selectedWireId = state.selectedWireIds[0];
        } else {
            state.selectedWireId = null;
        }
    }

    function pointInPolygon(px, py, polygon) {
        if (!polygon || polygon.length < 3) return false;
        let inside = false;
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const xi = polygon[i].x, yi = polygon[i].y;
            const xj = polygon[j].x, yj = polygon[j].y;
            const intersect = ((yi > py) !== (yj > py)) &&
                (px < ((xj - xi) * (py - yi)) / ((yj - yi) || 1e-9) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    }

    function isComponentInPolygon(comp, polygon) {
        const cx = comp.x + comp.width / 2;
        const cy = comp.y + comp.height / 2;
        if (pointInPolygon(cx, cy, polygon)) return true;
        const corners = [
            { x: comp.x, y: comp.y },
            { x: comp.x + comp.width, y: comp.y },
            { x: comp.x, y: comp.y + comp.height },
            { x: comp.x + comp.width, y: comp.y + comp.height }
        ];
        if (corners.some(pt => pointInPolygon(pt.x, pt.y, polygon))) return true;
        return polygon.some(pt =>
            pt.x >= comp.x && pt.x <= comp.x + comp.width &&
            pt.y >= comp.y && pt.y <= comp.y + comp.height
        );
    }

    function isWireInPolygon(wire, polygon) {
        const srcComp = state.components.find(c => c.id === wire.fromCompId);
        const tgtComp = state.components.find(c => c.id === wire.toCompId);
        if (!srcComp || !tgtComp) return false;

        const start = getPinWorldPos(srcComp, 'output', wire.fromPinIdx);
        const end = getPinWorldPos(tgtComp, 'input', wire.toPinIdx);
        const midX = start.x + (end.x - start.x) / 2;

        const steps = 16;
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const mt = 1 - t;
            const px = mt * mt * mt * start.x + 3 * mt * mt * t * midX + 3 * mt * t * t * midX + t * t * t * end.x;
            const py = mt * mt * mt * start.y + 3 * mt * mt * t * start.y + 3 * mt * t * t * end.y + t * t * t * end.y;
            if (pointInPolygon(px, py, polygon)) return true;
        }
        return false;
    }

    function setActiveTool(tool) {
        state.activeTool = tool === 'lasso' ? 'lasso' : 'pan';
        const btnPan = document.getElementById('btn-pan-tool');
        const btnLasso = document.getElementById('btn-lasso-tool');
        if (btnPan) btnPan.classList.toggle('is-active', state.activeTool === 'pan');
        if (btnLasso) btnLasso.classList.toggle('is-active', state.activeTool === 'lasso');

        const ctxLassoLabel = document.getElementById('ctx-lasso-label');
        if (ctxLassoLabel) {
            ctxLassoLabel.textContent = state.activeTool === 'lasso'
                ? 'Switch to Pan Tool'
                : 'Switch to Lasso Tool';
        }

        if (!state.isPanning) {
            canvas.classList.toggle('cursor-lasso', state.activeTool === 'lasso');
            canvas.classList.toggle('cursor-pan', state.activeTool === 'pan');
            canvas.classList.remove('cursor-crosshair');
        }
    }

    function clearSelection() {
        state.selectedComponentIds = [];
        state.selectedWireId = null;
        state.selectedWireIds = [];
        hideCanvasContextMenu();
        updateInspector();
    }

    function selectAll() {
        if (state.components.length === 0 && state.wires.length === 0) {
            showToast('Canvas is empty');
            return;
        }
        state.selectedComponentIds = state.components.map(c => c.id);
        state.selectedWireIds = state.wires.map(w => w.id);
        state.selectedWireId = state.selectedComponentIds.length === 0 && state.selectedWireIds.length === 1
            ? state.selectedWireIds[0]
            : null;
        hideCanvasContextMenu();
        updateInspector();
        const cCount = state.selectedComponentIds.length;
        const wCount = state.selectedWireIds.length;
        showToast(`Selected all (${cCount} component${cCount === 1 ? '' : 's'}${wCount ? ` & ${wCount} wire${wCount === 1 ? '' : 's'}` : ''})`);
    }

    function deleteSelected() {
        let changed = false;
        const wireIdsToDelete = new Set(state.selectedWireIds);
        if (state.selectedWireId) wireIdsToDelete.add(state.selectedWireId);

        if (state.selectedComponentIds.length > 0) {
            const compSet = new Set(state.selectedComponentIds);
            state.components = state.components.filter(c => !compSet.has(c.id));
            state.wires = state.wires.filter(w =>
                !compSet.has(w.fromCompId) &&
                !compSet.has(w.toCompId) &&
                !wireIdsToDelete.has(w.id)
            );
            state.selectedComponentIds = [];
            state.selectedWireIds = [];
            state.selectedWireId = null;
            changed = true;
            showToast('Selection Deleted');
        } else if (wireIdsToDelete.size > 0) {
            state.wires = state.wires.filter(w => !wireIdsToDelete.has(w.id));
            state.selectedWireIds = [];
            state.selectedWireId = null;
            changed = true;
            showToast(wireIdsToDelete.size > 1 ? `${wireIdsToDelete.size} Cables Deleted` : 'Cable Deleted');
        }

        if (changed) {
            hideCanvasContextMenu();
            saveHistory();
            updateInspector();
            updateStats();
        }
    }

    function rotateSelected() {
        if (state.selectedComponentIds.length === 0) return;
        let rotated = 0;
        state.selectedComponentIds.forEach(id => {
            const comp = state.components.find(c => c.id === id);
            if (comp) {
                comp.rotation = ((comp.rotation || 0) + 90) % 360;
                rotated++;
            }
        });
        if (rotated > 0) {
            saveHistory();
            updateInspector();
            showToast(rotated > 1 ? `Rotated ${rotated} components` : 'Rotated 90°');
        }
    }

    function fitBoundsToView(targetComps) {
        const comps = (targetComps && targetComps.length > 0) ? targetComps : state.components;
        if (comps.length === 0) {
            state.zoom = 1.0;
            state.panX = 40;
            state.panY = 40;
            const zLbl = document.getElementById('zoom-label');
            if (zLbl) zLbl.textContent = '100%';
            return;
        }
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        comps.forEach(c => {
            minX = Math.min(minX, c.x);
            minY = Math.min(minY, c.y);
            maxX = Math.max(maxX, c.x + (c.width || 80));
            maxY = Math.max(maxY, c.y + (c.height || 50));
        });
        const pad = 90;
        const bw = Math.max(120, (maxX - minX) + pad * 2);
        const bh = Math.max(100, (maxY - minY) + pad * 2);
        const vw = Math.max(200, canvas.width || canvas.clientWidth || 800);
        const vh = Math.max(200, canvas.height || canvas.clientHeight || 600);
        const newZoom = Math.max(0.35, Math.min(1.35, Math.min(vw / bw, vh / bh)));
        const cx = (minX + maxX) / 2;
        const cy = (minY + maxY) / 2;
        state.zoom = newZoom;
        state.panX = (vw / 2) - cx * newZoom;
        state.panY = (vh / 2) - cy * newZoom;
        const zLbl = document.getElementById('zoom-label');
        if (zLbl) zLbl.textContent = `${Math.round(state.zoom * 100)}%`;
    }

    function updateCanvasSelectionMenu() {
        const bar = document.getElementById('canvas-selection-menu');
        if (!bar) return;

        const compCount = state.selectedComponentIds.length;
        const wireSet = new Set(state.selectedWireIds);
        if (state.selectedWireId) wireSet.add(state.selectedWireId);
        const wireCount = wireSet.size;
        const hasAny = compCount > 0 || wireCount > 0;

        if (!hasAny) {
            bar.classList.add('hidden');
            return;
        }

        const summaryEl = document.getElementById('canvas-sel-summary');
        if (summaryEl) {
            const parts = [];
            if (compCount > 0) parts.push(`${compCount} ${compCount === 1 ? 'component' : 'components'}`);
            if (wireCount > 0) parts.push(`${wireCount} ${wireCount === 1 ? 'wire' : 'wires'}`);
            const allSelected = state.components.length > 0 && compCount === state.components.length;
            summaryEl.textContent = allSelected && compCount > 1
                ? `All · ${parts.join(' · ')}`
                : parts.join(' · ');
        }

        const btnDup = document.getElementById('btn-canvas-dup');
        const btnCopy = document.getElementById('btn-canvas-copy');
        const btnRot = document.getElementById('btn-canvas-rotate');
        const btnFit = document.getElementById('btn-canvas-fit');
        const hasComps = compCount > 0;
        if (btnDup) btnDup.classList.toggle('hidden', !hasComps);
        if (btnCopy) btnCopy.classList.toggle('hidden', !hasComps);
        if (btnRot) btnRot.classList.toggle('hidden', !hasComps);
        if (btnFit) btnFit.classList.toggle('hidden', !hasComps);

        bar.classList.remove('hidden');
    }

    function hideCanvasContextMenu() {
        const menu = document.getElementById('canvas-context-menu');
        if (menu) menu.classList.add('hidden');
    }

    function showCanvasContextMenu(clientX, clientY) {
        const menu = document.getElementById('canvas-context-menu');
        const viewport = document.getElementById('canvas-viewport');
        if (!menu || !viewport) return;

        const compCount = state.selectedComponentIds.length;
        const wireSet = new Set(state.selectedWireIds);
        if (state.selectedWireId) wireSet.add(state.selectedWireId);
        const wireCount = wireSet.size;
        const hasSelection = compCount > 0 || wireCount > 0;
        const hasComps = compCount > 0;

        const header = document.getElementById('ctx-header');
        if (header) {
            if (hasSelection) {
                const parts = [];
                if (compCount > 0) parts.push(`${compCount} item${compCount === 1 ? '' : 's'}`);
                if (wireCount > 0) parts.push(`${wireCount} wire${wireCount === 1 ? '' : 's'}`);
                header.textContent = `Selected · ${parts.join(', ')}`;
            } else {
                header.textContent = 'Canvas Actions';
            }
        }

        menu.querySelectorAll('.ctx-requires-selection').forEach(el => {
            const action = el.getAttribute('data-ctx-action');
            if (action === 'duplicate' || action === 'copy' || action === 'rotate') {
                el.classList.toggle('hidden', !hasComps);
            } else {
                el.classList.toggle('hidden', !hasSelection);
            }
        });

        const pasteBtn = menu.querySelector('[data-ctx-action="paste"]');
        if (pasteBtn) {
            const hasClip = !!(clipboard && clipboard.components && clipboard.components.length > 0);
            pasteBtn.classList.toggle('is-disabled', !hasClip);
        }

        const selectAllBtn = menu.querySelector('[data-ctx-action="select-all"]');
        if (selectAllBtn) {
            const hasItems = state.components.length > 0 || state.wires.length > 0;
            selectAllBtn.classList.toggle('is-disabled', !hasItems);
        }

        menu.classList.remove('hidden');

        // Position clamped inside canvas viewport
        const vRect = viewport.getBoundingClientRect();
        const mWidth = menu.offsetWidth || 232;
        const mHeight = menu.offsetHeight || 260;
        let left = clientX - vRect.left;
        let top = clientY - vRect.top;
        if (left + mWidth > vRect.width - 10) left = Math.max(10, vRect.width - mWidth - 10);
        if (top + mHeight > vRect.height - 10) top = Math.max(10, vRect.height - mHeight - 10);
        menu.style.left = `${Math.max(10, left)}px`;
        menu.style.top = `${Math.max(10, top)}px`;
    }

    function isWireInRect(wire, x1, y1, x2, y2) {
        const srcComp = state.components.find(c => c.id === wire.fromCompId);
        const tgtComp = state.components.find(c => c.id === wire.toCompId);
        if (!srcComp || !tgtComp) return false;

        const start = getPinWorldPos(srcComp, 'output', wire.fromPinIdx);
        const end = getPinWorldPos(tgtComp, 'input', wire.toPinIdx);
        const midX = start.x + (end.x - start.x) / 2;

        const steps = 16;
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const mt = 1 - t;
            const px = mt * mt * mt * start.x + 3 * mt * mt * t * midX + 3 * mt * t * t * midX + t * t * t * end.x;
            const py = mt * mt * mt * start.y + 3 * mt * mt * t * start.y + 3 * mt * t * t * end.y + t * t * t * end.y;
            if (px >= x1 && px <= x2 && py >= y1 && py <= y2) return true;
        }
        return false;
    }

    // ========================================
    // CANVAS MOUSE EVENTS
    // ========================================
    canvas.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (state.suppressNextContextMenu) {
            state.suppressNextContextMenu = false;
            return;
        }
        const pos = screenToWorld(e.clientX, e.clientY);
        const hitComp = findComponentAt(pos.x, pos.y);
        const hitWire = !hitComp ? findWireAt(pos.x, pos.y) : null;

        if (hitComp && !state.selectedComponentIds.includes(hitComp.id)) {
            state.selectedComponentIds = [hitComp.id];
            syncSelectedWiresForComponents();
            updateInspector();
        } else if (hitWire && hitWire.id !== state.selectedWireId && !state.selectedWireIds.includes(hitWire.id)) {
            state.selectedComponentIds = [];
            state.selectedWireId = hitWire.id;
            state.selectedWireIds = [hitWire.id];
            updateInspector();
        }

        showCanvasContextMenu(e.clientX, e.clientY);
    });

    // Also suppress native right-click popup anywhere inside canvas viewport overlays
    document.getElementById('canvas-viewport')?.addEventListener('contextmenu', (e) => {
        e.preventDefault();
    });

    canvas.addEventListener('mousedown', (e) => {
        hideCanvasContextMenu();

        const pos = screenToWorld(e.clientX, e.clientY);
        state.mouseWorldX = pos.x;
        state.mouseWorldY = pos.y;

        // RIGHT MOUSE BUTTON: Drag to select components & wires (quick click opens Liquid Glass context menu)
        if (e.button === 2) {
            e.preventDefault();
            state.isRightDragSelecting = true;
            state.rightDragMoved = false;
            state.rightDragDownX = e.clientX;
            state.rightDragDownY = e.clientY;
            state.rightDragStartWorld = { x: pos.x, y: pos.y };
            state.rightDragShift = e.shiftKey;
            state.boxSelectStart = { x: pos.x, y: pos.y };
            state.boxSelectCurrent = { x: pos.x, y: pos.y };
            return;
        }

        // Explicit Pan: middle-click, Space+click, or Ctrl+Left-click (works in any tool mode)
        if (e.button === 1 || spaceDown || (e.button === 0 && (ctrlDown || e.ctrlKey))) {
            e.preventDefault();
            state.isPanning = true;
            state.panMoved = false;
            state.panStartedOnEmpty = false;
            state.panDownX = e.clientX;
            state.panDownY = e.clientY;
            state.panStartX = e.clientX - state.panX;
            state.panStartY = e.clientY - state.panY;
            canvas.classList.add('cursor-panning');
            canvas.classList.remove('cursor-pan', 'cursor-lasso');
            return;
        }

        if (e.button !== 0) return;

        // LASSO TOOL MODE: freehand selection (or drag if clicking an already-selected component)
        if (state.activeTool === 'lasso') {
            const hitComp = findComponentAt(pos.x, pos.y);
            if (hitComp && state.selectedComponentIds.includes(hitComp.id) && !e.shiftKey) {
                state.isDraggingComponents = true;
                state.dragMouseStartX = pos.x;
                state.dragMouseStartY = pos.y;
                state.dragOrigPositions = {};
                state.selectedComponentIds.forEach(id => {
                    const c = state.components.find(cc => cc.id === id);
                    if (c) state.dragOrigPositions[id] = { x: c.x, y: c.y };
                });
                return;
            }

            if (!e.shiftKey) {
                state.selectedComponentIds = [];
                state.selectedWireId = null;
                state.selectedWireIds = [];
                updateInspector();
            }
            state.isLassoSelecting = true;
            state.lassoPoints = [{ x: pos.x, y: pos.y }];
            return;
        }

        // PAN TOOL MODE (Default): interact with pins/components/wires, left-drag empty canvas to pan
        // 1. Click on pin → start wire
        const hitPin = findPinAt(pos.x, pos.y);
        if (hitPin) {
            state.wireStartPin = hitPin;
            return;
        }

        // 2. Click on component
        const hitComp = findComponentAt(pos.x, pos.y);
        if (hitComp) {
            state.selectedWireId = null;

            // Toggle switch / button on click
            if (hitComp.type === 'SWITCH') {
                hitComp.state.toggle = !hitComp.state.toggle;
                saveHistory();
            } else if (hitComp.type === 'BUTTON') {
                hitComp.state.pressed = true;
            }

            // Selection
            if (!e.shiftKey && !state.selectedComponentIds.includes(hitComp.id)) {
                state.selectedComponentIds = [hitComp.id];
            } else if (e.shiftKey) {
                if (state.selectedComponentIds.includes(hitComp.id)) {
                    state.selectedComponentIds = state.selectedComponentIds.filter(id => id !== hitComp.id);
                } else {
                    state.selectedComponentIds.push(hitComp.id);
                }
            }
            syncSelectedWiresForComponents();

            // Start drag — total-displacement approach
            state.isDraggingComponents = true;
            state.dragMouseStartX = pos.x;
            state.dragMouseStartY = pos.y;
            state.dragOrigPositions = {};
            state.selectedComponentIds.forEach(id => {
                const c = state.components.find(cc => cc.id === id);
                if (c) state.dragOrigPositions[id] = { x: c.x, y: c.y };
            });

            updateInspector();
            return;
        }

        // 3. Click on wire / cable
        const hitWire = findWireAt(pos.x, pos.y);
        if (hitWire) {
            if (e.shiftKey) {
                if (state.selectedWireIds.includes(hitWire.id)) {
                    state.selectedWireIds = state.selectedWireIds.filter(id => id !== hitWire.id);
                } else {
                    state.selectedWireIds.push(hitWire.id);
                }
                state.selectedWireId = (state.selectedComponentIds.length === 0 && state.selectedWireIds.length === 1)
                    ? state.selectedWireIds[0]
                    : null;
            } else {
                state.selectedWireId = hitWire.id;
                state.selectedWireIds = [hitWire.id];
                state.selectedComponentIds = [];
            }
            updateInspector();
            return;
        }

        // 4. Empty space → Left-Mouse Button Pan (and plain click without drag deselects)
        e.preventDefault();
        state.isPanning = true;
        state.panMoved = false;
        state.panStartedOnEmpty = !e.shiftKey;
        state.panDownX = e.clientX;
        state.panDownY = e.clientY;
        state.panStartX = e.clientX - state.panX;
        state.panStartY = e.clientY - state.panY;
        canvas.classList.add('cursor-panning');
        canvas.classList.remove('cursor-pan');
    });

    canvas.addEventListener('mousemove', (e) => {
        const pos = screenToWorld(e.clientX, e.clientY);
        state.mouseWorldX = pos.x;
        state.mouseWorldY = pos.y;

        if (state.isPanning) {
            if (Math.hypot(e.clientX - state.panDownX, e.clientY - state.panDownY) > 4) {
                state.panMoved = true;
            }
            state.panX = e.clientX - state.panStartX;
            state.panY = e.clientY - state.panStartY;
            return;
        }

        // Smooth component dragging — total displacement from drag start
        if (state.isDraggingComponents && state.selectedComponentIds.length > 0) {
            const totalDx = pos.x - state.dragMouseStartX;
            const totalDy = pos.y - state.dragMouseStartY;

            state.selectedComponentIds.forEach(id => {
                const comp = state.components.find(c => c.id === id);
                const orig = state.dragOrigPositions[id];
                if (comp && orig) {
                    let targetX = orig.x + totalDx;
                    let targetY = orig.y + totalDy;
                    if (state.snapToGrid) {
                        targetX = Math.round(targetX / state.gridSize) * state.gridSize;
                        targetY = Math.round(targetY / state.gridSize) * state.gridSize;
                    }
                    comp.x = targetX;
                    comp.y = targetY;
                }
            });
            return;
        }

        if (state.isRightDragSelecting) {
            if (!state.rightDragMoved && Math.hypot(e.clientX - state.rightDragDownX, e.clientY - state.rightDragDownY) > 5) {
                state.rightDragMoved = true;
                canvas.classList.add('cursor-lasso');
                canvas.classList.remove('cursor-pan');
                if (state.activeTool === 'lasso') {
                    state.isLassoSelecting = true;
                    state.lassoPoints = [state.rightDragStartWorld, { x: pos.x, y: pos.y }];
                } else {
                    state.isBoxSelecting = true;
                    state.boxSelectStart = { ...state.rightDragStartWorld };
                    state.boxSelectCurrent = { x: pos.x, y: pos.y };
                }
            }
            if (state.rightDragMoved) {
                if (state.isLassoSelecting) {
                    const last = state.lassoPoints[state.lassoPoints.length - 1];
                    if (!last || Math.hypot(pos.x - last.x, pos.y - last.y) >= 4 / state.zoom) {
                        state.lassoPoints.push({ x: pos.x, y: pos.y });
                    }
                } else if (state.isBoxSelecting) {
                    state.boxSelectCurrent = { x: pos.x, y: pos.y };
                }
            }
            return;
        }

        if (state.isLassoSelecting) {
            const last = state.lassoPoints[state.lassoPoints.length - 1];
            if (!last || Math.hypot(pos.x - last.x, pos.y - last.y) >= 4 / state.zoom) {
                state.lassoPoints.push({ x: pos.x, y: pos.y });
            }
            return;
        }

        if (state.isBoxSelecting) {
            state.boxSelectCurrent = { x: pos.x, y: pos.y };
        }
    });

    window.addEventListener('mouseup', (e) => {
        if (state.isRightDragSelecting && e.button === 2) {
            const didDrag = state.rightDragMoved;
            state.isRightDragSelecting = false;
            state.rightDragMoved = false;
            if (state.activeTool !== 'lasso' && !state.isPanning) {
                canvas.classList.remove('cursor-lasso');
                canvas.classList.add('cursor-pan');
            }
            if (didDrag) {
                state.suppressNextContextMenu = true;
                setTimeout(() => { state.suppressNextContextMenu = false; }, 250);
            }
        }

        if (state.isPanning) {
            const wasEmptyClick = state.panStartedOnEmpty && !state.panMoved;
            state.isPanning = false;
            state.panStartedOnEmpty = false;
            canvas.classList.remove('cursor-panning');
            if (state.activeTool === 'lasso' && !ctrlDown && !spaceDown) {
                canvas.classList.add('cursor-lasso');
            } else {
                canvas.classList.add('cursor-pan');
            }
            if (wasEmptyClick) {
                clearSelection();
            }
        }

        // Release push button
        state.components.forEach(comp => {
            if (comp.type === 'BUTTON' && comp.state.pressed) {
                comp.state.pressed = false;
            }
        });

        // Complete wire
        if (state.wireStartPin) {
            const pos = screenToWorld(e.clientX, e.clientY);
            const hitPin = findPinAt(pos.x, pos.y);

            if (hitPin && hitPin.compId !== state.wireStartPin.compId && hitPin.type !== state.wireStartPin.type) {
                const outPin = state.wireStartPin.type === 'output' ? state.wireStartPin : hitPin;
                const inPin = state.wireStartPin.type === 'input' ? state.wireStartPin : hitPin;

                const exists = state.wires.some(w =>
                    w.fromCompId === outPin.compId && w.fromPinIdx === outPin.pinIdx &&
                    w.toCompId === inPin.compId && w.toPinIdx === inPin.pinIdx
                );
                if (!exists) {
                    state.wires.push({
                        id: 'wire_' + Math.random().toString(36).substr(2, 9),
                        fromCompId: outPin.compId,
                        fromPinIdx: outPin.pinIdx,
                        toCompId: inPin.compId,
                        toPinIdx: inPin.pinIdx,
                        value: 0
                    });
                    saveHistory();
                    updateInspector();
                    showToast('Wire Connected');
                }
            }
            state.wireStartPin = null;
        }

        // Finish Lasso freehand selection (selects components AND wires inside/connecting them)
        if (state.isLassoSelecting) {
            state.isLassoSelecting = false;
            const polygon = state.lassoPoints;
            state.lassoPoints = [];

            if (polygon.length >= 3) {
                const pickedComps = state.components
                    .filter(c => isComponentInPolygon(c, polygon))
                    .map(c => c.id);
                const pickedWires = state.wires
                    .filter(w => isWireInPolygon(w, polygon))
                    .map(w => w.id);

                if (e.shiftKey || state.rightDragShift) {
                    const mergedComps = new Set([...state.selectedComponentIds, ...pickedComps]);
                    state.selectedComponentIds = Array.from(mergedComps);
                    syncSelectedWiresForComponents([...state.selectedWireIds, ...pickedWires]);
                } else {
                    state.selectedComponentIds = pickedComps;
                    syncSelectedWiresForComponents(pickedWires);
                }
                updateInspector();
            } else if (polygon.length > 0) {
                const pt = polygon[0];
                const hitComp = findComponentAt(pt.x, pt.y);
                const hitWire = !hitComp ? findWireAt(pt.x, pt.y) : null;
                if (hitComp) {
                    state.selectedComponentIds = [hitComp.id];
                    syncSelectedWiresForComponents();
                } else if (hitWire) {
                    state.selectedComponentIds = [];
                    state.selectedWireId = hitWire.id;
                    state.selectedWireIds = [hitWire.id];
                }
                updateInspector();
            }

            // Auto-switch back to Pan mode once component(s)/wire(s) are selected (unless holding Shift to add more)
            const hasSelection = state.selectedComponentIds.length > 0 || state.selectedWireIds.length > 0 || !!state.selectedWireId;
            if (hasSelection && !e.shiftKey && !state.rightDragShift && state.activeTool === 'lasso') {
                setActiveTool('pan');
            }
            state.rightDragShift = false;
        }

        // Finish box select (Right-Drag selection — selects intersecting components & wires)
        if (state.isBoxSelecting) {
            state.isBoxSelecting = false;
            const x1 = Math.min(state.boxSelectStart.x, state.boxSelectCurrent.x);
            const x2 = Math.max(state.boxSelectStart.x, state.boxSelectCurrent.x);
            const y1 = Math.min(state.boxSelectStart.y, state.boxSelectCurrent.y);
            const y2 = Math.max(state.boxSelectStart.y, state.boxSelectCurrent.y);

            const pickedComps = state.components
                .filter(c => (c.x + c.width) >= x1 && c.x <= x2 && (c.y + c.height) >= y1 && c.y <= y2)
                .map(c => c.id);
            const pickedWires = state.wires
                .filter(w => isWireInRect(w, x1, y1, x2, y2))
                .map(w => w.id);

            if (e.shiftKey || state.rightDragShift) {
                const mergedComps = new Set([...state.selectedComponentIds, ...pickedComps]);
                state.selectedComponentIds = Array.from(mergedComps);
                syncSelectedWiresForComponents([...state.selectedWireIds, ...pickedWires]);
            } else {
                state.selectedComponentIds = pickedComps;
                syncSelectedWiresForComponents(pickedWires);
            }
            state.rightDragShift = false;
            updateInspector();
        }

        if (state.isDraggingComponents) {
            state.isDraggingComponents = false;
            state.dragOrigPositions = {};
            saveHistory();
        }
    });

    // Zoom with mouse wheel
    canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        hideCanvasContextMenu();
        const zoomFactor = 1.1;
        const pos = screenToWorld(e.clientX, e.clientY);

        let newZoom = e.deltaY < 0 ? state.zoom * zoomFactor : state.zoom / zoomFactor;
        newZoom = Math.max(0.3, Math.min(3.0, newZoom));

        state.panX -= (pos.x * newZoom - pos.x * state.zoom);
        state.panY -= (pos.y * newZoom - pos.y * state.zoom);
        state.zoom = newZoom;

        document.getElementById('zoom-label').textContent = `${Math.round(state.zoom * 100)}%`;
    }, { passive: false });

    // Double-click on canvas: quick-edit text & notes
    canvas.addEventListener('dblclick', (e) => {
        const pos = screenToWorld(e.clientX, e.clientY);
        const hitComp = findComponentAt(pos.x, pos.y);
        if (hitComp && COMPONENT_SPECS[hitComp.type]?.isAnnotation) {
            state.selectedComponentIds = [hitComp.id];
            syncSelectedWiresForComponents();
            updateInspector();
            const textInput = document.getElementById('prop-annot-text');
            if (textInput) {
                textInput.focus();
                textInput.select();
            }
        }
    });

    // ========================================
    // KEYBOARD EVENTS
    // ========================================
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Control') {
            ctrlDown = true;
            if (!state.isPanning && !state.isDraggingComponents) {
                canvas.classList.add('cursor-pan');
                canvas.classList.remove('cursor-lasso');
            }
        }
        if (e.key === ' ' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
            spaceDown = true;
            e.preventDefault();
            if (!state.isPanning && !state.isDraggingComponents) {
                canvas.classList.add('cursor-pan');
                canvas.classList.remove('cursor-lasso');
            }
        }

        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;

        if ((e.ctrlKey || e.metaKey) && (e.key === 'a' || e.key === 'A')) {
            e.preventDefault();
            selectAll();
        } else if (e.key === 'Delete' || e.key === 'Backspace') {
            deleteSelected();
        } else if (!e.ctrlKey && !e.metaKey && (e.key === 'l' || e.key === 'L')) {
            e.preventDefault();
            const nextTool = state.activeTool === 'lasso' ? 'pan' : 'lasso';
            setActiveTool(nextTool);
            showToast(nextTool === 'lasso' ? 'Lasso Tool Active — drag to select' : 'Pan Tool Active — left-drag to pan');
        } else if (!e.ctrlKey && !e.metaKey && (e.key === 'v' || e.key === 'V')) {
            setActiveTool('pan');
        } else if (!e.ctrlKey && !e.metaKey && (e.key === 'r' || e.key === 'R')) {
            rotateSelected();
        } else if ((e.ctrlKey || e.metaKey) && (e.key === 'c' || e.key === 'C')) {
            e.preventDefault();
            copySelected();
        } else if ((e.ctrlKey || e.metaKey) && (e.key === 'v' || e.key === 'V')) {
            e.preventDefault();
            pasteClipboard();
        } else if ((e.ctrlKey || e.metaKey) && (e.key === 'x' || e.key === 'X')) {
            e.preventDefault();
            copySelected();
            deleteSelected();
        } else if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
            e.preventDefault();
            undo();
        } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) {
            e.preventDefault();
            redo();
        } else if ((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'D')) {
            e.preventDefault();
            duplicateSelected();
        } else if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
            e.preventDefault();
            if (window.CircuitFlowAuth?.getCurrentUser?.()) {
                document.getElementById('btn-cloud-save')?.click();
            } else {
                document.getElementById('btn-save')?.click();
            }
        } else if ((e.ctrlKey || e.metaKey) && (e.key === 'n' || e.key === 'N')) {
            e.preventDefault();
            addNewTab();
        } else if (e.key === 'Escape') {
            state.wireStartPin = null;
            state.isLassoSelecting = false;
            state.lassoPoints = [];
            state.isBoxSelecting = false;
            state.isRightDragSelecting = false;
            state.rightDragMoved = false;
            hideCanvasContextMenu();
            if (state.selectedComponentIds.length > 0 || state.selectedWireId || state.selectedWireIds.length > 0) {
                clearSelection();
            } else if (state.activeTool === 'lasso') {
                setActiveTool('pan');
                showToast('Switched to Pan Tool');
            }
        }
    });

    window.addEventListener('keyup', (e) => {
        if (e.key === 'Control') {
            ctrlDown = false;
            if (!state.isPanning && state.activeTool === 'lasso' && !spaceDown) {
                canvas.classList.remove('cursor-pan');
                canvas.classList.add('cursor-lasso');
            }
        }
        if (e.key === ' ') {
            spaceDown = false;
            if (!state.isPanning && state.activeTool === 'lasso' && !ctrlDown) {
                canvas.classList.remove('cursor-pan');
                canvas.classList.add('cursor-lasso');
            }
        }
    });

    // ========================================
    // PALETTE — CLICK + HTML5 DRAG-AND-DROP
    // ========================================
    document.querySelectorAll('.component-drag-card').forEach(card => {
        // Click to add at center of viewport
        card.addEventListener('click', () => {
            const type = card.getAttribute('data-comp-type');
            if (!COMPONENT_SPECS[type]) return;
            const rect = canvas.getBoundingClientRect();
            const worldPos = screenToWorld(rect.left + canvas.clientWidth / 2, rect.top + canvas.clientHeight / 2);
            const comp = createComponent(type, worldPos.x, worldPos.y);
            if (comp) {
                state.components.push(comp);
                state.selectedComponentIds = [comp.id];
                state.selectedWireId = null;
                state.selectedWireIds = [];
                saveHistory();
                updateInspector();
                showToast(`Added ${COMPONENT_SPECS[type].title}`);
            }
        });

        // HTML5 Drag from palette
        card.setAttribute('draggable', 'true');
        card.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', card.getAttribute('data-comp-type'));
            e.dataTransfer.effectAllowed = 'copy';
            card.classList.add('dragging');
        });
        card.addEventListener('dragend', () => {
            card.classList.remove('dragging');
        });
    });

    // Palette search filter
    const searchInput = document.getElementById('input-search-components');
    searchInput?.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        document.querySelectorAll('.component-drag-card').forEach(card => {
            const text = card.textContent.toLowerCase();
            const type = (card.getAttribute('data-comp-type') || '').toLowerCase();
            const matches = !query || text.includes(query) || type.includes(query);
            card.style.display = matches ? '' : 'none';
        });
        document.querySelectorAll('.palette-category').forEach(cat => {
            const visibleCards = cat.querySelectorAll('.component-drag-card:not([style*="display: none"])');
            cat.style.display = visibleCards.length > 0 ? '' : 'none';
        });
    });

    // Canvas drop target
    canvas.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        canvas.classList.add('canvas-drop-active');
    });
    canvas.addEventListener('dragleave', () => {
        canvas.classList.remove('canvas-drop-active');
    });
    canvas.addEventListener('drop', (e) => {
        e.preventDefault();
        canvas.classList.remove('canvas-drop-active');

        // Check if files (.circuit or .json) were dropped onto canvas
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleUploadedFiles(Array.from(e.dataTransfer.files));
            return;
        }
        const type = e.dataTransfer.getData('text/plain');
        if (type && COMPONENT_SPECS[type]) {
            const pos = screenToWorld(e.clientX, e.clientY);
            const comp = createComponent(type, pos.x, pos.y);
            if (comp) {
                state.components.push(comp);
                state.selectedComponentIds = [comp.id];
                state.selectedWireId = null;
                state.selectedWireIds = [];
                saveHistory();
                updateInspector();
                showToast(`Dropped ${COMPONENT_SPECS[type].title}`);
            }
        }
    });

    // ========================================
    // INSPECTOR PANEL
    // ========================================
    function updateInspector() {
        const detailsContainer = document.getElementById('selection-details');
        const wireDetailsContainer = document.getElementById('wire-details');
        const noSelectionMsg = document.getElementById('no-selection-msg');
        if (!detailsContainer || !noSelectionMsg) return;

        // 1. Wire / Cable selected
        if (state.selectedWireId) {
            const wire = state.wires.find(w => w.id === state.selectedWireId);
            if (wire && wireDetailsContainer) {
                noSelectionMsg.classList.add('hidden');
                detailsContainer.classList.add('hidden');
                wireDetailsContainer.classList.remove('hidden');

                const srcComp = state.components.find(c => c.id === wire.fromCompId);
                const tgtComp = state.components.find(c => c.id === wire.toCompId);

                document.getElementById('prop-wire-id').textContent = '#' + wire.id;
                const wireValEl = document.getElementById('prop-wire-val');
                if (wireValEl) {
                    wireValEl.textContent = wire.value === 1 ? 'HIGH (1)' : 'LOW (0)';
                    wireValEl.className = `font-mono font-bold px-2 py-0.5 rounded ${wire.value === 1 ? 'text-emerald-400 bg-emerald-500/10' : 'text-slate-400 bg-slate-800'
                        }`;
                }

                const fromEl = document.getElementById('prop-wire-from');
                if (fromEl) {
                    fromEl.textContent = srcComp ? (srcComp.label || srcComp.type) + ' (Output)' : wire.fromCompId;
                }

                const toEl = document.getElementById('prop-wire-to');
                if (toEl) {
                    toEl.textContent = tgtComp ? (tgtComp.label || tgtComp.type) + ` (In ${wire.toPinIdx + 1})` : wire.toCompId;
                }

                updateCanvasSelectionMenu();
                updateStats();
                return;
            }
        }

        if (wireDetailsContainer) wireDetailsContainer.classList.add('hidden');

        // 2. Single Component selected
        if (state.selectedComponentIds.length === 1) {
            const comp = state.components.find(c => c.id === state.selectedComponentIds[0]);
            if (!comp) return;

            noSelectionMsg.classList.add('hidden');
            detailsContainer.classList.remove('hidden');

            document.getElementById('prop-comp-title').textContent = COMPONENT_SPECS[comp.type]?.title || comp.type;
            document.getElementById('prop-comp-id').textContent = '#' + comp.id;
            document.getElementById('prop-input-label').value = comp.label || '';

            // Gate inputs config
            const inputsConfig = document.getElementById('prop-inputs-config');
            if (['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'].includes(comp.type)) {
                inputsConfig.classList.remove('hidden');
                document.getElementById('prop-select-inputs').value = comp.numInputs;
            } else {
                inputsConfig.classList.add('hidden');
            }

            // MUX / DEMUX configurable input & output points (minimum 1 each)
            const muxDemuxConfig = document.getElementById('prop-mux-demux-config');
            if (muxDemuxConfig) {
                const isMuxDemux = comp.type === 'MUX' || comp.type === 'DEMUX';
                muxDemuxConfig.classList.toggle('hidden', !isMuxDemux);
                if (isMuxDemux) {
                    const inCount = Math.max(1, comp.pins.inputs.length || comp.numInputs || 1);
                    const outCount = Math.max(1, comp.pins.outputs.length || comp.numOutputs || 1);
                    const inEl = document.getElementById('prop-input-points');
                    const outEl = document.getElementById('prop-output-points');
                    if (inEl) inEl.value = inCount;
                    if (outEl) outEl.value = outCount;
                    const decIn = document.getElementById('btn-dec-inputs');
                    const incIn = document.getElementById('btn-inc-inputs');
                    const decOut = document.getElementById('btn-dec-outputs');
                    const incOut = document.getElementById('btn-inc-outputs');
                    if (decIn) decIn.disabled = inCount <= 1;
                    if (incIn) incIn.disabled = inCount >= 16;
                    if (decOut) decOut.disabled = outCount <= 1;
                    if (incOut) incOut.disabled = outCount >= 16;
                }
            }

            // Toggle config (for Switch)
            const toggleConfig = document.getElementById('prop-toggle-config');
            if (comp.type === 'SWITCH') {
                toggleConfig.classList.remove('hidden');
            } else {
                toggleConfig.classList.add('hidden');
            }

            // Ports monitor
            const pinsList = document.getElementById('prop-pins-list');
            pinsList.innerHTML = '';
            comp.pins.inputs.forEach((p, idx) => {
                pinsList.innerHTML += `<div class="flex justify-between py-1 border-b border-slate-800">
                    <span class="text-slate-400">${p.name || `Input ${idx + 1}`}</span>
                    <span class="${p.value ? 'text-emerald-400 font-bold' : 'text-slate-500'}">${p.value}</span>
                </div>`;
            });
            comp.pins.outputs.forEach((p, idx) => {
                const outLabel = p.name && p.name !== 'OUT'
                    ? p.name
                    : (comp.pins.outputs.length > 1 ? `Output ${idx + 1}` : 'Output');
                pinsList.innerHTML += `<div class="flex justify-between py-1 border-b border-slate-800">
                    <span class="text-slate-400">${outLabel}</span>
                    <span class="${p.value ? 'text-emerald-400 font-bold' : 'text-slate-500'}">${p.value}</span>
                </div>`;
            });

            // Annotations & Notes configuration
            const isAnnotation = !!COMPONENT_SPECS[comp.type]?.isAnnotation;
            const annotConfig = document.getElementById('prop-annotation-config');
            const portsWrapper = document.getElementById('prop-ports-wrapper');

            if (isAnnotation && annotConfig) {
                annotConfig.classList.remove('hidden');
                if (portsWrapper) portsWrapper.classList.add('hidden');

                const textInput = document.getElementById('prop-annot-text');
                const textLabel = document.getElementById('prop-annot-text-label');
                if (textInput) {
                    textInput.value = comp.text || '';
                    if (textLabel) {
                        textLabel.textContent = comp.type === 'TEXT' ? 'Text Content' : (comp.type === 'NOTE_BOX' ? 'Note Details' : 'Section Description');
                    }
                }

                // Font size (only for TEXT)
                const fontWrapper = document.getElementById('prop-annot-fontsize-wrapper');
                const fontSelect = document.getElementById('prop-annot-fontsize');
                if (fontWrapper && fontSelect) {
                    fontWrapper.classList.toggle('hidden', comp.type !== 'TEXT');
                    if (comp.type === 'TEXT') {
                        fontSelect.value = String(comp.fontSize || 15);
                    }
                }

                // Size inputs (for NOTE_BOX and SECTION_FRAME)
                const sizeWrapper = document.getElementById('prop-annot-size-wrapper');
                const widthInput = document.getElementById('prop-annot-width');
                const heightInput = document.getElementById('prop-annot-height');
                if (sizeWrapper && widthInput && heightInput) {
                    sizeWrapper.classList.toggle('hidden', comp.type === 'TEXT');
                    if (comp.type !== 'TEXT') {
                        widthInput.value = comp.width || (comp.type === 'NOTE_BOX' ? 220 : 320);
                        heightInput.value = comp.height || (comp.type === 'NOTE_BOX' ? 130 : 200);
                    }
                }

                // Active color swatch
                const activeColor = (comp.color || '#10b981').toLowerCase();
                document.querySelectorAll('.annot-color-btn').forEach(btn => {
                    const btnColor = (btn.getAttribute('data-color') || '').toLowerCase();
                    btn.classList.toggle('active', btnColor === activeColor);
                });
                const customColorInput = document.getElementById('prop-annot-custom-color');
                if (customColorInput) customColorInput.value = activeColor;
            } else {
                if (annotConfig) annotConfig.classList.add('hidden');
                if (portsWrapper) portsWrapper.classList.remove('hidden');
            }
        } else {
            noSelectionMsg.classList.remove('hidden');
            detailsContainer.classList.add('hidden');
        }

        const truthTabContent = document.getElementById('tab-content-truth');
        if (truthTabContent && !truthTabContent.classList.contains('hidden')) {
            generateTruthTable();
        }

        updateCanvasSelectionMenu();
        updateStats();
    }

    function duplicateSelected() {
        if (state.selectedComponentIds.length === 0) return;
        const idMap = {};
        const newIds = [];
        state.selectedComponentIds.forEach(id => {
            const comp = state.components.find(c => c.id === id);
            if (comp) {
                const copy = createComponent(comp.type, comp.x + 30, comp.y + 30);
                copy.label = comp.label;
                copy.rotation = comp.rotation || 0;
                copy.numInputs = comp.numInputs;
                copy.numOutputs = comp.numOutputs;
                if (comp.text !== undefined) copy.text = comp.text;
                if (comp.color !== undefined) copy.color = comp.color;
                if (comp.fontSize !== undefined) copy.fontSize = comp.fontSize;
                if (comp.width !== undefined) copy.width = comp.width;
                if (comp.height !== undefined) copy.height = comp.height;
                updateComponentPins(copy);
                state.components.push(copy);
                idMap[comp.id] = copy.id;
                newIds.push(copy.id);
            }
        });

        // Also duplicate wires connecting the duplicated components
        const newWireIds = [];
        const origSet = new Set(state.selectedComponentIds);
        const internalWires = state.wires.filter(w => origSet.has(w.fromCompId) && origSet.has(w.toCompId));
        internalWires.forEach(w => {
            if (idMap[w.fromCompId] && idMap[w.toCompId]) {
                const newWire = {
                    id: 'wire_' + Math.random().toString(36).substr(2, 9),
                    fromCompId: idMap[w.fromCompId],
                    fromPinIdx: w.fromPinIdx,
                    toCompId: idMap[w.toCompId],
                    toPinIdx: w.toPinIdx,
                    value: 0
                };
                state.wires.push(newWire);
                newWireIds.push(newWire.id);
            }
        });

        state.selectedComponentIds = newIds;
        state.selectedWireId = null;
        state.selectedWireIds = newWireIds;
        saveHistory();
        updateInspector();
        showToast(newIds.length > 1 ? `Duplicated ${newIds.length} components` : 'Duplicated');
    }

    // ========================================
    // CLIPBOARD SYSTEM (Ctrl+C / Ctrl+V / Ctrl+X)
    // ========================================
    function copySelected() {
        if (state.selectedComponentIds.length === 0) {
            showToast('No components selected to copy', 'error');
            return;
        }

        const compsToCopy = state.components.filter(c => state.selectedComponentIds.includes(c.id));
        const internalWires = state.wires.filter(w =>
            state.selectedComponentIds.includes(w.fromCompId) &&
            state.selectedComponentIds.includes(w.toCompId)
        );

        clipboard = {
            components: JSON.parse(JSON.stringify(compsToCopy)),
            wires: JSON.parse(JSON.stringify(internalWires))
        };

        showToast(`Copied ${compsToCopy.length} component${compsToCopy.length > 1 ? 's' : ''}`);
    }

    function pasteClipboard() {
        if (!clipboard || !clipboard.components || clipboard.components.length === 0) {
            showToast('Clipboard is empty', 'error');
            return;
        }

        const idMap = {};
        const newComponentIds = [];
        const OFFSET = 30;

        const newComponents = clipboard.components.map(oldComp => {
            const newId = 'comp_' + Math.random().toString(36).substr(2, 9);
            idMap[oldComp.id] = newId;
            newComponentIds.push(newId);

            let newX = oldComp.x + OFFSET;
            let newY = oldComp.y + OFFSET;
            if (state.snapToGrid) {
                newX = Math.round(newX / state.gridSize) * state.gridSize;
                newY = Math.round(newY / state.gridSize) * state.gridSize;
            }

            const compCopy = JSON.parse(JSON.stringify(oldComp));
            compCopy.id = newId;
            compCopy.x = newX;
            compCopy.y = newY;
            return compCopy;
        });

        const newWires = clipboard.wires.map(oldWire => {
            return {
                id: 'wire_' + Math.random().toString(36).substr(2, 9),
                fromCompId: idMap[oldWire.fromCompId],
                fromPinIdx: oldWire.fromPinIdx,
                toCompId: idMap[oldWire.toCompId],
                toPinIdx: oldWire.toPinIdx,
                value: 0
            };
        });

        state.components.push(...newComponents);
        state.wires.push(...newWires);
        state.selectedComponentIds = newComponentIds;
        state.selectedWireId = null;
        state.selectedWireIds = newWires.map(w => w.id);

        // Shift clipboard slightly for cascade pasting
        clipboard.components.forEach(c => {
            c.x += 20;
            c.y += 20;
        });

        saveHistory();
        updateInspector();
        updateStats();
        showToast(`Pasted ${newComponents.length} component${newComponents.length > 1 ? 's' : ''}`);
    }

    // ========================================
    // CIRCUIT EVALUATION HELPER
    // ========================================
    function propagateCircuit(targetComponents = state.components, targetWires = state.wires) {
        const compMap = new Map();
        targetComponents.forEach(comp => {
            compMap.set(comp.id, comp);
            if (comp.type === 'SWITCH' && comp.pins?.outputs?.[0]) {
                comp.pins.outputs[0].value = comp.state.toggle ? 1 : 0;
            } else if (comp.type === 'BUTTON' && comp.pins?.outputs?.[0]) {
                comp.pins.outputs[0].value = comp.state.pressed ? 1 : 0;
            }
        });

        const MAX_ITER = 12;
        for (let iter = 0; iter < MAX_ITER; iter++) {
            // Transfer wire values
            targetWires.forEach(wire => {
                const srcComp = compMap.get(wire.fromCompId);
                const tgtComp = compMap.get(wire.toCompId);
                if (srcComp && tgtComp &&
                    srcComp.pins?.outputs?.[wire.fromPinIdx] &&
                    tgtComp.pins?.inputs?.[wire.toPinIdx]) {
                    const val = srcComp.pins.outputs[wire.fromPinIdx].value;
                    tgtComp.pins.inputs[wire.toPinIdx].value = val;
                    wire.value = val;
                }
            });

            // Evaluate gate logic
            targetComponents.forEach(comp => {
                if (!comp.pins || !comp.pins.inputs || !comp.pins.outputs || comp.pins.outputs.length === 0) return;
                const inVals = comp.pins.inputs.map(p => p.value);
                const outVals = evaluateGateOutputs(comp.type, inVals, comp.pins.outputs.length);
                outVals.forEach((val, idx) => {
                    if (comp.pins.outputs[idx]) comp.pins.outputs[idx].value = val;
                });
            });
        }
    }

    const CIRCUIT_ISLAND_COLORS = ['#10b981', '#f59e0b', '#8b5cf6', '#f43f5e', '#14b8a6', '#f97316'];

    function getCircuitIslands() {
        const logicComps = state.components.filter(c =>
            c.type !== 'TEXT' && c.type !== 'NOTE_BOX' && c.type !== 'SECTION_FRAME'
        );
        if (!logicComps.length) return [];

        const compById = new Map(logicComps.map(c => [c.id, c]));
        const adj = new Map(logicComps.map(c => [c.id, []]));
        state.wires.forEach(w => {
            if (compById.has(w.fromCompId) && compById.has(w.toCompId)) {
                adj.get(w.fromCompId).push(w.toCompId);
                adj.get(w.toCompId).push(w.fromCompId);
            }
        });

        const visited = new Set();
        const rawIslands = [];

        logicComps.forEach(startComp => {
            if (visited.has(startComp.id)) return;
            const queue = [startComp.id];
            visited.add(startComp.id);
            const islandComps = [];
            const idSet = new Set();

            while (queue.length > 0) {
                const currId = queue.shift();
                const comp = compById.get(currId);
                if (!comp) continue;
                islandComps.push(comp);
                idSet.add(currId);
                (adj.get(currId) || []).forEach(nxt => {
                    if (!visited.has(nxt)) {
                        visited.add(nxt);
                        queue.push(nxt);
                    }
                });
            }

            const islandWires = state.wires.filter(w => idSet.has(w.fromCompId) && idSet.has(w.toCompId));
            const inputs = islandComps
                .filter(c => c.type === 'SWITCH' || c.type === 'BUTTON')
                .sort((a, b) => a.y - b.y || a.x - b.x);
            const leds = islandComps.filter(c => c.type === 'LED');
            const sinkGates = islandComps.filter(c => {
                if (c.type === 'SWITCH' || c.type === 'BUTTON' || c.type === 'LED') return false;
                return !islandWires.some(w => w.fromCompId === c.id);
            });
            const outputs = (leds.length > 0 ? leds : sinkGates).sort((a, b) => a.y - b.y || a.x - b.x);

            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            islandComps.forEach(c => {
                if (c.x < minX) minX = c.x;
                if (c.y < minY) minY = c.y;
                if (c.x + (c.width || 60) > maxX) maxX = c.x + (c.width || 60);
                if (c.y + (c.height || 40) > maxY) maxY = c.y + (c.height || 40);
            });

            rawIslands.push({
                comps: islandComps,
                idSet,
                wires: islandWires,
                inputs,
                outputs,
                bounds: { minX, minY, maxX, maxY }
            });
        });

        // Only treat connected/evaluatable sub-circuits cleanly (or all islands with at least 1 input & output, fallback all)
        const evaluatable = rawIslands.filter(isl => isl.inputs.length > 0 && isl.outputs.length > 0);
        const list = evaluatable.length > 0 ? evaluatable : rawIslands;

        // Sort top-to-bottom, left-to-right so numbering matches visual layout
        list.sort((a, b) => {
            if (Math.abs(a.bounds.minY - b.bounds.minY) > 40) return a.bounds.minY - b.bounds.minY;
            return a.bounds.minX - b.bounds.minX;
        });

        const frames = state.components.filter(c => c.type === 'SECTION_FRAME');
        const texts = state.components.filter(c => c.type === 'TEXT');

        return list.map((isl, idx) => {
            const cx = (isl.bounds.minX + isl.bounds.maxX) / 2;
            const cy = (isl.bounds.minY + isl.bounds.maxY) / 2;

            const enclosingFrame = frames.find(f =>
                cx >= f.x && cx <= f.x + (f.width || 320) &&
                cy >= f.y && cy <= f.y + (f.height || 200)
            );
            const nearbyText = texts.find(t =>
                Math.abs(t.x - isl.bounds.minX) <= 130 &&
                t.y >= isl.bounds.minY - 70 &&
                t.y <= isl.bounds.minY + 12
            );

            const gates = isl.comps.filter(c => c.type !== 'SWITCH' && c.type !== 'BUTTON' && c.type !== 'LED');
            let smartName = '';
            if (enclosingFrame) {
                smartName = (enclosingFrame.label || enclosingFrame.text || '').trim();
            } else if (nearbyText) {
                smartName = (nearbyText.text || nearbyText.label || '').trim();
            }
            if (!smartName) {
                if (gates.length === 1) {
                    smartName = gates[0].label || gates[0].type;
                } else if (gates.length > 1) {
                    const outNames = isl.outputs.map(o => o.label).filter(Boolean);
                    smartName = outNames.length ? `${gates.length} Gates → ${outNames.slice(0, 2).join(', ')}` : `${gates.length} Gates`;
                } else {
                    smartName = `Circuit ${idx + 1}`;
                }
            }

            return {
                ...isl,
                idx,
                badge: `C${idx + 1}`,
                color: CIRCUIT_ISLAND_COLORS[idx % CIRCUIT_ISLAND_COLORS.length],
                title: smartName
            };
        });
    }

    function drawCircuitIslandOverlays() {
        const truthTabContent = document.getElementById('tab-content-truth');
        const isTruthVisible = truthTabContent && !truthTabContent.classList.contains('hidden');
        const hasHovered = state.highlightedIslandIdx >= 0;
        if ((!isTruthVisible || state.truthMode !== 'circuit') && !hasHovered) return;

        const islands = getCircuitIslands();
        if (!islands.length) return;
        if (islands.length < 2 && !hasHovered) return;

        const isLight = state.theme === 'light';
        islands.forEach((isl, idx) => {
            const isHighlighted = state.highlightedIslandIdx === idx ||
                state.selectedComponentIds.some(sid => isl.idSet.has(sid));
            const pad = 18;
            const x = isl.bounds.minX - pad;
            const y = isl.bounds.minY - pad;
            const w = (isl.bounds.maxX - isl.bounds.minX) + pad * 2;
            const h = (isl.bounds.maxY - isl.bounds.minY) + pad * 2;

            ctx.save();
            ctx.fillStyle = hexToRgba(isl.color, isHighlighted ? (isLight ? 0.08 : 0.12) : 0.025);
            ctx.beginPath();
            ctx.roundRect(x, y, w, h, 6);
            ctx.fill();

            ctx.strokeStyle = hexToRgba(isl.color, isHighlighted ? 0.95 : 0.45);
            ctx.lineWidth = isHighlighted ? 2.2 : 1.3;
            ctx.setLineDash(isHighlighted ? [] : [6, 4]);
            ctx.beginPath();
            ctx.roundRect(x, y, w, h, 6);
            ctx.stroke();
            ctx.setLineDash([]);

            // Top-left identifier pill
            const tagText = `${isl.badge} · ${isl.title}`;
            ctx.font = 'bold 11px Inter, sans-serif';
            const tw = ctx.measureText(tagText).width;
            const pw = Math.min(220, tw + 16);
            const ph = 20;
            const py = y - ph - 4;

            ctx.fillStyle = isl.color;
            ctx.beginPath();
            ctx.roundRect(x, py, pw, ph, 4);
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(tagText, x + 8, py + ph / 2);
            ctx.restore();
        });
    }

    function locateCircuitIsland(isl) {
        if (!isl) return;
        state.selectedComponentIds = isl.comps.map(c => c.id);
        state.selectedWireId = null;
        syncSelectedWiresForComponents();
        state.highlightedIslandIdx = isl.idx;

        const cx = (isl.bounds.minX + isl.bounds.maxX) / 2;
        const cy = (isl.bounds.minY + isl.bounds.maxY) / 2;
        state.panX = (canvas.width / 2) - (cx * state.zoom);
        state.panY = (canvas.height / 2) - (cy * state.zoom);
        updateInspector();
    }

    // ========================================
    // TRUTH TABLE GENERATOR (Multi-Circuit & Single Gate)
    // ========================================
    function generateTruthTable() {
        const tableContainer = document.getElementById('truth-table-container');
        const multiContainer = document.getElementById('truth-multi-container');
        const thead = document.getElementById('truth-thead');
        const tbody = document.getElementById('truth-tbody');
        const desc = document.getElementById('truth-desc');
        if (!thead || !tbody) return;
        thead.innerHTML = '';
        tbody.innerHTML = '';
        if (multiContainer) multiContainer.innerHTML = '';

        const btnCircuit = document.getElementById('btn-truth-mode-circuit');
        const btnGate = document.getElementById('btn-truth-mode-gate');

        if (btnCircuit && btnGate) {
            if (state.truthMode === 'circuit') {
                btnCircuit.className = 'flex-1 py-2 font-semibold text-emerald-400 border-b-2 border-emerald-500 -mb-px text-center transition';
                btnGate.className = 'flex-1 py-2 font-semibold text-slate-400 border-b-2 border-transparent hover:text-slate-200 -mb-px text-center transition';
            } else {
                btnGate.className = 'flex-1 py-2 font-semibold text-emerald-400 border-b-2 border-emerald-500 -mb-px text-center transition';
                btnCircuit.className = 'flex-1 py-2 font-semibold text-slate-400 border-b-2 border-transparent hover:text-slate-200 -mb-px text-center transition';
            }
        }

        // Mode: Single Selected Gate
        if (state.truthMode === 'gate') {
            if (tableContainer) tableContainer.classList.remove('hidden');
            if (multiContainer) multiContainer.classList.add('hidden');
            let targetComp = null;
            if (state.selectedComponentIds.length === 1) {
                targetComp = state.components.find(c => c.id === state.selectedComponentIds[0]);
            }

            if (!targetComp || targetComp.pins.inputs.length === 0 || targetComp.pins.outputs.length === 0) {
                if (desc) desc.textContent = 'Select a logic gate on canvas to evaluate.';
                tbody.innerHTML = `<tr><td colspan="4" class="py-6 text-slate-500 text-center">Select a single logic gate on canvas, or click "Entire Circuit" above.</td></tr>`;
                return;
            }

            if (desc) desc.textContent = `Truth table for selected ${targetComp.label || targetComp.type} (${targetComp.numInputs} inputs).`;

            const inCount = targetComp.pins.inputs.length;
            if (inCount > 6) {
                if (desc) desc.textContent = `Selected ${targetComp.label || targetComp.type} has ${inCount} inputs (max 6 for single-gate truth table).`;
                tbody.innerHTML = `<tr><td colspan="4" class="py-6 text-amber-400 text-center">Single-gate truth table supports up to 6 input pins (${Math.pow(2, 6)} rows).</td></tr>`;
                return;
            }
            const rows = Math.pow(2, inCount);

            let headerRow = '<tr>';
            for (let i = 0; i < inCount; i++) {
                const pinName = targetComp.pins.inputs[i]?.name || `In ${i + 1}`;
                headerRow += `<th class="p-2 border border-slate-800 text-slate-400">${pinName}</th>`;
            }
            const outCount = targetComp.pins.outputs.length;
            for (let o = 0; o < outCount; o++) {
                const outName = targetComp.pins.outputs[o]?.name || (outCount > 1 ? `OUT ${o + 1}` : 'OUT');
                headerRow += `<th class="p-2 border border-slate-800 text-emerald-400 font-bold bg-emerald-500/5">${outName}</th>`;
            }
            headerRow += '</tr>';
            thead.innerHTML = headerRow;

            for (let r = 0; r < rows; r++) {
                let rowHtml = '<tr>';
                const inputs = [];
                for (let c = inCount - 1; c >= 0; c--) {
                    const bit = (r >> c) & 1;
                    inputs.push(bit);
                    rowHtml += `<td class="p-2 border border-slate-800 text-slate-300">${bit}</td>`;
                }

                const outs = evaluateGateOutputs(targetComp.type, inputs, outCount);

                outs.forEach(out => {
                    rowHtml += `<td class="p-2 border border-slate-800 font-bold ${out ? 'text-emerald-400 bg-emerald-500/10' : 'text-slate-500'}">${out}</td>`;
                });
                rowHtml += '</tr>';
                tbody.innerHTML += rowHtml;
            }
            return;
        }

        // Mode: Entire Circuit (separate truth table per independent circuit island)
        const islands = getCircuitIslands();
        const validIslands = islands.filter(isl => isl.inputs.length > 0 && isl.outputs.length > 0);

        if (validIslands.length === 0) {
            if (tableContainer) tableContainer.classList.remove('hidden');
            if (multiContainer) multiContainer.classList.add('hidden');
            const anyInputs = state.components.some(c => c.type === 'SWITCH' || c.type === 'BUTTON');
            if (!anyInputs) {
                if (desc) desc.textContent = 'No input switches or buttons in the circuit.';
                tbody.innerHTML = `<tr><td colspan="4" class="py-6 text-slate-500 text-center">Add Toggle Switches or Push Buttons as inputs to calculate the circuit truth table.</td></tr>`;
            } else {
                if (desc) desc.textContent = 'No connected outputs detected in any circuit.';
                tbody.innerHTML = `<tr><td colspan="4" class="py-6 text-slate-500 text-center">Connect switches to logic gates and LEDs to generate per-circuit truth tables.</td></tr>`;
            }
            return;
        }

        if (tableContainer) tableContainer.classList.add('hidden');
        if (multiContainer) multiContainer.classList.remove('hidden');

        if (desc) {
            desc.textContent = validIslands.length > 1
                ? `Detected ${validIslands.length} separate circuits. Hover a card or click Locate to highlight it on the canvas.`
                : `Evaluating ${validIslands[0].inputs.length} input(s) → ${validIslands[0].outputs.length} output(s) across ${Math.pow(2, validIslands[0].inputs.length)} combinations.`;
        }

        // Save full canvas state once so all islands evaluate without mutating user controls
        const backupState = state.components.map(c => ({
            id: c.id,
            toggle: c.state.toggle,
            pressed: c.state.pressed,
            inValues: c.pins.inputs.map(p => p.value),
            outValues: c.pins.outputs.map(p => p.value)
        }));

        validIslands.forEach(isl => {
            const card = document.createElement('div');
            const isSelectedIsland = state.selectedComponentIds.some(sid => isl.idSet.has(sid));
            card.className = `truth-island-card${isSelectedIsland ? ' is-active' : ''}`;
            card.style.setProperty('--island-color', isl.color);

            const inCount = isl.inputs.length;
            const outCount = isl.outputs.length;
            const rows = Math.pow(2, inCount);

            let bodyHtml = '';
            if (inCount > 8) {
                bodyHtml = `<div class="p-4 text-xs text-amber-400 text-center">${inCount} inputs detected in ${isl.badge}. Maximum 8 inputs supported per circuit table.</div>`;
            } else {
                let headerRow = '<tr>';
                isl.inputs.forEach((inp, idx) => {
                    const name = inp.label || (inp.type === 'SWITCH' ? `SW ${idx + 1}` : `BTN ${idx + 1}`);
                    headerRow += `<th class="p-2 border border-slate-800 text-slate-400 font-semibold">${name}</th>`;
                });
                isl.outputs.forEach((out, idx) => {
                    const name = out.label || (out.type === 'LED' ? `LED ${idx + 1}` : `${out.type} ${idx + 1}`);
                    headerRow += `<th class="p-2 border border-slate-800 text-emerald-400 font-bold bg-emerald-500/5">${name}</th>`;
                });
                headerRow += '</tr>';

                let rowsHtml = '';
                for (let r = 0; r < rows; r++) {
                    rowsHtml += '<tr>';
                    for (let i = 0; i < inCount; i++) {
                        const bit = (r >> (inCount - 1 - i)) & 1;
                        const inp = isl.inputs[i];
                        if (inp.type === 'SWITCH') inp.state.toggle = (bit === 1);
                        if (inp.type === 'BUTTON') inp.state.pressed = (bit === 1);
                        if (inp.pins.outputs[0]) inp.pins.outputs[0].value = bit;
                        rowsHtml += `<td class="p-2 border border-slate-800 text-slate-300">${bit}</td>`;
                    }

                    propagateCircuit(isl.comps, isl.wires);

                    isl.outputs.forEach(outComp => {
                        let outVal = 0;
                        if (outComp.type === 'LED') {
                            outVal = outComp.pins.inputs[0]?.value || 0;
                        } else if (outComp.pins.outputs[0]) {
                            outVal = outComp.pins.outputs[0].value;
                        }
                        rowsHtml += `<td class="p-2 border border-slate-800 font-bold ${outVal ? 'text-emerald-400 bg-emerald-500/10' : 'text-slate-500'}">${outVal}</td>`;
                    });
                    rowsHtml += '</tr>';
                }

                bodyHtml = `
                    <div class="overflow-x-auto">
                        <table class="w-full text-center border-collapse text-xs font-mono">
                            <thead class="bg-slate-950 text-slate-400">${headerRow}</thead>
                            <tbody class="divide-y divide-slate-800">${rowsHtml}</tbody>
                        </table>
                    </div>
                `;
            }

            const summaryLine = `${isl.inputs.map((inp, i) => inp.label || (inp.type === 'SWITCH' ? `SW ${i + 1}` : `BTN ${i + 1}`)).join(', ')} → ${isl.outputs.map((out, i) => out.label || (out.type === 'LED' ? `LED ${i + 1}` : `${out.type} ${i + 1}`)).join(', ')} (${rows} rows)`;

            card.innerHTML = `
                <div class="truth-island-header">
                    <div class="truth-island-title-wrap">
                        <span class="truth-island-badge" style="background:${isl.color};">${isl.badge}</span>
                        <span class="truth-island-title" title="${isl.title}">${isl.title}</span>
                    </div>
                    <button type="button" class="truth-locate-btn" title="Highlight & center ${isl.badge} on canvas">Locate</button>
                </div>
                <div class="truth-island-sub">${summaryLine}</div>
                ${bodyHtml}
            `;

            card.addEventListener('mouseenter', () => {
                state.highlightedIslandIdx = isl.idx;
            });
            card.addEventListener('mouseleave', () => {
                if (state.highlightedIslandIdx === isl.idx) {
                    state.highlightedIslandIdx = -1;
                }
            });
            card.querySelector('.truth-locate-btn')?.addEventListener('click', () => {
                locateCircuitIsland(isl);
            });

            if (multiContainer) multiContainer.appendChild(card);
        });

        // Restore live canvas state
        backupState.forEach(b => {
            const c = state.components.find(comp => comp.id === b.id);
            if (c) {
                c.state.toggle = b.toggle;
                c.state.pressed = b.pressed;
                b.inValues.forEach((v, idx) => { if (c.pins.inputs[idx]) c.pins.inputs[idx].value = v; });
                b.outValues.forEach((v, idx) => { if (c.pins.outputs[idx]) c.pins.outputs[idx].value = v; });
            }
        });
    }

    function updateStats() {
        const cc = document.getElementById('stat-comp-count');
        const wc = document.getElementById('stat-wire-count');
        if (cc) cc.textContent = state.components.length;
        if (wc) wc.textContent = state.wires.length;
    }

    function updateSimControls() {
        const dot = document.getElementById('play-status-dot');
        const label = document.getElementById('play-btn-label');
        const btn = document.getElementById('btn-play-pause');
        const slider = document.getElementById('slider-speed');
        const speedVal = document.getElementById('speed-value');
        const fpsVal = document.getElementById('stat-fps');

        if (slider) slider.value = state.simSpeedHz;
        if (speedVal) speedVal.textContent = state.simSpeedHz + 'Hz';
        if (fpsVal) fpsVal.textContent = state.simSpeedHz;

        if (state.isRunning) {
            if (dot) dot.className = 'w-2 h-2 rounded-full bg-white animate-pulse';
            if (label) label.textContent = 'Running';
            if (btn) btn.className = 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition flex items-center gap-2 shadow-lg shadow-emerald-600/30';
        } else {
            if (dot) dot.className = 'w-2 h-2 rounded-full bg-amber-400';
            if (label) label.textContent = 'Paused';
            if (btn) btn.className = 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition flex items-center gap-2 border border-slate-700 sim-btn-paused';
        }
    }

    // ========================================
    // INSPECTOR INPUT LISTENERS
    // ========================================
    document.getElementById('prop-input-label')?.addEventListener('input', (e) => {
        if (state.selectedComponentIds.length === 1) {
            const comp = state.components.find(c => c.id === state.selectedComponentIds[0]);
            if (comp) comp.label = e.target.value;
        }
    });

    document.getElementById('prop-select-inputs')?.addEventListener('change', (e) => {
        if (state.selectedComponentIds.length === 1) {
            const comp = state.components.find(c => c.id === state.selectedComponentIds[0]);
            if (comp) {
                comp.numInputs = parseInt(e.target.value);
                updateComponentPins(comp);
                saveHistory();
                updateInspector();
            }
        }
    });

    function applyMuxDemuxPinCount(kind, rawValue) {
        if (state.selectedComponentIds.length !== 1) return;
        const comp = state.components.find(c => c.id === state.selectedComponentIds[0]);
        if (!comp || (comp.type !== 'MUX' && comp.type !== 'DEMUX')) return;

        let parsed = parseInt(rawValue, 10);
        if (isNaN(parsed) || parsed < 1) {
            parsed = 1;
            showToast('Pin count cannot be 0 (minimum is 1)', 'error');
        } else if (parsed > 16) {
            parsed = 16;
            showToast('Maximum 16 pins per side', 'error');
        }

        if (kind === 'inputs') {
            comp.numInputs = parsed;
        } else {
            comp.numOutputs = parsed;
        }
        updateComponentPins(comp);
        saveHistory();
        updateInspector();
        updateStats();
        render();
    }

    document.getElementById('prop-input-points')?.addEventListener('change', (e) => {
        applyMuxDemuxPinCount('inputs', e.target.value);
    });
    document.getElementById('prop-output-points')?.addEventListener('change', (e) => {
        applyMuxDemuxPinCount('outputs', e.target.value);
    });
    document.getElementById('btn-dec-inputs')?.addEventListener('click', () => {
        const comp = state.components.find(c => c.id === state.selectedComponentIds[0]);
        if (comp) applyMuxDemuxPinCount('inputs', (comp.numInputs || 1) - 1);
    });
    document.getElementById('btn-inc-inputs')?.addEventListener('click', () => {
        const comp = state.components.find(c => c.id === state.selectedComponentIds[0]);
        if (comp) applyMuxDemuxPinCount('inputs', (comp.numInputs || 1) + 1);
    });
    document.getElementById('btn-dec-outputs')?.addEventListener('click', () => {
        const comp = state.components.find(c => c.id === state.selectedComponentIds[0]);
        if (comp) applyMuxDemuxPinCount('outputs', (comp.numOutputs || 1) - 1);
    });
    document.getElementById('btn-inc-outputs')?.addEventListener('click', () => {
        const comp = state.components.find(c => c.id === state.selectedComponentIds[0]);
        if (comp) applyMuxDemuxPinCount('outputs', (comp.numOutputs || 1) + 1);
    });

    document.getElementById('prop-input-freq')?.addEventListener('input', (e) => {
        if (state.selectedComponentIds.length === 1) {
            const comp = state.components.find(c => c.id === state.selectedComponentIds[0]);
            if (comp && comp.type === 'CLOCK') {
                comp.state.clockFreq = Math.max(1, Math.min(20, parseInt(e.target.value) || 2));
            }
        }
    });

    document.getElementById('btn-prop-toggle-state')?.addEventListener('click', () => {
        if (state.selectedComponentIds.length === 1) {
            const comp = state.components.find(c => c.id === state.selectedComponentIds[0]);
            if (comp && comp.type === 'SWITCH') {
                comp.state.toggle = !comp.state.toggle;
                saveHistory();
                updateInspector();
            }
        }
    });

    document.getElementById('btn-prop-rotate')?.addEventListener('click', rotateSelected);

    document.getElementById('btn-prop-duplicate')?.addEventListener('click', duplicateSelected);

    document.getElementById('btn-prop-delete')?.addEventListener('click', deleteSelected);

    document.getElementById('btn-prop-delete-wire')?.addEventListener('click', deleteSelected);

    // Annotations & Notes Properties Event Listeners
    document.getElementById('prop-annot-text')?.addEventListener('input', (e) => {
        if (state.selectedComponentIds.length === 1) {
            const comp = state.components.find(c => c.id === state.selectedComponentIds[0]);
            if (comp) {
                comp.text = e.target.value;
                render();
            }
        }
    });
    document.getElementById('prop-annot-text')?.addEventListener('change', () => {
        saveHistory();
    });

    document.getElementById('prop-annot-fontsize')?.addEventListener('change', (e) => {
        if (state.selectedComponentIds.length === 1) {
            const comp = state.components.find(c => c.id === state.selectedComponentIds[0]);
            if (comp) {
                comp.fontSize = parseInt(e.target.value, 10) || 15;
                saveHistory();
                render();
            }
        }
    });

    document.getElementById('prop-annot-width')?.addEventListener('input', (e) => {
        if (state.selectedComponentIds.length === 1) {
            const comp = state.components.find(c => c.id === state.selectedComponentIds[0]);
            if (comp) {
                comp.width = Math.max(60, parseInt(e.target.value, 10) || 60);
                render();
            }
        }
    });
    document.getElementById('prop-annot-width')?.addEventListener('change', () => {
        saveHistory();
    });

    document.getElementById('prop-annot-height')?.addEventListener('input', (e) => {
        if (state.selectedComponentIds.length === 1) {
            const comp = state.components.find(c => c.id === state.selectedComponentIds[0]);
            if (comp) {
                comp.height = Math.max(30, parseInt(e.target.value, 10) || 30);
                render();
            }
        }
    });
    document.getElementById('prop-annot-height')?.addEventListener('change', () => {
        saveHistory();
    });

    document.querySelectorAll('.annot-color-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (state.selectedComponentIds.length === 1) {
                const comp = state.components.find(c => c.id === state.selectedComponentIds[0]);
                if (comp) {
                    const color = btn.getAttribute('data-color');
                    comp.color = color;
                    document.querySelectorAll('.annot-color-btn').forEach(b => b.classList.toggle('active', b === btn));
                    const customPicker = document.getElementById('prop-annot-custom-color');
                    if (customPicker) customPicker.value = color;
                    saveHistory();
                    render();
                }
            }
        });
    });

    document.getElementById('prop-annot-custom-color')?.addEventListener('input', (e) => {
        if (state.selectedComponentIds.length === 1) {
            const comp = state.components.find(c => c.id === state.selectedComponentIds[0]);
            if (comp) {
                comp.color = e.target.value;
                document.querySelectorAll('.annot-color-btn').forEach(b => b.classList.remove('active'));
                render();
            }
        }
    });
    document.getElementById('prop-annot-custom-color')?.addEventListener('change', () => {
        saveHistory();
    });

    document.getElementById('btn-truth-mode-circuit')?.addEventListener('click', () => {
        state.truthMode = 'circuit';
        generateTruthTable();
    });

    document.getElementById('btn-truth-mode-gate')?.addEventListener('click', () => {
        state.truthMode = 'gate';
        generateTruthTable();
    });

    document.getElementById('btn-theme-toggle')?.addEventListener('click', toggleTheme);

    // ========================================
    // SIDEBAR TABS (Properties / Truth Table)
    // ========================================
    document.getElementById('tab-btn-props')?.addEventListener('click', () => {
        state.highlightedIslandIdx = -1;
        document.getElementById('tab-content-props')?.classList.remove('hidden');
        document.getElementById('tab-content-truth')?.classList.add('hidden');
        document.getElementById('tab-btn-props').className = 'flex-1 py-2.5 text-xs font-semibold text-emerald-400 border-b-2 border-emerald-500 -mb-px text-center transition';
        document.getElementById('tab-btn-truth').className = 'flex-1 py-2.5 text-xs font-semibold text-slate-400 border-b-2 border-transparent hover:text-slate-200 -mb-px text-center transition';
    });

    document.getElementById('tab-btn-truth')?.addEventListener('click', () => {
        document.getElementById('tab-content-props')?.classList.add('hidden');
        document.getElementById('tab-content-truth')?.classList.remove('hidden');
        document.getElementById('tab-btn-truth').className = 'flex-1 py-2.5 text-xs font-semibold text-emerald-400 border-b-2 border-emerald-500 -mb-px text-center transition';
        document.getElementById('tab-btn-props').className = 'flex-1 py-2.5 text-xs font-semibold text-slate-400 border-b-2 border-transparent hover:text-slate-200 -mb-px text-center transition';
        generateTruthTable();
    });

    document.getElementById('btn-refresh-truth')?.addEventListener('click', generateTruthTable);

    // ========================================
    // TOP TOOLBAR CONTROLS
    // ========================================
    document.getElementById('btn-play-pause')?.addEventListener('click', () => {
        state.isRunning = !state.isRunning;
        updateSimControls();
    });

    document.getElementById('btn-step')?.addEventListener('click', () => {
        stepSimulation();
    });

    document.getElementById('slider-speed')?.addEventListener('input', (e) => {
        state.simSpeedHz = parseInt(e.target.value);
        document.getElementById('speed-value').textContent = state.simSpeedHz + 'Hz';
        document.getElementById('stat-fps').textContent = state.simSpeedHz;
    });

    document.getElementById('btn-reset-sim')?.addEventListener('click', () => {
        state.components.forEach(comp => {
            comp.state.toggle = false;
            comp.state.pressed = false;
            comp.state.clockVal = 0;
        });
        showToast('Simulation Reset');
    });

    document.getElementById('btn-undo')?.addEventListener('click', undo);
    document.getElementById('btn-redo')?.addEventListener('click', redo);

    document.getElementById('btn-toggle-grid')?.addEventListener('click', (e) => {
        state.snapToGrid = !state.snapToGrid;
        e.currentTarget.classList.toggle('text-emerald-400', state.snapToGrid);
        showToast(`Grid Snap ${state.snapToGrid ? 'ON' : 'OFF'}`);
    });

    document.getElementById('btn-clear-canvas')?.addEventListener('click', async () => {
        if (state.components.length === 0 && state.wires.length === 0) {
            showToast('Canvas is already empty');
            return;
        }
        const confirmed = window.CircuitFlowAuth?.showConfirmModal
            ? await window.CircuitFlowAuth.showConfirmModal({
                title: 'Clear Canvas?',
                message: 'Remove all components and wires from this workspace tab? You can undo with Ctrl+Z.',
                confirmText: 'Clear Canvas',
                danger: true
            })
            : true;
        if (!confirmed) return;
        state.components = [];
        state.wires = [];
        state.selectedComponentIds = [];
        state.selectedWireId = null;
        state.selectedWireIds = [];
        hideCanvasContextMenu();
        saveHistory();
        updateInspector();
        updateStats();
        showToast('Canvas Cleared');
    });

    // Pan / Lasso Tool Switcher in Navigation Bar
    document.getElementById('btn-pan-tool')?.addEventListener('click', () => {
        setActiveTool('pan');
        showToast('Pan Tool Active — left-drag empty canvas to pan');
    });
    document.getElementById('btn-lasso-tool')?.addEventListener('click', () => {
        const nextTool = state.activeTool === 'lasso' ? 'pan' : 'lasso';
        setActiveTool(nextTool);
        showToast(nextTool === 'lasso' ? 'Lasso Tool Active — draw around components & wires' : 'Pan Tool Active');
    });

    // Liquid Glass Floating Selection Menu Actions
    document.getElementById('btn-canvas-dup')?.addEventListener('click', () => duplicateSelected());
    document.getElementById('btn-canvas-copy')?.addEventListener('click', () => copySelected());
    document.getElementById('btn-canvas-rotate')?.addEventListener('click', () => rotateSelected());
    document.getElementById('btn-canvas-fit')?.addEventListener('click', () => {
        const selectedComps = state.components.filter(c => state.selectedComponentIds.includes(c.id));
        fitBoundsToView(selectedComps);
    });
    document.getElementById('btn-canvas-delete')?.addEventListener('click', () => deleteSelected());
    document.getElementById('btn-canvas-deselect')?.addEventListener('click', () => clearSelection());

    // Liquid Glass Custom Right-Click Context Menu Actions
    document.getElementById('canvas-context-menu')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-ctx-action]');
        if (!btn) return;
        const action = btn.getAttribute('data-ctx-action');
        hideCanvasContextMenu();
        if (action === 'duplicate') duplicateSelected();
        else if (action === 'copy') copySelected();
        else if (action === 'paste') pasteClipboard();
        else if (action === 'rotate') rotateSelected();
        else if (action === 'select-all') selectAll();
        else if (action === 'toggle-lasso') {
            const nextTool = state.activeTool === 'lasso' ? 'pan' : 'lasso';
            setActiveTool(nextTool);
            showToast(nextTool === 'lasso' ? 'Lasso Tool Active' : 'Pan Tool Active');
        }
        else if (action === 'fit-all') fitBoundsToView(state.components);
        else if (action === 'delete') deleteSelected();
    });

    // Close custom context menu on outside click
    document.addEventListener('mousedown', (e) => {
        const menu = document.getElementById('canvas-context-menu');
        if (menu && !menu.classList.contains('hidden') && !menu.contains(e.target) && e.target !== canvas) {
            hideCanvasContextMenu();
        }
    });

    // Initialize default tool mode (Pan)
    setActiveTool('pan');

    document.getElementById('btn-zoom-in')?.addEventListener('click', () => {
        state.zoom = Math.min(3.0, state.zoom * 1.2);
        document.getElementById('zoom-label').textContent = `${Math.round(state.zoom * 100)}%`;
    });

    document.getElementById('btn-zoom-out')?.addEventListener('click', () => {
        state.zoom = Math.max(0.3, state.zoom / 1.2);
        document.getElementById('zoom-label').textContent = `${Math.round(state.zoom * 100)}%`;
    });

    document.getElementById('btn-zoom-fit')?.addEventListener('click', () => {
        fitBoundsToView(state.components);
    });

    document.getElementById('btn-open-shortcuts')?.addEventListener('click', () => openModal('modal-shortcuts'));

    // ========================================
    // FILE I/O (New, Save, Open, Export)
    // ========================================
    document.getElementById('btn-new')?.addEventListener('click', () => {
        addNewTab();

    });

    document.getElementById('btn-save')?.addEventListener('click', () => {
        const jsonStr = JSON.stringify({
            version: '1.0',
            components: state.components,
            wires: state.wires
        }, null, 2);
        document.getElementById('save-json-preview').value = jsonStr;
        const tab = tabs.find(t => t.id === activeTabId);
        document.getElementById('save-filename-input').value = (tab ? tab.name.replace(/\s+/g, '_') : 'my_circuit') + '.circuit';
        openModal('modal-save');
    });

    document.getElementById('btn-download-file')?.addEventListener('click', () => {
        const filename = document.getElementById('save-filename-input').value || 'my_circuit.circuit';
        const jsonStr = document.getElementById('save-json-preview').value;
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
        closeModal('modal-save');
        showToast('Saved');
    });

    document.getElementById('btn-copy-json')?.addEventListener('click', () => {
        const textarea = document.getElementById('save-json-preview');
        navigator.clipboard.writeText(textarea.value).then(() => {
            showToast('Copied to Clipboard');
        }).catch(() => {
            textarea.select();
            document.execCommand('copy');
            showToast('Copied to Clipboard');
        });
    });

    document.getElementById('btn-open')?.addEventListener('click', () => openModal('modal-open'));

    document.getElementById('btn-confirm-load-json')?.addEventListener('click', () => {
        const jsonStr = document.getElementById('open-json-textarea').value;
        if (jsonStr.trim()) {
            loadSnapshot(jsonStr);
            saveHistory();
            closeModal('modal-open');
            document.getElementById('open-json-textarea').value = '';
            showToast('Circuit Loaded');
        }
    });

    // Multi-file open: each file gets its own tab, hydrated cleanly
    function handleUploadedFiles(files) {
        if (!files || files.length === 0) return;


        files.forEach((file, idx) => {
            const reader = new FileReader();
            reader.onload = (evt) => {
                try {
                    const data = JSON.parse(evt.target.result);
                    const rawComps = Array.isArray(data) ? data : (data.components || []);
                    const rawWires = data.wires || [];
                    const comps = rawComps.map(hydrateComponent).filter(Boolean);
                    const wires = rawWires.map(hydrateWire).filter(Boolean);
                    const fileName = file.name.replace(/\.(circuit|json)$/i, '');
                    if (idx === 0 && state.components.length === 0 && state.wires.length === 0) {
                        // Load into current tab if it's empty
                        state.components = data.components || [];
                        state.wires = data.wires || [];

                        const tab = tabs.find(t => t.id === activeTabId);
                        if (tab) {
                            tab.name = fileName;
                            tab.components = state.components;
                            tab.wires = state.wires;
                        }

                    } else {
                        // Create a new tab for this file
                        saveCurrentTabState();
                        const newTab = createTab(fileName);
                        newTab.components = comps;
                        newTab.wires = wires;

                        loadTabState(newTab.id);
                    }
                    saveHistory();
                    renderTabs();
                    updateInspector();
                    updateStats();
                    showToast(`Loaded ${fileName}`);
                } catch (err) {
                    console.error('Failed to parse circuit file', err);
                    showToast(`Failed to parse ${file.name}`, 'error');
                }
            };
            reader.readAsText(file);
        });

        closeModal('modal-open');
    }

    document.getElementById('file-input-element')?.addEventListener('change', (e) => {
        const files = Array.from(e.target.files);
        handleUploadedFiles(files);

        e.target.value = '';
    });

    document.getElementById('btn-export-img')?.addEventListener('click', () => {
        const activeTab = tabs.find(t => t.id === activeTabId);
        const rawName = (activeTab?.name || 'circuitify_schematic').trim();
        const safeName = rawName.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
        const link = document.createElement('a');
        link.download = `${safeName}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        showToast(`Exported "${rawName}" as PNG`);
    });

    // ========================================
    // CLOUD SAVE, RENAME & EDIT PROJECT
    // ========================================
    function getCircuitSnapshot() {
        return {
            version: '1.0',
            components: state.components,
            wires: state.wires
        };
    }

    function openCloudProjectModal(mode = 'edit') {
        const user = window.CircuitFlowAuth?.getCurrentUser?.();
        if (!user) {
            window.CircuitFlowAuth?.openAuthModal?.('signin');
            return;
        }
        const tab = tabs.find(t => t.id === activeTabId);
        if (!tab) return;

        const titleEl = document.getElementById('cloud-project-modal-title');
        const statusEl = document.getElementById('cloud-project-modal-status');
        const nameInput = document.getElementById('cloud-proj-name');
        const descInput = document.getElementById('cloud-proj-desc');
        const pubCheck = document.getElementById('cloud-proj-public');
        const saveNewBtn = document.getElementById('btn-cloud-save-new');
        const submitBtn = document.getElementById('btn-cloud-save-submit');

        const hasCloud = !!tab.cloudId;
        if (titleEl) {
            titleEl.textContent = hasCloud
                ? (mode === 'edit' ? 'Edit Project Details' : 'Update Cloud Project')
                : 'Save Project to Cloud';
        }
        if (statusEl) {
            statusEl.textContent = hasCloud
                ? 'This tab is linked to your cloud project. Changes update the saved record.'
                : 'Save this schematic to your Circuitify cloud library.';
        }
        if (nameInput) nameInput.value = tab.name || 'Untitled Circuit';
        if (descInput) descInput.value = tab.description || '';
        if (pubCheck) pubCheck.checked = !!tab.isPublic;
        if (saveNewBtn) saveNewBtn.classList.toggle('hidden', !hasCloud);
        if (submitBtn) submitBtn.textContent = hasCloud ? 'Update Project' : 'Save Project';

        openModal('modal-cloud-project');
        setTimeout(() => {
            if (nameInput) {
                nameInput.focus();
                nameInput.select();
            }
        }, 40);
    }

    async function submitCloudProject(forceNew = false) {
        const user = window.CircuitFlowAuth?.getCurrentUser?.();
        if (!user) {
            window.CircuitFlowAuth?.openAuthModal?.('signin');
            return;
        }
        const tab = tabs.find(t => t.id === activeTabId);
        if (!tab) return;

        const nameInput = document.getElementById('cloud-proj-name');
        const descInput = document.getElementById('cloud-proj-desc');
        const pubCheck = document.getElementById('cloud-proj-public');
        const submitBtn = document.getElementById('btn-cloud-save-submit');
        const saveNewBtn = document.getElementById('btn-cloud-save-new');

        const name = (nameInput?.value || tab.name || 'Untitled Circuit').trim();
        const desc = (descInput?.value || '').trim();
        const isPublic = !!pubCheck?.checked;

        if (!name) {
            showToast('Project name is required', 'error');
            return;
        }

        if (submitBtn) submitBtn.disabled = true;
        if (saveNewBtn) saveNewBtn.disabled = true;
        const prevText = submitBtn?.textContent;
        if (submitBtn) submitBtn.textContent = 'Saving...';

        try {
            let res = null;
            if (tab.cloudId && !forceNew) {
                res = await window.CircuitFlowProject?.updateCircuit?.(tab.cloudId, {
                    name,
                    description: desc,
                    is_public: isPublic,
                    circuit_data: getCircuitSnapshot()
                });
            } else {
                res = await window.CircuitFlowProject?.saveCircuitToCloud?.(
                    name,
                    desc,
                    getCircuitSnapshot(),
                    isPublic
                );
            }

            if (res && res.id) {
                tab.cloudId = res.id;
                tab.name = res.name || name;
                tab.description = res.description ?? desc;
                tab.isPublic = typeof res.is_public === 'boolean' ? res.is_public : isPublic;
                renderTabs();
                try {
                    const url = new URL(window.location);
                    url.searchParams.set('cloud_project', res.id);
                    window.history.replaceState({}, '', url);
                } catch (_) {}
                closeModal('modal-cloud-project');
                showToast(forceNew ? `Saved new project "${tab.name}"` : `Project "${tab.name}" saved`);
            } else if (res?.error === 'QUOTA_REACHED') {
                showToast(res.message || 'Project limit reached', 'error');
            }
        } catch (err) {
            console.error('[simulator] cloud project save failed:', err);
            showToast('Failed to save project to cloud', 'error');
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                if (prevText) submitBtn.textContent = prevText;
            }
            if (saveNewBtn) saveNewBtn.disabled = false;
        }
    }

    document.getElementById('btn-cloud-save')?.addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        const user = window.CircuitFlowAuth?.getCurrentUser?.();
        if (!user) {
            window.CircuitFlowAuth?.openAuthModal?.('signin');
            return;
        }
        const tab = tabs.find(t => t.id === activeTabId);
        if (!tab) return;

        if (!tab.cloudId) {
            openCloudProjectModal('save');
            return;
        }

        const labelEl = document.getElementById('btn-cloud-save-label');
        btn.disabled = true;
        if (labelEl) labelEl.textContent = 'Saving...';
        try {
            const res = await window.CircuitFlowProject?.updateCircuit?.(tab.cloudId, {
                name: tab.name,
                description: tab.description || '',
                is_public: !!tab.isPublic,
                circuit_data: getCircuitSnapshot()
            });
            if (res && res.id) {
                if (labelEl) labelEl.textContent = 'Saved';
                setTimeout(() => {
                    if (labelEl) labelEl.textContent = 'Save Project';
                }, 1500);
            } else if (labelEl) {
                labelEl.textContent = 'Save Project';
            }
        } catch (err) {
            console.error('[simulator] direct cloud save failed:', err);
            showToast('Failed to save project', 'error');
            if (labelEl) labelEl.textContent = 'Save Project';
        } finally {
            btn.disabled = false;
        }
    });

    document.getElementById('btn-edit-project')?.addEventListener('click', () => {
        openCloudProjectModal('edit');
    });

    document.getElementById('form-cloud-project')?.addEventListener('submit', (e) => {
        e.preventDefault();
        submitCloudProject(false);
    });

    document.getElementById('btn-cloud-save-new')?.addEventListener('click', () => {
        submitCloudProject(true);
    });

    // ========================================
    // BUILT-IN MULTI-EXAMPLE BROWSER & LOADER
    // ========================================
    function appendCircuitToCanvas(circuitData, groupLabel) {
        if (!circuitData) return;
        const rawComps = Array.isArray(circuitData) ? circuitData : (circuitData.components || []);
        const rawWires = circuitData.wires || [];
        if (!rawComps.length) return;

        let minY = Infinity;
        rawComps.forEach(c => {
            if (typeof c.y === 'number' && c.y < minY) minY = c.y;
        });
        if (!isFinite(minY)) minY = 0;

        let offsetY = 0;
        if (state.components.length > 0) {
            let maxY = 0;
            state.components.forEach(c => {
                const bottom = (c.y || 0) + (c.height || 50);
                if (bottom > maxY) maxY = bottom;
            });
            const anchorY = Math.ceil((maxY + 70) / state.gridSize) * state.gridSize;
            offsetY = anchorY - minY;
        }

        if (groupLabel) {
            const labelX = 60;
            const labelY = Math.max(20, (minY + offsetY) - 36);
            const titleComp = hydrateComponent({
                id: 'comp_' + Math.random().toString(36).substr(2, 9),
                type: 'TEXT',
                x: labelX,
                y: labelY,
                text: groupLabel,
                label: groupLabel,
                fontSize: 14,
                color: '#10b981'
            });
            if (titleComp) state.components.push(titleComp);
        }

        const idMap = {};
        rawComps.forEach(c => {
            const oldId = c.id;
            const newId = 'comp_' + Math.random().toString(36).substr(2, 9);
            if (oldId) idMap[oldId] = newId;
            const cloned = hydrateComponent({
                ...c,
                id: newId,
                y: (c.y || 0) + offsetY
            });
            if (cloned) state.components.push(cloned);
        });

        rawWires.forEach(w => {
            const mappedFrom = idMap[w.fromCompId] || w.fromCompId;
            const mappedTo = idMap[w.toCompId] || w.toCompId;
            const hydrated = hydrateWire({
                ...w,
                id: 'wire_' + Math.random().toString(36).substr(2, 9),
                fromCompId: mappedFrom,
                toCompId: mappedTo
            });
            if (hydrated) state.wires.push(hydrated);
        });
    }

    function openExamplesInTabs(items) {
        if (!items || !items.length) return;
        let firstOpenedId = null;

        items.forEach((item, idx) => {
            const circuitObj = item.circuit || item;
            const name = item.title || item.name || circuitObj.name || `Example ${idx + 1}`;
            const canReuseEmpty = idx === 0 && state.components.length === 0 && state.wires.length === 0;
            if (canReuseEmpty) {
                loadSnapshot({
                    name,
                    components: circuitObj.components || [],
                    wires: circuitObj.wires || []
                });
                saveHistory();
                firstOpenedId = activeTabId;
            } else {
                const newTab = addNewTab(name);
                loadSnapshot({
                    name,
                    components: circuitObj.components || [],
                    wires: circuitObj.wires || []
                });
                saveHistory();
                if (!firstOpenedId) firstOpenedId = newTab.id;
            }
        });

        if (firstOpenedId && firstOpenedId !== activeTabId) {
            switchTab(firstOpenedId);
        }
        renderTabs();
        updateInspector();
        updateStats();
    }

    (function initMultiExampleBrowser() {
        const openBtn = document.getElementById('btn-examples-library');
        const listEl = document.getElementById('examples-modal-list');
        const searchEl = document.getElementById('examples-modal-search');
        const selectAllBtn = document.getElementById('btn-examples-select-all');
        const clearBtn = document.getElementById('btn-examples-clear-all');
        const countEl = document.getElementById('examples-modal-selected-count');
        const appendBtn = document.getElementById('btn-examples-append-canvas');
        const openTabsBtn = document.getElementById('btn-examples-open-tabs');
        const pickedIds = new Set();

        function syncModalPickerUI() {
            const n = pickedIds.size;
            if (countEl) countEl.textContent = `${n} selected`;
            if (appendBtn) appendBtn.disabled = n === 0;
            if (openTabsBtn) {
                openTabsBtn.disabled = n === 0;
                openTabsBtn.textContent = n > 1 ? `Open ${n} in Separate Tabs` : 'Open in Separate Tabs';
            }
            listEl?.querySelectorAll('.sim-example-pick-card').forEach(card => {
                const active = pickedIds.has(card.dataset.exampleId);
                card.classList.toggle('selected', active);
                card.classList.toggle('border-emerald-500', active);
                card.classList.toggle('bg-emerald-500/10', active);
                const chk = card.querySelector('input[type="checkbox"]');
                if (chk) chk.checked = active;
            });
        }

        function renderExamplesModalList(filterStr = '') {
            if (!listEl) return;
            const catalog = Array.isArray(window.EXAMPLES_DATA) ? window.EXAMPLES_DATA : [];
            const q = filterStr.trim().toLowerCase();
            const filtered = catalog.filter(ex =>
                !q ||
                ex.title.toLowerCase().includes(q) ||
                ex.categoryLabel.toLowerCase().includes(q) ||
                ex.summary.toLowerCase().includes(q)
            );

            listEl.innerHTML = '';
            if (!filtered.length) {
                listEl.innerHTML = `<div class="col-span-full text-center text-xs text-slate-500 py-6">No matching built-in examples.</div>`;
                return;
            }

            filtered.forEach(ex => {
                const isSelected = pickedIds.has(ex.id);
                const card = document.createElement('label');
                card.dataset.exampleId = ex.id;
                card.className = `sim-example-pick-card cursor-pointer rounded border p-3 flex items-start gap-2.5 transition ${isSelected ? 'selected border-emerald-500 bg-emerald-500/10' : 'border-slate-800 bg-slate-950/70 hover:border-emerald-500/50'}`;
                card.innerHTML = `
                    <input type="checkbox" class="mt-0.5 accent-emerald-500 shrink-0" ${isSelected ? 'checked' : ''}>
                    <div class="min-w-0 flex-1">
                        <div class="flex items-center justify-between gap-2">
                            <span class="pick-title text-xs font-semibold text-white truncate">${ex.title}</span>
                            <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 shrink-0">${ex.categoryLabel}</span>
                        </div>
                        <p class="pick-summary text-[11px] text-slate-400 mt-1 line-clamp-2">${ex.summary}</p>
                    </div>
                `;
                card.querySelector('input')?.addEventListener('change', (e) => {
                    if (e.target.checked) pickedIds.add(ex.id);
                    else pickedIds.delete(ex.id);
                    syncModalPickerUI();
                });
                listEl.appendChild(card);
            });
            syncModalPickerUI();
        }

        openBtn?.addEventListener('click', () => {
            renderExamplesModalList(searchEl?.value || '');
            openModal('modal-examples');
            setTimeout(() => searchEl?.focus(), 40);
        });

        searchEl?.addEventListener('input', (e) => {
            renderExamplesModalList(e.target.value);
        });

        selectAllBtn?.addEventListener('click', () => {
            const catalog = Array.isArray(window.EXAMPLES_DATA) ? window.EXAMPLES_DATA : [];
            const q = (searchEl?.value || '').trim().toLowerCase();
            catalog.forEach(ex => {
                if (!q || ex.title.toLowerCase().includes(q) || ex.categoryLabel.toLowerCase().includes(q) || ex.summary.toLowerCase().includes(q)) {
                    pickedIds.add(ex.id);
                }
            });
            syncModalPickerUI();
        });

        clearBtn?.addEventListener('click', () => {
            pickedIds.clear();
            syncModalPickerUI();
        });

        openTabsBtn?.addEventListener('click', () => {
            const items = Array.from(pickedIds).map(id => window.EXAMPLES_MAP?.[id]).filter(Boolean);
            if (!items.length) return;
            openExamplesInTabs(items);
            closeModal('modal-examples');
            showToast(`Opened ${items.length} example${items.length === 1 ? '' : 's'} in tabs`);
        });

        appendBtn?.addEventListener('click', () => {
            const items = Array.from(pickedIds).map(id => window.EXAMPLES_MAP?.[id]).filter(Boolean);
            if (!items.length) return;
            items.forEach(ex => {
                appendCircuitToCanvas(ex.circuit, ex.title);
            });
            saveHistory();
            updateInspector();
            updateStats();
            closeModal('modal-examples');
            showToast(`Placed ${items.length} example${items.length === 1 ? '' : 's'} onto canvas`);
        });
    })();

    // ========================================
    // PRESET CIRCUITS (built from real gates)
    // ========================================
    const PRESETS = {
        andGate: {
            title: 'AND Gate Circuit',

            components: [
                { type: 'SWITCH', x: 80, y: 80, label: 'Input A' },
                { type: 'SWITCH', x: 80, y: 160, label: 'Input B' },
                { type: 'AND', x: 240, y: 105, label: 'AND Gate' },
                { type: 'LED', x: 400, y: 115, label: 'Output' }
            ],
            wires: [
                { from: 0, fromPin: 0, to: 2, toPin: 0 },
                { from: 1, fromPin: 0, to: 2, toPin: 1 },
                { from: 2, fromPin: 0, to: 3, toPin: 0 }
            ]
        },
        orGate: {
            title: 'OR Gate Circuit',
            components: [
                { type: 'SWITCH', x: 80, y: 80, label: 'Input A' },
                { type: 'SWITCH', x: 80, y: 160, label: 'Input B' },
                { type: 'OR', x: 240, y: 105, label: 'OR Gate' },
                { type: 'LED', x: 400, y: 115, label: 'Output' }
            ],
            wires: [
                { from: 0, fromPin: 0, to: 2, toPin: 0 },
                { from: 1, fromPin: 0, to: 2, toPin: 1 },
                { from: 2, fromPin: 0, to: 3, toPin: 0 }

            ]
        },
        notGate: {
            title: 'NOT Gate Circuit',

            components: [
                { type: 'SWITCH', x: 80, y: 90, label: 'Input' },
                { type: 'NOT', x: 240, y: 90, label: 'NOT Inverter' },
                { type: 'LED', x: 380, y: 100, label: 'Output' }
            ],
            wires: [
                { from: 0, fromPin: 0, to: 1, toPin: 0 },
                { from: 1, fromPin: 0, to: 2, toPin: 0 }

            ]
        }
    };

    function addPresetCircuit(key) {
        const preset = PRESETS[key] || PRESETS.andGate;
        if (!preset) return;


        // Calculate vertical offset so added sample does not collide with existing components
        let offsetY = 0;
        if (state.components.length > 0) {
            let maxY = 0;
            state.components.forEach(c => {
                const bottom = c.y + (c.height || 40);
                if (bottom > maxY) maxY = bottom;
            });
            // Place below existing components with comfortable margin, aligned to grid
            offsetY = Math.ceil((maxY + 60) / state.gridSize) * state.gridSize;
        }

        const createdComps = [];
        preset.components.forEach(cData => {
            const comp = createComponent(cData.type, cData.x, cData.y + offsetY);
            if (cData.label) comp.label = cData.label;
            state.components.push(comp);
            createdComps.push(comp);
        });

        // Auto-wire the components belonging to this preset
        if (preset.wires) {
            preset.wires.forEach(wData => {
                const fromComp = createdComps[wData.from];
                const toComp = createdComps[wData.to];
                if (fromComp && toComp) {
                    state.wires.push({
                        id: 'wire_' + Math.random().toString(36).substr(2, 9),
                        fromCompId: fromComp.id,
                        fromPinIdx: wData.fromPin || 0,
                        toCompId: toComp.id,
                        toPinIdx: wData.toPin || 0,
                        value: 0
                    });
                }


            });
        }

        saveHistory();
        updateInspector();
        updateStats();
        showToast(`Added ${preset.title}`);
    }

    document.querySelectorAll('.preset-option').forEach(btn => {
        btn.addEventListener('click', () => {
            const key = btn.getAttribute('data-preset');
            addPresetCircuit(key);

        });
    });

    // ========================================
    // CANVAS RESIZE
    // ========================================
    function resizeCanvas() {
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = canvas.parentElement.clientHeight;
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    // ========================================
    // INITIALIZATION
    // ========================================
    // Create first tab
    const firstTab = createTab('Circuit 1');
    loadTabState(firstTab.id);
    renderTabs();

    // Apply initial theme
    applyTheme(state.theme);

    // Check if an example circuit or multiple examples were requested to load (e.g. from examples.html)
    let autoLoaded = false;
    try {
        const storedMultiStr = sessionStorage.getItem('circuitflow_load_circuits') || localStorage.getItem('circuitflow_load_circuits');
        if (storedMultiStr) {
            try { sessionStorage.removeItem('circuitflow_load_circuits'); } catch (e) { }
            try { localStorage.removeItem('circuitflow_load_circuits'); } catch (e) { }

            const items = JSON.parse(storedMultiStr);
            if (Array.isArray(items) && items.length > 0) {
                openExamplesInTabs(items);
                showToast(`Opened ${items.length} example${items.length === 1 ? '' : 's'} in tabs`);
                autoLoaded = true;
            }
        }
    } catch (err) {
        console.warn('Multi-circuit storage read failed', err);
    }

    if (!autoLoaded) {
        try {
            const storedCircuitStr = sessionStorage.getItem('circuitflow_load_circuit') || localStorage.getItem('circuitflow_load_circuit');

            if (storedCircuitStr) {
                try { sessionStorage.removeItem('circuitflow_load_circuit'); } catch (e) { }
                try { localStorage.removeItem('circuitflow_load_circuit'); } catch (e) { }

                const data = JSON.parse(storedCircuitStr);
                if (data && (data.components || data.wires)) {
                    loadSnapshot(data);
                    firstTab.name = data.name || 'Example Circuit';
                    firstTab.cloudId = data.cloudId || null;
                    firstTab.description = data.description || '';
                    firstTab.isPublic = !!data.isPublic;
                    firstTab.components = state.components;
                    firstTab.wires = state.wires;

                    renderTabs();

                    saveHistory();
                    showToast(`Loaded ${firstTab.name}`);
                    autoLoaded = true;
                }
            }
        } catch (err) {
            console.warn('Storage read failed', err);

        }
    }

    // Fallback: check URL query parameter ?examples=..., ?example=..., or ?cloud_project=...
    if (!autoLoaded) {
        const urlParams = new URLSearchParams(window.location.search);
        const examplesParam = urlParams.get('examples');
        const exampleId = urlParams.get('example');
        const cloudProjectId = urlParams.get('cloud_project');

        if (examplesParam && window.EXAMPLES_MAP) {
            const list = examplesParam.split(',')
                .map(s => s.trim())
                .filter(Boolean)
                .map(id => window.EXAMPLES_MAP[id])
                .filter(Boolean);
            if (list.length > 0) {
                openExamplesInTabs(list);
                showToast(`Opened ${list.length} example${list.length === 1 ? '' : 's'} in tabs`);
                autoLoaded = true;
            }
        } else if (exampleId && window.EXAMPLES_MAP && window.EXAMPLES_MAP[exampleId]) {
            const ex = window.EXAMPLES_MAP[exampleId];
            loadSnapshot(ex.circuit);
            firstTab.name = ex.title || 'Example Circuit';
            firstTab.components = state.components;
            firstTab.wires = state.wires;

            renderTabs();
            updateInspector();
            updateStats();
            saveHistory();
            showToast(`Loaded ${firstTab.name}`);
            autoLoaded = true;
        } else if (cloudProjectId) {
            autoLoaded = true;
            (async function loadCloudProjectFromUrl() {
                for (let i = 0; i < 30; i++) {
                    if (window.CircuitFlowProject?.loadCircuit) break;
                    await new Promise(r => setTimeout(r, 100));
                }
                const row = await window.CircuitFlowProject?.loadCircuit?.(cloudProjectId);
                if (!row) {
                    const presetBtn = document.querySelector('.preset-option[data-preset="andGate"]');
                    if (presetBtn) presetBtn.click();
                    return;
                }
                let parsed = row.circuit_data;
                if (typeof parsed === 'string') {
                    try { parsed = JSON.parse(parsed); } catch (_) { parsed = {}; }
                }
                loadSnapshot(parsed || {});
                firstTab.cloudId = row.id;
                firstTab.name = row.name || 'Cloud Project';
                firstTab.description = row.description || '';
                firstTab.isPublic = !!row.is_public;
                firstTab.components = state.components;
                firstTab.wires = state.wires;
                renderTabs();
                updateInspector();
                updateStats();
                saveHistory();
                showToast(`Loaded "${firstTab.name}"`);
            })();
        }
    }

    // Default: if no external example loaded, load initial AND Gate preset
    if (!autoLoaded) {
        const presetBtn = document.querySelector('.preset-option[data-preset="andGate"]');
        if (presetBtn) presetBtn.click();
    }

    updateUndoRedoButtons();

    // ========================================
    // MAIN ANIMATION & SIMULATION LOOP
    // ========================================
    let lastTickTime = performance.now();

    function animationLoop(now) {
        if (state.isRunning && (now - lastTickTime) >= (1000 / state.simSpeedHz)) {
            stepSimulation();
            lastTickTime = now;
        }
        render();
        requestAnimationFrame(animationLoop);
    }

    // Expose clean API for external integrations (Supabase Cloud Save, etc.)
    window.getSimulatorCircuitState = function() {
        return {
            version: '1.0',
            components: JSON.parse(JSON.stringify(state.components)),
            wires: JSON.parse(JSON.stringify(state.wires))
        };
    };
    window.loadSimulatorSnapshot = loadSnapshot;
    window.showSimToast = showToast;

    requestAnimationFrame(animationLoop);
});
