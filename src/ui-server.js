#!/usr/bin/env node
/**
 * ui-server.js - Webb-UI för Ombra Prime Asset Pipeline v2
 *
 * Serverar en webbsida på port 3456 där man kan:
 * - Skriva in en hint
 * - Klicka "Generate"
 * - Se progress för alla 12 steg
 * - Öppna output-mappen när klar
 *
 * Usage: node src/ui-server.js
 * Öppna: http://localhost:3456
 */

import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import { spawn, execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const OUTPUT_DIR = path.join(PROJECT_ROOT, 'output');
const PORT = 3456;

const STEPS = [
    { num: 1, name: 'Backstory', icon: '📜' },
    { num: 2, name: 'SPEC.txt', icon: '📋' },
    { num: 3, name: 'Image prompt', icon: '📝' },
    { num: 4, name: 'Wireframe', icon: '🖼️' },
    { num: 5, name: 'Photorealistic', icon: '🎨' },
    { num: 6, name: 'TTS narration', icon: '🎙️' },
    { num: 7, name: 'HTML presentation', icon: '📄' },
    { num: 8, name: 'Deploy', icon: '📤' },
    { num: 9, name: 'World Bible', icon: '📚' },
    { num: 10, name: 'Characters', icon: '👤' },
    { num: 11, name: 'Materials', icon: '⚗️' },
    { num: 12, name: 'Asset library', icon: '🏛️' }
];

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Ombra Prime Asset Generator v2</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Orbitron:wght@400;700;900&display=swap');
        * { margin: 0; padding: 0; box-sizing: border-box; }
        :root {
            --cyan: #00ffff;
            --gold: #ffd700;
            --dark-bg: #0a0a0f;
            --charcoal: #1a1a2e;
            --panel-bg: #16213e;
            --text: #e0e0e0;
            --text-dim: #8892b0;
            --green: #00ff88;
            --red: #ff4444;
        }
        body {
            font-family: 'JetBrains Mono', monospace;
            background: var(--dark-bg);
            color: var(--text);
            min-height: 100vh;
            background-image:
                linear-gradient(rgba(0, 255, 255, 0.02) 1px, transparent 1px),
                linear-gradient(90deg, rgba(0, 255, 255, 0.02) 1px, transparent 1px);
            background-size: 30px 30px;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 20px;
        }
        .container { max-width: 800px; width: 100%; }
        header { text-align: center; margin-bottom: 30px; }
        h1 {
            font-family: 'Orbitron', sans-serif;
            font-size: 2rem;
            font-weight: 900;
            color: var(--gold);
            text-shadow: 0 0 20px rgba(255, 215, 0, 0.4);
            margin-bottom: 8px;
        }
        .subtitle {
            color: var(--cyan);
            font-size: 0.85rem;
            letter-spacing: 2px;
        }
        .info-bar {
            background: var(--panel-bg);
            border: 1px solid rgba(0, 255, 255, 0.2);
            padding: 12px 20px;
            margin-bottom: 20px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 0.8rem;
        }
        .info-bar .item { color: var(--text-dim); }
        .info-bar .item span { color: var(--cyan); }
        .input-panel {
            background: var(--panel-bg);
            border: 1px solid var(--cyan);
            padding: 30px;
            margin-bottom: 20px;
            position: relative;
        }
        .input-panel::before {
            content: '';
            position: absolute;
            top: 0; left: 0; right: 0;
            height: 2px;
            background: linear-gradient(90deg, transparent, var(--cyan), transparent);
        }
        label {
            display: block;
            color: var(--gold);
            font-size: 0.75rem;
            letter-spacing: 2px;
            margin-bottom: 10px;
            text-transform: uppercase;
        }
        textarea {
            width: 100%;
            height: 100px;
            background: var(--charcoal);
            border: 1px solid rgba(0, 255, 255, 0.3);
            color: var(--text);
            font-family: 'JetBrains Mono', monospace;
            font-size: 1rem;
            padding: 15px;
            resize: none;
            outline: none;
        }
        textarea:focus {
            border-color: var(--cyan);
            box-shadow: 0 0 10px rgba(0, 255, 255, 0.2);
        }
        textarea::placeholder { color: var(--text-dim); }
        .btn {
            width: 100%;
            padding: 15px 30px;
            margin-top: 15px;
            background: linear-gradient(135deg, var(--cyan), #00a8a8);
            border: none;
            color: var(--dark-bg);
            font-family: 'Orbitron', sans-serif;
            font-size: 1rem;
            font-weight: 700;
            letter-spacing: 2px;
            cursor: pointer;
            text-transform: uppercase;
        }
        .btn:hover:not(:disabled) {
            transform: translateY(-2px);
            box-shadow: 0 5px 20px rgba(0, 255, 255, 0.4);
        }
        .btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .progress-panel {
            background: var(--panel-bg);
            border: 1px solid rgba(0, 255, 255, 0.3);
            padding: 25px;
            display: none;
        }
        .progress-panel.active { display: block; }
        .step {
            display: flex;
            align-items: center;
            padding: 10px 0;
            border-bottom: 1px solid rgba(255, 255, 255, 0.05);
        }
        .step:last-child { border-bottom: none; }
        .step-icon {
            width: 32px; height: 32px;
            border-radius: 50%;
            display: flex; align-items: center; justify-content: center;
            margin-right: 12px;
            font-size: 0.9rem;
        }
        .step-icon.pending {
            background: var(--charcoal);
            border: 1px solid var(--text-dim);
            color: var(--text-dim);
        }
        .step-icon.running {
            background: var(--cyan);
            color: var(--dark-bg);
            animation: pulse 1s infinite;
        }
        .step-icon.done { background: var(--green); color: var(--dark-bg); }
        .step-icon.error { background: var(--red); color: white; }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
        .step-text { flex: 1; color: var(--text); font-size: 0.9rem; }
        .step-text.pending { color: var(--text-dim); }
        .step-status { font-size: 0.75rem; color: var(--text-dim); }
        .step-status.running { color: var(--cyan); }
        .step-status.done { color: var(--green); }
        .result-panel {
            background: var(--panel-bg);
            border: 2px solid var(--gold);
            padding: 25px;
            margin-top: 20px;
            display: none;
            text-align: center;
        }
        .result-panel.active { display: block; }
        .result-title {
            font-family: 'Orbitron', sans-serif;
            font-size: 1.1rem;
            color: var(--gold);
            margin-bottom: 12px;
        }
        .result-asset {
            font-size: 1.3rem;
            color: var(--cyan);
            margin-bottom: 15px;
        }
        .open-btn {
            display: inline-block;
            padding: 10px 20px;
            background: var(--gold);
            color: var(--dark-bg);
            text-decoration: none;
            font-family: 'Orbitron', sans-serif;
            font-weight: 700;
            font-size: 0.8rem;
            letter-spacing: 1px;
            cursor: pointer;
            border: none;
        }
        .error-msg {
            color: #ff6b6b;
            padding: 12px;
            background: rgba(255, 107, 107, 0.1);
            border: 1px solid rgba(255, 107, 107, 0.3);
            margin-top: 15px;
            display: none;
        }
        .error-msg.active { display: block; }
        footer {
            text-align: center;
            margin-top: 30px;
            color: var(--text-dim);
            font-size: 0.7rem;
            letter-spacing: 1px;
        }
    </style>
</head>
<body>
    <div class="container">
        <header>
            <h1>OMBRA ASSET GENERATOR v2</h1>
            <div class="subtitle">PIPELINE // 12 STEPS // FULLY AUTOMATED</div>
        </header>

        <div class="info-bar">
            <div class="item">Output: <span id="outputCount">0</span> assets</div>
            <div class="item">Server: <span style="color: var(--green);">● Online</span></div>
        </div>

        <div class="input-panel">
            <label>💭 Asset Hint (beskriv vad du vill skapa)</label>
            <textarea id="hint" placeholder="e.g., 'a bioluminescent navigation compass for the deep zones of the ship where standard electronics fail'"></textarea>
            <button class="btn" id="generateBtn" onclick="generateAsset()">🚀 GENERATE ASSET</button>
            <div class="error-msg" id="errorMsg"></div>
        </div>

        <div class="progress-panel" id="progressPanel">
            <div id="stepsContainer"></div>
        </div>

        <div class="result-panel" id="resultPanel">
            <div class="result-title">✅ ASSET GENERATED</div>
            <div class="result-asset" id="resultAsset"></div>
            <a class="open-btn" id="openHtmlBtn" href="#" target="_blank">🌐 OPEN HTML</a>
            <a class="open-btn" id="openFolderBtn" href="#" target="_blank" style="margin-left: 10px; background: var(--cyan);">📁 OPEN FOLDER</a>
        </div>

        <footer>
            OMBRA PRIME ASSET REGISTRY // v2.0
        </footer>
    </div>

    <script>
        const STEPS = ${JSON.stringify(STEPS)};
        let currentAsset = '';

        // Init steps UI
        const container = document.getElementById('stepsContainer');
        STEPS.forEach(s => {
            container.insertAdjacentHTML('beforeend', \`
                <div class="step">
                    <div class="step-icon pending" id="step\${s.num}-icon">\${s.num}</div>
                    <div class="step-text" id="step\${s.num}-text">\${s.icon} \${s.name}</div>
                    <div class="step-status" id="step\${s.num}-status">waiting</div>
                </div>
            \`);
        });

        // Load output count
        async function refreshCount() {
            try {
                const res = await fetch('/assets');
                const data = await res.json();
                document.getElementById('outputCount').textContent = data.count;
            } catch (e) { /* ignore */ }
        }
        refreshCount();
        setInterval(refreshCount, 10000);

        async function generateAsset() {
            const hint = document.getElementById('hint').value.trim();
            if (!hint) {
                showError('Please enter a hint!');
                return;
            }

            document.getElementById('errorMsg').classList.remove('active');
            document.getElementById('generateBtn').disabled = true;
            document.getElementById('progressPanel').classList.add('active');
            document.getElementById('resultPanel').classList.remove('active');

            // Reset all steps
            STEPS.forEach(s => setStep(s.num, 'pending', 'waiting'));

            try {
                const res = await fetch('/generate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ hint: hint })
                });
                const data = await res.json();
                if (data.error) throw new Error(data.error);

                // Mark all steps as done
                STEPS.forEach(s => setStep(s.num, 'done', 'complete'));
                currentAsset = data.asset;
                document.getElementById('resultAsset').textContent = currentAsset;
                document.getElementById('openHtmlBtn').href = data.htmlUrl || '#';
                document.getElementById('openFolderBtn').href = '/open?asset=' + encodeURIComponent(currentAsset);
                document.getElementById('resultPanel').classList.add('active');
                refreshCount();
            } catch (err) {
                showError(err.message || 'Generation failed!');
                STEPS.forEach(s => {
                    const icon = document.getElementById('step' + s.num + '-icon');
                    if (icon.classList.contains('running')) {
                        icon.classList.remove('running');
                        icon.classList.add('error');
                        icon.textContent = '!';
                    }
                });
            } finally {
                document.getElementById('generateBtn').disabled = false;
            }
        }

        function setStep(num, state, status) {
            const icon = document.getElementById('step' + num + '-icon');
            const text = document.getElementById('step' + num + '-text');
            const statusEl = document.getElementById('step' + num + '-status');
            icon.className = 'step-icon ' + state;
            text.className = 'step-text' + (state === 'pending' ? ' pending' : '');
            statusEl.className = 'step-status ' + state;
            statusEl.textContent = status;
            if (state === 'done') icon.textContent = '✓';
            else if (state === 'running') icon.textContent = '...';
            else if (state === 'error') icon.textContent = '!';
            else icon.textContent = num;
        }

        function showError(msg) {
            const el = document.getElementById('errorMsg');
            el.textContent = msg;
            el.classList.add('active');
        }
    </script>
</body>
</html>`;

const server = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') { res.writeHead(200); res.end(); return; }

    if (req.url === '/' || req.url === '/index.html') {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(HTML);
        return;
    }

    if (req.url === '/assets' && req.method === 'GET') {
        const count = fs.existsSync(OUTPUT_DIR)
            ? fs.readdirSync(OUTPUT_DIR).filter(n => fs.statSync(path.join(OUTPUT_DIR, n)).isDirectory()).length
            : 0;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ count }));
        return;
    }

    if (req.url === '/generate' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            try {
                const { hint } = JSON.parse(body);
                if (!hint) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'No hint provided' }));
                    return;
                }
                console.log(`\n[UI] Generating asset with hint: "${hint}"`);

                try {
                    const result = execSync(
                        `node src/pipeline.js "${hint.replace(/"/g, '\\"')}"`,
                        { encoding: 'utf-8', stdio: 'pipe', timeout: 600000, cwd: PROJECT_ROOT }
                    );
                    // Parse asset name from output
                    const match = result.match(/Asset:\s+(\S+)/);
                    const assetName = match ? match[1].trim() : 'Unknown';
                    const htmlPath = path.join(OUTPUT_DIR, assetName, 'presentation.html');
                    const htmlUrl = fs.existsSync(htmlPath) ? `/open?asset=${encodeURIComponent(assetName)}&file=presentation.html` : null;
                    console.log(`[UI] Asset created: ${assetName}`);
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ success: true, asset: assetName, htmlUrl }));
                } catch (execErr) {
                    console.error('[UI] Pipeline error:', execErr.message);
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: execErr.message || 'Pipeline failed' }));
                }
            } catch (e) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid request' }));
            }
        });
        return;
    }

    if (req.url.startsWith('/open') && req.method === 'GET') {
        const url = new URL(req.url, 'http://localhost');
        const asset = url.searchParams.get('asset');
        const file = url.searchParams.get('file');
        if (asset) {
            const filePath = file
                ? path.join(OUTPUT_DIR, asset, file)
                : path.join(OUTPUT_DIR, asset);
            if (fs.existsSync(filePath)) {
                spawn('xdg-open', [filePath], { detached: true });
            } else if (fs.existsSync(OUTPUT_DIR)) {
                spawn('xdg-open', [OUTPUT_DIR], { detached: true });
            }
        }
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end('Opening...');
        return;
    }

    res.writeHead(404);
    res.end('Not found');
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(`\n╔═══════════════════════════════════════════════════════╗`);
    console.log(`║   OMBRA PRIME ASSET GENERATOR v2 - UI SERVER           ║`);
    console.log(`╠═══════════════════════════════════════════════════════╣`);
    console.log(`║   🌐 Open: http://localhost:${PORT}                       ║`);
    console.log(`║   📁 Output: ${OUTPUT_DIR}                  ║`);
    console.log(`║   Press Ctrl+C to stop                                ║`);
    console.log(`╚═══════════════════════════════════════════════════════╝\n`);
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`\n❌ Port ${PORT} is already in use!`);
        console.error(`   Run: lsof -i :${PORT} to find what's using it.\n`);
    } else {
        console.error('Server error:', err);
    }
    process.exit(1);
});

process.on('SIGINT', () => {
    console.log('\n👋 Shutting down...');
    server.close();
    process.exit(0);
});
