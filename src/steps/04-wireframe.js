/**
 * 04-wireframe.js - Steg 4: Generera wireframe-bild
 *
 * Input:  output/<asset_name>/image_prompt.txt
 * Output: output/<asset_name>/asset_image.png
 *
 * Använder: Fal AI (via src/lib/fal.js)
 */

import * as secrets from '../lib/secrets.js';
import * as fal from '../lib/fal.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

function readPrompt(assetName) {
    const path_ = path.join(PROJECT_ROOT, 'output', assetName, 'image_prompt.txt');
    return fs.readFileSync(path_, 'utf8');
}

export async function run(assetName) {
    console.log('\n[STEP 4] 🖼️  Genererar wireframe-bild...');

    const prompt = readPrompt(assetName);
    const outputPath = path.join(PROJECT_ROOT, 'output', assetName, 'asset_image.png');

    await fal.textToImage(prompt, outputPath, {
        width: parseInt(secrets.get('IMAGE_SIZE_WIDTH') || '1024'),
        height: parseInt(secrets.get('IMAGE_SIZE_HEIGHT') || '1024')
    });

    console.log(`  ✓ Wireframe klar: ${outputPath}`);
    return { imagePath: outputPath };
}

// CLI-anrop
if (import.meta.url === `file://${process.argv[1]}`) {
    const assetName = process.argv[2];
    if (!assetName) {
        console.log('Usage: node 04-wireframe.js <asset_name>');
        process.exit(1);
    }
    run(assetName).catch(err => {
        console.error('❌ Error:', err.message);
        process.exit(1);
    });
}