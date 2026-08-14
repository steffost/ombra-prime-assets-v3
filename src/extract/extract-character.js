/**
 * extract-character.js - Steg 10: Extrahera karaktärer till World Bible
 *
 * Input:  output/<asset_name>/backstory.txt
 * Output: world_bible/characters/{male,female,robots}/generated_characters_*.xml
 *
 * Använder: MiniMax
 */

import * as secrets from '../lib/secrets.js';
import * as ai from '../lib/minimax.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

function escapeXml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

async function findCharacters(backstory) {
    const system = `You are a character extractor for Ombra Prime.
Read the backstory and find characters (people, robots, AIs).

CRITICAL: All field values MUST be in English.
Character names must be in their canonical English form.

Output JSON only:
{
    "characters": [
        {
            "name": "...",
            "type": "human|robot|ai",
            "role": "researcher|engineer|logbook-keeper|...etc",
            "age": 30,
            "personality": "brief description",
            "first_appearance": "<asset_name>"
        }
    ]
}

If no characters found, return {"characters": []}.`;

    return await ai.generate(system, backstory, { maxTokens: 1000 });
}

function charFilePath(wbDir, type) {
    const folder = type === 'robot' ? 'robots'
        : type === 'female' || type === 'male' ? type + 's'
        : 'neutral';
    const filename = `generated_characters_${folder.replace(/s$/, '')}.xml`;
    const dir = path.join(wbDir, 'characters', folder);

    // Mappar till befintliga filnamn i World Bible
    const existing = {
        'female': 'generated_characters_female.xml',
        'male': 'generated_characters_male.xml',
        'robot': 'generated_characters_robots.xml'
    };

    let actualFolder = folder;
    let actualFilename = existing[type] || filename;

    if (type === 'female') actualFolder = 'female';
    if (type === 'male') actualFolder = 'male';
    if (type === 'robot') actualFolder = 'robots';

    return path.join(wbDir, 'characters', actualFolder, actualFilename);
}

function ensureCharFile(filePath) {
    const dir = path.dirname(filePath);
    fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(filePath)) {
        const initial = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Ombra Prime Generated Characters -->
<characters>
</characters>
`;
        fs.writeFileSync(filePath, initial);
    }
}

function addCharacterToXml(filePath, char, assetName) {
    let content = fs.readFileSync(filePath, 'utf8');
    const charXml = `
    <character id="${escapeXml(char.name)}" type="${escapeXml(char.type)}">
        <name>${escapeXml(char.name)}</name>
        <role>${escapeXml(char.role)}</role>
        <age>${char.age || 'unknown'}</age>
        <personality>${escapeXml(char.personality)}</personality>
        <first_appearance>${escapeXml(assetName)}</first_appearance>
        <created>${new Date().toISOString()}</created>
    </character>`;
    content = content.replace('</characters>', `${charXml}\n</characters>`);
    fs.writeFileSync(filePath, content);
}

export async function run(assetName) {
    console.log('\n[STEP 10] 👤 Extraherar karaktärer...');

    const backstoryPath = path.join(PROJECT_ROOT, 'output', assetName, 'backstory.txt');
    const backstory = fs.readFileSync(backstoryPath, 'utf8');

    const wbDir = secrets.require('WORLD_BIBLE_DIR');

    const response = await findCharacters(backstory);
    let characters = [];
    try {
        const cleaned = response.replace(/```json\n?|\n?```/g, '').trim();
        characters = JSON.parse(cleaned).characters || [];
    } catch (e) {
        console.warn('  ⚠️ Kunde inte parsa karaktärsdata');
        return { characters: [] };
    }

    console.log(`  ✓ Hittade ${characters.length} karaktär(er)`);

    for (const char of characters) {
        let fileType = char.type === 'robot' || char.type === 'ai' ? 'robot'
            : char.type === 'female' ? 'female'
            : 'male';

        const filePath = charFilePath(wbDir, fileType);
        ensureCharFile(filePath);
        addCharacterToXml(filePath, char, assetName);
        console.log(`    → ${char.name} (${char.role}) → ${path.basename(filePath)}`);
    }

    return { characters };
}

// CLI-anrop
if (import.meta.url === `file://${process.argv[1]}`) {
    const assetName = process.argv[2];
    if (!assetName) {
        console.log('Usage: node extract-character.js <asset_name>');
        process.exit(1);
    }
    run(assetName).catch(err => {
        console.error('❌ Error:', err.message);
        process.exit(1);
    });
}