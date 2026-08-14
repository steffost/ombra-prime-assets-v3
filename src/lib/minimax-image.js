/**
 * minimax-image.js - MiniMax text-to-image wrapper (low-level)
 *
 * Används som FALLBACK om FAL AI img2img inte fungerar
 * (t.ex. content-filter, intermittent 422, nätverksfel).
 *
 * OBS: MiniMax image-01 är text-to-image, INTE img2img.
 * Kan alltså inte transformera en wireframe — bara generera
 * en ny bild från en textprompt. Wireframe-tappet blir en
 * trade-off vi får ta om FAL är otillgängligt.
 *
 * @see https://api.minimax.io (image_generation docs)
 */

import * as secrets from './secrets.js';
import fs from 'fs';
import path from 'path';
import https from 'https';

const API_HOST = 'api.minimax.io';
const API_PATH = '/v1/image_generation';
const DEFAULT_MODEL = 'image-01';

/**
 * Generera bild med MiniMax text-to-image.
 *
 * @param {string} prompt - Textbeskrivning av bilden
 * @param {string} outputPath - Sökväg att spara PNG
 * @param {Object} [opts]
 * @param {string} [opts.aspect] - '1:1', '16:9', '9:16', '4:3', etc. (default '1:1')
 * @param {string} [opts.model] - 'image-01' (default)
 * @returns {Promise<string>} outputPath
 */
export async function generate(prompt, outputPath, opts = {}) {
    const apiKey = secrets.require('MINIMAX_API_KEY');
    const model = opts.model || DEFAULT_MODEL;
    const aspect = opts.aspect || '1:1';

    console.log(`🎨 MiniMax: text-to-image (model=${model}, aspect=${aspect})...`);

    const body = JSON.stringify({
        model,
        prompt,
        aspect_ratio: aspect,
        response_format: 'base64',
        n: 1
    });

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
                'Content-Length': Buffer.byteLength(body)
            }
        }, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
                try {
                    const json = JSON.parse(data);

                    if (json.error) {
                        reject(new Error(
                            `MiniMax image error: ${json.error.message || JSON.stringify(json.error)}`
                        ));
                        return;
                    }
                    if (json.base_resp && json.base_resp.status_code !== 0) {
                        reject(new Error(
                            `MiniMax image error ${json.base_resp.status_code}: ${json.base_resp.status_msg}`
                        ));
                        return;
                    }

                    // Hämta base64 (kan vara i olika format)
                    const b64 = json.data?.image_base64?.[0]
                        || (typeof json.data?.image_base64 === 'string' ? json.data.image_base64 : null)
                        || (json.data?.url ? null : null);

                    if (!b64) {
                        if (json.data?.url) {
                            // Om URL returneras istället — ladda ner
                            return downloadToFile(json.data.url, outputPath)
                                .then(() => {
                                    console.log(`✓ MiniMax-bild sparad: ${outputPath}`);
                                    resolve(outputPath);
                                })
                                .catch(reject);
                        }
                        reject(new Error('MiniMax image: inget bilddata i svar'));
                        return;
                    }

                    // Strippa ev. data:image/...;base64, prefix
                    const clean = b64.replace(/^data:image\/\w+;base64,/, '');
                    const buf = Buffer.from(clean, 'base64');
                    if (buf.length === 0) {
                        reject(new Error('MiniMax image: tom bilddata'));
                        return;
                    }

                    fs.writeFileSync(outputPath, buf);
                    console.log(`✓ MiniMax-bild sparad: ${outputPath} (${(buf.length/1024).toFixed(1)} KB)`);
                    resolve(outputPath);
                } catch (e) {
                    reject(new Error(`MiniMax image: kunde inte tolka svar: ${e.message}`));
                }
            });
        });

        req.on('error', (err) => reject(new Error(`MiniMax image request misslyckades: ${err.message}`)));
        req.write(body);
        req.end();
    });
}

function downloadToFile(url, outputPath) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(outputPath);
        https.get(url, (res) => {
            if (res.statusCode === 301 || res.statusCode === 302) {
                file.close();
                fs.unlink(outputPath, () => {});
                return downloadToFile(res.headers.location, outputPath).then(resolve).catch(reject);
            }
            if (res.statusCode !== 200) {
                file.close();
                fs.unlink(outputPath, () => {});
                return reject(new Error(`MiniMax download HTTP ${res.statusCode}`));
            }
            res.pipe(file);
            file.on('finish', () => file.close(resolve));
        }).on('error', (err) => {
            file.close();
            fs.unlink(outputPath, () => reject(err));
        });
    });
}

export { API_HOST, API_PATH, DEFAULT_MODEL };
