/**
 * secrets.js - Central loader for .env
 *
 * ENDA platsen som läser .env-filen.
 * Alla andra moduler importerar get()/require() härifrån.
 *
 * Design:
 *   - Lazy load (läser .env första gången, cachar)
 *   - Fail loud om nyckel saknas (require())
 *   - Soft fallback till process.env (get())
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// .env ligger i projekt-roten, två nivåer upp från src/lib/
const ENV_PATH = path.resolve(__dirname, '..', '..', '.env');

let _cache = null;

function parseEnvFile(content) {
    const env = {};
    for (const line of content.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eq = trimmed.indexOf('=');
        if (eq === -1) continue;
        const key = trimmed.slice(0, eq).trim();
        let value = trimmed.slice(eq + 1).trim();
        // Ta bort citattecken om de finns
        if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1);
        }
        env[key] = value;
    }
    return env;
}

function loadEnv() {
    if (_cache) return _cache;
    if (!fs.existsSync(ENV_PATH)) {
        throw new Error(`.env not found at ${ENV_PATH}\n` +
            `Kopiera .env.example till .env och fyll i nycklar.`);
    }
    const content = fs.readFileSync(ENV_PATH, 'utf8');
    _cache = parseEnvFile(content);
    return _cache;
}

/**
 * Hämta en nyckel - returnerar undefined om den saknas.
 * @param {string} key
 * @returns {string|undefined}
 */
export function get(key) {
    const env = loadEnv();
    return env[key] || process.env[key];
}

/**
 * Hämta en nyckel - kastar fel om den saknas.
 * @param {string} key
 * @returns {string}
 */
export function require(key) {
    const value = get(key);
    if (!value) {
        throw new Error(`Required key "${key}" not found in .env or environment.`);
    }
    return value;
}

/**
 * Hämta flera nycklar på en gång.
 * @param  {...string} keys
 * @returns {Object}
 */
export function getMany(...keys) {
    const result = {};
    for (const key of keys) {
        result[key] = get(key);
    }
    return result;
}

/**
 * Hämta alla nycklar (för debugging, INTE i produktion).
 */
export function all() {
    return { ...loadEnv() };
}

/**
 * Visa vilka nycklar som är satta (utan värden).
 * Bra för diagnostik.
 */
export function keysStatus() {
    const env = loadEnv();
    const status = {};
    for (const [k, v] of Object.entries(env)) {
        status[k] = v ? '✓' : '✗';
    }
    return status;
}

// Export path för debugging
export const ENV_FILE_PATH = ENV_PATH;