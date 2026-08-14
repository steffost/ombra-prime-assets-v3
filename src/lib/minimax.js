/**
 * minimax.js - MiniMax API wrapper
 *
 * Används för: textgenerering (backstory, spec), bildgenerering,
 * röstkloning, mm.
 *
 * Specifikt endpoint vi använder: Anthropic-kompatibelt messages-API.
 */

import * as secrets from './secrets.js';

const API_URL = 'https://api.minimax.io/anthropic/v1/messages';
const DEFAULT_MODEL = 'claude-3-5-sonnet-20241022';

/**
 * Anropa MiniMax med en prompt.
 * @param {Object} options
 * @param {string} options.system - System prompt
 * @param {string} options.user - User prompt
 * @param {string} [options.model] - Model (default: claude-3-5-sonnet)
 * @param {number} [options.maxTokens=4096]
 * @returns {Promise<string>} Response text
 */
export async function call({ system, user, model = DEFAULT_MODEL, maxTokens = 4096 }) {
    const apiKey = secrets.require('MINIMAX_API_KEY');

    const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
            'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
            model,
            max_tokens: maxTokens,
            system,
            messages: [{ role: 'user', content: user }]
        })
    });

    if (!response.ok) {
        const err = await response.text();
        throw new Error(`MiniMax API error ${response.status}: ${err}`);
    }

    const data = await response.json();
    return data.content?.[0]?.text || '';
}

/**
 * Hjälpfunktion: anropa med en kort system+user och returnera text.
 */
export async function generate(system, user, opts = {}) {
    return call({ system, user, ...opts });
}

export { API_URL, DEFAULT_MODEL };