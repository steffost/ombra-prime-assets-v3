/**
 * extract-asset.js - Steg 9: Extrahera asset-data till World Bible
 *
 * Input:  output/<asset_name>/{backstory.txt, SPEC.txt, hint.txt}
 * Output: world_bible/generated_assets.xml (uppdateras)
 *
 * Använder: MiniMax (för att analysera texten)
 */

import * as secrets from '../lib/secrets.js';
import * as ai from '../lib/minimax.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

function escapeXml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function readAssetFiles(assetName) {
    const dir = path.join(PROJECT_ROOT, 'output', assetName);
    return {
        backstory: fs.readFileSync(path.join(dir, 'backstory.txt'), 'utf8'),
        spec: fs.readFileSync(path.join(dir, 'SPEC.txt'), 'utf8'),
        hint: fs.readFileSync(path.join(dir, 'hint.txt'), 'utf8')
    };
}

async function analyzeAsset(files) {
    const system = `You are a World Bible librarian for Ombra Prime.
Analyze the asset files and extract structured data.

CRITICAL: All field values MUST be in English. Zone identifiers stay as written (the_pearl, etc).
Character names must be in their canonical English form.

Output JSON only (no preamble):

{
    "name": "...",
    "nickname": "...",
    "type": "tool|weapon|vehicle|medical|food|object|other",
    "description": "1-2 sentences",
    "zone": "the_pearl|kommandobrygga|ez_aqua_core|metropolis|hangaren|the_crypt|the_spire|other",
    "characters_mentioned": ["name1", "name2"],
    "tags": ["tag1", "tag2"]
}`;

    const user = `Backstory:\n${files.backstory}\n\nSpec:\n${files.spec}\n\nHint: ${files.hint}`;

    const response = await ai.generate(system, user, { maxTokens: 800 });
    try {
        // Strip code fences
        const cleaned = response.replace(/```json\n?|\n?```/g, '').trim();
        return JSON.parse(cleaned);
    } catch (e) {
        console.warn('  ⚠️ Kunde inte parsa JSON från AI, sparar grunddata');
        return {
            name: '',
            nickname: '',
            type: 'other',
            description: files.backstory.substring(0, 200),
            zone: 'other',
            characters_mentioned: [],
            tags: []
        };
    }
}

function findOrCreateAssetsXml(wbDir) {
    const xmlPath = path.join(wbDir, 'generated_assets.xml');
    if (!fs.existsSync(xmlPath)) {
        const initial = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Ombra Prime Generated Assets Registry -->
<assets>
</assets>
`;
        fs.writeFileSync(xmlPath, initial);
    }
    return xmlPath;
}

function addAssetToXml(xmlPath, asset, assetFolder) {
    let content = fs.readFileSync(xmlPath, 'utf8');

    const assetXml = `
    <asset id="${escapeXml(asset.name)}" type="${escapeXml(asset.type)}" zone="${escapeXml(asset.zone)}">
        <name>${escapeXml(asset.name)}</name>
        <nickname>${escapeXml(asset.nickname)}</nickname>
        <description>${escapeXml(asset.description)}</description>
        <folder>${escapeXml(assetFolder)}</folder>
        <characters>
            ${(asset.characters_mentioned || []).map(c => `<character>${escapeXml(c)}</character>`).join('\n            ')}
        </characters>
        <tags>
            ${(asset.tags || []).map(t => `<tag>${escapeXml(t)}</tag>`).join('\n            ')}
        </tags>
        <created>${new Date().toISOString()}</created>
    </asset>`;

    content = content.replace('</assets>', `${assetXml}\n</assets>`);
    fs.writeFileSync(xmlPath, content);
}

export async function run(assetName) {
    console.log('\n[STEP 9] 📚 Extraherar asset till World Bible...');

    const files = readAssetFiles(assetName);
    const wbDir = secrets.require('WORLD_BIBLE_DIR');
    const xmlPath = findOrCreateAssetsXml(wbDir);

    const asset = await analyzeAsset(files);
    console.log(`  ✓ Analyserad: ${asset.name || assetName} (${asset.type})`);

    addAssetToXml(xmlPath, asset, assetName);

    console.log(`  ✓ World Bible uppdaterad: ${xmlPath}`);
    return { asset, xmlPath };
}

// CLI-anrop
if (import.meta.url === `file://${process.argv[1]}`) {
    const assetName = process.argv[2];
    if (!assetName) {
        console.log('Usage: node extract-asset.js <asset_name>');
        process.exit(1);
    }
    run(assetName).catch(err => {
        console.error('❌ Error:', err.message);
        process.exit(1);
    });
}