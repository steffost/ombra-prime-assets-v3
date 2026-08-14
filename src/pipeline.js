#!/usr/bin/env node
/**
 * pipeline.js - Ombra Prime Asset Pipeline v2 - ORCHESTRATOR
 *
 * Kör hela kedjan: hint → färdig asset på GitHub Pages
 *
 * Usage:
 *   node src/pipeline.js "<hint>"           # Kör hela kedjan
 *   node src/pipeline.js "<hint>" --no-tts  # Utan TTS (snabbare)
 *   node src/pipeline.js "<hint>" --no-deploy # Utan deploy
 *   node src/pipeline.js --only=01-02 "<hint>" # Kör specifika steg
 *
 * Steps:
 *   01-backstory       - Generera logbook-story
 *   02-spec            - Teknisk specifikation
 *   03-image-prompt    - Bildprompt
 *   04-wireframe       - Wireframe-bild (Fal AI)
 *   05-photorealistic  - Photorealistic img2img (Fal AI)
 *   06-tts             - TTS narration (ElevenLabs)
 *   07-html            - HTML presentation
 *   08-deploy          - Push till GitHub Pages
 *   09-extract-asset   - Registrera i World Bible
 *   10-extract-char    - Extrahera karaktärer
 *   11-extract-material- Extrahera material
 *   12-update-index    - Uppdatera asset library index.html
 */

import * as secrets from './lib/secrets.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

// ANSI colors
const c = {
    cyan: '\x1b[36m',
    gold: '\x1b[33m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    dim: '\x1b[2m',
    reset: '\x1b[0m',
    bold: '\x1b[1m'
};

function printBanner() {
    console.log(`${c.cyan}═══════════════════════════════════════════════════════════════${c.reset}`);
    console.log(`${c.gold}  OMBRA PRIME ASSET GENERATOR v2 - FULL PIPELINE${c.reset}`);
    console.log(`${c.cyan}═══════════════════════════════════════════════════════════════${c.reset}\n`);
}

function printEnvStatus() {
    console.log(`${c.dim}🔐 Secrets status:${c.reset}`);
    const status = secrets.keysStatus();
    const keys = ['MINIMAX_API_KEY', 'FAL_KEY', 'ELEVENLABS_API_KEY', 'GITHUB_TOKEN',
                  'WORLD_BIBLE_DIR', 'GITHUB_PAGES_URL'];
    for (const key of keys) {
        const s = status[key] || '✗';
        const color = s === '✓' ? c.green : c.red;
        console.log(`  ${color}${s}${c.reset} ${key}`);
    }
    console.log('');
}

function stepHeader(num, name) {
    console.log(`\n${c.cyan}┌─[STEP ${num}]${c.reset} ${c.bold}${name}${c.reset}`);
}

function stepFooter() {
    console.log(`${c.cyan}└─${c.reset}`);
}

async function runStep(num, name, fn) {
    stepHeader(num, name);
    try {
        const result = await fn();
        stepFooter();
        return result;
    } catch (err) {
        stepFooter();
        console.error(`\n${c.red}❌ STEP ${num} MISSLYCKADES: ${err.message}${c.reset}`);
        throw err;
    }
}

async function main() {
    const args = process.argv.slice(2);

    // Parse args
    let hint = null;
    let skipTTS = false;
    let skipDeploy = false;
    let onlySteps = null;
    let assetNameArg = null;

    for (const arg of args) {
        if (arg === '--no-tts') skipTTS = true;
        else if (arg === '--no-deploy') skipDeploy = true;
        else if (arg.startsWith('--only=')) onlySteps = arg.slice(7).split(',');
        else if (arg.startsWith('--name=')) assetNameArg = arg.slice(7);
        else if (!hint) hint = arg;
    }

    if (!hint) {
        console.log(`${c.gold}Usage:${c.reset}`);
        console.log(`  node src/pipeline.js "<hint>"`);
        console.log(`  node src/pipeline.js "<hint>" --no-tts --no-deploy`);
        console.log(`  node src/pipeline.js "<hint>" --only=01,02,03`);
        console.log(`  node src/pipeline.js "<hint>" --name="My Asset Name"`);
        console.log(`\n${c.dim}Exempel:${c.reset}`);
        console.log(`  node src/pipeline.js "en farkost som svävar över vatten"`);
        process.exit(1);
    }

    printBanner();
    printEnvStatus();

    console.log(`${c.gold}Hint:${c.reset} "${hint}"`);
    console.log(`${c.dim}Options: skip-tts=${skipTTS}, skip-deploy=${skipDeploy}, only=${onlySteps || 'all'}, name=${assetNameArg || 'auto'}${c.reset}\n`);

    // Importera steg lazy
    const step01 = await import('./steps/01-backstory.js');
    const step02 = await import('./steps/02-spec.js');
    const step03 = await import('./steps/03-image-prompt.js');
    const step04 = await import('./steps/04-wireframe.js');
    const step05 = await import('./steps/05-photorealistic.js');
    const step06 = await import('./steps/06-tts.js');
    const step07 = await import('./steps/07-html.js');
    const step08 = await import('./steps/08-deploy.js');
    const step09 = await import('./extract/extract-asset.js');
    const step10 = await import('./extract/extract-character.js');
    const step11 = await import('./extract/extract-material.js');
    // step12 importeras lazy (efter deploy) i shouldRun-blocket ovan

    const shouldRun = (n) => !onlySteps || onlySteps.includes(n);

    let assetResult;

    if (shouldRun('01')) {
        assetResult = await runStep('01', '📜 Backstory', () => step01.run(hint, assetNameArg));
    }

    const assetName = assetResult?.name || assetNameArg;
    if (!assetName) {
        throw new Error('Kunde inte bestämma asset-namn. Använd --name="..."');
    }

    if (shouldRun('02')) await runStep('02', '📋 SPEC.txt', () => step02.run(assetName));
    if (shouldRun('03')) await runStep('03', '📝 Image prompt', () => step03.run(assetName));
    if (shouldRun('04')) await runStep('04', '🖼️  Wireframe-bild', () => step04.run(assetName));
    if (shouldRun('05')) await runStep('05', '🎨 Photorealistic', () => step05.run(assetName));
    if (shouldRun('06') && !skipTTS) {
        await runStep('06', '🎙️  TTS narration', () => step06.run(assetName));
    }
    if (shouldRun('07')) await runStep('07', '📄 HTML-presentation', () => step07.run(assetName));

    if (shouldRun('08') && !skipDeploy) {
        await runStep('08', '📤 Deploy till GitHub Pages', () => step08.run(assetName));
    } else if (skipDeploy) {
        console.log(`\n${c.dim}⏭  STEP 08 hoppades över (--no-deploy)${c.reset}`);
    }

    if (shouldRun('09')) await runStep('09', '📚 World Bible: asset', () => step09.run(assetName));
    if (shouldRun('10')) await runStep('10', '👤 World Bible: karaktärer', () => step10.run(assetName));
    if (shouldRun('11')) await runStep('11', '⚗️  World Bible: material', () => step11.run(assetName));

    // Steg 12: Uppdatera asset library index.html
    if (shouldRun('12') && !skipDeploy) {
        try {
            const step12 = await import('./steps/10-update-index.js');
            await runStep('12', '📚 Asset library index', () => step12.run());
        } catch (err) {
            console.warn(`${c.yellow}⚠️  Asset library-uppdatering misslyckades: ${err.message}${c.reset}`);
        }
    }

    // Final summary
    const liveUrl = secrets.get('GITHUB_PAGES_URL');
    const outputDir = path.join(PROJECT_ROOT, 'output', assetName);

    console.log(`\n${c.cyan}═══════════════════════════════════════════════════════════════${c.reset}`);
    console.log(`${c.green}${c.bold}✅ PIPELINE COMPLETE!${c.reset}`);
    console.log(`${c.cyan}═══════════════════════════════════════════════════════════════${c.reset}\n`);
    console.log(`${c.gold}Asset:${c.reset}     ${assetName}`);
    console.log(`${c.gold}Output:${c.reset}    ${outputDir}`);
    if (!skipDeploy) {
        console.log(`${c.gold}Live:${c.reset}      ${liveUrl}${assetName}.html`);
    }
    console.log(`\n${c.dim}Filer skapade:${c.reset}`);
    const files = fs.readdirSync(outputDir);
    for (const f of files.sort()) {
        const size = fs.statSync(path.join(outputDir, f)).size;
        const sizeKb = (size / 1024).toFixed(1);
        console.log(`  ${c.cyan}├──${c.reset} ${f} ${c.dim}(${sizeKb} KB)${c.reset}`);
    }
    console.log('');
}

main().catch(err => {
    console.error(`\n${c.red}${c.bold}PIPELINE MISSLYCKADES:${c.reset} ${err.message}`);
    if (process.env.DEBUG) console.error(err.stack);
    process.exit(1);
});