/**
 * github.js - GitHub API wrapper
 *
 * Fixar problemet att GitHub-token var inbakad i git remote URL.
 * Nu används token via .env istället.
 */

import * as secrets from './secrets.js';
import https from 'https';
import fs from 'fs';
import path from 'path';

/**
 * Skapa en fil i GitHub-repot.
 * @param {Object} options
 * @param {string} options.repo - t.ex. "steffost/assets"
 * @param {string} options.path - Sökväg i repot
 * @param {string|Buffer} options.content - Filinnehåll
 * @param {string} options.message - Commit-meddelande
 * @param {string} [options.branch='main']
 */
export async function putFile({ repo, path: filePath, content, message, branch = 'main' }) {
    const token = secrets.require('GITHUB_TOKEN');
    const [owner, repoName] = repo.split('/');

    const contentBase64 = Buffer.isBuffer(content)
        ? content.toString('base64')
        : Buffer.from(content).toString('base64');

    // Hämta SHA för befintlig fil (krävs av GitHub för uppdateringar)
    let sha = null;
    try {
        const existing = await getFile({ repo, path: filePath, ref: branch });
        if (existing) sha = existing.sha;
    } catch (e) {
        // Ignorera - fil finns antagligen inte
    }

    return new Promise((resolve, reject) => {
        const payload = {
            message,
            content: contentBase64,
            branch
        };
        if (sha) payload.sha = sha;

        const body = JSON.stringify(payload);

        const req = https.request({
            hostname: 'api.github.com',
            port: 443,
            path: `/repos/${owner}/${repoName}/contents/${filePath}`,
            method: 'PUT',
            headers: {
                'Authorization': `token ${token}`,
                'User-Agent': 'ombra-prime-assets-v2',
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(body)
            }
        }, (res) => {
            let chunks = '';
            res.on('data', (c) => chunks += c);
            res.on('end', () => {
                try {
                    const data = JSON.parse(chunks);
                    if (res.statusCode >= 400) {
                        reject(new Error(`GitHub API ${res.statusCode}: ${data.message}`));
                    } else {
                        resolve(data);
                    }
                } catch (e) {
                    reject(new Error(`GitHub API parse error: ${chunks.substring(0, 200)}`));
                }
            });
        });
        req.on('error', reject);
        req.write(body);
        req.end();
    });
}

/**
 * Hämta en fil från GitHub-repot.
 */
export async function getFile({ repo, path: filePath, ref = 'main' }) {
    const token = secrets.require('GITHUB_TOKEN');
    const [owner, repoName] = repo.split('/');

    return new Promise((resolve, reject) => {
        const req = https.request({
            hostname: 'api.github.com',
            port: 443,
            path: `/repos/${owner}/${repoName}/contents/${filePath}?ref=${ref}`,
            method: 'GET',
            headers: {
                'Authorization': `token ${token}`,
                'User-Agent': 'ombra-prime-assets-v2',
                'Accept': 'application/vnd.github.v3+json'
            }
        }, (res) => {
            let chunks = '';
            res.on('data', (c) => chunks += c);
            res.on('end', () => {
                try {
                    const data = JSON.parse(chunks);
                    if (res.statusCode === 404) return resolve(null);
                    if (res.statusCode >= 400) {
                        reject(new Error(`GitHub API ${res.statusCode}: ${data.message}`));
                        return;
                    }
                    resolve({
                        content: Buffer.from(data.content, 'base64').toString('utf8'),
                        sha: data.sha,
                        path: data.path
                    });
                } catch (e) {
                    reject(e);
                }
            });
        });
        req.on('error', reject);
        req.end();
    });
}

/**
 * Pusha flera filer som ETT commit (kräver Git Data API - tree/commit).
 */
export async function commitFiles({ repo, files, message, branch = 'main' }) {
    // Förenklad version - loopar putFile för varje fil.
    // För prestanda: använd Git Data API istället.
    for (const file of files) {
        console.log(`  → ${file.path}`);
        await putFile({
            repo,
            path: file.path,
            content: file.content,
            message,
            branch
        });
    }
    console.log(`✓ ${files.length} filer pushade till ${repo}`);
}

/**
 * Verifiera att GitHub-token fungerar.
 */
export async function verifyToken() {
    const token = secrets.require('GITHUB_TOKEN');
    return new Promise((resolve, reject) => {
        const req = https.request({
            hostname: 'api.github.com',
            port: 443,
            path: '/user',
            method: 'GET',
            headers: {
                'Authorization': `token ${token}`,
                'User-Agent': 'ombra-prime-assets-v2'
            }
        }, (res) => {
            let chunks = '';
            res.on('data', (c) => chunks += c);
            res.on('end', () => {
                try {
                    const data = JSON.parse(chunks);
                    if (res.statusCode === 200) {
                        resolve({ ok: true, user: data.login });
                    } else {
                        resolve({ ok: false, status: res.statusCode, message: data.message });
                    }
                } catch (e) {
                    reject(e);
                }
            });
        });
        req.on('error', reject);
        req.end();
    });
}