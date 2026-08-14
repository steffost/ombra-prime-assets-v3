/**
 * tts.js - High-level TTS med automatiskt fallback
 *
 * Strategy:
 *   1. ElevenLabs först (bästa kvalitet, "The Storyteller" / EndJAbYxDIXT6vykQlMB)
 *   2. MiniMax TTS som fallback (om ElevenLabs: 401/402/403, rate-limit, nätverksfel)
 *   3. Kastar fel om båda misslyckas
 *
 * Detta är samma fallback som den gamla v1-pipelinen hade inbakad,
 * fast nu extraherad till ett delat bibliotek så att v1, v2 och
 * framtida scripts kan använda samma logik.
 *
 * Användning:
 *   import { generateTTS } from './lib/tts.js';
 *   await generateTTS(text, '/tmp/out.mp3');
 */

import * as elevenlabs from './elevenlabs.js';
import * as minimaxTts from './minimax-tts.js';
import * as secrets from './secrets.js';
import fs from 'fs';
import path from 'path';

/**
 * Lista av felkoder som betyder "ElevenLabs är inte tillgängligt, prova fallback".
 * 400 = ogiltig request (ibland auth-fel), 401 = auth-fel, 402 = payment/credits,
 * 403 = förbjuden, 429 = rate limit, 5xx = serverfel.
 */
const FALLBACK_STATUS_CODES = [400, 401, 402, 403, 429, 500, 502, 503, 504];

/**
 * Strängar i felmeddelanden som tyder på att ElevenLabs-problemet
 * INTE är ett fel i vår request, utan ett tjänste-problem
 * (utgångna credits, ogiltig nyckel, request-ID istället för nyckel, etc.).
 */
const FALLBACK_MESSAGE_PATTERNS = [
    /invalid_api_key/i,
    /authentication_error/i,
    /payment_required/i,
    /quota_exceeded/i,
    /out of credits/i,
    /insufficient credits/i,
    /api_key_id_used_as_api_key/i,
    /unauthorized/i,
    /forbidden/i,
    /rate.?limit/i,
    /too many requests/i,
    /ENOTFOUND|ETIMEDOUT|ECONNRESET|ECONNREFUSED/i,  // nätverksfel
    /network|Request failed/i
];

function isFallbackWorthy(err) {
    if (!err) return false;
    const msg = String(err.message || err);

    // Statuskoder (400-5xx som inte täcker vårt eget fel)
    for (const code of FALLBACK_STATUS_CODES) {
        if (msg.includes(`error ${code}`) || msg.includes(`API error ${code}`)) {
            return true;
        }
    }

    // Meddelandemönster (auth, payment, quota, nätverk)
    for (const pattern of FALLBACK_MESSAGE_PATTERNS) {
        if (pattern.test(msg)) return true;
    }

    return false;
}

/**
 * Generera TTS-ljud med automatisk fallback.
 *
 * @param {string} text - Text att konvertera till tal
 * @param {string} outputPath - Sökväg att spara MP3
 * @param {Object} [opts]
 * @param {string} [opts.prefer] - 'elevenlabs' (default) eller 'minimax'
 * @param {Object} [opts.elevenlabs] - options forwarded to ElevenLabs
 * @param {Object} [opts.minimax] - options forwarded to MiniMax
 * @returns {Promise<{outputPath: string, provider: 'elevenlabs'|'minimax'}>}
 */
export async function generateTTS(text, outputPath, opts = {}) {
    const prefer = opts.prefer || 'elevenlabs';

    // Säkerställ att output-mappen finns
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });

    // Ta bort eventuell gammal fil så vi kan detektera "skapades filen?"
    if (fs.existsSync(outputPath)) {
        fs.unlinkSync(outputPath);
    }

    // 1️⃣ ElevenLabs (primär)
    if (prefer === 'elevenlabs') {
        try {
            await elevenlabs.synthesize(text, outputPath, opts.elevenlabs || {});
            return { outputPath, provider: 'elevenlabs' };
        } catch (err) {
            if (isFallbackWorthy(err)) {
                console.warn(`⚠️ ElevenLabs misslyckades (${err.message}) — provar MiniMax-fallback...`);
            } else {
                // Okänt fel — kasta direkt, det är inte värt att slösa MiniMax-kvot
                throw err;
            }
        }
    }

    // 2️⃣ MiniMax TTS (fallback)
    try {
        await minimaxTts.synthesize(text, outputPath, opts.minimax || {});
        return { outputPath, provider: 'minimax' };
    } catch (err) {
        throw new Error(`Båda TTS-leverantörer misslyckades. MiniMax-fel: ${err.message}`);
    }
}

/**
 * Kontrollera om ElevenLabs är konfigurerat (har nyckel + voice).
 * @returns {boolean}
 */
/**
 * Kontrollera om ElevenLabs är konfigurerat (har nyckel + voice).
 * @returns {boolean}
 */
export function hasElevenLabs() {
    try {
        return Boolean(
            secrets.get('ELEVENLABS_API_KEY') &&
            secrets.get('DEFAULT_TTS_VOICE') &&
            secrets.get('DEFAULT_TTS_MODEL')
        );
    } catch {
        return false;
    }
}

/**
 * Kontrollera om MiniMax TTS är konfigurerat (har nyckel).
 * @returns {boolean}
 */
export function hasMiniMax() {
    try {
        return Boolean(secrets.get('MINIMAX_API_KEY'));
    } catch {
        return false;
    }
}
