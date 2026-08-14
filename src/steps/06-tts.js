/**
 * 06-tts.js - Steg 6: Text-to-speech narration av backstory
 *
 * Input:  output/<asset_name>/backstory.txt
 * Output: output/<asset_name>/backstory.mp3
 *
 * Använder: ElevenLabs (via src/lib/elevenlabs.js)
 */

import * as secrets from '../lib/secrets.js';
import * as tts from '../lib/tts.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

function readBackstoryText(assetName) {
    const path_ = path.join(PROJECT_ROOT, 'output', assetName, 'backstory.txt');
    let text = fs.readFileSync(path_, 'utf8');

    // Ta bort NAME:-raden och liknande metadata
    text = text.split('\n')
        .filter(line => !line.trim().startsWith('NAME:'))
        .join('\n');

    // Rensa markdown-formatering och specialtecken som TTS skulle uttala
    text = cleanForTTS(text);

    // Begränsa längd till 3500 tecken (~3 min ljud).
    // Hittar sista meningsslutet (. ! ?) inom 3500 tecken för att undvika
    // att klippa mitt i en mening.
    const MAX_TTS_CHARS = 3500;
    if (text.length > MAX_TTS_CHARS) {
        const sliced = text.substring(0, MAX_TTS_CHARS);
        const lastSentence = Math.max(
            sliced.lastIndexOf('. '),
            sliced.lastIndexOf('! '),
            sliced.lastIndexOf('? ')
        );
        if (lastSentence > 1000) {
            text = sliced.substring(0, lastSentence + 1);
        } else {
            text = sliced;
        }
    }

    return text;
}

/**
 * Rensa text från markdown och specialtecken som TTS ska INTE uttala.
 * Tar bort:
 *   - Markdown headers (# ## ### etc.)
 *   - Markdown emphasis (* ** _ __)
 *   - Markdown bullet points (- eller * i början av rad)
 *   - Markdown-länkar [text](url) → text
 *   - Rå URL:er
 *   - Pipe-tecken (tabellseparator)
 *   - Backticks
 *   - Horisontella streck (---)
 *   - Emojis (🎨 📜 etc.)
 *   - Onödiga blankrader/whitespace
 */
function cleanForTTS(text) {
    return text
        // Ta bort markdown-länkar [text](url) → behåll bara text
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        // Ta bort råa URL:er (http/https/www)
        .replace(/https?:\/\/\S+/g, '')
        .replace(/www\.\S+/g, '')
        // Ta bort horisontella streck (---, ***, ___)
        .replace(/^[\s]*(?:---+|\*\*\*+|___+)\s*$/gm, '')
        // Ta bort markdown-headers (# ## ### etc.) - radbörjan
        .replace(/^#{1,6}\s*/gm, '')
        // Ta bort markdown bold/italic (**text**, *text*, __text__, _text_)
        .replace(/(\*\*|__)(.*?)\1/g, '$2')
        .replace(/(\*|_)(.*?)\1/g, '$2')
        // Ta bort bullet points (- eller * i början av rad)
        .replace(/^[\s]*[-*+]\s+/gm, '')
        // Ta bort numrerade listor (1. 2. etc.)
        .replace(/^[\s]*\d+\.\s+/gm, '')
        // Ta bort backticks (inline code)
        .replace(/`/g, '')
        // Ta bort pipe-tecken (tabellseparator)
        .replace(/\|/g, '')
        // Ta bort emojis (basic + extended)
        .replace(/[\u{1F300}-\u{1F9FF}]/gu, '')
        .replace(/[\u{2600}-\u{26FF}]/gu, '')
        .replace(/[\u{2700}-\u{27BF}]/gu, '')
        // Ta bort överflödiga whitespace (multipla rader → en)
        .replace(/\n{3,}/g, '\n\n')
        // Trimma varje rad
        .split('\n').map(line => line.trim()).join('\n')
        .trim();
}

export async function run(assetName) {
    console.log('\n[STEP 6] 🎙️  Genererar TTS narration...');

    const text = readBackstoryText(assetName);
    console.log(`  ✓ Text: ${text.length} tecken`);

    const outputPath = path.join(PROJECT_ROOT, 'output', assetName, 'backstory.mp3');

    const result = await tts.generateTTS(text, outputPath);
    console.log(`  ✓ TTS klar (provider: ${result.provider}): ${outputPath}`);
    return { audioPath: outputPath, provider: result.provider };
}

// CLI-anrop
if (import.meta.url === `file://${process.argv[1]}`) {
    const assetName = process.argv[2];
    if (!assetName) {
        console.log('Usage: node 06-tts.js <asset_name>');
        process.exit(1);
    }
    run(assetName).catch(err => {
        console.error('❌ Error:', err.message);
        process.exit(1);
    });
}