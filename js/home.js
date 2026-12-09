// js/home.js — Circuitify Home Page Flipbook & Interactive Logic Sandbox

document.addEventListener('DOMContentLoaded', () => {
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ─────────────── 1. Hero FlipaClip-Style Logic Flipbook ─────────────── */
    const heroFrames = [
        {
            badge: 'FRAME 01 / 04',
            name: 'Input A Pulse',
            svg: `<svg width="380" height="205" viewBox="0 0 380 205" fill="none">
                    <path d="M58 65h72v24h36" stroke="#10b981" stroke-width="3" stroke-linejoin="round" class="wire-pulse"/>
                    <path d="M58 140h72v-24h36" stroke="var(--border)" stroke-width="3" stroke-linejoin="round"/>
                    <path d="M250 102h64" stroke="var(--border)" stroke-width="3"/>
                    <rect x="24" y="49" width="34" height="32" rx="8" fill="rgba(16,185,129,0.16)" stroke="#10b981" stroke-width="2.5"/>
                    <text x="41" y="69" text-anchor="middle" fill="#10b981" font-family="monospace" font-weight="bold" font-size="13">1</text>
                    <rect x="24" y="124" width="34" height="32" rx="8" fill="var(--surface)" stroke="var(--border)" stroke-width="2"/>
                    <text x="41" y="144" text-anchor="middle" fill="var(--text-secondary)" font-family="monospace" font-weight="bold" font-size="13">0</text>
                    <path d="M166 64h40a38 38 0 0 1 0 76h-40V64z" fill="var(--bg-secondary)" stroke="var(--text-primary)" stroke-width="2.5"/>
                    <text x="198" y="106" text-anchor="middle" fill="var(--text-secondary)" font-family="sans-serif" font-weight="700" font-size="11">AND</text>
                    <circle cx="332" cy="102" r="16" fill="var(--surface)" stroke="var(--border)" stroke-width="2.5"/>
                    <text x="332" y="106" text-anchor="middle" fill="var(--text-muted)" font-family="monospace" font-weight="bold" font-size="11">0</text>
                  </svg>`
        },
        {
            badge: 'FRAME 02 / 04',
            name: 'AND Gate Output Lit',
            svg: `<svg width="380" height="205" viewBox="0 0 380 205" fill="none">
                    <path d="M58 65h72v24h36" stroke="#10b981" stroke-width="3" stroke-linejoin="round" class="wire-pulse"/>
                    <path d="M58 140h72v-24h36" stroke="#10b981" stroke-width="3" stroke-linejoin="round" class="wire-pulse"/>
                    <path d="M250 102h64" stroke="#10b981" stroke-width="3.5" class="wire-pulse"/>
                    <rect x="24" y="49" width="34" height="32" rx="8" fill="rgba(16,185,129,0.16)" stroke="#10b981" stroke-width="2.5"/>
                    <text x="41" y="69" text-anchor="middle" fill="#10b981" font-family="monospace" font-weight="bold" font-size="13">1</text>
                    <rect x="24" y="124" width="34" height="32" rx="8" fill="rgba(16,185,129,0.16)" stroke="#10b981" stroke-width="2.5"/>
                    <text x="41" y="144" text-anchor="middle" fill="#10b981" font-family="monospace" font-weight="bold" font-size="13">1</text>
                    <path d="M166 64h40a38 38 0 0 1 0 76h-40V64z" fill="var(--bg-secondary)" stroke="#10b981" stroke-width="2.5"/>
                    <text x="198" y="106" text-anchor="middle" fill="#10b981" font-family="sans-serif" font-weight="700" font-size="11">AND</text>
                    <circle cx="332" cy="102" r="16" fill="rgba(16,185,129,0.22)" stroke="#10b981" stroke-width="3" class="led-glow-pulse"/>
                    <text x="332" y="106" text-anchor="middle" fill="#10b981" font-family="monospace" font-weight="bold" font-size="12">1</text>
                  </svg>`
        },
        {
            badge: 'FRAME 03 / 04',
            name: '2:1 MUX Data Routing',
            svg: `<svg width="380" height="205" viewBox="0 0 380 205" fill="none">
                    <path d="M62 60h88" stroke="var(--border)" stroke-width="2.8"/>
                    <path d="M62 102h88" stroke="#10b981" stroke-width="3" class="wire-pulse"/>
                    <path d="M62 144h88" stroke="#f59e0b" stroke-width="2.8" class="wire-pulse"/>
                    <path d="M236 102h78" stroke="#10b981" stroke-width="3.2" class="wire-pulse"/>
                    <rect x="24" y="47" width="38" height="26" rx="4" fill="var(--surface)" stroke="var(--border)" stroke-width="2"/>
                    <text x="43" y="64" text-anchor="middle" fill="var(--text-secondary)" font-family="monospace" font-weight="bold" font-size="11">D0:0</text>
                    <rect x="24" y="89" width="38" height="26" rx="4" fill="rgba(16,185,129,0.16)" stroke="#10b981" stroke-width="2"/>
                    <text x="43" y="106" text-anchor="middle" fill="#10b981" font-family="monospace" font-weight="bold" font-size="11">D1:1</text>
                    <rect x="24" y="131" width="38" height="26" rx="4" fill="rgba(245,158,11,0.16)" stroke="#f59e0b" stroke-width="2"/>
                    <text x="43" y="148" text-anchor="middle" fill="#f59e0b" font-family="monospace" font-weight="bold" font-size="11">S:1</text>
                    <path d="M150 42l86 24v72l-86 24V42z" fill="var(--bg-secondary)" stroke="#10b981" stroke-width="2.5"/>
                    <text x="193" y="106" text-anchor="middle" fill="#10b981" font-family="sans-serif" font-weight="700" font-size="12">MUX</text>
                    <circle cx="332" cy="102" r="16" fill="rgba(16,185,129,0.22)" stroke="#10b981" stroke-width="3" class="led-glow-pulse"/>
                    <text x="332" y="106" text-anchor="middle" fill="#10b981" font-family="monospace" font-weight="bold" font-size="12">Y:1</text>
                  </svg>`
        },
        {
            badge: 'FRAME 04 / 04',
            name: '1:2 DEMUX Split',
            svg: `<svg width="380" height="205" viewBox="0 0 380 205" fill="none">
                    <path d="M62 76h88" stroke="#10b981" stroke-width="3" class="wire-pulse"/>
                    <path d="M62 128h88" stroke="#f59e0b" stroke-width="2.8" class="wire-pulse"/>
                    <path d="M236 72h78" stroke="var(--border)" stroke-width="2.8"/>
                    <path d="M236 132h78" stroke="#10b981" stroke-width="3.2" class="wire-pulse"/>
                    <rect x="24" y="63" width="38" height="26" rx="4" fill="rgba(16,185,129,0.16)" stroke="#10b981" stroke-width="2"/>
                    <text x="43" y="80" text-anchor="middle" fill="#10b981" font-family="monospace" font-weight="bold" font-size="11">D:1</text>
                    <rect x="24" y="115" width="38" height="26" rx="4" fill="rgba(245,158,11,0.16)" stroke="#f59e0b" stroke-width="2"/>
                    <text x="43" y="132" text-anchor="middle" fill="#f59e0b" font-family="monospace" font-weight="bold" font-size="11">S:1</text>
                    <path d="M150 66l86-24v120l-86-24V66z" fill="var(--bg-secondary)" stroke="#10b981" stroke-width="2.5"/>
                    <text x="193" y="106" text-anchor="middle" fill="#10b981" font-family="sans-serif" font-weight="700" font-size="11">DEMUX</text>
                    <circle cx="332" cy="72" r="14" fill="var(--surface)" stroke="var(--border)" stroke-width="2"/>
                    <text x="332" y="76" text-anchor="middle" fill="var(--text-muted)" font-family="monospace" font-weight="bold" font-size="10">Y0</text>
                    <circle cx="332" cy="132" r="15" fill="rgba(16,185,129,0.22)" stroke="#10b981" stroke-width="3" class="led-glow-pulse"/>
                    <text x="332" y="136" text-anchor="middle" fill="#10b981" font-family="monospace" font-weight="bold" font-size="10">Y1</text>
                  </svg>`
        }
    ];

    const flipStage = document.getElementById('hero-flip-stage');
    const activeLayer = document.getElementById('flipbook-active-layer');
    const frameBadge = document.getElementById('flip-frame-badge');
    const sceneName = document.getElementById('flip-scene-name');
    const timelineBtns = document.querySelectorAll('#flipbook-timeline .timeline-frame');

    let currentFrame = 0;
    let flipTimer = null;

    function renderHeroFrame(nextIdx, animate = true, direction = 1) {
        const frame = heroFrames[nextIdx];
        if (!frame || !activeLayer) return;

        const prevSvg = activeLayer.innerHTML;
        currentFrame = nextIdx;
        if (frameBadge) frameBadge.textContent = frame.badge;
        if (sceneName) sceneName.textContent = frame.name;

        timelineBtns.forEach((btn, idx) => {
            const active = idx === nextIdx;
            btn.classList.remove('active');
            if (active) {
                void btn.offsetWidth; // restart 5s progress slide cleanly from 0%
                btn.classList.add('active');
            }
            btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });

        activeLayer.classList.remove('slide-in-right', 'slide-in-left', 'slide-out-left', 'slide-out-right');

        if (animate && flipStage && prevSvg) {
            flipStage.querySelectorAll('.flipbook-outgoing-layer').forEach(el => el.remove());

            const outgoing = document.createElement('div');
            outgoing.className = `flipbook-active-layer flipbook-outgoing-layer ${direction >= 0 ? 'slide-out-left' : 'slide-out-right'}`;
            outgoing.innerHTML = prevSvg;
            flipStage.insertBefore(outgoing, activeLayer);

            activeLayer.innerHTML = frame.svg;
            void activeLayer.offsetWidth;
            activeLayer.classList.add(direction >= 0 ? 'slide-in-right' : 'slide-in-left');

            setTimeout(() => {
                outgoing.remove();
            }, 520);
        } else {
            activeLayer.innerHTML = frame.svg;
        }
    }

    function startFlipLoop() {
        if (flipTimer) {
            clearInterval(flipTimer);
            flipTimer = null;
        }
        flipTimer = setInterval(() => {
            renderHeroFrame((currentFrame + 1) % heroFrames.length, true, 1);
        }, 5000);
    }

    timelineBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const idx = parseInt(btn.dataset.frame || '0', 10);
            const direction = idx < currentFrame ? -1 : 1;
            renderHeroFrame(idx, idx !== currentFrame, direction);
            startFlipLoop();
        });
    });

    renderHeroFrame(0, false, 1);
    startFlipLoop();

    /* ─────────────── Scroll Down Cue ─────────────── */
    const scrollCue = document.getElementById('scroll-down-cue');
    if (scrollCue) {
        scrollCue.addEventListener('click', (e) => {
            const target = document.getElementById('workflow-section');
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
            }
        });

        window.addEventListener('scroll', () => {
            scrollCue.classList.toggle('is-hidden', window.scrollY > 120);
        }, { passive: true });
    }

    /* ─────────────── 2. Interactive Sandbox Preview (Gates + MUX/DEMUX) ─────────────── */
    const gateSpecs = {
        AND: {
            badge: 'LOGIC GATE',
            title: 'AND Gate',
            inputs: ['A', 'B'],
            outputs: ['OUT'],
            eval: ([a, b]) => [a & b],
            drawBody: (outOn) => `<path d="M105 40h22a30 30 0 0 1 0 60h-22V40z" fill="var(--bg-secondary)" stroke="${outOn ? '#10b981' : 'var(--text-primary)'}" stroke-width="2.5"/>`
        },
        OR: {
            badge: 'LOGIC GATE',
            title: 'OR Gate',
            inputs: ['A', 'B'],
            outputs: ['OUT'],
            eval: ([a, b]) => [a | b],
            drawBody: (outOn) => `<path d="M100 40c10 15 10 45 0 60 25 0 46-10 58-30-12-20-33-30-58-30z" fill="var(--bg-secondary)" stroke="${outOn ? '#10b981' : 'var(--text-primary)'}" stroke-width="2.5"/>`
        },
        NOT: {
            badge: 'INVERTER',
            title: 'NOT Inverter',
            inputs: ['A'],
            outputs: ['OUT'],
            eval: ([a]) => [a ? 0 : 1],
            drawBody: (outOn) => `
                <path d="M105 45l45 25-45 25V45z" fill="var(--bg-secondary)" stroke="${outOn ? '#10b981' : 'var(--text-primary)'}" stroke-width="2.5"/>
                <circle cx="155" cy="70" r="5" fill="var(--surface)" stroke="${outOn ? '#10b981' : 'var(--text-primary)'}" stroke-width="2.2"/>`
        },
        NAND: {
            badge: 'LOGIC GATE',
            title: 'NAND Gate',
            inputs: ['A', 'B'],
            outputs: ['OUT'],
            eval: ([a, b]) => [(a & b) ? 0 : 1],
            drawBody: (outOn) => `
                <path d="M105 40h20a30 30 0 0 1 0 60h-20V40z" fill="var(--bg-secondary)" stroke="${outOn ? '#10b981' : 'var(--text-primary)'}" stroke-width="2.5"/>
                <circle cx="160" cy="70" r="5" fill="var(--surface)" stroke="${outOn ? '#10b981' : 'var(--text-primary)'}" stroke-width="2.2"/>`
        },
        XOR: {
            badge: 'LOGIC GATE',
            title: 'XOR Gate',
            inputs: ['A', 'B'],
            outputs: ['OUT'],
            eval: ([a, b]) => [a ^ b],
            drawBody: (outOn) => `
                <path d="M92 40c9 15 9 45 0 60" stroke="${outOn ? '#10b981' : 'var(--text-primary)'}" stroke-width="2.5" fill="none"/>
                <path d="M101 40c10 15 10 45 0 60 25 0 46-10 58-30-12-20-33-30-58-30z" fill="var(--bg-secondary)" stroke="${outOn ? '#10b981' : 'var(--text-primary)'}" stroke-width="2.5"/>`
        },
        MUX: {
            badge: 'MULTIPLEXER',
            title: '2:1 Multiplexer (MUX)',
            inputs: ['D0', 'D1', 'S'],
            outputs: ['Y'],
            eval: ([d0, d1, s]) => [s ? d1 : d0],
            drawBody: (outOn) => `
                <path d="M105 24l60 16v60l-60 16V24z" fill="var(--bg-secondary)" stroke="${outOn ? '#10b981' : 'var(--text-primary)'}" stroke-width="2.5"/>
                <text x="135" y="74" text-anchor="middle" fill="${outOn ? '#10b981' : 'var(--text-primary)'}" font-family="sans-serif" font-weight="700" font-size="11">MUX</text>`
        },
        DEMUX: {
            badge: 'DEMULTIPLEXER',
            title: '1:2 Demultiplexer (DEMUX)',
            inputs: ['D', 'S'],
            outputs: ['Y0', 'Y1'],
            eval: ([d, s]) => [s === 0 ? d : 0, s === 1 ? d : 0],
            drawBody: (outOn) => `
                <path d="M105 40l60-16v92l-60-16V40z" fill="var(--bg-secondary)" stroke="${outOn ? '#10b981' : 'var(--text-primary)'}" stroke-width="2.5"/>
                <text x="135" y="74" text-anchor="middle" fill="${outOn ? '#10b981' : 'var(--text-primary)'}" font-family="sans-serif" font-weight="700" font-size="10">DEMUX</text>`
        }
    };

    const workspace = document.getElementById('mockup-workspace');
    const tableContainer = document.getElementById('truth-table-container');
    const gateTitle = document.getElementById('gate-title');
    const gateBadge = document.getElementById('gate-badge');
    const gateButtons = document.querySelectorAll('.mockup-component-item');

    let activeGateKey = 'AND';
    let sandboxInputs = [1, 1];

    function buildSandboxSvg(spec, inputs, outputs) {
        const inYs = inputs.length === 1 ? [70] : (inputs.length === 2 ? [45, 95] : [35, 70, 105]);
        const outYs = outputs.length === 1 ? [70] : [45, 95];
        const anyOutHigh = outputs.some(v => v === 1);

        let wires = '';
        let inNodes = '';
        inputs.forEach((val, i) => {
            const y = inYs[i];
            const color = val ? '#10b981' : 'var(--border)';
            const cls = val ? 'wire-pulse' : '';
            wires += `<path d="M56 ${y}H105" stroke="${color}" stroke-width="2.8" class="${cls}"/>`;
            inNodes += `
                <g class="sandbox-input-node" data-in-idx="${i}" role="button" tabindex="0">
                    <rect x="14" y="${y - 13}" width="42" height="26" rx="7"
                        fill="${val ? 'rgba(16,185,129,0.16)' : 'var(--surface)'}"
                        stroke="${val ? '#10b981' : 'var(--border)'}" stroke-width="2"/>
                    <text x="35" y="${y + 4}" text-anchor="middle"
                        fill="${val ? '#10b981' : 'var(--text-secondary)'}"
                        font-family="monospace" font-weight="bold" font-size="11">${spec.inputs[i]}:${val}</text>
                </g>`;
        });

        let outNodes = '';
        outputs.forEach((val, o) => {
            const y = outYs[o];
            const startX = (activeGateKey === 'NOT' || activeGateKey === 'NAND') ? 165 : (activeGateKey === 'MUX' || activeGateKey === 'DEMUX' ? 165 : 158);
            const color = val ? '#10b981' : 'var(--border)';
            const cls = val ? 'wire-pulse' : '';
            wires += `<path d="M${startX} ${y}H232" stroke="${color}" stroke-width="2.8" class="${cls}"/>`;
            outNodes += `
                <circle cx="248" cy="${y}" r="14"
                    fill="${val ? 'rgba(16,185,129,0.22)' : 'var(--surface)'}"
                    stroke="${val ? '#10b981' : 'var(--border)'}" stroke-width="2.5"
                    class="${val ? 'led-glow-pulse' : ''}"/>
                <text x="248" y="${y + 4}" text-anchor="middle"
                    fill="${val ? '#10b981' : 'var(--text-muted)'}"
                    font-family="monospace" font-weight="bold" font-size="10">${spec.outputs[o]}:${val}</text>`;
        });

        return `<svg width="286" height="145" viewBox="0 0 286 145" fill="none">
                    ${wires}
                    ${spec.drawBody(anyOutHigh)}
                    ${inNodes}
                    ${outNodes}
                </svg>`;
    }

    function renderSandbox(animateFlip = false) {
        const spec = gateSpecs[activeGateKey];
        if (!spec) return;

        const outputs = spec.eval(sandboxInputs);
        if (gateTitle) gateTitle.textContent = spec.title;
        if (gateBadge) gateBadge.textContent = spec.badge;

        const draw = () => {
            if (workspace) {
                workspace.innerHTML = buildSandboxSvg(spec, sandboxInputs, outputs);
                workspace.querySelectorAll('.sandbox-input-node').forEach(node => {
                    node.addEventListener('click', () => {
                        const idx = parseInt(node.dataset.inIdx || '0', 10);
                        sandboxInputs[idx] = sandboxInputs[idx] ? 0 : 1;
                        renderSandbox(false);
                    });
                });
            }
        };

        if (animateFlip && workspace && !prefersReducedMotion) {
            workspace.classList.remove('flip-switch-in', 'flip-switch-out');
            workspace.classList.add('flip-switch-out');
            setTimeout(() => {
                draw();
                workspace.classList.remove('flip-switch-out');
                workspace.classList.add('flip-switch-in');
            }, 150);
        } else {
            draw();
        }

        if (tableContainer) {
            const rows = Math.pow(2, spec.inputs.length);
            const activeRowBits = sandboxInputs.join(',');
            let thead = '<thead><tr>';
            spec.inputs.forEach(n => { thead += `<th>${n}</th>`; });
            spec.outputs.forEach(n => { thead += `<th>${n}</th>`; });
            thead += '</tr></thead>';

            let tbody = '<tbody>';
            for (let r = 0; r < rows; r++) {
                const bits = [];
                for (let b = spec.inputs.length - 1; b >= 0; b--) {
                    bits.push((r >> b) & 1);
                }
                const outs = spec.eval(bits);
                const isActive = bits.join(',') === activeRowBits;
                tbody += `<tr class="${isActive ? 'active-row' : ''}" data-bits="${bits.join(',')}">`;
                bits.forEach(bit => { tbody += `<td>${bit}</td>`; });
                outs.forEach(out => { tbody += `<td class="${out ? 'out-high' : ''}">${out}</td>`; });
                tbody += '</tr>';
            }
            tbody += '</tbody>';
            tableContainer.innerHTML = `<table class="truth-table">${thead}${tbody}</table>`;

            tableContainer.querySelectorAll('tbody tr').forEach(tr => {
                tr.addEventListener('click', () => {
                    const bits = (tr.dataset.bits || '').split(',').map(n => parseInt(n, 10) || 0);
                    sandboxInputs = bits;
                    renderSandbox(false);
                });
            });
        }
    }

    gateButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const key = btn.getAttribute('data-gate');
            if (!key || !gateSpecs[key]) return;
            gateButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeGateKey = key;
            const len = gateSpecs[key].inputs.length;
            sandboxInputs = Array.from({ length: len }, (_, i) => (i === len - 1 ? 1 : (i === 0 ? 1 : 0)));
            renderSandbox(true);
        });
    });

    renderSandbox(false);

    /* ─────────────── 3. Bidirectional Fade-In & Fade-Out on Scroll ─────────────── */
    const revealSections = document.querySelectorAll('.reveal-section');

    if (!prefersReducedMotion && 'IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                } else {
                    // Keep hero visible while near top; fade out offscreen sections cleanly
                    if (!entry.target.classList.contains('hero-wrapper')) {
                        entry.target.classList.remove('visible');
                    }
                }
            });
        }, {
            root: null,
            rootMargin: '-6% 0px -6% 0px',
            threshold: 0.1
        });

        revealSections.forEach(el => observer.observe(el));
    } else {
        revealSections.forEach(el => el.classList.add('visible'));
    }
});
