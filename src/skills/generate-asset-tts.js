#!/usr/bin/env node
/**
 * generate-asset-tts - OpenClaw-exponerad TTS-skill
 *
 * CLI-anrop för Ombra Prime asset TTS med automatisk fallback:
 *   1. ElevenLabs (primär - bästa kvalitet)
 *   2. MiniMax TTS (fallback - om ElevenLabs är slut på credits / felar)
 *
 * Användning:
 *   node src/skills/generate-asset-tts.js <input_txt> <output_mp3>
 *   node src/skills/generate-asset-tts.js <input_txt> <output_mp3> --prefer=minimax
 *
 * Exempel:
 *   node src/skills/generate-asset-tts.js output/MyAsset/backstory.txt output/MyAsset/backstory.mp3
 *
 * Loggas till stderr, MP3 skrivs till <output_mp3>.
 * Exit codes:
 *   0 = OK
 *   1 = båda TTS-leverantörer misslyckades
 *   2 = fel argument
 */

import * as tts from '../lib/tts.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

function usage() {
    console.error(`Usage: node generate-asset-tts.js <input_txt> <output_mp3> [--prefer=elevenlabs|minimax]`);
    console.error(``);
    console.error(`  <input_txt>    Sökväg till textfil (eller direkt text om filen finns)`);
    console.error(`  <output_mp3>   Sökväg där MP3 ska sparas`);
    console.error(`  --prefer=...   'elevenlabs' (default) eller 'minimax'`);
}

async function main() {
    const args = process.argv.slice(2);

    if (args.length < 2 || args[0] === '--help' || args[0] === '-h') {
        usage();
        process.exit(2);
    }

    const inputPath = args[0];
    const outputPath = args[1];

    // Parse --prefer
    let prefer = 'elevenlabs';
    for (const arg of args.slice(2)) {
        if (arg.startsWith('--prefer=')) {
            prefer = arg.slice(9);
        }
    }
    if (prefer !== 'elevenlabs' && prefer !== 'minimax') {
        console.error(`Ogiltigt --prefer värde: "${prefer}". Måste vara 'elevenlabs' eller 'minimax'.`);
        process.exit(2);
    }

    // Läs input — antingen filsökväg eller rå text
    let text;
    if (fs.existsSync(inputPath)) {
        text = fs.readFileSync(inputPath, 'utf8').trim();
        console.error(`📖 Läser text från: ${inputPath} (${text.length} tecken)`);
    } else {
        // Behandla första arg som rå text
        text = inputPath;
        console.error(`📝 Använder rå text (${text.length} tecken)`);
    }

    if (!text) {
        console.error(`❌ Tom text — inget att generera TTS för.`);
        process.exit(2);
    }

    if (text.length > 10000) {
        console.warn(`⚠️  Texten är ${text.length} tecken (>10 000). Klipper till 10 000 för MiniMax-gräns.`);
        text = text.substring(0, 10000);
    }

    // Generera TTS med fallback
    try {
        const result = await tts.generateTTS(text, outputPath, { prefer });
        console.error(`✅ TTS klar via ${result.provider}: ${outputPath}`);
        process.exit(0);
    } catch (err) {
        console.error(`❌ TTS misslyckades: ${err.message}`);
        process.exit(1);
    }
}

main().catch(err => {
    console.error(`❌ Överraskande fel: ${err.message}`);
    if (process.env.DEBUG) console.error(err.stack);
    process.exit(1);
});
