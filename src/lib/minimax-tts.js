/**
 * minimax-tts.js - MiniMax TTS wrapper (low-level)
 *
 * Används som fallback om ElevenLabs är otillgängligt
 * (t.ex. slut på credits, rate limit, API-fel).
 *
 * Samma provider som vårt vanliga MiniMax-konto (MINIMAX_API_KEY)
 * men via TTS-endpointen /v1/t2a_v2.
 *
 * @see https://api.minimax.io  (TTS-dokumentation)
 */

import * as secrets from './secrets.js';
import fs from 'fs';
import path from 'path';

// MiniMax TTS endpoint. Vi använder samma rot som OpenClaw-skills/minimax-tts.
const API_HOST = 'api.minimax.io';
const API_PATH = '/v1/t2a_v2';
const DEFAULT_MODEL = 'speech-2.8-hd';
// Default-röst (lugna, värdiga berättarröster funkar bäst för Ombra Prime).
// Kan overridas via opts.voice eller MINIMAX_TTS_VOICE i .env.
const DEFAULT_VOICE = 'English_Graceful_Lady';
const DEFAULT_SPEED = 0.9;
const DEFAULT_FORMAT = 'mp3';

/**
 * Hex-string → Buffer
 * (TTS-API:et svarar med hex-encoded audio)
 */
function hexToBuffer(hex) {
    hex = hex.replace(/\s/g, '');
    const bytes = [];
    for (let i = 0; i < hex.length; i += 2) {
        bytes.push(parseInt(hex.substr(i, 2), 16));
    }
    return Buffer.from(bytes);
}

/**
 * Generera TTS-ljud med MiniMax.
 *
 * @param {string} text - Text att konvertera till tal
 * @param {string} outputPath - Sökväg att spara MP3
 * @param {Object} [opts]
 * @param {string} [opts.voice] - Voice ID (default: English_expressive_narrator)
 * @param {number} [opts.speed] - Hastighet 0.5-2.0 (default: 0.9)
 * @param {string} [opts.model] - Modell (default: speech-2.8-hd)
 * @param {string} [opts.format] - mp3|pcm|flac|wav (default: mp3)
 * @returns {Promise<string>} outputPath
 */
export async function synthesize(text, outputPath, opts = {}) {
    const apiKey = secrets.require('MINIMAX_API_KEY');

    const voice = opts.voice || secrets.get('MINIMAX_TTS_VOICE') || DEFAULT_VOICE;
    const speed = opts.speed ?? DEFAULT_SPEED;
    const model = opts.model || DEFAULT_MODEL;
    const format = opts.format || DEFAULT_FORMAT;

    console.log(`🎙️ MiniMax TTS: genererar (voice=${voice}, model=${model})...`);

    const requestBody = JSON.stringify({
        model,
        text,
        stream: false,
        language_boost: 'auto',
        output_format: 'hex',
        voice_setting: {
            voice_id: String(voice),
            speed: Number(speed),
            vol: 1.0,
            pitch: 0
        },
        audio_setting: {
            sample_rate: 32000,
            bitrate: 128000,
            format: format.toLowerCase(),
            channel: 1
        }
    });

    const https = (await import('https')).default;

    return new Promise((resolve, reject) => {
        fs.mkdirSync(path.dirname(outputPath), { recursive: true });

        const req = https.request({
            hostname: API_HOST,
            port: 443,
            path: API_PATH,
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(requestBody)
            }
        }, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
                try {
                    const json = JSON.parse(data);

                    if (json.base_resp && json.base_resp.status_code !== 0) {
                        reject(new Error(
                            `MiniMax API error ${json.base_resp.status_code}: ${json.base_resp.status_msg}`
                        ));
                        return;
                    }
                    if (json.error) {
                        reject(new Error(
                            `MiniMax API error: ${json.error.message || JSON.stringify(json.error)}`
                        ));
                        return;
                    }

                    if (!json.data || !json.data.audio) {
                        reject(new Error('MiniMax TTS: inget audio i svar'));
                        return;
                    }

                    const buf = hexToBuffer(json.data.audio);
                    if (buf.length === 0) {
                        reject(new Error('MiniMax TTS: tom audio-data'));
                        return;
                    }

                    fs.writeFileSync(outputPath, buf);
                    console.log(`✓ MiniMax TTS sparad: ${outputPath} (${(buf.length/1024).toFixed(1)} KB)`);
                    resolve(outputPath);
                } catch (err) {
                    reject(new Error(`MiniMax TTS: kunde inte tolka svar: ${err.message}`));
                }
            });
        });

        req.on('error', (err) => reject(new Error(`MiniMax TTS request misslyckades: ${err.message}`)));
        req.write(requestBody);
        req.end();
    });
}

export { API_HOST, API_PATH, DEFAULT_MODEL, DEFAULT_VOICE };
