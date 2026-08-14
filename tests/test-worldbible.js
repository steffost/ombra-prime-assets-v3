#!/usr/bin/env node
/**
 * Test av den nya World Bible-sampling-funktionen
 * Kör 3 gånger för att visa variation
 */

import * as secrets from '../src/lib/secrets.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { sampleFileContent } from '../src/steps/01-backstory.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

const wbDir = secrets.require('WORLD_BIBLE_DIR');
const files = fs.readdirSync(wbDir).filter(f => f.endsWith('.xml') || f.endsWith('.md'));

console.log('🧪 Test av World Bible-sampling (3 körningar)\n');

for (let run = 1; run <= 3; run++) {
    console.log(`\n${'═'.repeat(75)}`);
    console.log(`📋 KÖRNING #${run}`);
    console.log('═'.repeat(75));
    console.log(`${'FIL'.padEnd(42)} ${'STORLEK'.padStart(7)} ${'SAMPLAD'.padStart(7)}  STRATEGI`);
    console.log('-'.repeat(75));

    let totalOriginal = 0;
    let totalSampled = 0;
    for (const file of files) {
        const fullPath = path.join(wbDir, file);
        const text = fs.readFileSync(fullPath, 'utf8');
        const sampled = sampleFileContent(file, text);

        totalOriginal += text.length;
        totalSampled += sampled.length;

        let strategy = 'unknown';
        if (sampled.includes('STRATEGY:')) {
            const m = sampled.match(/STRATEGY: ([^)]+)\]/);
            strategy = m ? m[1].substring(0, 35) : '?';
        } else if (text.length === sampled.length) {
            strategy = 'FULL CONTENT';
        } else if (sampled.includes('FULL CONTENT')) {
            strategy = 'FULL CONTENT (med marker)';
        }

        console.log(`${file.padEnd(42)} ${String(text.length).padStart(5)} ch ${String(sampled.length).padStart(5)} ch  ${strategy}`);
    }
    console.log('-'.repeat(75));
    console.log(`${'TOTAL'.padEnd(42)} ${String(totalOriginal).padStart(5)} ch ${String(totalSampled).padStart(5)} ch  ${Math.round(totalSampled*100/totalOriginal)}% av original`);
}

console.log('\n\n💡 Varje körning ger SLUMPAD strategi för stora filer → mer variation!');