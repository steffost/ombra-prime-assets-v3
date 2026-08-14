/**
 * 07-html.js - Steg 7: Bygg HTML-presentation
 *
 * Matchar EXAKT gamla Ombra Prime Asset Registry-designen
 * (generate-ombra-asset-presentation/main.js från v1).
 *
 * Layout:
 *   1. Header (cyan border, gold title, wireframe-hörn)
 *   2. STOR wireframe-bild (image-panel, fullbredd)
 *   3. ETT content-grid med 5 paneler:
 *      - Technical Specifications | Materials
 *      - Visual Design              | Function
 *      - History & Origin (BRED: grid-column: 1 / -1)
 *      - Cinematic Rendering (BRED: grid-column: 1 / -1) [valfri]
 *   4. Audio-panel (UTAN text - bara ljudspelare)
 *   5. Footer
 *
 * Input:  output/<asset_name>/{SPEC.txt, asset_image.png, photorealistic.png, backstory.mp3, backstory.txt}
 * Output: output/<asset_name>/presentation.html
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

/**
 * Parsa SPEC.txt - samma regex som gamla presentation.js.
 * Hanterar både "VISUAL DESIGN:" och "VISUAL DESCRIPTION:" och markdown-formatering.
 */
function parseSpecOldStyle(specContent) {
    // Nickname
    const nameMatch = specContent.match(/NAME:\s*(.+?)\s*"(.*?)"/);
    const nickname = nameMatch ? nameMatch[2] : '';

    // Function
    let functionHtml = '';
    const funcMatch = specContent.match(/(?:FUNCTION:|\*\*FUNCTION\*\*)\s*\n(.+?)(?=(?:HISTORY:|\*\*HISTORY\*\*)|={20,}|$)/s);
    if (funcMatch) {
        functionHtml = `<p>${funcMatch[1].trim().replace(/\n+/g, ' ')}</p>`;
    }

    // History
    let historyHtml = '';
    const historyMatch = specContent.match(/(?:HISTORY:|\*\*HISTORY\*\*)\s*\n(.+?)(?=={20,}|CLASSIFICATION:|$)/s);
    if (historyMatch) {
        historyHtml = `<p>${historyMatch[1].trim().replace(/\n+/g, ' ')}</p>`;
    }

    // Visual Design / Description
    let visualHtml = '';
    const visualMatch = specContent.match(/(?:VISUAL DESCRIPTION:|VISUAL DESIGN:|\*\*VISUAL DESCRIPTION\*\*)\s*\n(.+?)(?=(?:FUNCTION:|\*\*FUNCTION\*\*)|MATERIALS:|\*\*MATERIALS\*\*|=+$|$)/s);
    if (visualMatch) {
        visualHtml = `<p>${visualMatch[1].trim().replace(/\n+/g, ' ')}</p>`;
    }

    // Materials (acceptera både MATERIAL: och MATERIALS:)
    let materialsHtml = '';
    const materialsMatch = specContent.match(/(?:MATERIALS?:|\*\*MATERIALS?\*\*)\s*\n((?:-\s*.+\n)+)/);
    if (materialsMatch) {
        const lines = materialsMatch[1].split('\n').filter(l => l.trim());
        materialsHtml = lines.map(line => `<li>${line.replace(/^-\s*/, '').trim()}</li>`).join('\n                ');
    }

    // Specs (acceptera både SPECS: och SPECIFICATIONS:)
    let specsHtml = '';
    const specsMatch = specContent.match(/(?:SPECS?:|\*\*SPECIFICATIONS?\*\*)\s*\n((?:-\s*.+\n)+)/);
    if (specsMatch) {
        const lines = specsMatch[1].split('\n').filter(l => l.trim());
        specsHtml = lines.map(line => {
            const [key, ...valueParts] = line.replace(/^-\s*/, '').split(':');
            const value = valueParts.join(':').trim();
            return `<li><span class="spec-label">${key.trim()}:</span> <span class="spec-value">${value}</span></li>`;
        }).join('\n                ');
    }

    return {
        nickname,
        specsHtml,
        materialsHtml,
        visualHtml,
        functionHtml,
        historyHtml
    };
}

function buildHtml(assetName, parsed, imageBase64, cinematicImageBase64, backstoryBase64) {
    const stardate = new Date().toISOString().split('T')[0];

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${assetName} - Ombra Prime Asset Registry</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Orbitron:wght@400;700;900&display=swap');

        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        :root {
            --cyan: #00ffff;
            --gold: #ffd700;
            --dark-bg: #1a1a1a;
            --charcoal: #2d2d2d;
            --panel-bg: #252525;
            --text-primary: #e0e0e0;
            --text-secondary: #a0a0a0;
            --glow-cyan: 0 0 10px rgba(0, 255, 255, 0.5);
            --glow-gold: 0 0 10px rgba(255, 215, 0, 0.3);
        }

        body {
            font-family: 'JetBrains Mono', monospace;
            background: var(--dark-bg);
            color: var(--text-primary);
            min-height: 100vh;
            background-image:
                linear-gradient(rgba(0, 255, 255, 0.03) 1px, transparent 1px),
                linear-gradient(90deg, rgba(0, 255, 255, 0.03) 1px, transparent 1px);
            background-size: 50px 50px;
        }

        .container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 40px 20px;
        }

        header {
            text-align: center;
            margin-bottom: 60px;
            padding: 40px;
            border: 1px solid var(--cyan);
            background: rgba(0, 255, 255, 0.05);
            position: relative;
            overflow: hidden;
        }

        header::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 2px;
            background: linear-gradient(90deg, transparent, var(--cyan), transparent);
            box-shadow: var(--glow-cyan);
        }

        .registry-badge {
            font-family: 'Orbitron', sans-serif;
            font-size: 0.7rem;
            letter-spacing: 4px;
            color: var(--cyan);
            margin-bottom: 20px;
            text-transform: uppercase;
        }

        h1 {
            font-family: 'Orbitron', sans-serif;
            font-size: 2.5rem;
            font-weight: 900;
            color: var(--gold);
            text-shadow: var(--glow-gold);
            margin-bottom: 10px;
        }

        .nickname {
            font-size: 1.2rem;
            color: var(--cyan);
            font-style: italic;
        }

        .wireframe-decoration {
            position: absolute;
            width: 100px;
            height: 100px;
            border: 1px solid rgba(0, 255, 255, 0.2);
        }

        .wireframe-tl { top: 10px; left: 10px; border-right: none; border-bottom: none; }
        .wireframe-tr { top: 10px; right: 10px; border-left: none; border-bottom: none; }
        .wireframe-bl { bottom: 10px; left: 10px; border-right: none; border-top: none; }
        .wireframe-br { bottom: 10px; right: 10px; border-left: none; border-top: none; }

        .content-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 30px;
            margin-bottom: 40px;
        }

        @media (max-width: 900px) {
            .content-grid {
                grid-template-columns: 1fr;
            }
        }

        .panel {
            background: var(--panel-bg);
            border: 1px solid rgba(0, 255, 255, 0.3);
            padding: 30px;
            position: relative;
        }

        .panel::before {
            content: '';
            position: absolute;
            top: 0;
            left: 20px;
            right: 20px;
            height: 1px;
            background: linear-gradient(90deg, transparent, var(--cyan), transparent);
        }

        .panel-title {
            font-family: 'Orbitron', sans-serif;
            font-size: 0.8rem;
            letter-spacing: 3px;
            color: var(--cyan);
            margin-bottom: 20px;
            padding-bottom: 10px;
            border-bottom: 1px solid rgba(0, 255, 255, 0.2);
            text-transform: uppercase;
        }

        ul.specs-list {
            list-style: none;
        }

        ul.specs-list li {
            padding: 8px 0;
            border-bottom: 1px solid rgba(255, 215, 0, 0.1);
            font-size: 0.85rem;
        }

        ul.specs-list li:last-child {
            border-bottom: none;
        }

        ul.specs-list li::before {
            content: '▸';
            color: var(--gold);
            margin-right: 10px;
        }

        .spec-label {
            color: var(--gold);
            font-weight: 600;
        }

        .spec-value {
            color: var(--text-secondary);
        }

        .image-panel {
            width: 100%;
            margin-bottom: 30px;
        }

        .asset-image {
            width: 100%;
            max-width: 100%;
            height: auto;
            border: 2px solid rgba(0, 255, 255, 0.3);
            display: block;
        }

        ul.materials {
            list-style: none;
        }

        ul.materials li {
            padding: 8px 0;
            border-bottom: 1px solid rgba(0, 255, 255, 0.1);
            font-size: 0.85rem;
        }

        ul.materials li:last-child {
            border-bottom: none;
        }

        ul.materials li::before {
            content: '▸';
            color: var(--cyan);
            margin-right: 10px;
        }

        .section-text {
            font-size: 0.9rem;
            line-height: 1.8;
            color: var(--text-secondary);
        }

        .section-text p {
            margin-bottom: 15px;
        }

        footer {
            text-align: center;
            padding: 40px;
            border-top: 1px solid rgba(0, 255, 255, 0.2);
            margin-top: 40px;
        }

        .footer-text {
            font-size: 0.7rem;
            letter-spacing: 2px;
            color: var(--text-secondary);
            text-transform: uppercase;
        }

        .footer-stardate {
            color: var(--cyan);
            margin-top: 10px;
            font-size: 0.8rem;
        }

        .status-indicator {
            display: inline-block;
            width: 8px;
            height: 8px;
            background: var(--cyan);
            border-radius: 50%;
            margin-right: 8px;
            animation: pulse 2s infinite;
        }

        @keyframes pulse {
            0%, 100% { opacity: 1; box-shadow: 0 0 5px var(--cyan); }
            50% { opacity: 0.5; box-shadow: 0 0 15px var(--cyan); }
        }

        .tech-badge {
            display: inline-block;
            background: rgba(0, 255, 255, 0.1);
            border: 1px solid rgba(0, 255, 255, 0.3);
            padding: 4px 12px;
            font-size: 0.7rem;
            letter-spacing: 1px;
            margin: 2px;
            color: var(--cyan);
        }

        .cinematic-panel {
            margin-top: 20px;
            border: 2px solid rgba(255, 215, 0, 0.4) !important;
        }

        .cinematic-panel .panel-title {
            color: var(--gold) !important;
            border-bottom: 1px solid rgba(255, 215, 0, 0.2) !important;
        }

        .cinematic-image {
            width: 100%;
            max-width: 100%;
            height: auto;
            border: 2px solid rgba(255, 215, 0, 0.3);
            display: block;
            margin-top: 15px;
        }

        .audio-panel {
            background: var(--panel-bg);
            border: 1px solid rgba(255, 215, 0, 0.3);
            padding: 30px;
            margin-top: 30px;
            text-align: center;
        }

        .audio-panel .panel-title {
            color: var(--gold);
            border-bottom: 1px solid rgba(255, 215, 0, 0.2);
        }

        audio {
            width: 100%;
            max-width: 600px;
            margin: 20px auto;
            display: block;
        }

        audio::-webkit-media-controls-panel {
            background-color: var(--charcoal);
        }

        .audio-info {
            font-size: 0.75rem;
            color: var(--text-secondary);
            margin-top: 10px;
            font-style: italic;
        }
    </style>
</head>
<body>
    <div class="container">
        <header>
            <div class="wireframe-decoration wireframe-tl"></div>
            <div class="wireframe-decoration wireframe-tr"></div>
            <div class="wireframe-decoration wireframe-bl"></div>
            <div class="wireframe-decoration wireframe-br"></div>

            <div class="registry-badge">
                <span class="status-indicator"></span>
                Ombra Prime Asset Registry
            </div>
            <h1>${assetName}</h1>
            <div class="nickname">"${parsed.nickname}"</div>
        </header>

        <div class="panel image-panel">
            <div class="panel-title">Visual Reference</div>
            <img src="${imageBase64}" alt="${assetName} - Technical Wireframe" class="asset-image">
        </div>

        <div class="content-grid">
            <div class="panel">
                <div class="panel-title">Technical Specifications</div>
                <ul class="specs-list">
                    ${parsed.specsHtml}
                </ul>
            </div>

            <div class="panel">
                <div class="panel-title">Materials</div>
                <ul class="materials">
                    ${parsed.materialsHtml}
                </ul>
            </div>

            <div class="panel">
                <div class="panel-title">Visual Design</div>
                <div class="section-text">
                    ${parsed.visualHtml}
                </div>
            </div>

            <div class="panel">
                <div class="panel-title">Function</div>
                <div class="section-text">
                    ${parsed.functionHtml}
                </div>
            </div>

            <div class="panel" style="grid-column: 1 / -1;">
                <div class="panel-title">History & Origin</div>
                <div class="section-text">
                    ${parsed.historyHtml}
                </div>
                <div style="margin-top: 20px;">
                    <span class="tech-badge">OMBRA PRIME</span>
                    <span class="tech-badge">VITALIS COMPATIBLE</span>
                    <span class="tech-badge">CLASSIFIED: OPEN</span>
                </div>
            </div>

            ${cinematicImageBase64 ? `
            <div class="panel cinematic-panel" style="grid-column: 1 / -1;">
                <div class="panel-title">Cinematic Rendering</div>
                <img src="${cinematicImageBase64}" alt="${assetName} - Cinematic Rendering" class="cinematic-image">
            </div>
            ` : ''}
        </div>

        ${backstoryBase64 ? `
        <div class="audio-panel">
            <div class="panel-title">🔊 Audio Logbook Recording</div>
            <audio controls>
                <source src="${backstoryBase64}" type="audio/mpeg">
                Your browser does not support audio playback.
            </audio>
            <div class="audio-info">${assetName} - Audio Logbook Recording from Ombra Prime</div>
        </div>
        ` : ''}

        <footer>
            <div class="footer-text">Ombra Prime Asset Registry // Technical Documentation</div>
            <div class="footer-stardate">Stardate: ${stardate}</div>
        </footer>
    </div>
</body>
</html>`;
}

export async function run(assetName) {
    console.log('\n[STEP 7] 📄 Bygger HTML-presentation...');

    const outputDir = path.join(PROJECT_ROOT, 'output', assetName);
    const specPath = path.join(outputDir, 'SPEC.txt');
    const imagePath = path.join(outputDir, 'asset_image.png');
    const cinematicImagePath = path.join(outputDir, 'photorealistic.png');
    const backstoryAudioPath = path.join(outputDir, 'backstory.mp3');

    // Läs SPEC
    const specContent = fs.readFileSync(specPath, 'utf8');
    const parsed = parseSpecOldStyle(specContent);
    console.log(`  ✓ Parsed SPEC: nickname="${parsed.nickname}"`);

    // Läs wireframe-bild som base64
    let imageBase64 = '';
    if (fs.existsSync(imagePath)) {
        imageBase64 = `data:image/png;base64,${fs.readFileSync(imagePath).toString('base64')}`;
        console.log(`  ✓ Wireframe-bild inbäddad`);
    }

    // Läs photorealistic som base64
    let cinematicImageBase64 = '';
    if (fs.existsSync(cinematicImagePath)) {
        cinematicImageBase64 = `data:image/png;base64,${fs.readFileSync(cinematicImagePath).toString('base64')}`;
        console.log(`  ✓ Photorealistic-bild inbäddad`);
    }

    // Läs TTS-ljud som base64
    let backstoryBase64 = '';
    if (fs.existsSync(backstoryAudioPath)) {
        backstoryBase64 = `data:audio/mpeg;base64,${fs.readFileSync(backstoryAudioPath).toString('base64')}`;
        console.log(`  ✓ TTS-ljud inbäddad`);
    }

    // Bygg HTML
    const html = buildHtml(assetName, parsed, imageBase64, cinematicImageBase64, backstoryBase64);

    const outputPath = path.join(outputDir, 'presentation.html');
    fs.writeFileSync(outputPath, html);

    console.log(`  ✓ HTML klar: ${outputPath} (${(html.length/1024).toFixed(1)} KB)`);
    return { htmlPath: outputPath };
}

// CLI-anrop
if (import.meta.url === `file://${process.argv[1]}`) {
    const assetName = process.argv[2];
    if (!assetName) {
        console.log('Usage: node 07-html.js <asset_name>');
        process.exit(1);
    }
    run(assetName).catch(err => {
        console.error('❌ Error:', err.message);
        process.exit(1);
    });
}