#!/usr/bin/env node
/**
 * 10-update-index.js — V3: Bygger fresh index.html (Alt C: base64 thumbnails)
 *
 * V3-arkitektur (HTML-only deploy):
 * - Library byggs FRÅN LOCOUTPUT (inte från befintlig GitHub index.html)
 * - Photorealistic-bakgrunder bäddas in som base64 inline
 * - Inga separata bildfiler pushas till repot
 *
 * Bakåtkompatibilitet:
 * - Om repot redan har en index.html (t.ex. från v1/v2-migration) laddas
 *   ASSETS-array ner och bevaras, sedan byggs HTML:en om med base64
 *   thumbnails för både gamla och nya assets.
 */

import * as secrets from '../lib/secrets.js';
import * as gh from '../lib/github.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');
const OUTPUT_DIR = path.join(PROJECT_ROOT, 'output');

function safeFsName(name) {
    return name.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function readAssetMetadata(assetDirName) {
    const dir = path.join(OUTPUT_DIR, assetDirName);
    const specPath = path.join(dir, 'SPEC.txt');
    if (!fs.existsSync(specPath)) return null;

    const spec = fs.readFileSync(specPath, 'utf8');
    const nameMatch = spec.match(/^NAME:\s*(.+?)$/m);
    const nickMatch = spec.match(/^NICKNAME:\s*"?([^"\n]+?)"?$/m);

    // Fallback: använd directory-namnet om SPEC är trasig
    const fallbackName = assetDirName.replace(/_/g, ' ');
    const name = nameMatch ? nameMatch[1].trim() : fallbackName;
    let nickname = nickMatch ? nickMatch[1].trim() : '';

    if (nickname.length > 60) {
        nickname = nickname.split('.')[0].split('"')[0].trim();
    }
    if (nickname.length > 40) nickname = nickname.substring(0, 40);

    const hasAudio = fs.existsSync(path.join(dir, 'backstory.mp3'));
    const hasPhoto = fs.existsSync(path.join(dir, 'photorealistic.png'));
    const date = fs.statSync(specPath).mtime.toISOString().split('T')[0];

    // V3 Alt C: läs photorealistic.png och bädda in som base64 data URI
    let photoDataUri = null;
    if (hasPhoto) {
        const photoPath = path.join(dir, 'photorealistic.png');
        const photoBuf = fs.readFileSync(photoPath);
        photoDataUri = `data:image/png;base64,${photoBuf.toString('base64')}`;
    }

    return {
        id: name.substring(0, 30),
        name,
        nickname: nickname || '',
        url: `assets/${safeFsName(assetDirName)}.html`,
        photo: photoDataUri,
        hasPhoto,
        hasAudio,
        date
    };
}

function listLocalAssets() {
    if (!fs.existsSync(OUTPUT_DIR)) return [];
    return fs.readdirSync(OUTPUT_DIR)
        .filter(name => {
            const p = path.join(OUTPUT_DIR, name);
            return fs.statSync(p).isDirectory() && fs.existsSync(path.join(p, 'SPEC.txt'));
        })
        .map(name => readAssetMetadata(name))
        .filter(Boolean);
}

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Bygger fresh index.html med base64-inline thumbnails.
 * Design: enkel meny — en "knapp" per asset.
 */
function buildIndexHtml(assets) {
    const buttons = assets.map(a => `
        <a href="${a.url}" class="asset-button">
            ${a.hasPhoto
                ? `<div class="asset-photo"><img src="${a.photo}" alt="${escapeHtml(a.name)}" loading="lazy"></div>`
                : ''}
            <div class="asset-body">
                <div class="asset-name">${escapeHtml(a.name)}</div>
                ${a.nickname ? `<div class="asset-nickname">"${escapeHtml(a.nickname)}"</div>` : ''}
                <div class="asset-meta">
                    <span class="meta-date">${a.date}</span>
                    ${a.hasAudio ? '<span class="meta-audio">🔊</span>' : ''}
                </div>
            </div>
        </a>`).join('\n');

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Ombra Prime // Asset Registry</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
            background: #050608;
            color: #e0e6ed;
            min-height: 100vh;
            padding: 60px 20px 40px;
            background-image:
                radial-gradient(circle at 20% 30%, rgba(0, 247, 255, 0.08) 0%, transparent 50%),
                radial-gradient(circle at 80% 70%, rgba(255, 157, 0, 0.06) 0%, transparent 50%);
        }
        .header {
            text-align: center;
            margin-bottom: 50px;
        }
        h1 {
            font-size: 2.4em;
            color: #00f7ff;
            letter-spacing: 0.15em;
            text-transform: uppercase;
            text-shadow: 0 0 30px rgba(0, 247, 255, 0.5);
            margin-bottom: 8px;
        }
        .sub {
            color: #6a7a8a;
            font-size: 0.85em;
            letter-spacing: 0.3em;
            text-transform: uppercase;
        }
        .menu {
            display: flex;
            flex-direction: column;
            gap: 16px;
            max-width: 540px;
            margin: 0 auto;
        }
        .asset-button {
            display: flex;
            gap: 20px;
            background: linear-gradient(135deg, #0d0f14 0%, #1a2030 100%);
            border: 1px solid #1a2030;
            border-radius: 6px;
            padding: 18px;
            text-decoration: none;
            color: #e0e6ed;
            transition: all 0.2s;
            align-items: center;
        }
        .asset-button:hover {
            border-color: #00f7ff;
            box-shadow: 0 0 30px rgba(0, 247, 255, 0.3);
            transform: translateX(4px);
        }
        .asset-photo {
            flex-shrink: 0;
            width: 100px;
            height: 60px;
            background: #000;
            border-radius: 3px;
            overflow: hidden;
        }
        .asset-photo img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }
        .asset-body { flex: 1; }
        .asset-name {
            font-size: 1.15em;
            font-weight: 600;
            color: #00f7ff;
            letter-spacing: 0.03em;
            margin-bottom: 4px;
        }
        .asset-nickname {
            font-style: italic;
            color: #ff9d00;
            font-size: 0.85em;
            margin-bottom: 4px;
        }
        .asset-meta {
            display: flex;
            gap: 12px;
            color: #6a7a8a;
            font-size: 0.78em;
        }
        .meta-audio { color: #00f7ff; }
        .footer {
            text-align: center;
            margin-top: 60px;
            color: #6a7a8a;
            font-size: 0.75em;
            letter-spacing: 0.15em;
            text-transform: uppercase;
        }
        .footer a { color: #00f7ff; text-decoration: none; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Ombra Prime</h1>
        <div class="sub">Asset Registry · v3 · ${assets.length} asset${assets.length === 1 ? '' : 's'}</div>
    </div>

    <nav class="menu">
${buttons}
    </nav>

    <div class="footer">
        <a href="https://github.com/steffost/ombra-prime-assets-v3">Source</a>
        · Built ${new Date().toISOString().split('T')[0]}
    </div>
</body>
</html>
`;
}

export async function run() {
    console.log('\n[STEP 10] 📚 Bygger asset library (index.html)...');

    const repo = `${secrets.require('GITHUB_USER')}/${secrets.require('GITHUB_REPO')}`;
    const assets = listLocalAssets();
    console.log(`  ✓ Hittade ${assets.length} lokala assets`);

    if (assets.length === 0) {
        console.log(`  ⚠️  Inga lokala assets — genererar tom meny`);
    }

    // Försök hämta ev. befintlig index.html (för bakåtkompatibilitet)
    let existingAssets = [];
    try {
        const existing = await gh.getFile({ repo, path: 'index.html' });
        if (existing) {
            const m = existing.content.match(/const\s+ASSETS\s*=\s*(\[[\s\S]*?\]);/);
            if (m) {
                try {
                    const arr = JSON.parse(m[1].replace(/,(\s*[\]}])/g, '$1'));
                    existingAssets = arr;
                    console.log(`  📥 Hämtade ${existingAssets.length} assets från befintlig index.html`);
                } catch {}
            }
        }
    } catch {
        // Repot har ingen index.html än — fresh build
        console.log(`  📝 Fresh build (ingen befintlig index.html)`);
    }

    // Slå ihop: lokala assets har base64-photos, gamla har paths
    // Om en asset finns både lokalt och i existing → lokalt vinner (har rätt thumbnail)
    const localUrls = new Set(assets.map(a => a.url));
    const merged = [...assets, ...existingAssets.filter(a => !localUrls.has(a.url))];

    console.log(`  🔨 Bygger HTML för ${merged.length} assets...`);
    const html = buildIndexHtml(merged);

    const sizeKb = (Buffer.byteLength(html) / 1024).toFixed(0);
    console.log(`  📤 Pushar index.html (${sizeKb} KB, base64 thumbnails)...`);
    await gh.putFile({
        repo,
        path: 'index.html',
        content: html,
        message: `Update v3 library: ${merged.length} assets`
    });

    const liveUrl = secrets.require('GITHUB_PAGES_URL');
    console.log(`  ✅ index.html uppdaterad!`);
    console.log(`  🌐 ${liveUrl}`);
    return { count: merged.length };
}

// CLI
if (import.meta.url === `file://${process.argv[1]}`) {
    run().catch(err => {
        console.error('❌ Error:', err.message);
        if (process.env.DEBUG) console.error(err.stack);
        process.exit(1);
    });
}

export { listLocalAssets, readAssetMetadata, buildIndexHtml };
