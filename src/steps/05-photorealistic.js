/**
 * 05-photorealistic.js - Steg 5: Photorealistic img2img
 *
 * Input:  output/<asset_name>/asset_image.png + SPEC.txt + backstory.txt
 * Output: output/<asset_name>/photorealistic.png
 *
 * Använder: Fal AI nano-banana-2/edit (via src/lib/fal.js)
 */

import * as secrets from '../lib/secrets.js';
import * as ai from '../lib/minimax.js';
import * as fal from '../lib/fal.js';
import * as minimaxImage from '../lib/minimax-image.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

async function buildContextPrompt(assetName) {
    const outputDir = path.join(PROJECT_ROOT, 'output', assetName);
    const spec = fs.readFileSync(path.join(outputDir, 'SPEC.txt'), 'utf8');
    const backstory = fs.readFileSync(path.join(outputDir, 'backstory.txt'), 'utf8');

    const system = `You are a cinematic prompt engineer for Ombra Prime assets.
Combine the technical specification with the narrative context to create a rich
photorealistic image prompt that captures BOTH the physical details AND the mood/setting.

CRITICAL: The prompt MUST be in English.

The prompt should describe:
- The asset in its natural environment on Ombra Prime
- Lighting (cold, bioluminescent, atmospheric)
- Materials rendered photorealistically (metals, organic, glowing)
- The mood (dark, industrial, ancient, sci-fi)
- Compositional angle (3/4 view preferred)

Output ONLY the prompt in English, no preamble.`;

    const user = `Technical spec:\n${spec}\n\nNarrative context:\n${backstory}`;

    return await ai.generate(system, user, { maxTokens: 600 });
}

/**
 * Kontrollera om ett fel är FAL AI:s innehållsfilter (false positive)
 * eller ett verkligt tekniskt fel.
 */
function isContentFilterRejection(err) {
    if (!err) return false;
    const msg = String(err.message || err);
    // FAL AI:s nano-banana-2/edit skickar 422/400 med "did not generate"
    // när content-filtret slår till. Andra fel (nätverk, auth) bör inte trigga retry.
    return /did not generate|content.filter|incompatible|unsafe/i.test(msg)
        || msg.includes('"status":422')
        || msg.includes('"status":400');
}

/**
 * Enkel fallback-prompt som inte triggar FAL-filtret lika lätt.
 * Används om cinematic-prompten nekas.
 */
function buildFallbackPrompt(assetName) {
    const outputDir = path.join(PROJECT_ROOT, 'output', assetName);
    let nickname = assetName.replace(/_/g, ' ');
    try {
        const spec = fs.readFileSync(path.join(outputDir, 'SPEC.txt'), 'utf8');
        const m = spec.match(/NICKNAME:\s*"?([^"\n]+)"?/);
        if (m) nickname = m[1].trim();
    } catch { /* ok, använd filnamn */ }
    return `Photorealistic industrial render of a hand-held sci-fi instrument called "${nickname}". Dark moody lighting, cold blue ambient glow, metallic and matte ceramic surfaces, shallow depth of field, 3/4 view, Ombra Prime aesthetic.`;
}

export async function run(assetName) {
    console.log('\n[STEP 5] 🎨 Genererar photorealistic version...');

    const wireframePath = path.join(PROJECT_ROOT, 'output', assetName, 'asset_image.png');
    if (!fs.existsSync(wireframePath)) {
        throw new Error(`Wireframe saknas: ${wireframePath}. Kör steg 4 först.`);
    }

    const outputPath = path.join(PROJECT_ROOT, 'output', assetName, 'photorealistic.png');
    const strength = parseFloat(secrets.get('PHOTOREALISTIC_STRENGTH') || '0.35');

    // 1️⃣ Försök med cinematic prompt från MiniMax
    let prompt;
    try {
        prompt = await buildContextPrompt(assetName);
        console.log(`  ✓ Context-prompt klar (${prompt.length} tecken)`);
    } catch (e) {
        console.warn(`  ⚠️  Kunde inte bygga context-prompt: ${e.message}`);
        console.log('  → Använder fallback-prompt istället.');
        prompt = buildFallbackPrompt(assetName);
    }

    // 2️⃣ Försök FAL img2img (med retry + fallback-prompt om content-filter)
    let usedProvider = 'fal';
    try {
        try {
            await fal.imageToImage(wireframePath, prompt, outputPath, { strength });
        } catch (err) {
            if (isContentFilterRejection(err)) {
                console.warn(`  ⚠️  FAL AI content-filter nekade cinematic-prompten.`);
                console.log('  → Försöker med enkel fallback-prompt...');
                prompt = buildFallbackPrompt(assetName);
                await fal.imageToImage(wireframePath, prompt, outputPath, { strength });
            } else {
                throw err;  // tekniskt fel — skippa till MiniMax-fallback
            }
        }
    } catch (err) {
        // 3️⃣ Sista utväg: MiniMax text-to-image
        // (kan inte transformera wireframe, men ger oss iaf en photorealistic)
        console.warn(`  ⚠️  FAL AI misslyckades helt: ${err.message}`);
        console.log('  → Försöker MiniMax text-to-image som fallback...');
        prompt = buildFallbackPrompt(assetName);
        await minimaxImage.generate(prompt, outputPath, { aspect: '1:1' });
        usedProvider = 'minimax';
        console.log(`  ℹ️  Obs: MiniMax genererade från text (inte wireframe-transform).`);
    }

    console.log(`  ✓ Photorealistic klar (${usedProvider}): ${outputPath}`);
    return { imagePath: outputPath, provider: usedProvider };
}

// CLI-anrop
if (import.meta.url === `file://${process.argv[1]}`) {
    const assetName = process.argv[2];
    if (!assetName) {
        console.log('Usage: node 05-photorealistic.js <asset_name>');
        process.exit(1);
    }
    run(assetName).catch(err => {
        console.error('❌ Error:', err.message);
        process.exit(1);
    });
}