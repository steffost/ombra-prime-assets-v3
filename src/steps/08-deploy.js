/**
 * 08-deploy.js - Steg 8: Deploya till GitHub Pages
 *
 * Pushar till GitHub Pages:
 *   assets/<name>.html              ← presentation.html (self-contained)
 *   assets/<name>_photo.png         ← photorealistic.png (library-thumbnail)
 *   assets/<name>_wireframe.png     ← asset_image.png (wireframe)
 *   assets/<name>_audio.mp3         ← backstory.mp3 (TTS narration)
 *   assets/<name>_SPEC.txt          ← SPEC.txt
 *   assets/<name>_backstory.txt     ← backstory.txt
 *
 * Samma filstruktur som v2 (steffost/assets) — library index.html refererar
 * till separata PNG-filer som thumbnails, inte base64.
 *
 * Använder: GitHub API (via src/lib/github.js)
 */

import * as secrets from '../lib/secrets.js';
import * as gh from '../lib/github.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

function safeFsName(name) {
    return name.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export async function run(assetName, options = {}) {
    const { minimal = false } = options;
    console.log('\n[STEP 8] 📤 Deployar till GitHub Pages...');

    const repo = `${secrets.require('GITHUB_USER')}/${secrets.require('GITHUB_REPO')}`;
    const outputDir = path.join(PROJECT_ROOT, 'output', assetName);
    const safeName = safeFsName(assetName);

    // v3-deploy: separata filer (matchar v2-strukturen på steffost/assets).
    // presentation.html är fortfarande self-contained, men vi pushar OCKSÅ
    // photorealistic.png separat som library-thumbnail (krävs av nya
    // sci-fi-grid index.html som visar asset.photo som <img src>).
    const files = [
        { src: 'presentation.html',  dest: `assets/${safeName}.html`,           required: true  },
        { src: 'photorealistic.png', dest: `assets/${safeName}_photo.png`,      required: true  },
        { src: 'asset_image.png',    dest: `assets/${safeName}_wireframe.png`,  required: false },
        { src: 'backstory.mp3',      dest: `assets/${safeName}_audio.mp3`,     required: false },
        { src: 'SPEC.txt',           dest: `assets/${safeName}_SPEC.txt`,       required: false },
        { src: 'backstory.txt',      dest: `assets/${safeName}_backstory.txt`,  required: false }
    ];

    const pushFiles = [];
    for (const f of files) {
        const srcPath = path.join(outputDir, f.src);
        if (!fs.existsSync(srcPath)) {
            if (f.required) {
                throw new Error(`Saknar obligatorisk fil: ${srcPath}`);
            }
            // valfri fil saknas → skippa
            continue;
        }
        const content = fs.readFileSync(srcPath);
        pushFiles.push({ path: f.dest, content });
    }

    console.log(`  ✓ ${pushFiles.length} filer att pusha`);

    // Verifiera GitHub-token först
    const tokenCheck = await gh.verifyToken();
    if (!tokenCheck.ok) {
        throw new Error(`GitHub-token ogiltig: ${tokenCheck.message}. Uppdatera GITHUB_TOKEN i .env`);
    }
    console.log(`  ✓ GitHub-token OK (user: ${tokenCheck.user})`);

    const date = new Date().toISOString().split('T')[0];
    await gh.commitFiles({
        repo,
        files: pushFiles,
        message: `Deploy ${assetName} - ${date}`
    });

    const liveUrl = secrets.require('GITHUB_PAGES_URL');
    console.log(`  ✓ Deploy klar! Live: ${liveUrl}`);
    return { liveUrl };
}

// CLI-anrop
// Användning: node 08-deploy.js <asset_name>
//            node 08-deploy.js <asset_name> --minimal  (pushar HTML + photorealistic.png)
if (import.meta.url === `file://${process.argv[1]}`) {
    const args = process.argv.slice(2);
    const minimal = args.includes('--minimal');
    const assetName = args.find(a => !a.startsWith('--'));
    if (!assetName) {
        console.log('Usage: node 08-deploy.js <asset_name> [--minimal]');
        console.log('  --minimal: pushar BARA presentation.html + photorealistic.png (för library-thumbnail)');
        process.exit(1);
    }
    console.log(`Minimal deploy: ${minimal ? 'JA (HTML + photorealistic.png)' : 'NEJ (bara HTML)'}`);
    run(assetName, { minimal }).catch(err => {
        console.error('❌ Error:', err.message);
        process.exit(1);
    });
}