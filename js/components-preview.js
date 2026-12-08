// ============================================================
// Circuitify — Component Library Live Simulator Previews
// Renders each component using the exact same canvas geometry
// and Light/Dark styling as the Simulator workspace.
// ============================================================

(function () {
    function isLightTheme() {
        const html = document.documentElement;
        return !html.classList.contains('dark') && html.getAttribute('data-theme') !== 'dark';
    }

    function hexToRgba(hex, alpha = 1) {
        let c = (hex || '#10b981').replace('#', '').trim();
        if (c.length === 3) c = c.split('').map(x => x + x).join('');
        const num = parseInt(c, 16);
        const r = (num >> 16) & 255;
        const g = (num >> 8) & 255;
        const b = num & 255;
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    function buildComponentSpec(type, activeState) {
        const specs = {
            SWITCH: { width: 64, height: 42, inputs: [], outputs: [{ relX: 64, relY: 21 }] },
            BUTTON: { width: 64, height: 42, inputs: [], outputs: [{ relX: 64, relY: 21 }] },
            AND: { width: 80, height: 50, inputs: [{ relX: 0, relY: 16.67 }, { relX: 0, relY: 33.33 }], outputs: [{ relX: 80, relY: 25 }] },
            OR: { width: 80, height: 50, inputs: [{ relX: 0, relY: 16.67 }, { relX: 0, relY: 33.33 }], outputs: [{ relX: 80, relY: 25 }] },
            NOT: { width: 70, height: 40, inputs: [{ relX: 0, relY: 20 }], outputs: [{ relX: 70, relY: 20 }] },
            NAND: { width: 84, height: 50, inputs: [{ relX: 0, relY: 16.67 }, { relX: 0, relY: 33.33 }], outputs: [{ relX: 84, relY: 25 }] },
            NOR: { width: 84, height: 50, inputs: [{ relX: 0, relY: 16.67 }, { relX: 0, relY: 33.33 }], outputs: [{ relX: 84, relY: 25 }] },
            XOR: { width: 84, height: 50, inputs: [{ relX: 0, relY: 16.67 }, { relX: 0, relY: 33.33 }], outputs: [{ relX: 84, relY: 25 }] },
            XNOR: { width: 88, height: 50, inputs: [{ relX: 0, relY: 16.67 }, { relX: 0, relY: 33.33 }], outputs: [{ relX: 88, relY: 25 }] },
            BUFFER: { width: 70, height: 40, inputs: [{ relX: 0, relY: 20 }], outputs: [{ relX: 70, relY: 20 }] },
            MUX: {
                width: 84, height: 68,
                inputs: [
                    { relX: 0, relY: 17, name: 'D0' },
                    { relX: 0, relY: 34, name: 'D1' },
                    { relX: 0, relY: 51, name: 'S' }
                ],
                outputs: [{ relX: 84, relY: 34, name: 'Y' }]
            },
            DEMUX: {
                width: 84, height: 68,
                inputs: [
                    { relX: 0, relY: 22.67, name: 'D' },
                    { relX: 0, relY: 45.33, name: 'S' }
                ],
                outputs: [
                    { relX: 84, relY: 22.67, name: 'Y0' },
                    { relX: 84, relY: 45.33, name: 'Y1' }
                ]
            },
            LED: { width: 50, height: 50, inputs: [{ relX: 0, relY: 25, value: activeState ? 1 : 0 }], outputs: [] },
            TEXT: { width: 132, height: 34, inputs: [], outputs: [], isAnnotation: true },
            NOTE_BOX: { width: 196, height: 92, inputs: [], outputs: [], isAnnotation: true },
            SECTION_FRAME: { width: 210, height: 102, inputs: [], outputs: [], isAnnotation: true }
        };
        const base = specs[type] || specs.AND;
        return {
            type,
            width: base.width,
            height: base.height,
            isAnnotation: !!base.isAnnotation,
            state: { toggle: !!activeState, pressed: !!activeState },
            pins: {
                inputs: base.inputs.map(p => ({ ...p, value: p.value || 0 })),
                outputs: base.outputs.map(p => ({ ...p, value: activeState ? 1 : 0 }))
            }
        };
    }

    function drawDotGrid(ctx, w, h, isLight) {
        ctx.fillStyle = isLight ? '#f8fafc' : '#090d16';
        ctx.fillRect(0, 0, w, h);

        const step = 16;
        ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.09)';
        for (let x = 8; x < w; x += step) {
            for (let y = 8; y < h; y += step) {
                ctx.fillRect(x, y, 1.4, 1.4);
            }
        }
    }

    function drawPins(ctx, comp, isLight) {
        if (comp.isAnnotation) return;
        const allPins = [...comp.pins.inputs, ...comp.pins.outputs];
        allPins.forEach(pin => {
            const isHigh = pin.value === 1;
            ctx.beginPath();
            ctx.arc(pin.relX, pin.relY, 3.8, 0, Math.PI * 2);
            ctx.fillStyle = isHigh ? '#10b981' : (isLight ? '#ffffff' : '#0f172a');
            ctx.fill();
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = isHigh ? '#34d399' : '#64748b';
            ctx.stroke();
        });
    }

    function drawComponentShape(ctx, comp, isLight) {
        const strokeColor = '#64748b';
        const bodyFill = isLight ? '#ffffff' : '#161b22';
        const strokeWidth = 1.8;

        switch (comp.type) {
            case 'AND': {
                const left = 16, right = comp.width - 16, top = 6, bottom = comp.height - 6, midY = comp.height / 2;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = 1.5;
                comp.pins.inputs.forEach(p => { ctx.beginPath(); ctx.moveTo(0, p.relY); ctx.lineTo(left, p.relY); ctx.stroke(); });
                ctx.beginPath(); ctx.moveTo(right, midY); ctx.lineTo(comp.width, midY); ctx.stroke();
                ctx.fillStyle = bodyFill;
                ctx.lineWidth = strokeWidth;
                ctx.beginPath();
                ctx.moveTo(left, top);
                ctx.lineTo(left + (right - left) * 0.45, top);
                ctx.bezierCurveTo(right + 2, top, right + 2, bottom, left + (right - left) * 0.45, bottom);
                ctx.lineTo(left, bottom);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
                break;
            }
            case 'NAND': {
                const left = 16, right = comp.width - 22, top = 6, bottom = comp.height - 6, midY = comp.height / 2, bubbleR = 3.5;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = 1.5;
                comp.pins.inputs.forEach(p => { ctx.beginPath(); ctx.moveTo(0, p.relY); ctx.lineTo(left, p.relY); ctx.stroke(); });
                ctx.beginPath(); ctx.moveTo(right + bubbleR * 2, midY); ctx.lineTo(comp.width, midY); ctx.stroke();
                ctx.fillStyle = bodyFill;
                ctx.lineWidth = strokeWidth;
                ctx.beginPath();
                ctx.moveTo(left, top);
                ctx.lineTo(left + (right - left) * 0.45, top);
                ctx.bezierCurveTo(right + 2, top, right + 2, bottom, left + (right - left) * 0.45, bottom);
                ctx.lineTo(left, bottom);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.arc(right + bubbleR, midY, bubbleR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                break;
            }
            case 'OR': {
                const left = 16, right = comp.width - 16, top = 6, bottom = comp.height - 6, midY = comp.height / 2;
                const bodyW = right - left, halfH = (bottom - top) / 2;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = 1.5;
                comp.pins.inputs.forEach(p => {
                    const dy = (p.relY - midY) / halfH;
                    const curveX = left + bodyW * 0.28 * (1 - dy * dy);
                    ctx.beginPath(); ctx.moveTo(0, p.relY); ctx.lineTo(curveX, p.relY); ctx.stroke();
                });
                ctx.beginPath(); ctx.moveTo(right, midY); ctx.lineTo(comp.width, midY); ctx.stroke();
                ctx.fillStyle = bodyFill;
                ctx.lineWidth = strokeWidth;
                ctx.beginPath();
                ctx.moveTo(left, top);
                ctx.quadraticCurveTo(left + bodyW * 0.65, top + 2, right, midY);
                ctx.quadraticCurveTo(left + bodyW * 0.65, bottom - 2, left, bottom);
                ctx.quadraticCurveTo(left + bodyW * 0.28, midY, left, top);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
                break;
            }
            case 'NOR': {
                const left = 16, right = comp.width - 22, top = 6, bottom = comp.height - 6, midY = comp.height / 2;
                const bodyW = right - left, halfH = (bottom - top) / 2, bubbleR = 3.5;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = 1.5;
                comp.pins.inputs.forEach(p => {
                    const dy = (p.relY - midY) / halfH;
                    const curveX = left + bodyW * 0.28 * (1 - dy * dy);
                    ctx.beginPath(); ctx.moveTo(0, p.relY); ctx.lineTo(curveX, p.relY); ctx.stroke();
                });
                ctx.beginPath(); ctx.moveTo(right + bubbleR * 2, midY); ctx.lineTo(comp.width, midY); ctx.stroke();
                ctx.fillStyle = bodyFill;
                ctx.lineWidth = strokeWidth;
                ctx.beginPath();
                ctx.moveTo(left, top);
                ctx.quadraticCurveTo(left + bodyW * 0.65, top + 2, right, midY);
                ctx.quadraticCurveTo(left + bodyW * 0.65, bottom - 2, left, bottom);
                ctx.quadraticCurveTo(left + bodyW * 0.28, midY, left, top);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.arc(right + bubbleR, midY, bubbleR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                break;
            }
            case 'XOR': {
                const left = 22, right = comp.width - 16, top = 6, bottom = comp.height - 6, midY = comp.height / 2;
                const bodyW = right - left, halfH = (bottom - top) / 2, arcOffset = 6;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = strokeWidth;
                ctx.beginPath();
                ctx.moveTo(left - arcOffset, top);
                ctx.quadraticCurveTo(left - arcOffset + bodyW * 0.28, midY, left - arcOffset, bottom);
                ctx.stroke();
                ctx.lineWidth = 1.5;
                comp.pins.inputs.forEach(p => {
                    const dy = (p.relY - midY) / halfH;
                    const arc1X = left - arcOffset + bodyW * 0.28 * (1 - dy * dy);
                    const arc2X = left + bodyW * 0.28 * (1 - dy * dy);
                    ctx.beginPath(); ctx.moveTo(0, p.relY); ctx.lineTo(arc1X, p.relY); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(arc1X, p.relY); ctx.lineTo(arc2X, p.relY); ctx.stroke();
                });
                ctx.beginPath(); ctx.moveTo(right, midY); ctx.lineTo(comp.width, midY); ctx.stroke();
                ctx.fillStyle = bodyFill;
                ctx.lineWidth = strokeWidth;
                ctx.beginPath();
                ctx.moveTo(left, top);
                ctx.quadraticCurveTo(left + bodyW * 0.65, top + 2, right, midY);
                ctx.quadraticCurveTo(left + bodyW * 0.65, bottom - 2, left, bottom);
                ctx.quadraticCurveTo(left + bodyW * 0.28, midY, left, top);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
                break;
            }
            case 'XNOR': {
                const left = 22, right = comp.width - 22, top = 6, bottom = comp.height - 6, midY = comp.height / 2;
                const bodyW = right - left, halfH = (bottom - top) / 2, arcOffset = 6, bubbleR = 3.5;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = strokeWidth;
                ctx.beginPath();
                ctx.moveTo(left - arcOffset, top);
                ctx.quadraticCurveTo(left - arcOffset + bodyW * 0.28, midY, left - arcOffset, bottom);
                ctx.stroke();
                ctx.lineWidth = 1.5;
                comp.pins.inputs.forEach(p => {
                    const dy = (p.relY - midY) / halfH;
                    const arc1X = left - arcOffset + bodyW * 0.28 * (1 - dy * dy);
                    const arc2X = left + bodyW * 0.28 * (1 - dy * dy);
                    ctx.beginPath(); ctx.moveTo(0, p.relY); ctx.lineTo(arc1X, p.relY); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(arc1X, p.relY); ctx.lineTo(arc2X, p.relY); ctx.stroke();
                });
                ctx.beginPath(); ctx.moveTo(right + bubbleR * 2, midY); ctx.lineTo(comp.width, midY); ctx.stroke();
                ctx.fillStyle = bodyFill;
                ctx.lineWidth = strokeWidth;
                ctx.beginPath();
                ctx.moveTo(left, top);
                ctx.quadraticCurveTo(left + bodyW * 0.65, top + 2, right, midY);
                ctx.quadraticCurveTo(left + bodyW * 0.65, bottom - 2, left, bottom);
                ctx.quadraticCurveTo(left + bodyW * 0.28, midY, left, top);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.arc(right + bubbleR, midY, bubbleR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                break;
            }
            case 'NOT': {
                const left = 16, right = comp.width - 20, midY = comp.height / 2, bubbleR = 3.5;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(0, midY); ctx.lineTo(left, midY); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(right + bubbleR * 2, midY); ctx.lineTo(comp.width, midY); ctx.stroke();
                ctx.fillStyle = bodyFill;
                ctx.lineWidth = strokeWidth;
                ctx.beginPath();
                ctx.moveTo(left, 6); ctx.lineTo(right, midY); ctx.lineTo(left, comp.height - 6); ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.arc(right + bubbleR, midY, bubbleR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                break;
            }
            case 'BUFFER': {
                const left = 16, right = comp.width - 16, midY = comp.height / 2;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(0, midY); ctx.lineTo(left, midY); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(right, midY); ctx.lineTo(comp.width, midY); ctx.stroke();
                ctx.fillStyle = bodyFill;
                ctx.lineWidth = strokeWidth;
                ctx.beginPath();
                ctx.moveTo(left, 6); ctx.lineTo(right, midY); ctx.lineTo(left, comp.height - 6); ctx.closePath();
                ctx.fill(); ctx.stroke();
                break;
            }
            case 'MUX': {
                const left = 14, right = comp.width - 14, inset = 12;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = 1.5;
                comp.pins.inputs.forEach(pin => { ctx.beginPath(); ctx.moveTo(0, pin.relY); ctx.lineTo(left, pin.relY); ctx.stroke(); });
                comp.pins.outputs.forEach(pin => { ctx.beginPath(); ctx.moveTo(right, pin.relY); ctx.lineTo(comp.width, pin.relY); ctx.stroke(); });
                ctx.fillStyle = bodyFill;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = strokeWidth;
                ctx.beginPath();
                ctx.moveTo(left, 4); ctx.lineTo(right, inset); ctx.lineTo(right, comp.height - inset); ctx.lineTo(left, comp.height - 4); ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillStyle = isLight ? '#059669' : '#34d399';
                ctx.font = 'bold 10px Inter, sans-serif';
                ctx.fillText('MUX', comp.width / 2, comp.height / 2);
                ctx.font = 'bold 8px "Fira Code", monospace';
                ctx.fillStyle = isLight ? '#475569' : '#94a3b8';
                ctx.textAlign = 'left';
                comp.pins.inputs.forEach(pin => ctx.fillText(pin.name, left + 4, pin.relY));
                ctx.textAlign = 'right';
                comp.pins.outputs.forEach(pin => ctx.fillText(pin.name, right - 4, pin.relY));
                break;
            }
            case 'DEMUX': {
                const left = 14, right = comp.width - 14, inset = 12;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = 1.5;
                comp.pins.inputs.forEach(pin => { ctx.beginPath(); ctx.moveTo(0, pin.relY); ctx.lineTo(left, pin.relY); ctx.stroke(); });
                comp.pins.outputs.forEach(pin => { ctx.beginPath(); ctx.moveTo(right, pin.relY); ctx.lineTo(comp.width, pin.relY); ctx.stroke(); });
                ctx.fillStyle = bodyFill;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = strokeWidth;
                ctx.beginPath();
                ctx.moveTo(left, inset); ctx.lineTo(right, 4); ctx.lineTo(right, comp.height - 4); ctx.lineTo(left, comp.height - inset); ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillStyle = isLight ? '#059669' : '#34d399';
                ctx.font = 'bold 9px Inter, sans-serif';
                ctx.fillText('DEMUX', comp.width / 2, comp.height / 2);
                ctx.font = 'bold 8px "Fira Code", monospace';
                ctx.fillStyle = isLight ? '#475569' : '#94a3b8';
                ctx.textAlign = 'left';
                comp.pins.inputs.forEach(pin => ctx.fillText(pin.name, left + 4, pin.relY));
                ctx.textAlign = 'right';
                comp.pins.outputs.forEach(pin => ctx.fillText(pin.name, right - 4, pin.relY));
                break;
            }
            case 'SWITCH': {
                const isOn = comp.state.toggle;
                const midY = comp.height / 2, w = comp.width - 14, h = comp.height - 12;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(w + 4, midY); ctx.lineTo(comp.width, midY); ctx.stroke();
                ctx.fillStyle = bodyFill;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = strokeWidth;
                ctx.beginPath(); ctx.roundRect(4, 6, w, h, 6); ctx.fill(); ctx.stroke();
                const trackW = w - 16, trackH = 14, trackX = 12, trackY = midY - trackH / 2;
                ctx.fillStyle = isOn ? (isLight ? '#d1fae5' : '#064e3b') : (isLight ? '#e2e8f0' : '#334155');
                ctx.beginPath(); ctx.roundRect(trackX, trackY, trackW, trackH, 7); ctx.fill();
                const knobR = 6;
                const knobX = isOn ? trackX + trackW - knobR - 2 : trackX + knobR + 2;
                ctx.fillStyle = isOn ? '#10b981' : (isLight ? '#94a3b8' : '#64748b');
                ctx.beginPath(); ctx.arc(knobX, midY, knobR, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
                ctx.font = 'bold 9px "Fira Code", monospace';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillStyle = isOn ? (isLight ? '#065f46' : '#a7f3d0') : (isLight ? '#64748b' : '#94a3b8');
                ctx.fillText(isOn ? '1' : '0', isOn ? trackX + 7 : trackX + trackW - 7, midY);
                break;
            }
            case 'BUTTON': {
                const isPressed = comp.state.pressed;
                const midX = (comp.width - 12) / 2 + 4, midY = comp.height / 2;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(comp.width - 10, midY); ctx.lineTo(comp.width, midY); ctx.stroke();
                ctx.fillStyle = bodyFill;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = strokeWidth;
                ctx.beginPath(); ctx.arc(midX, midY, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = isPressed ? '#10b981' : (isLight ? '#e2e8f0' : '#334155');
                ctx.beginPath(); ctx.arc(midX, midY, isPressed ? 9 : 11, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = isPressed ? '#34d399' : (isLight ? '#cbd5e1' : '#475569');
                ctx.lineWidth = 1.5; ctx.stroke();
                break;
            }
            case 'LED': {
                const isOn = comp.pins.inputs[0] && comp.pins.inputs[0].value === 1;
                const cx = comp.width / 2 + 4, cy = comp.height / 2;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(cx - 15, cy); ctx.stroke();
                ctx.fillStyle = bodyFill;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = strokeWidth;
                ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                if (isOn) {
                    const glowGrad = ctx.createRadialGradient(cx, cy, 5, cx, cy, 22);
                    glowGrad.addColorStop(0, 'rgba(16, 185, 129, 0.7)');
                    glowGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
                    ctx.fillStyle = glowGrad;
                    ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.fill();
                    const lensGrad = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, 11);
                    lensGrad.addColorStop(0, '#a7f3d0');
                    lensGrad.addColorStop(0.6, '#10b981');
                    lensGrad.addColorStop(1, '#047857');
                    ctx.fillStyle = lensGrad;
                    ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fill();
                } else {
                    ctx.fillStyle = isLight ? '#e2e8f0' : '#1e293b';
                    ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = isLight ? '#cbd5e1' : '#334155';
                    ctx.lineWidth = 1; ctx.stroke();
                }
                break;
            }
            case 'TEXT': {
                ctx.fillStyle = isLight ? '#0f172a' : '#f8fafc';
                ctx.font = '600 16px Inter, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('Text Label', comp.width / 2, comp.height / 2);
                break;
            }
            case 'NOTE_BOX': {
                const color = '#10b981', w = comp.width, h = comp.height;
                ctx.fillStyle = hexToRgba(color, isLight ? 0.14 : 0.16);
                ctx.beginPath(); ctx.roundRect(0, 0, w, h, 8); ctx.fill();
                ctx.strokeStyle = hexToRgba(color, 0.7);
                ctx.lineWidth = 1.5; ctx.stroke();
                ctx.fillStyle = hexToRgba(color, isLight ? 0.28 : 0.35);
                ctx.beginPath(); ctx.roundRect(0, 0, w, 24, [8, 8, 0, 0]); ctx.fill();
                ctx.fillStyle = isLight ? '#0f172a' : '#ffffff';
                ctx.font = 'bold 11px Inter, sans-serif';
                ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
                ctx.fillText('Note', 10, 12);
                ctx.fillStyle = isLight ? '#1e293b' : '#f1f5f9';
                ctx.font = '11px Inter, sans-serif';
                ctx.textBaseline = 'top';
                ctx.fillText('Circuit notes & formulas...', 10, 34);
                break;
            }
            case 'SECTION_FRAME': {
                const color = '#10b981', w = comp.width, h = comp.height;
                ctx.fillStyle = hexToRgba(color, isLight ? 0.04 : 0.07);
                ctx.beginPath(); ctx.roundRect(0, 0, w, h, 8); ctx.fill();
                ctx.save();
                ctx.strokeStyle = hexToRgba(color, 0.65);
                ctx.lineWidth = 1.8;
                ctx.setLineDash([8, 5]);
                ctx.beginPath(); ctx.roundRect(0, 0, w, h, 8); ctx.stroke();
                ctx.restore();
                ctx.fillStyle = color;
                ctx.beginPath(); ctx.roundRect(0, 0, 92, 22, [8, 0, 8, 0]); ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 10.5px Inter, sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('ALU Stage', 46, 11);
                break;
            }
        }
    }

    function renderPreviewCanvas(canvas) {
        const type = canvas.getAttribute('data-comp');
        const isActive = canvas.getAttribute('data-active') === '1';
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssW = canvas.clientWidth || 260;
        const cssH = canvas.clientHeight || 124;

        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);

        const ctx = canvas.getContext('2d');
        ctx.save();
        ctx.scale(dpr, dpr);

        const isLight = isLightTheme();
        drawDotGrid(ctx, cssW, cssH, isLight);

        const comp = buildComponentSpec(type, isActive);
        const scale = comp.isAnnotation
            ? Math.min((cssW - 28) / comp.width, (cssH - 22) / comp.height, 1.05)
            : Math.min((cssW - 44) / comp.width, (cssH - 28) / comp.height, 1.55);

        const offsetX = (cssW - comp.width * scale) / 2;
        const offsetY = (cssH - comp.height * scale) / 2;

        ctx.translate(offsetX, offsetY);
        ctx.scale(scale, scale);

        drawComponentShape(ctx, comp, isLight);
        drawPins(ctx, comp, isLight);
        ctx.restore();
    }

    function renderAllPreviews() {
        document.querySelectorAll('.comp-preview-canvas').forEach(renderPreviewCanvas);
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('.comp-preview-canvas[data-interactive="1"]').forEach(canvas => {
            canvas.style.cursor = 'pointer';
            canvas.title = 'Click to toggle preview state';
            canvas.addEventListener('click', () => {
                const next = canvas.getAttribute('data-active') === '1' ? '0' : '1';
                canvas.setAttribute('data-active', next);
                renderPreviewCanvas(canvas);
            });
        });

        renderAllPreviews();

        // Re-render automatically if theme switches or window resizes
        const observer = new MutationObserver(() => renderAllPreviews());
        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class', 'data-theme']
        });

        let resizeTimer = null;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(renderAllPreviews, 120);
        });
    });
})();
