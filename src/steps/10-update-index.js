#!/usr/bin/env node
/**
 * 09-update-index.js - Uppdatera index.html asset library
 *
 * Laddar ner aktuell index.html från GitHub, lägger till assets från
 * output/ som inte redan finns, och pushar uppdaterad version.
 *
 * Input:  output/<asset>/  (genererade assets)
 *         index.html i GitHub-repot
 * Output: Uppdaterad index.html på GitHub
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

/**
 * Parsar metadata för en asset från output/<name>/
 */
function readAssetMetadata(assetName) {
    const dir = path.join(OUTPUT_DIR, assetName);
    const specPath = path.join(dir, 'SPEC.txt');
    if (!fs.existsSync(specPath)) return null;

    const spec = fs.readFileSync(specPath, 'utf8');
    const nameMatch = spec.match(/^NAME:\s*(.+?)$/m);
    const nickMatch = spec.match(/^NICKNAME:\s*"?([^"\n]+?)"?$/m);

    const name = nameMatch ? nameMatch[1].trim() : assetName.replace(/_/g, ' ');
    let nickname = nickMatch ? nickMatch[1].trim() : '';

    // Rensa nickname (om det är en hel mening pga parsing-fel)
    if (nickname.length > 60) {
        nickname = nickname.split('.')[0].split('"')[0].trim();
    }
    if (nickname.length > 40) nickname = nickname.substring(0, 40);

    const hasAudio = fs.existsSync(path.join(dir, 'backstory.mp3'));
    const hasPhoto = fs.existsSync(path.join(dir, 'photorealistic.png'));
    const wireframe = fs.existsSync(path.join(dir, 'asset_image.png'));
    const photo = hasPhoto;

    // Hämta datum från SPEC.txt (mtime)
    const date = fs.statSync(specPath).mtime.toISOString().split('T')[0];

    return {
        id: name.substring(0, 30),
        name,
        nickname: nickname || name,
        url: `assets/${assetName}.html`,
        wireframe: wireframe ? `assets/${assetName}_wireframe.png` : null,
        photo: photo ? `assets/${assetName}_photo.png` : null,
        hasPhoto,
        hasAudio,
        date
    };
}

/**
 * Hittar alla assets i output/ och returnerar deras metadata
 */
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

/**
 * Hittar ASSETS-array i index.html och parsar den
 */
function parseAssetsArray(html) {
    // Hitta const ASSETS = [ ... ]; (greedy för att fånga hela arrayen)
    const m = html.match(/const\s+ASSETS\s*=\s*(\[[\s\S]*?\]);/);
    if (!m) {
        throw new Error('Kunde inte hitta const ASSETS i index.html');
    }
    let arrayStr = m[1];
    // Reparera vanliga JSON-fel (trailing comma, nya rader)
    arrayStr = arrayStr.replace(/,(\s*[\]}])/g, '$1');
    try {
        return JSON.parse(arrayStr);
    } catch (e) {
        console.warn('⚠️  JSON.parse misslyckades:', e.message);
        return [];
    }
}

/**
 * Bygger nytt ASSETS-array (befintliga + nya från output/)
 */
function buildAssetsArray(existingAssets, localAssets) {
    // Skapa en Set av befintliga URL:er för att undvika dubletter
    const existingUrls = new Set(existingAssets.map(a => a.url));

    // Lägg till nya assets som inte redan finns
    const newAssets = [];
    for (const local of localAssets) {
        if (!existingUrls.has(local.url)) {
            newAssets.push(local);
        }
    }

    if (newAssets.length === 0) {
        return { assets: existingAssets, added: 0 };
    }

    console.log(`  📥 Lägger till ${newAssets.length} nya assets:`);
    for (const a of newAssets) {
        console.log(`     - ${a.name} (${a.nickname})`);
    }

    // Sortera: nyaste först baserat på date
    const all = [...newAssets, ...existingAssets].sort((a, b) => {
        return (b.date || '').localeCompare(a.date || '');
    });

    return { assets: all, added: newAssets.length };
}

export async function run() {
    console.log('\n[STEP 9] 📚 Uppdaterar asset library (index.html)...');

    const repo = `${secrets.require('GITHUB_USER')}/${secrets.require('GITHUB_REPO')}`;

    // Hämta nuvarande index.html från GitHub
    console.log('  📥 Hämtar nuvarande index.html från GitHub...');
    const existing = await gh.getFile({ repo, path: 'index.html' });
    if (!existing) {
        throw new Error('Kunde inte hämta index.html');
    }

    let html = existing.content;
    const existingAssets = parseAssetsArray(html);
    console.log(`  ✓ Hittade ${existingAssets.length} befintliga assets`);

    // Lista lokala assets
    const localAssets = listLocalAssets();
    console.log(`  ✓ Hittade ${localAssets.length} lokala assets`);

    // Bygg ny array
    const { assets: newAssets, added } = buildAssetsArray(existingAssets, localAssets);

    if (added === 0) {
        console.log('  ✅ Alla assets finns redan i index.html, inget att uppdatera');
        return { updated: false };
    }

    // Ersätt array i HTML
    const newArrayStr = JSON.stringify(newAssets, null, 4);
    const newHtml = html.replace(
        /const\s+ASSETS\s*=\s*\[[\s\S]*?\];/,
        `const ASSETS = ${newArrayStr};`
    );

    // Pusha
    console.log(`  📤 Pushar uppdaterad index.html (${added} nya assets)...`);
    await gh.putFile({
        repo,
        path: 'index.html',
        content: newHtml,
        message: `Update asset library - ${added} new assets (${newAssets[0].date})`
    });

    console.log(`  ✅ index.html uppdaterad med ${added} nya assets!`);
    const liveUrl = secrets.require('GITHUB_PAGES_URL');
    console.log(`  🌐 Live: ${liveUrl}`);

    return { updated: true, added };
}

// CLI
if (import.meta.url === `file://${process.argv[1]}`) {
    run().catch(err => {
        console.error('❌ Error:', err.message);
        if (process.env.DEBUG) console.error(err.stack);
        process.exit(1);
    });
}
