/**
 * 03-image-prompt.js - Steg 3: Generera wireframe-bildprompt från SPEC
 *
 * Input:  output/<asset_name>/SPEC.txt
 * Output: output/<asset_name>/image_prompt.txt
 */

import * as secrets from '../lib/secrets.js';
import * as ai from '../lib/minimax.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

function readSpec(assetName) {
    const path_ = path.join(PROJECT_ROOT, 'output', assetName, 'SPEC.txt');
    return fs.readFileSync(path_, 'utf8');
}

// Mappa svenska sektionsnamn från SPEC.txt → engelska nycklar
const SECTION_MAP = {
    'specs': 'specs',
    'visuell_design': 'visual',
    'material': 'material',
    'funktion': 'function',
    'historia': 'history'
};

function parseSpec(specText) {
    const spec = {
        name: '',
        nickname: '',
        specs: [],
        visual: [],
        material: [],
        function: [],
        history: []
    };

    const lines = specText.split('\n');
    let currentSection = null;
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        if (trimmed.startsWith('NAME:')) spec.name = trimmed.slice(5).trim();
        else if (trimmed.startsWith('NICKNAME:')) spec.nickname = trimmed.slice(9).trim();
        else if (trimmed.match(/^(SPECS|VISUELL DESIGN|MATERIAL|FUNKTION|HISTORIA):/)) {
            const rawSection = trimmed.slice(0, trimmed.length - 1).toLowerCase().replace(/\s+/g, '_');
            currentSection = SECTION_MAP[rawSection] || rawSection;
        } else if (trimmed.startsWith('-') && currentSection && spec[currentSection]) {
            spec[currentSection].push(trimmed.slice(1).trim());
        }
    }
    return spec;
}

/**
 * Säkerhetsnät: Appendas stil-spec till prompten OM MiniMax har glömt den.
 * Förhindrar vita bakgrunder och saknad wireframe-specifikation.
 */
function ensureStyle(prompt, style) {
    const lines = prompt.trim().split(/\r?\n/);
    const tail = lines.slice(-3).join('\n').toLowerCase();
    const additions = [];

    // Kontrollera om bakgrundsfrasen redan finns i slutet av prompten
    const hasBg = /dark\s+charcoal|#0a0a0f|background\s*[=:]/i.test(prompt);
    const hasSubject = /wireframe\s+model|isometric\s+transparent/i.test(prompt);
    const hasExclusions = /devoid\s+of\s+text|no\s+text.*numbers|dimension\s+markers/i.test(prompt);

    if (!hasBg) additions.push(`Rendered against ${style.background}`);
    if (!hasSubject) additions.push(style.subject);
    if (!hasExclusions) {
        additions.push('Completely devoid of text, numbers, labels, UI elements, leader lines, annotations, or dimension markers.');
    }

    if (additions.length === 0) {
        return prompt; // redan komplett
    }

    return prompt.trimEnd() + '\n\n' + additions.join(' ');
}

async function generateImagePrompt(spec) {
    const style = {
        background: secrets.get('WIREFRAME_STYLE_BACKGROUND') ||
            'Flat 2D solid dark charcoal background (#0a0a0f). Faint flat 2D technical grid overlay. Clean 2D vector border frame.',
        subject: secrets.get('WIREFRAME_STYLE_SUBJECT') ||
            'Precise 3D isometric transparent wireframe model. Two-tone vector lines: cyan-blue (#00d4ff) primary, gold-amber (#ffaa00) secondary.'
    };

    const system = `You are a technical blueprint prompt engineer.
Create an image generation prompt for an Ombra Prime asset.

CRITICAL: The prompt MUST be written in English, regardless of input language.

Style requirements (use exact text):
- Background: ${style.background}
- Subject: ${style.subject}
- Exclusions: completely devoid of text, numbers, labels, UI elements, leader lines, annotations, dimension markers.

The prompt should describe ONLY the physical/visual aspects in English. Focus on what the asset looks like, its shape, parts, materials (visual).`;

    const facts = `
Asset name: ${spec.name}
Nickname: ${spec.nickname}
Specs: ${spec.specs.join(', ')}
Visual: ${spec.visual.join(', ')}
Materials: ${spec.material.join(', ')}
Function: ${spec.function.join(', ')}
History: ${spec.history.join(', ')}
`;

    const user = `Create a wireframe blueprint prompt for this asset:\n${facts}`;

    const llmResponse = await ai.generate(system, user, { maxTokens: 800 });

    // Säkerhetsnät: appendas stil-spec om MiniMax glömt den
    return ensureStyle(llmResponse, style);
}

export async function run(assetName) {
    console.log('\n[STEP 3] 📝 Genererar image prompt...');

    const specText = readSpec(assetName);
    const spec = parseSpec(specText);
    console.log(`  ✓ Parsed SPEC (${spec.specs.length} specs, ${spec.visual.length} visual)`);

    const prompt = await generateImagePrompt(spec);

    const outputDir = path.join(PROJECT_ROOT, 'output', assetName);
    const promptPath = path.join(outputDir, 'image_prompt.txt');
    fs.writeFileSync(promptPath, prompt);

    console.log(`  ✓ Prompt sparad: ${promptPath}`);
    return { promptPath };
}

// CLI-anrop
if (import.meta.url === `file://${process.argv[1]}`) {
    const assetName = process.argv[2];
    if (!assetName) {
        console.log('Usage: node 03-image-prompt.js <asset_name>');
        process.exit(1);
    }
    run(assetName).catch(err => {
        console.error('❌ Error:', err.message);
        process.exit(1);
    });
}