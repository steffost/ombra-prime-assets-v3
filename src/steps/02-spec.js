/**
 * 02-spec.js - Steg 2: Generera SPEC.txt från backstory
 *
 * Input:  output/<asset_name>/backstory.txt
 * Output: output/<asset_name>/SPEC.txt
 *
 * Använder: MiniMax (via src/lib/minimax.js)
 */

import * as secrets from '../lib/secrets.js';
import * as ai from '../lib/minimax.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

/**
 * Reads the materials library and returns a condensed guide
 * with one representative material per category.
 * Used to encourage variety in the AI's material selection.
 */
function readMaterialsGuide() {
    const libraryPath = path.join(
        secrets.get('WORLD_BIBLE_DIR') || path.join(process.env.HOME, '.openclaw', 'workspace', 'ombra_world', 'world_bible'),
        'materials_library.xml'
    );

    if (!fs.existsSync(libraryPath)) {
        return null;
    }

    try {
        const xml = fs.readFileSync(libraryPath, 'utf8');
        // Simple regex-based parser (avoids adding XML dependency)
        const categories = [];
        const catRegex = /<category id="([^"]+)" name="([^"]+)"[^>]*>([\s\S]*?)<\/category>/g;
        let catMatch;
        while ((catMatch = catRegex.exec(xml)) !== null) {
            const catId = catMatch[1];
            const catName = catMatch[2];
            const catBody = catMatch[3];
            // Pick 2 examples per category
            const matRegex = /<material id="([^"]+)">\s*<name>([^<]+)<\/name>/g;
            const examples = [];
            let matMatch;
            while ((matMatch = matRegex.exec(catBody)) !== null && examples.length < 2) {
                examples.push(`${matMatch[1]} (${matMatch[2]})`);
            }
            if (examples.length > 0) {
                categories.push(`  - ${catName}: ${examples.join(', ')}`);
            }
        }
        return categories.join('\n');
    } catch (err) {
        return null;
    }
}

function readBackstory(assetName) {
    const path_ = path.join(PROJECT_ROOT, 'output', assetName, 'backstory.txt');
    return fs.readFileSync(path_, 'utf8');
}

async function generateSpec(backstory) {
    const materialsGuide = readMaterialsGuide();

    const system = `You are a technical specification writer for Ombra Prime universe assets.
Read the backstory and create a structured technical specification.

CRITICAL: All output MUST be in English. Section headers in English, all values in English.
Translate any non-English concepts from the backstory into English.

${materialsGuide ? `MATERIAL VARIETY (CRITICAL):
The asset must use 5-8 DIFFERENT materials from DIFFERENT categories.
Do NOT default to mycelium, fungus, or bio-organic materials for everything.
Mix categories. Each material should be from a different category when possible.

Available material categories (with examples):
${materialsGuide}

Pick materials that make PHYSICAL and CONTEXTUAL sense for the asset.
A navigation instrument needs metal, crystal, polymer. A biological interface needs
biological, polymer, optical. A hull needs metal, composite, insulation.` : ''}

Output format (exact):
NAME: [Asset Name in English]
NICKNAME: "[Short English nickname]"

SPECS:
- [Spec 1]
- [Spec 2]
...

VISUAL DESIGN:
- [Visual aspect 1]
- [Visual aspect 2]
...

MATERIALS:
- [Material 1 (use ID from library if possible)]
- [Material 2]
...

FUNCTION:
- [Function 1]
- [Function 2]
...

HISTORY:
- [Historical context 1]
- [Historical context 2]
...

Keep it detailed but concise. Focus on what's PHYSICAL and VISUAL.`;

    return await ai.generate(system, backstory, { maxTokens: 1500 });
}

export async function run(assetName) {
    console.log('\n[STEP 2] 📋 Genererar SPEC.txt...');

    const backstory = readBackstory(assetName);
    const spec = await generateSpec(backstory);

    const outputDir = path.join(PROJECT_ROOT, 'output', assetName);
    const specPath = path.join(outputDir, 'SPEC.txt');
    fs.writeFileSync(specPath, spec);

    console.log(`  ✓ SPEC sparad: ${specPath}`);
    return { specPath };
}

// CLI-anrop
if (import.meta.url === `file://${process.argv[1]}`) {
    const assetName = process.argv[2];
    if (!assetName) {
        console.log('Usage: node 02-spec.js <asset_name>');
        process.exit(1);
    }
    run(assetName).catch(err => {
        console.error('❌ Error:', err.message);
        process.exit(1);
    });
}