#!/usr/bin/env node
/**
 * 00-shorten.js - Utility: Förkorta befintlig backstory till <2200 tecken
 *
 * Användning:
 *   node src/steps/00-shorten.js <asset_name>
 *
 * Läser befintlig output/<asset>/backstory.txt, förkortar med AI,
 * skriver över samma fil (behåller alla andra filer orörda).
 */

import * as secrets from '../lib/secrets.js';
import * as ai from '../lib/minimax.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

const MAX_TTS_CHARS = 3500;
const TARGET_CHARS = Math.floor(MAX_TTS_CHARS * 0.9); // 3150

async function shortenInPlace(text) {
    const prompt = `Rewrite this Ombra Prime backstory to be MAX ${TARGET_CHARS} characters (was ${text.length}).

CRITICAL: Must end with a line "NAME: <Asset Name>".

Keep:
- Asset name + classification (1 sentence)
- Most important logbook moment (2-3 sentences)
- One atmospheric detail

Be ruthless. Drop everything else.

TEXT TO SHORTEN:
${text.substring(0, 4000)}

REWRITE (max ${TARGET_CHARS} chars, end with NAME: <name>):`;

    const result = await ai.generate(
        'You are an expert prose editor. Output ONLY the rewritten text and final NAME: line. No preamble.',
        prompt,
        { maxTokens: 1200 }
    );
    return result.trim();
}

export async function run(assetName) {
    console.log(`\n[SHORTEN] ✂️  Förkortar backstory för ${assetName}...`);

    const outputDir = path.join(PROJECT_ROOT, 'output', assetName);
    const backstoryPath = path.join(outputDir, 'backstory.txt');

    if (!fs.existsSync(backstoryPath)) {
        throw new Error(`Hittar inte ${backstoryPath}`);
    }

    const original = fs.readFileSync(backstoryPath, 'utf8');
    console.log(`  📊 Original: ${original.length} tecken`);

    if (original.length <= MAX_TTS_CHARS) {
        console.log(`  ✅ Redan under ${MAX_TTS_CHARS} tecken, hoppar över`);
        return { skipped: true, length: original.length };
    }

    const shortened = await shortenInPlace(original);
    console.log(`  📝 Förkortad: ${shortened.length} tecken`);

    if (shortened.length > MAX_TTS_CHARS) {
        console.warn(`  ⚠️  Fortfarande för lång (${shortened.length}), tvingar till ${MAX_TTS_CHARS}`);
        const sliced = shortened.substring(0, MAX_TTS_CHARS);
        const lastSentence = Math.max(
            sliced.lastIndexOf('. '),
            sliced.lastIndexOf('! '),
            sliced.lastIndexOf('? ')
        );
        const finalText = lastSentence > 1000
            ? sliced.substring(0, lastSentence + 1)
            : sliced;
        fs.writeFileSync(backstoryPath, finalText);
        console.log(`  ✅ Klippt till ${finalText.length} tecken vid meningsslut`);
    } else {
        fs.writeFileSync(backstoryPath, shortened);
        console.log(`  ✅ Sparad!`);
    }

    return { length: fs.statSync(backstoryPath).size };
}

// CLI
if (import.meta.url === `file://${process.argv[1]}`) {
    const assetName = process.argv[2];
    if (!assetName) {
        console.log('Usage: node 00-shorten.js <asset_name>');
        process.exit(1);
    }
    run(assetName).catch(err => {
        console.error('❌ Error:', err.message);
        process.exit(1);
    });
}
