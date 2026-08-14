/**
 * 08-deploy.js - Steg 8: Deploya till GitHub Pages
 *
 * Tar output/<asset_name>/ och pushar till GitHub:
 *   <asset_name>.html
 *   <asset_name>_SPEC.txt
 *   <asset_name>_backstory.txt
 *   <asset_name>_photo.png
 *   <asset_name>_wireframe.png
 *   <asset_name>_audio.mp3
 *
 * Uppdaterar också index.html med asset-registry.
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

    const files = [
        // presentation.html är self-contained: innehåller redan wireframe,
        // photorealistic och TTS-ljud som base64-data-URI:er. Vi behöver
        // därför BARA pusha HTML:en — inte de separata binärfilerna.
        // 2026-08-13: Tidigare pushade vi 6 filer per asset, varav 5 var
        // duplicerad data. Detta minskar Pages-bygglast och frigör utrymme.
        //
        // Destination: `assets/<name>.html` (subfolder) — matchar library-
        // indexens URL-mönster för bakåtkompatibilitet.
        { src: 'presentation.html', dest: `assets/${safeName}.html` },
        // --minimal: även photorealistic.png som library-thumbnail
        ...(minimal ? [{ src: 'photorealistic.png', dest: `assets/${safeName}_photo.png` }] : [])
    ];

    const pushFiles = [];
    for (const f of files) {
        const srcPath = path.join(outputDir, f.src);
        if (!fs.existsSync(srcPath)) {
            if (!f.optional) {
                throw new Error(`Saknar fil: ${srcPath}`);
            }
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