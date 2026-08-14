#!/usr/bin/env node
/**
 * launcher.js - Enkel launcher för Ombra Prime Asset Pipeline v3
 *
 * Usage:
 *   node launcher.js
 *
 * Frågar bara efter en hint, kör sedan HELA kedjan automatiskt:
 *   1. Backstory
 *   2. SPEC
 *   3. Image prompt
 *   4. Wireframe
 *   5. Photorealistic
 *   6. TTS narration
 *   7. HTML presentation
 *   8. Deploy till GitHub Pages
 *   9. World Bible extract
 */

import * as secrets from './src/lib/secrets.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';
import readline from 'readline';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = __dirname;
const OUTPUT_DIR = path.join(PROJECT_ROOT, 'output');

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

const STEPS = [
    { num: '01', name: 'Backstory',       icon: '📜' },
    { num: '02', name: 'SPEC.txt',        icon: '📋' },
    { num: '03', name: 'Image prompt',    icon: '📝' },
    { num: '04', name: 'Wireframe-bild',  icon: '🖼️ ' },
    { num: '05', name: 'Photorealistic',  icon: '🎨' },
    { num: '06', name: 'TTS narration',   icon: '🎙️ ' },
    { num: '07', name: 'HTML-presentation', icon: '📄' },
    { num: '08', name: 'Deploy',          icon: '📤' },
    { num: '09', name: 'World Bible',     icon: '📚' }
];

function printBanner() {
    console.log('');
    console.log(`${c.cyan}╔════════════════════════════════════════════════════════════════╗${c.reset}`);
    console.log(`${c.cyan}║${c.reset}      ${c.gold}${c.bold}🚀  OMBRA PRIME ASSET GENERATOR v3${c.reset}                       ${c.cyan}║${c.reset}`);
    console.log(`${c.cyan}╚════════════════════════════════════════════════════════════════╝${c.reset}`);
    console.log('');
}

function printEnvStatus() {
    const status = secrets.keysStatus();
    const keys = [
        { name: 'MINIMAX_API_KEY', label: 'Minimax' },
        { name: 'FAL_KEY', label: 'Fal.ai' },
        { name: 'ELEVENLABS_API_KEY', label: 'ElevenLabs' },
        { name: 'GITHUB_TOKEN', label: 'GitHub' }
    ];
    const allOk = keys.every(({ name }) => status[name] === '✓');
    for (const { name, label } of keys) {
        const s = status[name] || '✗';
        const color = s === '✓' ? c.green : c.red;
        console.log(`  ${color}${s}${c.reset} ${c.gold}${label.padEnd(12)}${c.reset}`);
    }
    if (!allOk) {
        console.log(`\n${c.red}⚠️  Några API-nycklar saknas. Kontrollera .env${c.reset}`);
    }
    console.log('');
}

function ask(rl, question) {
    return new Promise(resolve => {
        rl.question(`${c.gold}${question}${c.reset} `, answer => {
            resolve(answer.trim());
        });
    });
}

function runPipeline(hint) {
    return new Promise((resolve, reject) => {
        const child = spawn('node', ['src/pipeline.js', `"${hint}"`], {
            stdio: 'inherit',
            cwd: PROJECT_ROOT
        });
        child.on('close', code => {
            if (code === 0) resolve();
            else reject(new Error(`Pipeline avslutades med kod ${code}`));
        });
        child.on('error', reject);
    });
}

function listAssets() {
    if (!fs.existsSync(OUTPUT_DIR)) return [];
    return fs.readdirSync(OUTPUT_DIR)
        .filter(name => fs.statSync(path.join(OUTPUT_DIR, name)).isDirectory())
        .sort();
}

async function continueAsset(rl) {
    console.log(`\n${c.cyan}═══ 🔄 FORTSÄTT SAKNADE STEG ═══${c.reset}\n`);

    const assets = listAssets();
    if (assets.length === 0) {
        console.log(`${c.yellow}Inga assets ännu.${c.reset}\n`);
        return;
    }

    console.log('Befintliga assets:');
    for (const name of assets) {
        const dir = path.join(OUTPUT_DIR, name);
        const checks = [
            fs.existsSync(path.join(dir, 'SPEC.txt')),
            fs.existsSync(path.join(dir, 'asset_image.png')),
            fs.existsSync(path.join(dir, 'photorealistic.png')),
            fs.existsSync(path.join(dir, 'backstory.mp3')),
            fs.existsSync(path.join(dir, 'presentation.html'))
        ];
        const completed = checks.filter(Boolean).length;
        const status = completed === 5 ? `${c.green}✅ komplett${c.reset}`
                     : completed === 0 ? `${c.red}❌ tom${c.reset}`
                     : `${c.yellow}⚠️  ${completed}/5 steg${c.reset}`;
        console.log(`  ${name}  ${status}`);
    }
    console.log('');

    const name = await ask(rl, `${c.gold}Vilken asset ska fortsättas? (namn eller Enter för att avbryta)${c.reset}`);
    if (!name) return;
    if (!assets.includes(name)) {
        console.log(`${c.red}Asset "${name}" finns inte.${c.reset}\n`);
        return;
    }

    // Hitta vilka steg som saknas
    const dir = path.join(OUTPUT_DIR, name);
    const hasFile = (f) => fs.existsSync(path.join(dir, f));
    const needs = [];
    if (!hasFile('backstory.txt') || !hasFile('hint.txt')) needs.push('01');
    if (!hasFile('SPEC.txt')) needs.push('02');
    if (!hasFile('image_prompt.txt')) needs.push('03');
    if (!hasFile('asset_image.png')) needs.push('04');
    if (!hasFile('photorealistic.png')) needs.push('05');
    if (!hasFile('backstory.mp3')) needs.push('06');
    if (!hasFile('presentation.html')) needs.push('07');
    if (needs.length === 0) {
        console.log(`\n${c.green}Alla lokala steg är klara! Vill du deploya?${c.reset}\n`);
        const ans = await ask(rl, `${c.gold}Deploya nu? (j/N)${c.reset}`);
        if (ans.toLowerCase() === 'j') needs.push('08');
    }

    if (needs.length === 0) return;

    console.log(`\n${c.cyan}Kör saknade steg: ${needs.join(', ')}${c.reset}\n`);

    try {
        const onlyArg = `--only=${needs.join(',')}`;
        const child = spawn('node', ['src/pipeline.js', `"${name}"`, onlyArg, `--name="${name}"`], {
            stdio: 'inherit',
            cwd: PROJECT_ROOT
        });
        await new Promise((res, rej) => {
            child.on('close', code => code === 0 ? res() : rej(new Error(`kod ${code}`)));
        });
        console.log(`\n${c.green}${c.bold}🎉 KLART!${c.reset}\n`);
    } catch (err) {
        console.error(`\n${c.red}${c.bold}❌ MISSLYCKADES: ${err.message}${c.reset}\n`);
    }
}

async function main() {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    printBanner();
    printEnvStatus();

    const hint = await ask(rl, `${c.gold}💭 Hint (beskriv assetten)${c.reset}`);

    if (!hint) {
        console.log(`\n${c.yellow}Ingen hint angiven. Vill du fortsätta en befintlig asset?${c.reset}\n`);
        await continueAsset(rl);
        rl.close();
        return;
    }

    console.log(`\n${c.cyan}═══════════════════════════════════════════════════════════════${c.reset}`);
    console.log(`${c.gold}  Kör hela kedjan för:${c.reset} ${c.bold}${hint}${c.reset}`);
    console.log(`${c.dim}  Steg: 01 → 02 → 03 → 04 → 05 → 06 → 07 → 08 → 09${c.reset}`);
    console.log(`${c.cyan}═══════════════════════════════════════════════════════════════${c.reset}\n`);

    try {
        await runPipeline(hint);
        console.log(`\n${c.green}${c.bold}🎉 KLART! Öppna output/<asset>/presentation.html${c.reset}\n`);
    } catch (err) {
        console.error(`\n${c.red}${c.bold}❌ PIPELINE MISSLYCKADES: ${err.message}${c.reset}`);
        console.log(`\n${c.yellow}Vissa steg kan ha misslyckats. Vill du fortsätta?${c.reset}\n`);
        await continueAsset(rl);
    }

    rl.close();
}

main().catch(err => {
    console.error(`\n${c.red}${c.bold}FATAL:${c.reset} ${err.message}`);
    process.exit(1);
});
