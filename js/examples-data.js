// ============================================================
// Circuitify — Examples Library Data
// Catalog of verified digital logic circuits with metadata,
// truth tables, schematic diagrams, and Circuitify JSON.
// ============================================================

const EXAMPLES_DATA = [
    {
        id: 'half_adder',
        title: 'Half Adder',
        category: 'Arithmetic',
        categoryLabel: 'Arithmetic',
        complexity: 'Beginner',
        componentsCount: 6,
        wiresCount: 6,
        summary: 'Fundamental 1-bit binary adder calculating SUM and CARRY from two input bits.',
        description: 'A Half Adder is the foundation of digital computer arithmetic. It adds two single binary digits (A and B) and produces two outputs: a SUM bit (via an XOR gate) and a CARRY bit (via an AND gate). It is called a "half" adder because it does not accept a carry input from a previous stage.',
        equation: 'SUM = A ⊕ B  |  CARRY = A · B',
        truthTable: {
            headers: ['A', 'B', 'SUM', 'CARRY'],
            rows: [
                ['0', '0', '0', '0'],
                ['0', '1', '1', '0'],
                ['1', '0', '1', '0'],
                ['1', '1', '0', '1']
            ]
        },
        componentsList: ['2x Toggle Switches (A, B)', '1x XOR Gate', '1x AND Gate', '2x Output LEDs (SUM, CARRY)'],
        svgSchematic: `
            <svg viewBox="0 0 520 260" class="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
                <!-- Background Grid Dots -->
                <defs>
                    <pattern id="grid-ha" width="20" height="20" patternUnits="userSpaceOnUse">
                        <circle cx="2" cy="2" r="1" fill="var(--border)" opacity="0.6"/>
                    </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid-ha)" rx="12"/>

                <!-- Wires -->
                <path d="M 120 70 L 220 70 M 220 70 L 220 180 M 120 110 L 190 110 L 190 85 L 240 85 M 220 70 L 240 70 M 190 110 L 190 200 L 240 200 M 220 180 L 240 180" stroke="var(--accent)" stroke-width="2.5" fill="none"/>
                <path d="M 330 78 L 420 78" stroke="var(--accent)" stroke-width="2.5" fill="none"/>
                <path d="M 330 190 L 420 190" stroke="var(--accent)" stroke-width="2.5" fill="none"/>

                <!-- Switches -->
                <rect x="50" y="52" width="65" height="36" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="82" y="74" fill="var(--text-primary)" font-size="12" font-family="sans-serif" font-weight="600" text-anchor="middle">Input A</text>
                <circle cx="115" cy="70" r="4" fill="var(--accent)"/>

                <rect x="50" y="92" width="65" height="36" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="82" y="114" fill="var(--text-primary)" font-size="12" font-family="sans-serif" font-weight="600" text-anchor="middle">Input B</text>
                <circle cx="115" cy="110" r="4" fill="var(--accent)"/>

                <!-- XOR Gate -->
                <g transform="translate(240, 52)">
                    <rect width="84" height="50" rx="8" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                    <text x="42" y="26" fill="var(--text-primary)" font-size="12" font-family="sans-serif" font-weight="700" text-anchor="middle">XOR</text>
                    <text x="42" y="40" fill="var(--text-secondary)" font-size="10" font-family="sans-serif" text-anchor="middle">(Sum)</text>
                    <circle cx="2" cy="18" r="4" fill="var(--accent)"/>
                    <circle cx="2" cy="32" r="4" fill="var(--accent)"/>
                    <circle cx="84" cy="25" r="4" fill="var(--accent)"/>
                </g>

                <!-- AND Gate -->
                <g transform="translate(240, 165)">
                    <rect width="84" height="50" rx="8" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                    <text x="42" y="26" fill="var(--text-primary)" font-size="12" font-family="sans-serif" font-weight="700" text-anchor="middle">AND</text>
                    <text x="42" y="40" fill="var(--text-secondary)" font-size="10" font-family="sans-serif" text-anchor="middle">(Carry)</text>
                    <circle cx="2" cy="18" r="4" fill="var(--accent)"/>
                    <circle cx="2" cy="32" r="4" fill="var(--accent)"/>
                    <circle cx="84" cy="25" r="4" fill="var(--accent)"/>
                </g>

                <!-- Output LEDs -->
                <g transform="translate(420, 58)">
                    <circle cx="20" cy="20" r="18" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                    <circle cx="20" cy="20" r="9" fill="var(--accent)"/>
                    <text x="20" y="52" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">SUM</text>
                </g>

                <g transform="translate(420, 170)">
                    <circle cx="20" cy="20" r="18" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                    <circle cx="20" cy="20" r="9" fill="var(--accent)"/>
                    <text x="20" y="52" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">CARRY</text>
                </g>
            </svg>
        `,
        circuit: {
            name: 'Half Adder',
            components: [
                { id: 'ha_sw_a', type: 'SWITCH', label: 'Input A', x: 80, y: 80, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'ha_sw_b', type: 'SWITCH', label: 'Input B', x: 80, y: 200, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'ha_xor', type: 'XOR', label: 'XOR (Sum)', x: 260, y: 80, width: 84, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'ha_and', type: 'AND', label: 'AND (Carry)', x: 260, y: 200, width: 80, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'ha_led_sum', type: 'LED', label: 'SUM', x: 440, y: 85, width: 44, height: 44, rotation: 0, numInputs: 1, state: {} },
                { id: 'ha_led_carry', type: 'LED', label: 'CARRY', x: 440, y: 205, width: 44, height: 44, rotation: 0, numInputs: 1, state: {} }
            ],
            wires: [
                { id: 'ha_w1', fromCompId: 'ha_sw_a', fromPinIdx: 0, toCompId: 'ha_xor', toPinIdx: 0, value: 0 },
                { id: 'ha_w2', fromCompId: 'ha_sw_b', fromPinIdx: 0, toCompId: 'ha_xor', toPinIdx: 1, value: 0 },
                { id: 'ha_w3', fromCompId: 'ha_sw_a', fromPinIdx: 0, toCompId: 'ha_and', toPinIdx: 0, value: 0 },
                { id: 'ha_w4', fromCompId: 'ha_sw_b', fromPinIdx: 0, toCompId: 'ha_and', toPinIdx: 1, value: 0 },
                { id: 'ha_w5', fromCompId: 'ha_xor', fromPinIdx: 0, toCompId: 'ha_led_sum', toPinIdx: 0, value: 0 },
                { id: 'ha_w6', fromCompId: 'ha_and', fromPinIdx: 0, toCompId: 'ha_led_carry', toPinIdx: 0, value: 0 }
            ]
        }
    },
    {
        id: 'full_adder',
        title: 'Full Adder',
        category: 'Arithmetic',
        categoryLabel: 'Arithmetic',
        complexity: 'Intermediate',
        componentsCount: 10,
        wiresCount: 12,
        summary: 'Cascaded 3-input binary adder supporting carry-in and generating carry-out.',
        description: 'A Full Adder adds three 1-bit numbers: input A, input B, and a Carry-In (Cin) from a prior lower-order bit stage. It consists of two Half Adders and an OR gate. Full Adders are chained together in series to build multi-bit Ripple Carry Adders in central processing units.',
        equation: 'SUM = A ⊕ B ⊕ Cin  |  Cout = (A · B) + (Cin · (A ⊕ B))',
        truthTable: {
            headers: ['A', 'B', 'Cin', 'SUM', 'Cout'],
            rows: [
                ['0', '0', '0', '0', '0'],
                ['0', '0', '1', '1', '0'],
                ['0', '1', '0', '1', '0'],
                ['0', '1', '1', '0', '1'],
                ['1', '0', '0', '1', '0'],
                ['1', '0', '1', '0', '1'],
                ['1', '1', '0', '0', '1'],
                ['1', '1', '1', '1', '1']
            ]
        },
        componentsList: ['3x Toggle Switches (A, B, Cin)', '2x XOR Gates', '2x AND Gates', '1x OR Gate', '2x Output LEDs (SUM, Cout)'],
        svgSchematic: `
            <svg viewBox="0 0 580 320" class="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <pattern id="grid-fa" width="20" height="20" patternUnits="userSpaceOnUse">
                        <circle cx="2" cy="2" r="1" fill="var(--border)" opacity="0.6"/>
                    </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid-fa)" rx="12"/>

                <!-- Wiring lines -->
                <path d="M 110 50 L 190 50 M 110 100 L 170 100 L 170 65 L 190 65 M 190 50 L 190 145 L 210 145 M 170 100 L 170 160 L 210 160" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 270 58 L 330 58 M 110 240 L 310 240 L 310 75 L 330 75" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 410 65 L 480 65" stroke="var(--accent)" stroke-width="2.5" fill="none"/>
                <path d="M 270 58 L 300 58 L 300 175 L 330 175 M 310 240 L 310 190 L 330 190" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 290 152 L 410 152 L 410 215 L 430 215 M 410 182 L 410 230 L 430 230" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 510 222 L 530 222" stroke="var(--accent)" stroke-width="2.5" fill="none"/>

                <!-- Input Switches -->
                <rect x="40" y="32" width="65" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="72" y="54" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Input A</text>

                <rect x="40" y="82" width="65" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="72" y="104" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Input B</text>

                <rect x="40" y="222" width="65" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="72" y="244" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Cin</text>

                <!-- Stage 1 Gates -->
                <rect x="190" y="40" width="75" height="42" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="227" y="66" fill="var(--text-primary)" font-size="11" font-weight="700" text-anchor="middle">XOR 1</text>

                <rect x="210" y="132" width="75" height="42" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="247" y="158" fill="var(--text-primary)" font-size="11" font-weight="700" text-anchor="middle">AND 1</text>

                <!-- Stage 2 Gates -->
                <rect x="330" y="45" width="80" height="42" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="370" y="71" fill="var(--text-primary)" font-size="11" font-weight="700" text-anchor="middle">XOR 2</text>

                <rect x="330" y="162" width="80" height="42" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="370" y="188" fill="var(--text-primary)" font-size="11" font-weight="700" text-anchor="middle">AND 2</text>

                <!-- Stage 3 OR Gate -->
                <rect x="430" y="202" width="80" height="42" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="470" y="228" fill="var(--text-primary)" font-size="11" font-weight="700" text-anchor="middle">OR Gate</text>

                <!-- Outputs -->
                <g transform="translate(480, 48)">
                    <circle cx="16" cy="16" r="15" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                    <circle cx="16" cy="16" r="7" fill="var(--accent)"/>
                    <text x="16" y="44" fill="var(--text-primary)" font-size="10" font-weight="600" text-anchor="middle">SUM</text>
                </g>

                <g transform="translate(530, 206)">
                    <circle cx="16" cy="16" r="15" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                    <circle cx="16" cy="16" r="7" fill="var(--accent)"/>
                    <text x="16" y="44" fill="var(--text-primary)" font-size="10" font-weight="600" text-anchor="middle">Cout</text>
                </g>
            </svg>
        `,
        circuit: {
            name: 'Full Adder',
            components: [
                { id: 'fa_sw_a', type: 'SWITCH', label: 'Input A', x: 80, y: 60, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'fa_sw_b', type: 'SWITCH', label: 'Input B', x: 80, y: 140, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'fa_sw_cin', type: 'SWITCH', label: 'Cin', x: 80, y: 240, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'fa_xor1', type: 'XOR', label: 'XOR 1', x: 240, y: 80, width: 84, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'fa_and1', type: 'AND', label: 'AND 1', x: 240, y: 180, width: 80, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'fa_xor2', type: 'XOR', label: 'XOR 2 (Sum)', x: 420, y: 100, width: 84, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'fa_and2', type: 'AND', label: 'AND 2', x: 420, y: 200, width: 80, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'fa_or', type: 'OR', label: 'OR (Cout)', x: 580, y: 220, width: 80, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'fa_led_sum', type: 'LED', label: 'SUM', x: 580, y: 105, width: 44, height: 44, rotation: 0, numInputs: 1, state: {} },
                { id: 'fa_led_cout', type: 'LED', label: 'COUT', x: 720, y: 225, width: 44, height: 44, rotation: 0, numInputs: 1, state: {} }
            ],
            wires: [
                { id: 'fa_w1', fromCompId: 'fa_sw_a', fromPinIdx: 0, toCompId: 'fa_xor1', toPinIdx: 0, value: 0 },
                { id: 'fa_w2', fromCompId: 'fa_sw_b', fromPinIdx: 0, toCompId: 'fa_xor1', toPinIdx: 1, value: 0 },
                { id: 'fa_w3', fromCompId: 'fa_sw_a', fromPinIdx: 0, toCompId: 'fa_and1', toPinIdx: 0, value: 0 },
                { id: 'fa_w4', fromCompId: 'fa_sw_b', fromPinIdx: 0, toCompId: 'fa_and1', toPinIdx: 1, value: 0 },
                { id: 'fa_w5', fromCompId: 'fa_xor1', fromPinIdx: 0, toCompId: 'fa_xor2', toPinIdx: 0, value: 0 },
                { id: 'fa_w6', fromCompId: 'fa_sw_cin', fromPinIdx: 0, toCompId: 'fa_xor2', toPinIdx: 1, value: 0 },
                { id: 'fa_w7', fromCompId: 'fa_xor1', fromPinIdx: 0, toCompId: 'fa_and2', toPinIdx: 0, value: 0 },
                { id: 'fa_w8', fromCompId: 'fa_sw_cin', fromPinIdx: 0, toCompId: 'fa_and2', toPinIdx: 1, value: 0 },
                { id: 'fa_w9', fromCompId: 'fa_xor2', fromPinIdx: 0, toCompId: 'fa_led_sum', toPinIdx: 0, value: 0 },
                { id: 'fa_w10', fromCompId: 'fa_and1', fromPinIdx: 0, toCompId: 'fa_or', toPinIdx: 0, value: 0 },
                { id: 'fa_w11', fromCompId: 'fa_and2', fromPinIdx: 0, toCompId: 'fa_or', toPinIdx: 1, value: 0 },
                { id: 'fa_w12', fromCompId: 'fa_or', fromPinIdx: 0, toCompId: 'fa_led_cout', toPinIdx: 0, value: 0 }
            ]
        }
    },
    {
        id: 'mux_2to1',
        title: '2-to-1 Multiplexer (MUX)',
        category: 'Combinational',
        categoryLabel: 'Data Routing',
        complexity: 'Intermediate',
        componentsCount: 8,
        wiresCount: 8,
        summary: 'Data selector routing one of two input lines to a single output line via a Select pin.',
        description: 'A 2-to-1 Multiplexer acts as a digitally controlled switch. When the Select input S is 0, Data 0 (D0) is routed to the output Y. When S is 1, Data 1 (D1) passes through. Multiplexers are essential in bus arbitration, ALU function selection, and serializer circuits.',
        equation: 'Y = (D0 · S̄) + (D1 · S)',
        truthTable: {
            headers: ['Select (S)', 'D0', 'D1', 'Output (Y)'],
            rows: [
                ['0', '0', 'X', '0'],
                ['0', '1', 'X', '1'],
                ['1', 'X', '0', '0'],
                ['1', 'X', '1', '1']
            ]
        },
        componentsList: ['3x Toggle Switches (D0, D1, Select)', '1x NOT Inverter', '2x AND Gates', '1x OR Gate', '1x Output LED (Y)'],
        svgSchematic: `
            <svg viewBox="0 0 540 260" class="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <pattern id="grid-mux" width="20" height="20" patternUnits="userSpaceOnUse">
                        <circle cx="2" cy="2" r="1" fill="var(--border)" opacity="0.6"/>
                    </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid-mux)" rx="12"/>

                <!-- Wires -->
                <path d="M 115 50 L 260 50 M 115 130 L 160 130 M 160 130 L 160 95 L 180 95 M 160 130 L 160 215 L 260 215" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 240 95 L 260 95 L 260 70 M 115 200 L 260 200" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 340 60 L 390 60 L 390 120 L 410 120 M 340 205 L 390 205 L 390 140 L 410 140" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 480 130 L 500 130" stroke="var(--accent)" stroke-width="2.5" fill="none"/>

                <!-- Switches -->
                <rect x="40" y="32" width="75" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="77" y="53" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Data 0</text>

                <rect x="40" y="112" width="75" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="77" y="133" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Select (S)</text>

                <rect x="40" y="182" width="75" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="77" y="203" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Data 1</text>

                <!-- Inverter -->
                <rect x="180" y="80" width="60" height="32" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="210" y="101" fill="var(--text-primary)" font-size="10" font-weight="700" text-anchor="middle">NOT</text>

                <!-- AND Gates -->
                <rect x="260" y="42" width="80" height="42" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="300" y="68" fill="var(--text-primary)" font-size="11" font-weight="700" text-anchor="middle">AND 0</text>

                <rect x="260" y="184" width="80" height="42" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="300" y="210" fill="var(--text-primary)" font-size="11" font-weight="700" text-anchor="middle">AND 1</text>

                <!-- OR Gate -->
                <rect x="410" y="110" width="75" height="44" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="447" y="137" fill="var(--text-primary)" font-size="11" font-weight="700" text-anchor="middle">OR</text>

                <!-- Output LED -->
                <g transform="translate(490, 115)">
                    <circle cx="16" cy="16" r="15" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                    <circle cx="16" cy="16" r="7" fill="var(--accent)"/>
                    <text x="16" y="44" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Y</text>
                </g>
            </svg>
        `,
        circuit: {
            name: '2-to-1 Multiplexer',
            components: [
                { id: 'mux_d0', type: 'SWITCH', label: 'Data 0', x: 80, y: 60, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'mux_s', type: 'SWITCH', label: 'Select (S)', x: 80, y: 150, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'mux_d1', type: 'SWITCH', label: 'Data 1', x: 80, y: 240, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'mux_not', type: 'NOT', label: 'NOT S', x: 220, y: 110, width: 70, height: 40, rotation: 0, numInputs: 1, state: {} },
                { id: 'mux_and0', type: 'AND', label: 'AND 0', x: 360, y: 70, width: 80, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'mux_and1', type: 'AND', label: 'AND 1', x: 360, y: 210, width: 80, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'mux_or', type: 'OR', label: 'OR Gate', x: 520, y: 140, width: 80, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'mux_led', type: 'LED', label: 'Output Y', x: 660, y: 145, width: 44, height: 44, rotation: 0, numInputs: 1, state: {} }
            ],
            wires: [
                { id: 'mux_w1', fromCompId: 'mux_s', fromPinIdx: 0, toCompId: 'mux_not', toPinIdx: 0, value: 0 },
                { id: 'mux_w2', fromCompId: 'mux_d0', fromPinIdx: 0, toCompId: 'mux_and0', toPinIdx: 0, value: 0 },
                { id: 'mux_w3', fromCompId: 'mux_not', fromPinIdx: 0, toCompId: 'mux_and0', toPinIdx: 1, value: 0 },
                { id: 'mux_w4', fromCompId: 'mux_s', fromPinIdx: 0, toCompId: 'mux_and1', toPinIdx: 0, value: 0 },
                { id: 'mux_w5', fromCompId: 'mux_d1', fromPinIdx: 0, toCompId: 'mux_and1', toPinIdx: 1, value: 0 },
                { id: 'mux_w6', fromCompId: 'mux_and0', fromPinIdx: 0, toCompId: 'mux_or', toPinIdx: 0, value: 0 },
                { id: 'mux_w7', fromCompId: 'mux_and1', fromPinIdx: 0, toCompId: 'mux_or', toPinIdx: 1, value: 0 },
                { id: 'mux_w8', fromCompId: 'mux_or', fromPinIdx: 0, toCompId: 'mux_led', toPinIdx: 0, value: 0 }
            ]
        }
    },
    {
        id: 'sr_latch',
        title: 'SR Latch (Cross-Coupled NOR)',
        category: 'Sequential',
        categoryLabel: 'Memory & Storage',
        complexity: 'Intermediate',
        componentsCount: 6,
        wiresCount: 6,
        summary: 'Bistable multivibrator storing one binary bit with Set and Reset controls.',
        description: 'An SR (Set-Reset) Latch is the fundamental memory element in digital systems. Built from cross-coupled NOR gates, it maintains a stable state (storing 1 or 0) even after inputs are released. When Set is activated, Q becomes 1. When Reset is activated, Q becomes 0. Activating both simultaneously is an invalid/prohibited state.',
        equation: 'Q = (R + Q̄)̄  |  Q̄ = (S + Q)̄',
        truthTable: {
            headers: ['Set (S)', 'Reset (R)', 'Q(t+1)', 'State / Description'],
            rows: [
                ['0', '0', 'Q(t)', 'No Change (Memory Hold)'],
                ['0', '1', '0', 'Reset (Q = 0)'],
                ['1', '0', '1', 'Set (Q = 1)'],
                ['1', '1', 'Invalid', 'Disallowed (Race Condition)']
            ]
        },
        componentsList: ['2x Toggle Switches (Reset, Set)', '2x NOR Gates', '2x Output LEDs (Q, Q̄)'],
        svgSchematic: `
            <svg viewBox="0 0 520 260" class="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <pattern id="grid-sr" width="20" height="20" patternUnits="userSpaceOnUse">
                        <circle cx="2" cy="2" r="1" fill="var(--border)" opacity="0.6"/>
                    </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid-sr)" rx="12"/>

                <!-- Wires with cross-coupling -->
                <path d="M 115 70 L 220 70 M 115 190 L 220 190" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 305 78 L 410 78 M 305 198 L 410 198" stroke="var(--accent)" stroke-width="2.5" fill="none"/>
                <!-- Feedback paths -->
                <path d="M 350 78 L 350 120 L 180 160 L 180 178 L 220 178" stroke="var(--accent)" stroke-width="1.8" fill="none" stroke-dasharray="4,3"/>
                <path d="M 330 198 L 330 150 L 195 105 L 195 88 L 220 88" stroke="var(--accent)" stroke-width="1.8" fill="none" stroke-dasharray="4,3"/>

                <!-- Switches -->
                <rect x="40" y="52" width="75" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="77" y="74" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Reset (R)</text>

                <rect x="40" y="172" width="75" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="77" y="194" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Set (S)</text>

                <!-- NOR Gates -->
                <rect x="220" y="55" width="85" height="46" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                <text x="262" y="82" fill="var(--text-primary)" font-size="12" font-weight="700" text-anchor="middle">NOR Top</text>

                <rect x="220" y="175" width="85" height="46" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                <text x="262" y="202" fill="var(--text-primary)" font-size="12" font-weight="700" text-anchor="middle">NOR Bot</text>

                <!-- Output LEDs -->
                <g transform="translate(415, 62)">
                    <circle cx="16" cy="16" r="15" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                    <circle cx="16" cy="16" r="7" fill="var(--accent)"/>
                    <text x="16" y="44" fill="var(--text-primary)" font-size="11" font-weight="700" text-anchor="middle">Q</text>
                </g>

                <g transform="translate(415, 182)">
                    <circle cx="16" cy="16" r="15" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                    <circle cx="16" cy="16" r="7" fill="var(--accent)"/>
                    <text x="16" y="44" fill="var(--text-primary)" font-size="11" font-weight="700" text-anchor="middle">Q̄</text>
                </g>
            </svg>
        `,
        circuit: {
            name: 'SR Latch',
            components: [
                { id: 'sr_sw_r', type: 'SWITCH', label: 'Reset (R)', x: 80, y: 70, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'sr_sw_s', type: 'SWITCH', label: 'Set (S)', x: 80, y: 210, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'sr_nor1', type: 'NOR', label: 'NOR Top', x: 260, y: 80, width: 84, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'sr_nor2', type: 'NOR', label: 'NOR Bottom', x: 260, y: 200, width: 84, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'sr_led_q', type: 'LED', label: 'Q', x: 440, y: 85, width: 44, height: 44, rotation: 0, numInputs: 1, state: {} },
                { id: 'sr_led_qnot', type: 'LED', label: 'Q NOT', x: 440, y: 205, width: 44, height: 44, rotation: 0, numInputs: 1, state: {} }
            ],
            wires: [
                { id: 'sr_w1', fromCompId: 'sr_sw_r', fromPinIdx: 0, toCompId: 'sr_nor1', toPinIdx: 0, value: 0 },
                { id: 'sr_w2', fromCompId: 'sr_sw_s', fromPinIdx: 0, toCompId: 'sr_nor2', toPinIdx: 1, value: 0 },
                { id: 'sr_w3', fromCompId: 'sr_nor1', fromPinIdx: 0, toCompId: 'sr_nor2', toPinIdx: 0, value: 0 },
                { id: 'sr_w4', fromCompId: 'sr_nor2', fromPinIdx: 0, toCompId: 'sr_nor1', toPinIdx: 1, value: 0 },
                { id: 'sr_w5', fromCompId: 'sr_nor1', fromPinIdx: 0, toCompId: 'sr_led_q', toPinIdx: 0, value: 0 },
                { id: 'sr_w6', fromCompId: 'sr_nor2', fromPinIdx: 0, toCompId: 'sr_led_qnot', toPinIdx: 0, value: 0 }
            ]
        }
    },
    {
        id: 'half_subtractor',
        title: 'Half Subtractor',
        category: 'Arithmetic',
        categoryLabel: 'Arithmetic',
        complexity: 'Beginner',
        componentsCount: 7,
        wiresCount: 7,
        summary: 'Arithmetic circuit that subtracts one single-bit binary value from another.',
        description: 'The Half Subtractor subtracts subtrahend bit B from minuend bit A to produce two outputs: DIFFERENCE (D) and BORROW (Bout). An XOR gate computes the difference while an inverter combined with an AND gate produces the borrow condition.',
        equation: 'DIFF = A ⊕ B  |  BORROW = Ā · B',
        truthTable: {
            headers: ['A', 'B', 'DIFF', 'BORROW'],
            rows: [
                ['0', '0', '0', '0'],
                ['0', '1', '1', '1'],
                ['1', '0', '1', '0'],
                ['1', '1', '0', '0']
            ]
        },
        componentsList: ['2x Toggle Switches (A, B)', '1x XOR Gate', '1x NOT Inverter', '1x AND Gate', '2x Output LEDs (DIFF, BORROW)'],
        svgSchematic: `
            <svg viewBox="0 0 520 260" class="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <pattern id="grid-hs" width="20" height="20" patternUnits="userSpaceOnUse">
                        <circle cx="2" cy="2" r="1" fill="var(--border)" opacity="0.6"/>
                    </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid-hs)" rx="12"/>

                <path d="M 115 70 L 240 70 M 170 70 L 170 180 L 190 180" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 115 110 L 200 110 L 200 85 L 240 85 M 200 110 L 200 205 L 300 205" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 255 180 L 300 180" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 325 78 L 415 78 M 380 192 L 415 192" stroke="var(--accent)" stroke-width="2.5" fill="none"/>

                <rect x="40" y="52" width="75" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="77" y="74" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Minuend A</text>

                <rect x="40" y="94" width="75" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="77" y="116" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Subtrah. B</text>

                <rect x="240" y="55" width="85" height="46" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                <text x="282" y="82" fill="var(--text-primary)" font-size="12" font-weight="700" text-anchor="middle">XOR (Diff)</text>

                <rect x="190" y="166" width="65" height="30" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="222" y="186" fill="var(--text-primary)" font-size="10" font-weight="700" text-anchor="middle">NOT</text>

                <rect x="300" y="170" width="80" height="44" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                <text x="340" y="196" fill="var(--text-primary)" font-size="11" font-weight="700" text-anchor="middle">AND Gate</text>

                <g transform="translate(420, 60)">
                    <circle cx="16" cy="16" r="15" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                    <circle cx="16" cy="16" r="7" fill="var(--accent)"/>
                    <text x="16" y="44" fill="var(--text-primary)" font-size="10" font-weight="600" text-anchor="middle">DIFF</text>
                </g>

                <g transform="translate(420, 174)">
                    <circle cx="16" cy="16" r="15" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                    <circle cx="16" cy="16" r="7" fill="var(--accent)"/>
                    <text x="16" y="44" fill="var(--text-primary)" font-size="10" font-weight="600" text-anchor="middle">BORROW</text>
                </g>
            </svg>
        `,
        circuit: {
            name: 'Half Subtractor',
            components: [
                { id: 'hs_sw_a', type: 'SWITCH', label: 'Input A', x: 80, y: 70, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'hs_sw_b', type: 'SWITCH', label: 'Input B', x: 80, y: 190, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'hs_xor', type: 'XOR', label: 'XOR (Diff)', x: 260, y: 75, width: 84, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'hs_not', type: 'NOT', label: 'NOT A', x: 220, y: 175, width: 70, height: 40, rotation: 0, numInputs: 1, state: {} },
                { id: 'hs_and', type: 'AND', label: 'AND (Borrow)', x: 360, y: 190, width: 80, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'hs_led_diff', type: 'LED', label: 'DIFF', x: 460, y: 80, width: 44, height: 44, rotation: 0, numInputs: 1, state: {} },
                { id: 'hs_led_borrow', type: 'LED', label: 'BORROW', x: 480, y: 195, width: 44, height: 44, rotation: 0, numInputs: 1, state: {} }
            ],
            wires: [
                { id: 'hs_w1', fromCompId: 'hs_sw_a', fromPinIdx: 0, toCompId: 'hs_xor', toPinIdx: 0, value: 0 },
                { id: 'hs_w2', fromCompId: 'hs_sw_b', fromPinIdx: 0, toCompId: 'hs_xor', toPinIdx: 1, value: 0 },
                { id: 'hs_w3', fromCompId: 'hs_sw_a', fromPinIdx: 0, toCompId: 'hs_not', toPinIdx: 0, value: 0 },
                { id: 'hs_w4', fromCompId: 'hs_not', fromPinIdx: 0, toCompId: 'hs_and', toPinIdx: 0, value: 0 },
                { id: 'hs_w5', fromCompId: 'hs_sw_b', fromPinIdx: 0, toCompId: 'hs_and', toPinIdx: 1, value: 0 },
                { id: 'hs_w6', fromCompId: 'hs_xor', fromPinIdx: 0, toCompId: 'hs_led_diff', toPinIdx: 0, value: 0 },
                { id: 'hs_w7', fromCompId: 'hs_and', fromPinIdx: 0, toCompId: 'hs_led_borrow', toPinIdx: 0, value: 0 }
            ]
        }
    },
    {
        id: 'majority_voter',
        title: '3-Input Majority Gate',
        category: 'Combinational',
        categoryLabel: 'Voting Logic',
        complexity: 'Intermediate',
        componentsCount: 9,
        wiresCount: 10,
        summary: 'Decision circuit whose output is HIGH whenever two or more inputs are HIGH.',
        description: 'The Majority Logic circuit is used in fault-tolerant computing and triple modular redundancy (TMR) systems. Three replicated computational modules vote on a critical result, allowing the system to tolerate and mask single-point hardware faults.',
        equation: 'Y = (A · B) + (B · C) + (A · C)',
        truthTable: {
            headers: ['A', 'B', 'C', 'Majority (Y)'],
            rows: [
                ['0', '0', '0', '0'],
                ['0', '0', '1', '0'],
                ['0', '1', '0', '0'],
                ['0', '1', '1', '1'],
                ['1', '0', '0', '0'],
                ['1', '0', '1', '1'],
                ['1', '1', '0', '1'],
                ['1', '1', '1', '1']
            ]
        },
        componentsList: ['3x Toggle Switches (A, B, C)', '3x AND Gates', '2x OR Gates', '1x Output LED'],
        svgSchematic: `
            <svg viewBox="0 0 540 280" class="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <pattern id="grid-mv" width="20" height="20" patternUnits="userSpaceOnUse">
                        <circle cx="2" cy="2" r="1" fill="var(--border)" opacity="0.6"/>
                    </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid-mv)" rx="12"/>

                <!-- Wiring lines -->
                <path d="M 115 50 L 220 50 M 115 130 L 170 130 L 170 65 L 220 65" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 170 130 L 220 130 M 115 210 L 190 210 L 190 145 L 220 145" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 160 50 L 160 200 L 220 200 M 190 210 L 220 215" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 300 58 L 340 58 L 340 100 L 360 100 M 300 138 L 340 138 L 340 115 L 360 115" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 435 108 L 450 108 L 450 160 L 460 160 M 300 208 L 450 208 L 450 175 L 460 175" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 515 168 L 530 168" stroke="var(--accent)" stroke-width="2.5" fill="none"/>

                <!-- Switches -->
                <rect x="40" y="32" width="75" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="77" y="54" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Input A</text>

                <rect x="40" y="112" width="75" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="77" y="134" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Input B</text>

                <rect x="40" y="192" width="75" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="77" y="214" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Input C</text>

                <!-- AND Gates -->
                <rect x="220" y="42" width="80" height="36" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="260" y="65" fill="var(--text-primary)" font-size="10" font-weight="700" text-anchor="middle">A · B</text>

                <rect x="220" y="122" width="80" height="36" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="260" y="145" fill="var(--text-primary)" font-size="10" font-weight="700" text-anchor="middle">B · C</text>

                <rect x="220" y="192" width="80" height="36" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="260" y="215" fill="var(--text-primary)" font-size="10" font-weight="700" text-anchor="middle">A · C</text>

                <!-- OR Gates -->
                <rect x="360" y="92" width="75" height="38" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="397" y="116" fill="var(--text-primary)" font-size="10" font-weight="700" text-anchor="middle">OR 1</text>

                <rect x="460" y="150" width="75" height="38" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="497" y="174" fill="var(--text-primary)" font-size="10" font-weight="700" text-anchor="middle">OR 2</text>
            </svg>
        `,
        circuit: {
            name: 'Majority Gate',
            components: [
                { id: 'mv_sw_a', type: 'SWITCH', label: 'Input A', x: 80, y: 60, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'mv_sw_b', type: 'SWITCH', label: 'Input B', x: 80, y: 150, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'mv_sw_c', type: 'SWITCH', label: 'Input C', x: 80, y: 240, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'mv_and1', type: 'AND', label: 'A · B', x: 260, y: 60, width: 80, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'mv_and2', type: 'AND', label: 'B · C', x: 260, y: 150, width: 80, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'mv_and3', type: 'AND', label: 'A · C', x: 260, y: 240, width: 80, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'mv_or1', type: 'OR', label: 'OR 1', x: 420, y: 100, width: 80, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'mv_or2', type: 'OR', label: 'OR Final', x: 560, y: 170, width: 80, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'mv_led', type: 'LED', label: 'Majority', x: 680, y: 175, width: 44, height: 44, rotation: 0, numInputs: 1, state: {} }
            ],
            wires: [
                { id: 'mv_w1', fromCompId: 'mv_sw_a', fromPinIdx: 0, toCompId: 'mv_and1', toPinIdx: 0, value: 0 },
                { id: 'mv_w2', fromCompId: 'mv_sw_b', fromPinIdx: 0, toCompId: 'mv_and1', toPinIdx: 1, value: 0 },
                { id: 'mv_w3', fromCompId: 'mv_sw_b', fromPinIdx: 0, toCompId: 'mv_and2', toPinIdx: 0, value: 0 },
                { id: 'mv_w4', fromCompId: 'mv_sw_c', fromPinIdx: 0, toCompId: 'mv_and2', toPinIdx: 1, value: 0 },
                { id: 'mv_w5', fromCompId: 'mv_sw_a', fromPinIdx: 0, toCompId: 'mv_and3', toPinIdx: 0, value: 0 },
                { id: 'mv_w6', fromCompId: 'mv_sw_c', fromPinIdx: 0, toCompId: 'mv_and3', toPinIdx: 1, value: 0 },
                { id: 'mv_w7', fromCompId: 'mv_and1', fromPinIdx: 0, toCompId: 'mv_or1', toPinIdx: 0, value: 0 },
                { id: 'mv_w8', fromCompId: 'mv_and2', fromPinIdx: 0, toCompId: 'mv_or1', toPinIdx: 1, value: 0 },
                { id: 'mv_w9', fromCompId: 'mv_or1', fromPinIdx: 0, toCompId: 'mv_or2', toPinIdx: 0, value: 0 },
                { id: 'mv_w10', fromCompId: 'mv_and3', fromPinIdx: 0, toCompId: 'mv_or2', toPinIdx: 1, value: 0 },
                { id: 'mv_w11', fromCompId: 'mv_or2', fromPinIdx: 0, toCompId: 'mv_led', toPinIdx: 0, value: 0 }
            ]
        }
    },
    {
        id: 'nand_xor',
        title: 'XOR from Universal NAND Gates',
        category: 'Combinational',
        categoryLabel: 'Gate Equivalence',
        complexity: 'Intermediate',
        componentsCount: 7,
        wiresCount: 8,
        summary: 'Demonstration of Boolean universality constructing an XOR function using 4 NAND gates.',
        description: 'NAND is a universal gate, meaning any Boolean logic circuit can be created using only NAND gates. This circuit constructs an XOR gate using exactly four 2-input NAND gates, a classic architecture in VLSI silicon design to minimize transistor diversity.',
        equation: 'A ⊕ B = (A · (A · B)̄)̄ · (B · (A · B)̄)̄',
        truthTable: {
            headers: ['A', 'B', 'NAND 1', 'NAND 2', 'NAND 3', 'Output (XOR)'],
            rows: [
                ['0', '0', '1', '1', '1', '0'],
                ['0', '1', '1', '1', '0', '1'],
                ['1', '0', '1', '0', '1', '1'],
                ['1', '1', '0', '1', '1', '0']
            ]
        },
        componentsList: ['2x Toggle Switches (A, B)', '4x NAND Gates', '1x Output LED'],
        svgSchematic: `
            <svg viewBox="0 0 540 260" class="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <pattern id="grid-nx" width="20" height="20" patternUnits="userSpaceOnUse">
                        <circle cx="2" cy="2" r="1" fill="var(--border)" opacity="0.6"/>
                    </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid-nx)" rx="12"/>

                <path d="M 115 70 L 160 70 M 160 70 L 160 115 L 200 115 M 160 70 L 290 70" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 115 170 L 160 170 M 160 170 L 160 135 L 200 135 M 160 170 L 290 170" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 280 125 L 280 85 L 290 85 M 280 125 L 280 155 L 290 155" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 370 78 L 390 78 L 390 115 L 410 115 M 370 162 L 390 162 L 390 135 L 410 135" stroke="var(--accent)" stroke-width="2" fill="none"/>
                <path d="M 490 125 L 510 125" stroke="var(--accent)" stroke-width="2.5" fill="none"/>

                <rect x="40" y="52" width="75" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="77" y="74" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Input A</text>

                <rect x="40" y="152" width="75" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="77" y="174" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Input B</text>

                <rect x="200" y="105" width="80" height="40" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="240" y="130" fill="var(--text-primary)" font-size="10" font-weight="700" text-anchor="middle">NAND 1</text>

                <rect x="290" y="58" width="80" height="40" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="330" y="83" fill="var(--text-primary)" font-size="10" font-weight="700" text-anchor="middle">NAND 2</text>

                <rect x="290" y="142" width="80" height="40" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="330" y="167" fill="var(--text-primary)" font-size="10" font-weight="700" text-anchor="middle">NAND 3</text>

                <rect x="410" y="105" width="80" height="40" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>
                <text x="450" y="130" fill="var(--text-primary)" font-size="10" font-weight="700" text-anchor="middle">NAND 4</text>
            </svg>
        `,
        circuit: {
            name: 'XOR from NANDs',
            components: [
                { id: 'nx_sw_a', type: 'SWITCH', label: 'Input A', x: 80, y: 70, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'nx_sw_b', type: 'SWITCH', label: 'Input B', x: 80, y: 190, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'nx_nand1', type: 'NAND', label: 'NAND 1', x: 220, y: 130, width: 84, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'nx_nand2', type: 'NAND', label: 'NAND 2', x: 380, y: 70, width: 84, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'nx_nand3', type: 'NAND', label: 'NAND 3', x: 380, y: 190, width: 84, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'nx_nand4', type: 'NAND', label: 'NAND 4 (XOR)', x: 540, y: 130, width: 84, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'nx_led', type: 'LED', label: 'XOR Out', x: 680, y: 135, width: 44, height: 44, rotation: 0, numInputs: 1, state: {} }
            ],
            wires: [
                { id: 'nx_w1', fromCompId: 'nx_sw_a', fromPinIdx: 0, toCompId: 'nx_nand1', toPinIdx: 0, value: 0 },
                { id: 'nx_w2', fromCompId: 'nx_sw_b', fromPinIdx: 0, toCompId: 'nx_nand1', toPinIdx: 1, value: 0 },
                { id: 'nx_w3', fromCompId: 'nx_sw_a', fromPinIdx: 0, toCompId: 'nx_nand2', toPinIdx: 0, value: 0 },
                { id: 'nx_w4', fromCompId: 'nx_nand1', fromPinIdx: 0, toCompId: 'nx_nand2', toPinIdx: 1, value: 0 },
                { id: 'nx_w5', fromCompId: 'nx_nand1', fromPinIdx: 0, toCompId: 'nx_nand3', toPinIdx: 0, value: 0 },
                { id: 'nx_w6', fromCompId: 'nx_sw_b', fromPinIdx: 0, toCompId: 'nx_nand3', toPinIdx: 1, value: 0 },
                { id: 'nx_w7', fromCompId: 'nx_nand2', fromPinIdx: 0, toCompId: 'nx_nand4', toPinIdx: 0, value: 0 },
                { id: 'nx_w8', fromCompId: 'nx_nand3', fromPinIdx: 0, toCompId: 'nx_nand4', toPinIdx: 1, value: 0 },
                { id: 'nx_w9', fromCompId: 'nx_nand4', fromPinIdx: 0, toCompId: 'nx_led', toPinIdx: 0, value: 0 }
            ]
        }
    },
    {
        id: 'basic_and',
        title: 'Basic AND Gate Circuit',
        category: 'Combinational',
        categoryLabel: 'Basic Gates',
        complexity: 'Beginner',
        componentsCount: 4,
        wiresCount: 3,
        summary: 'Fundamental logic gate outputting HIGH only when both input signals are HIGH.',
        description: 'The AND gate implements logical conjunction. Its output is 1 (HIGH) if and only if all of its inputs are 1. In digital hardware, it represents serial switching or conditional gate enabling.',
        equation: 'Y = A · B',
        truthTable: {
            headers: ['A', 'B', 'Output (Y)'],
            rows: [
                ['0', '0', '0'],
                ['0', '1', '0'],
                ['1', '0', '0'],
                ['1', '1', '1']
            ]
        },
        componentsList: ['2x Toggle Switches (A, B)', '1x AND Gate', '1x Output LED (Y)'],
        svgSchematic: `
            <svg viewBox="0 0 460 200" class="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <pattern id="grid-and" width="20" height="20" patternUnits="userSpaceOnUse">
                        <circle cx="2" cy="2" r="1" fill="var(--border)" opacity="0.6"/>
                    </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid-and)" rx="12"/>
                <path d="M 115 50 L 210 50 L 210 70 L 230 70 M 115 130 L 210 130 L 210 110 L 230 110" stroke="var(--accent)" stroke-width="2.5" fill="none"/>
                <path d="M 314 90 L 370 90" stroke="var(--accent)" stroke-width="2.5" fill="none"/>
                <rect x="40" y="32" width="75" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="77" y="53" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Input A</text>
                <rect x="40" y="112" width="75" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="77" y="133" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Input B</text>
                <rect x="230" y="65" width="84" height="50" rx="8" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                <text x="272" y="95" fill="var(--text-primary)" font-size="13" font-weight="700" text-anchor="middle">AND</text>
                <g transform="translate(370, 70)">
                    <circle cx="20" cy="20" r="18" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                    <circle cx="20" cy="20" r="8" fill="var(--accent)"/>
                    <text x="20" y="52" fill="var(--text-primary)" font-size="10" font-weight="600" text-anchor="middle">LED</text>
                </g>
            </svg>
        `,
        circuit: {
            name: 'AND Gate Circuit',
            components: [
                { id: 'and_sw_a', type: 'SWITCH', label: 'Input A', x: 80, y: 70, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'and_sw_b', type: 'SWITCH', label: 'Input B', x: 80, y: 170, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'and_gate', type: 'AND', label: 'AND Gate', x: 250, y: 110, width: 80, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'and_led', type: 'LED', label: 'Output', x: 400, y: 115, width: 44, height: 44, rotation: 0, numInputs: 1, state: {} }
            ],
            wires: [
                { id: 'and_w1', fromCompId: 'and_sw_a', fromPinIdx: 0, toCompId: 'and_gate', toPinIdx: 0, value: 0 },
                { id: 'and_w2', fromCompId: 'and_sw_b', fromPinIdx: 0, toCompId: 'and_gate', toPinIdx: 1, value: 0 },
                { id: 'and_w3', fromCompId: 'and_gate', fromPinIdx: 0, toCompId: 'and_led', toPinIdx: 0, value: 0 }
            ]
        }
    },
    {
        id: 'basic_or',
        title: 'Basic OR Gate Circuit',
        category: 'Combinational',
        categoryLabel: 'Basic Gates',
        complexity: 'Beginner',
        componentsCount: 4,
        wiresCount: 3,
        summary: 'Fundamental logic gate outputting HIGH when at least one input signal is HIGH.',
        description: 'The OR gate implements logical disjunction. Its output is 1 if any input is 1, and 0 only when all inputs are 0. In hardware systems, it is used for parallel alarm triggers and event consolidation.',
        equation: 'Y = A + B',
        truthTable: {
            headers: ['A', 'B', 'Output (Y)'],
            rows: [
                ['0', '0', '0'],
                ['0', '1', '1'],
                ['1', '0', '1'],
                ['1', '1', '1']
            ]
        },
        componentsList: ['2x Toggle Switches (A, B)', '1x OR Gate', '1x Output LED (Y)'],
        svgSchematic: `
            <svg viewBox="0 0 460 200" class="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <pattern id="grid-or" width="20" height="20" patternUnits="userSpaceOnUse">
                        <circle cx="2" cy="2" r="1" fill="var(--border)" opacity="0.6"/>
                    </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid-or)" rx="12"/>
                <path d="M 115 50 L 210 50 L 210 70 L 230 70 M 115 130 L 210 130 L 210 110 L 230 110" stroke="var(--accent)" stroke-width="2.5" fill="none"/>
                <path d="M 314 90 L 370 90" stroke="var(--accent)" stroke-width="2.5" fill="none"/>
                <rect x="40" y="32" width="75" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="77" y="53" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Input A</text>
                <rect x="40" y="112" width="75" height="34" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="77" y="133" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Input B</text>
                <rect x="230" y="65" width="84" height="50" rx="8" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                <text x="272" y="95" fill="var(--text-primary)" font-size="13" font-weight="700" text-anchor="middle">OR</text>
                <g transform="translate(370, 70)">
                    <circle cx="20" cy="20" r="18" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                    <circle cx="20" cy="20" r="8" fill="var(--accent)"/>
                    <text x="20" y="52" fill="var(--text-primary)" font-size="10" font-weight="600" text-anchor="middle">LED</text>
                </g>
            </svg>
        `,
        circuit: {
            name: 'OR Gate Circuit',
            components: [
                { id: 'or_sw_a', type: 'SWITCH', label: 'Input A', x: 80, y: 70, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'or_sw_b', type: 'SWITCH', label: 'Input B', x: 80, y: 170, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'or_gate', type: 'OR', label: 'OR Gate', x: 250, y: 110, width: 80, height: 50, rotation: 0, numInputs: 2, state: {} },
                { id: 'or_led', type: 'LED', label: 'Output', x: 400, y: 115, width: 44, height: 44, rotation: 0, numInputs: 1, state: {} }
            ],
            wires: [
                { id: 'or_w1', fromCompId: 'or_sw_a', fromPinIdx: 0, toCompId: 'or_gate', toPinIdx: 0, value: 0 },
                { id: 'or_w2', fromCompId: 'or_sw_b', fromPinIdx: 0, toCompId: 'or_gate', toPinIdx: 1, value: 0 },
                { id: 'or_w3', fromCompId: 'or_gate', fromPinIdx: 0, toCompId: 'or_led', toPinIdx: 0, value: 0 }
            ]
        }
    },
    {
        id: 'basic_not',
        title: 'NOT Gate (Inverter)',
        category: 'Combinational',
        categoryLabel: 'Basic Gates',
        complexity: 'Beginner',
        componentsCount: 3,
        wiresCount: 2,
        summary: 'Fundamental logic inverter producing the inverted complement of its input.',
        description: 'The NOT gate (inverter) performs logical negation. If the input is 0 (LOW), the output becomes 1 (HIGH), and vice versa. It is widely used in active-low enable signals, clock oscillators, and complementary transistor logic.',
        equation: 'Y = Ā',
        truthTable: {
            headers: ['Input (A)', 'Output (Y)'],
            rows: [
                ['0', '1'],
                ['1', '0']
            ]
        },
        componentsList: ['1x Toggle Switch (A)', '1x NOT Inverter', '1x Output LED (Y)'],
        svgSchematic: `
            <svg viewBox="0 0 460 180" class="w-full h-auto" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <pattern id="grid-not" width="20" height="20" patternUnits="userSpaceOnUse">
                        <circle cx="2" cy="2" r="1" fill="var(--border)" opacity="0.6"/>
                    </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid-not)" rx="12"/>
                <path d="M 125 90 L 220 90" stroke="var(--accent)" stroke-width="2.5" fill="none"/>
                <path d="M 300 90 L 360 90" stroke="var(--accent)" stroke-width="2.5" fill="none"/>
                <rect x="50" y="72" width="75" height="36" rx="6" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
                <text x="87" y="95" fill="var(--text-primary)" font-size="11" font-weight="600" text-anchor="middle">Input A</text>
                <rect x="220" y="68" width="80" height="44" rx="8" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                <text x="260" y="95" fill="var(--text-primary)" font-size="13" font-weight="700" text-anchor="middle">NOT</text>
                <g transform="translate(360, 70)">
                    <circle cx="20" cy="20" r="18" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
                    <circle cx="20" cy="20" r="8" fill="var(--accent)"/>
                    <text x="20" y="52" fill="var(--text-primary)" font-size="10" font-weight="600" text-anchor="middle">LED</text>
                </g>
            </svg>
        `,
        circuit: {
            name: 'NOT Gate Circuit',
            components: [
                { id: 'not_sw_a', type: 'SWITCH', label: 'Input', x: 80, y: 90, width: 64, height: 42, rotation: 0, numInputs: 0, state: { toggle: false } },
                { id: 'not_gate', type: 'NOT', label: 'NOT Inverter', x: 240, y: 90, width: 70, height: 40, rotation: 0, numInputs: 1, state: {} },
                { id: 'not_led', type: 'LED', label: 'Output', x: 380, y: 95, width: 44, height: 44, rotation: 0, numInputs: 1, state: {} }
            ],
            wires: [
                { id: 'not_w1', fromCompId: 'not_sw_a', fromPinIdx: 0, toCompId: 'not_gate', toPinIdx: 0, value: 0 },
                { id: 'not_w2', fromCompId: 'not_gate', fromPinIdx: 0, toCompId: 'not_led', toPinIdx: 0, value: 0 }
            ]
        }
    }
];

// Helper mapping for quick lookup by ID
const EXAMPLES_MAP = {};
EXAMPLES_DATA.forEach(ex => {
    EXAMPLES_MAP[ex.id] = ex;
});

if (typeof window !== 'undefined') {
    window.EXAMPLES_DATA = EXAMPLES_DATA;
    window.EXAMPLES_MAP = EXAMPLES_MAP;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { EXAMPLES_DATA, EXAMPLES_MAP };
}