/**
 * elevenlabs.js - ElevenLabs TTS wrapper
 *
 * Används för: text-to-speech narration av backstory.
 */

import * as secrets from './secrets.js';
import https from 'https';
import fs from 'fs';
import path from 'path';

const API_BASE = 'https://api.elevenlabs.io';

/**
 * Generera TTS-ljud från text.
 * @param {string} text - Text att konvertera till tal
 * @param {string} outputPath - Sökväg att spara MP3
 * @param {Object} [opts]
 * @param {string} [opts.voice] - Voice ID (default från .env)
 * @param {string} [opts.model] - Model ID (default från .env)
 * @param {number} [opts.stability=0.5]
 * @param {number} [opts.similarityBoost=0.5]
 * @param {number} [opts.style=0.5]
 * @param {number} [opts.speed=0.97]
 */
export async function synthesize(text, outputPath, opts = {}) {
    const apiKey = secrets.require('ELEVENLABS_API_KEY');
    const voice = opts.voice || secrets.get('DEFAULT_TTS_VOICE');
    const model = opts.model || secrets.get('DEFAULT_TTS_MODEL');

    if (!voice) throw new Error('Voice ID required (set DEFAULT_TTS_VOICE in .env)');
    if (!model) throw new Error('Model ID required (set DEFAULT_TTS_MODEL in .env)');

    console.log(`🎙️ ElevenLabs: genererar TTS (voice=${voice})...`);

    const requestBody = JSON.stringify({
        text,
        model_id: model,
        voice_settings: {
            stability: opts.stability ?? 0.5,
            similarity_boost: opts.similarityBoost ?? 0.5,
            style: opts.style ?? 0.5,
            use_speaker_boost: true,
            speed: opts.speed ?? 0.97
        }
    });

    return new Promise((resolve, reject) => {
        fs.mkdirSync(path.dirname(outputPath), { recursive: true });
        const file = fs.createWriteStream(outputPath);

        const req = https.request({
            hostname: 'api.elevenlabs.io',
            port: 443,
            path: `/v1/text-to-speech/${voice}`,
            method: 'POST',
            headers: {
                'xi-api-key': apiKey,
                'Content-Type': 'application/json',
                'Accept': 'audio/mpeg',
                'Content-Length': Buffer.byteLength(requestBody)
            }
        }, (res) => {
            if (res.statusCode !== 200) {
                let errBody = '';
                res.on('data', (c) => errBody += c);
                res.on('end', () => {
                    reject(new Error(`ElevenLabs API error ${res.statusCode}: ${errBody}`));
                });
                return;
            }
            res.pipe(file);
            file.on('finish', () => {
                file.close();
                console.log(`✓ TTS sparad: ${outputPath}`);
                resolve(outputPath);
            });
        });

        req.on('error', (err) => {
            fs.unlink(outputPath, () => reject(err));
        });

        req.write(requestBody);
        req.end();
    });
}

export { API_BASE };