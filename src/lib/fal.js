/**
 * fal.js - Fal AI wrapper
 *
 * Använder Fals kö-API. Vi skickar in jobb, får URLs tillbaka,
 * pollar status, och hämtar slutresultatet.
 *
 * Endpoints (alla med fal-ai/ prefix):
 *   - fal-ai/nano-banana-2        (text-to-image, wireframes)
 *   - fal-ai/nano-banana-2/edit   (image-to-image, photorealistic)
 */

import * as secrets from './secrets.js';
import https from 'https';
import http from 'http';
import fs from 'fs';
import path from 'path';

const HOST = 'queue.fal.run';
const TEXT_TO_IMAGE_MODEL = 'fal-ai/nano-banana-2';
const IMG_TO_IMG_MODEL = 'fal-ai/nano-banana-2/edit';

/**
 * Skicka ett jobb till Fals kö.
 * @returns {Promise<Object>} Submit response med status_url, response_url, etc.
 */
function falSubmit(endpoint, body) {
    const apiKey = secrets.require('FAL_KEY');
    const data = JSON.stringify(body);

    return new Promise((resolve, reject) => {
        const req = https.request({
            hostname: HOST,
            port: 443,
            path: `/${endpoint}`,
            method: 'POST',
            headers: {
                'Authorization': `Key ${apiKey}`,
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(data)
            }
        }, (res) => {
            let chunks = '';
            res.on('data', (c) => chunks += c);
            res.on('end', () => {
                try {
                    resolve(JSON.parse(chunks));
                } catch (e) {
                    reject(new Error(`Fal submit parse error (status ${res.statusCode}): ${chunks.substring(0, 200)}`));
                }
            });
        });
        req.on('error', reject);
        req.write(data);
        req.end();
    });
}

/**
 * Polla en status-URL tills status är COMPLETED.
 */
function falPollUntilDone(statusUrl, maxAttempts = 90) {
    const apiKey = secrets.require('FAL_KEY');

    return new Promise((resolve, reject) => {
        let attempts = 0;

        const check = () => {
            attempts++;
            const url = new URL(statusUrl);

            const req = https.request({
                hostname: url.hostname,
                port: 443,
                path: url.pathname + url.search,
                method: 'GET',
                headers: { 'Authorization': `Key ${apiKey}` }
            }, (res) => {
                let chunks = '';
                res.on('data', (c) => chunks += c);
                res.on('end', () => {
                    try {
                        const data = JSON.parse(chunks);
                        if (data.status === 'COMPLETED') {
                            resolve(data);
                        } else if (attempts >= maxAttempts) {
                            reject(new Error(`Fal AI timeout efter ${attempts} försök (sista status: ${data.status})`));
                        } else {
                            // Vänta 2s och försök igen
                            setTimeout(check, 2000);
                        }
                    } catch (e) {
                        reject(new Error(`Fal poll parse error: ${chunks.substring(0, 200)}`));
                    }
                });
            });
            req.on('error', (err) => {
                if (attempts >= maxAttempts) reject(err);
                else setTimeout(check, 2000);
            });
            req.end();
        };
        check();
    });
}

/**
 * Hämta slutresultatet.
 */
function falGetResult(responseUrl) {
    const apiKey = secrets.require('FAL_KEY');

    return new Promise((resolve, reject) => {
        const url = new URL(responseUrl);
        const req = https.request({
            hostname: url.hostname,
            port: 443,
            path: url.pathname + url.search,
            method: 'GET',
            headers: { 'Authorization': `Key ${apiKey}` }
        }, (res) => {
            let chunks = '';
            res.on('data', (c) => chunks += c);
            res.on('end', () => {
                try {
                    resolve(JSON.parse(chunks));
                } catch (e) {
                    reject(new Error(`Fal result parse error: ${chunks.substring(0, 200)}`));
                }
            });
        });
        req.on('error', reject);
        req.end();
    });
}

/**
 * Generera wireframe-bild från text-prompt.
 * @param {string} prompt
 * @param {string} outputPath
 * @param {Object} [opts]
 */
export async function textToImage(prompt, outputPath, opts = {}) {
    const width = opts.width || parseInt(secrets.get('IMAGE_SIZE_WIDTH') || '1024');
    const height = opts.height || parseInt(secrets.get('IMAGE_SIZE_HEIGHT') || '1024');

    console.log(`  🎨 Fal AI: text-to-image (${width}x${height})...`);

    // 1. Skicka jobb
    const submit = await falSubmit(TEXT_TO_IMAGE_MODEL, {
        prompt,
        image_size: { width, height }
    });
    console.log(`     → ${submit.status} (request_id: ${submit.request_id})`);

    // 2. Polla tills klar
    const status = await falPollUntilDone(submit.status_url);
    console.log(`     ✓ COMPLETED`);

    // 3. Hämta resultat
    const result = await falGetResult(submit.response_url);

    // Parsa bild-URL (kan variera beroende på modell)
    const imageUrl = result.images?.[0]?.url
        || result.image?.url
        || result.output?.images?.[0]?.url;

    if (!imageUrl) {
        throw new Error(`No image URL in result: ${JSON.stringify(result).substring(0, 300)}`);
    }

    // 4. Ladda ner
    await downloadImage(imageUrl, outputPath);
    console.log(`     ✓ Sparad: ${outputPath}`);
    return outputPath;
}

/**
 * Photorealistic img2img.
 */
export async function imageToImage(wireframePath, prompt, outputPath, opts = {}) {
    const strength = opts.strength || parseFloat(secrets.get('PHOTOREALISTIC_STRENGTH') || '0.35');

    console.log(`  🎨 Fal AI: img2img (strength=${strength})...`);

    // Konvertera wireframe till base64 data-URI
    const imageBuffer = fs.readFileSync(wireframePath);
    const base64Image = `data:image/png;base64,${imageBuffer.toString('base64')}`;

    // 1. Skicka jobb
    // Fal img2img förväntar sig 'image_urls' (array av URLs eller data-URIs)
    const submit = await falSubmit(IMG_TO_IMG_MODEL, {
        prompt,
        image_urls: [base64Image],
        strength
    });
    console.log(`     → ${submit.status} (request_id: ${submit.request_id})`);

    // 2. Polla
    const status = await falPollUntilDone(submit.status_url);
    console.log(`     ✓ COMPLETED`);

    // 3. Hämta resultat
    const result = await falGetResult(submit.response_url);

    const imageUrl = result.images?.[0]?.url
        || result.image?.url
        || result.output?.images?.[0]?.url;

    if (!imageUrl) {
        throw new Error(`No image URL in img2img result: ${JSON.stringify(result).substring(0, 300)}`);
    }

    // 4. Ladda ner
    await downloadImage(imageUrl, outputPath);
    console.log(`     ✓ Sparad: ${outputPath}`);
    return outputPath;
}

/**
 * Ladda ner bild från URL till fil.
 */
function downloadImage(url, outputPath) {
    return new Promise((resolve, reject) => {
        fs.mkdirSync(path.dirname(outputPath), { recursive: true });
        const file = fs.createWriteStream(outputPath);

        // Hantera både https och http
        const client = url.startsWith('https') ? https : http;

        client.get(url, (res) => {
            if (res.statusCode !== 200) {
                reject(new Error(`Image download failed: ${res.statusCode}`));
                return;
            }
            res.pipe(file);
            file.on('finish', () => file.close(resolve));
        }).on('error', (err) => {
            fs.unlink(outputPath, () => reject(err));
        });
    });
}

export { TEXT_TO_IMAGE_MODEL, IMG_TO_IMG_MODEL };