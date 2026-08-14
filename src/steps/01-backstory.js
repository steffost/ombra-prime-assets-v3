/**
 * 01-backstory.js - Steg 1: Generera backstory från World Bible + hint
 *
 * Input:  hint (creative prompt), World Bible XML-filer
 * Output: output/<asset_name>/backstory.txt + hint.txt
 *
 * Använder: MiniMax (via src/lib/minimax.js)
 */

import * as secrets from '../lib/secrets.js';
import * as ai from '../lib/minimax.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

function safeFsName(name) {
    return name
        .replace(/[^a-zA-Z0-9\s\-_åäöÅÄÖéÉ]/g, '')
        .replace(/\s+/g, '_')
        .substring(0, 50);
}

// Exporterad för testning
export { safeFsName, sampleFileContent, readWorldBible };

/**
 * Välj en sektion av en fil baserat på filstorlek + random seed.
 * Returnerar en sträng med tydlig markering av vilken del som visas.
 */
function sampleFileContent(fileName, text, chunkSize = 8000) {
    const length = text.length;

    // Kort fil: läs hela
    if (length <= chunkSize) {
        return text;
    }

    // Medelfil: läs hela, men cap till 2x chunk för att inte slösa tokens
    if (length <= chunkSize * 2) {
        return `[file: ${fileName}, ${length} chars, FULL CONTENT]\n${text}`;
    }

    // Stor fil: använd en av 3 strategier (varierad per körning)
    const strategy = Math.floor(Math.random() * 3);
    const halfChunk = Math.floor(chunkSize / 2);

    let sampled;
    if (strategy === 0) {
        // TOPP + SLUT
        sampled = text.substring(0, halfChunk) +
                  `\n\n[... ${length - chunkSize} chars omitted from middle ...]\n\n` +
                  text.substring(length - halfChunk);
        return `[file: ${fileName}, ${length} chars, STRATEGY: top+bottom (${halfChunk}+${halfChunk})]\n${sampled}`;
    } else if (strategy === 1) {
        // MITTEN + SLUT
        const middleStart = Math.floor(length / 2) - halfChunk;
        sampled = text.substring(middleStart, middleStart + halfChunk) +
                  `\n\n[... omitted ${middleStart} chars from start ...]\n\n` +
                  text.substring(length - halfChunk);
        return `[file: ${fileName}, ${length} chars, STRATEGY: middle+bottom (${halfChunk}+${halfChunk})]\n${sampled}`;
    } else {
        // SLUMPAD START
        const maxStart = length - chunkSize;
        const randomStart = Math.floor(Math.random() * maxStart);
        sampled = text.substring(randomStart, randomStart + chunkSize);
        return `[file: ${fileName}, ${length} chars, STRATEGY: random window (start=${randomStart}, size=${chunkSize})]\n${sampled}`;
    }
}

function readWorldBible() {
    const wbDir = secrets.require('WORLD_BIBLE_DIR');
    const files = fs.readdirSync(wbDir);
    const content = [];
    let totalChars = 0;

    // 1. ALLTID läs 00_core_concept.md först och HELT (för att förstå skeppets känsla)
    const coreFile = '00_core_concept.md';
    if (files.includes(coreFile)) {
        const corePath = path.join(wbDir, coreFile);
        const coreText = fs.readFileSync(corePath, 'utf8');
        content.push(`=== ${coreFile} ===\n${coreText}\n`);
        totalChars += coreText.length;
    }

    // 2. Läs övriga filer med sampling för variation
    for (const file of files) {
        if (file.endsWith('.xml') || file.endsWith('.md')) {
            if (file === coreFile) continue; // redan läst
            const fullPath = path.join(wbDir, file);
            const text = fs.readFileSync(fullPath, 'utf8');
            const sampled = sampleFileContent(file, text);
            content.push(`=== ${file} ===\n${sampled}\n`);
            totalChars += sampled.length;
        }
    }
    return { text: content.join('\n'), totalChars };
}

async function generateBackstory(worldBibleObj, hint) {
    const worldBible = worldBibleObj.text;
    const totalChars = worldBibleObj.totalChars;
    const system = `You are a creative logbook writer aboard the mothership Ombra Prime.
Your task: read the World Bible context and create an authentic asset concept with a logbook story.

The asset should feel authentic to the sci-fi world of Ombra Prime.
Write a short backstory (3-5 paragraphs) explaining what the asset is, who uses it,
and a memorable logbook entry from a real character using it.

CRITICAL: Always respond in English, regardless of the language of the user's hint.
The Ombra Prime universe uses English as its standard documentation language.
Asset names, character names, and all prose must be in English.

FORMAT REQUIREMENTS:
- Write as plain prose paragraphs (3-5 paragraphs total).
- DO NOT use markdown formatting (no # headers, no **bold**, no *italics*, no - bullets, no --- separators).
- DO NOT use emojis or special unicode characters.
- The text will be read aloud by a TTS engine, so it must be clean spoken prose.

WORLD BIBLE SAMPLING:
- The file 00_core_concept.md is read in FULL to understand the mothership sectors and feelings.
- Other files may be sampled (only parts shown) due to size.
- Each sampled file is marked with its strategy: FULL CONTENT, top+bottom, middle+bottom, or random window.
- Use whatever context is provided. If a section seems incomplete, work with what you have.

End your response with a clear asset name on a line by itself starting with "NAME:".`;

    const user = `World Bible context (${totalChars} chars total):\n${worldBible}\n\nCreative hint: "${hint}"\n\nCreate the asset and its story.`;

    return await ai.generate(system, user, { maxTokens: 8192 });
}

/**
 * TTS-längdgräns: 3500 tecken
 * Ger ~3 min ljud med speed=0.97 i ElevenLabs
 * (Tidigare 2200 = ~2 min, men Mr. Splendid ville ha mer tid för loggen)
 * Om för långt, be AI:n förkorta istället för att klippa av.
 */
const MAX_TTS_CHARS = 3500;

async function shortenBackstory(backstory) {
    // Målet: koka ner till 3500 tecken (för ~3 min TTS)
    // MAX_TTS_CHARS = 3500, och vi siktar på 90% = 3150 för säkerhetsmarginal
    const targetChars = MAX_TTS_CHARS; // 3500 tecken — rikligt med utrymme för en ordentlig berättelse

    // Beräkna hur mycket vi måste korta
    const charsToRemove = backstory.length - targetChars;

    // Om det bara är lite för långt, kan vi be om en lätt omskrivning
    // Om det är mycket för långt, måste vi vara mer aggressiva
    const aggressive = charsToRemove > 500;

    const prompt = `The following backstory is TOO LONG for TTS audio (${backstory.length} chars).
It MUST be rewritten to be at most ${targetChars} characters.

CRITICAL REQUIREMENT:
You MUST preserve the LOGBOOK ENTRY as the CORE of the story.
The logbook entry is where a character describes using the asset in their own words.
WITHOUT a proper logbook entry, the backstory is useless for TTS narration.

Structure to preserve:
1. Asset introduction (1 sentence): what the asset is and its classification
2. LOGBOOK ENTRY (3-5 rich sentences): a character narrating their personal experience
   - Who they are, what they were doing
   - How they used the asset
   - What happened as a result
   - An emotional or atmospheric detail
3. One closing sentence about the asset's significance

Do NOT reduce the logbook entry to 2-3 sentences. Keep it detailed and immersive.
You may shorten or remove: redundant descriptions, overly long historical context,
verbose classification language.

TARGET LENGTH: ${targetChars} characters maximum (excluding the NAME line).
CURRENT LENGTH: ${backstory.length} characters.
YOU MUST SHORTEN BY: approximately ${charsToRemove} characters.

ORIGINAL (first 4000 chars):
${backstory.substring(0, 4000)}

REWRITE preserving the logbook entry (max ${targetChars} chars, end with NAME: <name>):`;

    const result = await ai.generate(
        'You are an expert prose editor. Output ONLY the rewritten text and a final NAME: line. No preamble, no explanation, no length notes. Preserve the logbook entry - it is the heart of the story.',
        prompt,
        { maxTokens: aggressive ? 2048 : 1500 }  // Mer utrymme för shorten
    );
    return result.trim();
}

export async function run(hint, assetName = null) {
    console.log('\n[STEP 1] 📜 Genererar backstory...');

    const wb = readWorldBible();
    const numFiles = wb.text.split('===').length - 1;
    console.log(`  ✓ Läste World Bible (${wb.totalChars} tecken från ${numFiles} filer)`);

    let response = await generateBackstory(wb, hint);
    console.log(`  ✓ Backstory genererad (${response.length} tecken)`);

    // Enforce 2200 char limit for TTS - re-prompt if too long
    if (response.length > MAX_TTS_CHARS) {
        console.log(`  ⚠️  Backstory too long (${response.length} chars, max ${MAX_TTS_CHARS}), förkortar...`);
        try {
            const shortened = await shortenBackstory(response);
            if (shortened && !shortened.includes('Error') && shortened.length < response.length) {
                response = shortened;
                console.log(`  ✓ Förkortad till ${response.length} tecken`);
            } else {
                console.warn(`  ⚠️  Förkortning misslyckades, behåller original`);
            }
        } catch (err) {
            console.warn(`  ⚠️  Förkortning fel: ${err.message}, behåller original`);
        }
    }

    // Extrahera NAME: - sista raden som börjar med "NAME:"
    let name = assetName;
    if (!name) {
        // Leta efter sista raden som börjar med "NAME:" (efter att texten ev. förkortats)
        const lines = response.split('\n');
        for (let i = lines.length - 1; i >= 0; i--) {
            const line = lines[i].trim();
            // Matcha "NAME:" eller "Name:" eller "name:"
            const m = line.match(/^name\s*:\s*(.+)$/i);
            if (m) {
                name = m[1].trim();
                // Ta bort NAME-raden från texten (så den inte hamnar i TTS)
                response = lines.slice(0, i).join('\n').trim();
                break;
            }
        }
        if (!name) {
            // Fallback: första raden, ta bara fram till första punkten
            const firstLine = response.split('\n')[0];
            const beforePeriod = firstLine.split('.')[0];
            name = beforePeriod.replace(/^(the|a|an)\s+/i, '').replace(/[^a-zA-Z0-9\s]/g, '').trim().substring(0, 40);
        }
    }

    const safeName = safeFsName(name);
    const outputDir = path.join(PROJECT_ROOT, 'output', safeName);
    fs.mkdirSync(outputDir, { recursive: true });

    // Spara backstory
    const backstoryPath = path.join(outputDir, 'backstory.txt');
    fs.writeFileSync(backstoryPath, response);

    // Spara hint
    const hintPath = path.join(outputDir, 'hint.txt');
    fs.writeFileSync(hintPath, hint);

    console.log(`  ✓ Asset: ${safeName}`);
    console.log(`  ✓ Output: ${outputDir}`);

    return { name: safeName, outputDir, backstoryPath };
}

// CLI-anrop
if (import.meta.url === `file://${process.argv[1]}`) {
    const hint = process.argv[2];
    if (!hint) {
        console.log('Usage: node 01-backstory.js "<hint>"');
        process.exit(1);
    }
    run(hint).catch(err => {
        console.error('❌ Error:', err.message);
        process.exit(1);
    });
}