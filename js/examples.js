// ============================================================
// Circuitify — Examples Page Interactive Controller
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
    let currentCategory = 'All';
    let searchQuery = '';
    let selectedExampleId = 'half_adder';
    const queuedExampleIds = [];

    // DOM Elements
    const searchInput = document.getElementById('search-examples-input');
    const clearSearchBtn = document.getElementById('clear-search-btn');
    const categoryChips = document.querySelectorAll('.chip-btn');
    const resultsCountEl = document.getElementById('results-count');
    const cardsListContainer = document.getElementById('cards-list');
    const previewContainer = document.getElementById('preview-panel-content');
    const toastEl = document.getElementById('examples-toast');
    const toastMsgEl = document.getElementById('examples-toast-msg');
    const queueBar = document.getElementById('examples-queue-bar');
    const queueCountBadge = document.getElementById('queue-count-badge');
    const queueTagsList = document.getElementById('queue-tags-list');
    const btnClearQueue = document.getElementById('btn-clear-queue');
    const btnLaunchQueue = document.getElementById('btn-launch-queued-sim');
    const btnLaunchQueueLabel = document.getElementById('btn-launch-queued-label');

    // Check URL query param for specific example (e.g., ?id=full_adder)
    const urlParams = new URLSearchParams(window.location.search);
    const paramId = urlParams.get('id');
    if (paramId && EXAMPLES_MAP[paramId]) {
        selectedExampleId = paramId;
    }

    // ========================================
    // TOAST NOTIFICATION
    // ========================================
    let toastTimeout = null;
    function showToast(message) {
        if (!toastEl || !toastMsgEl) return;
        toastMsgEl.textContent = message;
        toastEl.classList.add('show');
        if (toastTimeout) clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
            toastEl.classList.remove('show');
        }, 2400);
    }

    // ========================================
    // FILTERING LOGIC
    // ========================================
    function getFilteredExamples() {
        return EXAMPLES_DATA.filter(item => {
            const matchesCategory = currentCategory === 'All' || item.category === currentCategory;
            const query = searchQuery.toLowerCase().trim();
            const matchesSearch = !query ||
                item.title.toLowerCase().includes(query) ||
                item.summary.toLowerCase().includes(query) ||
                item.description.toLowerCase().includes(query) ||
                item.category.toLowerCase().includes(query) ||
                (item.equation && item.equation.toLowerCase().includes(query));

            return matchesCategory && matchesSearch;
        });
    }

    // ========================================
    // RENDER CARDS LIST (ROUNDED RECTANGLES)
    // ========================================
    function renderCards() {
        const filtered = getFilteredExamples();

        if (resultsCountEl) {
            resultsCountEl.textContent = `Showing ${filtered.length} example${filtered.length === 1 ? '' : 's'}`;
        }

        cardsListContainer.innerHTML = '';

        if (filtered.length === 0) {
            cardsListContainer.innerHTML = `
                <div class="empty-results">
                    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="11" cy="11" r="8"></circle>
                        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                    <h3 style="font-size: 1.1rem; margin-bottom: 0.5rem; color: var(--text-primary);">No Circuits Found</h3>
                    <p style="font-size: 0.9rem; margin: 0;">Try searching for "adder", "mux", "latch", or switch categories.</p>
                </div>
            `;
            return;
        }

        // If the currently selected example is not in filtered list, select first available
        if (!filtered.some(f => f.id === selectedExampleId)) {
            selectedExampleId = filtered[0].id;
        }

        filtered.forEach(item => {
            const card = document.createElement('div');
            card.className = `example-card${item.id === selectedExampleId ? ' active' : ''}`;
            card.setAttribute('data-id', item.id);
            card.setAttribute('role', 'button');
            card.setAttribute('tabindex', '0');

            const isQueued = queuedExampleIds.includes(item.id);
            card.innerHTML = `
                <div class="example-card-header">
                    <h3 class="example-card-title">${item.title}</h3>
                    <span class="example-badge">${item.categoryLabel}</span>
                </div>
                <p class="example-card-summary">${item.summary}</p>
                <div class="example-card-footer">
                    <div class="example-stats-pill">
                        <span>⚡ ${item.componentsCount} components</span>
                        <span>•</span>
                        <span>🔗 ${item.wiresCount} wires</span>
                    </div>
                    <div class="example-card-controls">
                        <label class="queue-check-label${isQueued ? ' checked' : ''}" title="Include this circuit when launching multiple examples">
                            <input type="checkbox" class="queue-example-chk" data-id="${item.id}" ${isQueued ? 'checked' : ''}>
                            <span>Try Together</span>
                        </label>
                        <div class="view-indicator">
                            <span>Preview</span>
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="9 18 15 12 9 6"></polyline>
                            </svg>
                        </div>
                    </div>
                </div>
            `;

            const chkLabel = card.querySelector('.queue-check-label');
            const chkInput = card.querySelector('.queue-example-chk');
            chkLabel?.addEventListener('click', (e) => {
                e.stopPropagation();
            });
            chkInput?.addEventListener('change', (e) => {
                e.stopPropagation();
                toggleExampleQueued(item.id, e.target.checked);
            });

            card.addEventListener('click', () => {
                selectExample(item.id);
            });

            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectExample(item.id);
                }
            });

            cardsListContainer.appendChild(card);
        });

        renderPreview();
    }

    // ========================================
    // SELECT EXAMPLE & UPDATE UI
    // ========================================
    function selectExample(id) {
        if (!EXAMPLES_MAP[id]) return;
        selectedExampleId = id;

        // Update active class on cards
        document.querySelectorAll('.example-card').forEach(card => {
            if (card.getAttribute('data-id') === id) {
                card.classList.add('active');
            } else {
                card.classList.remove('active');
            }
        });

        renderPreview();
    }

    // ========================================
    // RENDER PREVIEW PANEL
    // ========================================
    function renderPreview() {
        const item = EXAMPLES_MAP[selectedExampleId];
        if (!item || !previewContainer) return;

        // Build Truth Table Rows
        let truthTableHtml = '';
        if (item.truthTable) {
            const ths = item.truthTable.headers.map(h => `<th>${h}</th>`).join('');
            const trs = item.truthTable.rows.map(row => {
                const tds = row.map(val => `<td>${val}</td>`).join('');
                return `<tr>${tds}</tr>`;
            }).join('');
            truthTableHtml = `
                <div class="truth-table-container">
                    <table class="preview-truth-table">
                        <thead><tr>${ths}</tr></thead>
                        <tbody>${trs}</tbody>
                    </table>
                </div>
            `;
        }

        // Build Component list chips
        const compChipsHtml = item.componentsList.map(c => `
            <span class="comp-pill">${c}</span>
        `).join('');

        // Formatted JSON string
        const jsonString = JSON.stringify({
            version: '1.0',
            name: item.title,
            components: item.circuit.components,
            wires: item.circuit.wires
        }, null, 2);

        previewContainer.innerHTML = `
            <!-- Header Group -->
            <div class="preview-header">
                <div class="preview-title-group">
                    <h2>${item.title}</h2>
                    <div class="preview-meta-tags">
                        <span class="example-badge">${item.categoryLabel}</span>
                        <span class="meta-pill">Complexity: ${item.complexity}</span>
                        <span class="meta-pill">${item.componentsCount} Parts</span>
                    </div>
                </div>
            </div>

            <!-- Primary Action Buttons -->
            <div class="preview-actions-bar">
                <button id="btn-open-in-sim" class="btn btn-primary btn-open-simulator" title="Open and simulate this circuit">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                        <polygon points="5 3 19 12 5 21 5 3"></polygon>
                    </svg>
                    <span>Open in Simulator</span>
                </button>
                <button id="btn-toggle-queue-preview" class="btn btn-outline" title="Add or remove from multi-example Simulator launch queue">
                    <span>${queuedExampleIds.includes(item.id) ? '✓ In Multi-Try Queue' : '+ Add to Multi-Try'}</span>
                </button>
                <button id="btn-download-circuit-file" class="btn btn-outline" title="Download .circuit file for offline use">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="7 10 12 15 17 10"></polyline>
                        <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                    <span>Download</span>
                </button>
            </div>

            <!-- Schematic Diagram Picture -->
            <div class="schematic-box">
                <div class="schematic-label">Circuit Schematic Diagram</div>
                ${item.svgSchematic}
            </div>

            <!-- How It Works & Theory -->
            <div>
                <h4 class="preview-section-title">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
                    How It Works
                </h4>
                <p class="preview-description-text">${item.description}</p>
            </div>

            <!-- Boolean Logic Equation -->
            ${item.equation ? `
                <div>
                    <h4 class="preview-section-title">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"></polyline><line x1="12" y1="19" x2="20" y2="19"></line></svg>
                        Boolean Equation
                    </h4>
                    <div class="equation-card">${item.equation}</div>
                </div>
            ` : ''}

            <!-- Truth Table -->
            ${item.truthTable ? `
                <div>
                    <h4 class="preview-section-title">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg>
                        Truth Table Verification
                    </h4>
                    ${truthTableHtml}
                </div>
            ` : ''}

            <!-- Components Breakdown -->
            <div>
                <h4 class="preview-section-title">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"></path></svg>
                    Required Components
                </h4>
                <div class="components-chips-grid">
                    ${compChipsHtml}
                </div>
            </div>

            <!-- JSON Data Viewer -->
            <div>
                <h4 class="preview-section-title">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>
                    Circuit JSON Definition
                </h4>
                <div class="json-preview-wrapper">
                    <div class="json-header-bar">
                        <span>${item.id}.circuit</span>
                        <button id="btn-copy-json-code" class="btn-copy-code" title="Copy raw JSON">
                            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                            <span>Copy JSON</span>
                        </button>
                    </div>
                    <pre class="json-code-box"><code>${escapeHtml(jsonString)}</code></pre>
                </div>
            </div>
        `;

        // Wire Event Listeners in Preview
        document.getElementById('btn-open-in-sim')?.addEventListener('click', () => {
            openCircuitInSimulator(item);
        });

        document.getElementById('btn-toggle-queue-preview')?.addEventListener('click', () => {
            const willAdd = !queuedExampleIds.includes(item.id);
            toggleExampleQueued(item.id, willAdd);
        });

        document.getElementById('btn-download-circuit-file')?.addEventListener('click', () => {
            downloadCircuitFile(item, jsonString);
        });

        document.getElementById('btn-copy-json-code')?.addEventListener('click', () => {
            navigator.clipboard.writeText(jsonString).then(() => {
                showToast('Circuit JSON copied to clipboard!');
            }).catch(() => {
                showToast('Unable to copy to clipboard');
            });
        });
    }

    function toggleExampleQueued(id, forceState) {
        const idx = queuedExampleIds.indexOf(id);
        const shouldAdd = typeof forceState === 'boolean' ? forceState : idx === -1;
        if (shouldAdd && idx === -1) {
            queuedExampleIds.push(id);
        } else if (!shouldAdd && idx !== -1) {
            queuedExampleIds.splice(idx, 1);
        }
        syncQueueUI();
    }

    function syncQueueUI() {
        document.querySelectorAll('.queue-example-chk').forEach(chk => {
            const active = queuedExampleIds.includes(chk.dataset.id);
            chk.checked = active;
            chk.closest('.queue-check-label')?.classList.toggle('checked', active);
        });

        const previewBtn = document.getElementById('btn-toggle-queue-preview');
        if (previewBtn) {
            const active = queuedExampleIds.includes(selectedExampleId);
            previewBtn.textContent = active ? '✓ In Multi-Try Queue' : '+ Add to Multi-Try';
        }

        if (!queueBar) return;
        const count = queuedExampleIds.length;
        queueBar.classList.toggle('hidden', count === 0);
        if (queueCountBadge) {
            queueCountBadge.textContent = `${count} selected`;
        }
        if (btnLaunchQueueLabel) {
            btnLaunchQueueLabel.textContent = count > 1
                ? `Try All ${count} in Simulator`
                : 'Open in Simulator';
        }
        if (queueTagsList) {
            queueTagsList.innerHTML = '';
            queuedExampleIds.forEach(id => {
                const ex = EXAMPLES_MAP[id];
                if (!ex) return;
                const tag = document.createElement('span');
                tag.className = 'queue-tag-item';
                tag.innerHTML = `<span>${escapeHtml(ex.title)}</span><button type="button" class="queue-tag-remove" aria-label="Remove ${escapeHtml(ex.title)}">&times;</button>`;
                tag.querySelector('.queue-tag-remove')?.addEventListener('click', () => {
                    toggleExampleQueued(id, false);
                });
                queueTagsList.appendChild(tag);
            });
        }
    }

    btnClearQueue?.addEventListener('click', () => {
        queuedExampleIds.length = 0;
        syncQueueUI();
    });

    btnLaunchQueue?.addEventListener('click', () => {
        if (!queuedExampleIds.length) return;
        const list = queuedExampleIds
            .map(id => EXAMPLES_MAP[id])
            .filter(Boolean)
            .map(ex => ({
                id: ex.id,
                name: ex.title,
                components: ex.circuit.components,
                wires: ex.circuit.wires
            }));
        if (!list.length) return;
        try {
            sessionStorage.setItem('circuitflow_load_circuits', JSON.stringify(list));
            localStorage.setItem('circuitflow_load_circuits', JSON.stringify(list));
        } catch (e) {
            console.warn('Storage not available', e);
        }
        window.location.href = `simulator.html?examples=${encodeURIComponent(list.map(x => x.id).join(','))}`;
    });

    // ========================================
    // OPEN IN SIMULATOR HANDLER
    // ========================================
    function openCircuitInSimulator(item) {
        try {
            const payload = {
                name: item.title,
                components: item.circuit.components,
                wires: item.circuit.wires
            };
            sessionStorage.setItem('circuitflow_load_circuit', JSON.stringify(payload));
            localStorage.setItem('circuitflow_load_circuit', JSON.stringify(payload));
        } catch (e) {
            console.warn('Storage not available', e);

        }

        // Navigate to simulator with URL param fallback
        window.location.href = `simulator.html?example=${item.id}`;
    }

    // ========================================
    // DOWNLOAD .CIRCUIT FILE
    // ========================================
    function downloadCircuitFile(item, jsonString) {
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${item.id}.circuit`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast(`Downloaded ${item.id}.circuit`);
    }

    // Utility: HTML Escaping
    function escapeHtml(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    // ========================================
    // EVENT LISTENERS: SEARCH & CATEGORY
    // ========================================
    searchInput?.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        if (clearSearchBtn) {
            clearSearchBtn.style.display = searchQuery ? 'block' : 'none';
        }
        renderCards();
    });

    clearSearchBtn?.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        searchInput.focus();
        renderCards();
    });

    categoryChips.forEach(chip => {
        chip.addEventListener('click', () => {
            categoryChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            currentCategory = chip.getAttribute('data-category');
            renderCards();
        });
    });

    // Initial render
    renderCards();
});

