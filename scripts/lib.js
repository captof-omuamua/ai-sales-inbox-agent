// Shared helpers for the launcher scripts (cross-platform, no dependencies).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
// The n8n runtime (node_modules with n8n 2.50.8 + playwright-core) is shared with the sibling project and is never copied.
const RUNTIME = process.env.N8N_RUNTIME ? path.resolve(process.env.N8N_RUNTIME) : path.join(ROOT, '..', 'n8n-ai-workflows', 'runtime');
const SECRETS_FILE = process.env.SECRETS_FILE ? path.resolve(process.env.SECRETS_FILE) : path.join(ROOT, '..', 'secrets.env');

function parseEnvFile(file) {
  const env = {};
  if (!fs.existsSync(file)) return env;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (line.trim().startsWith('#')) continue;
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
  return env;
}
function loadEnv() { return { ...parseEnvFile(path.join(ROOT, '.env')), ...Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith('N8N_') || k.startsWith('APP_'))) }; }
// Secrets are read at run time from a file outside the repo. Values are never printed or written anywhere.
function loadSecrets() { return { ...parseEnvFile(SECRETS_FILE), ...Object.fromEntries(['GEMINI_API_KEY', 'HUBSPOT_TOKEN', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'].filter((k) => process.env[k]).map((k) => [k, process.env[k]])) }; }

function ensureEnv() {
  const file = path.join(ROOT, '.env');
  if (!fs.existsSync(file)) {
    const pw = crypto.randomBytes(9).toString('base64').replace(/[^A-Za-z0-9]/g, 'x') + 'Aa1';
    fs.writeFileSync(file, fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8').replace('change-me-Aa1', pw));
    console.log('created .env with a generated owner password');
  }
  return loadEnv();
}

// Environment for the n8n process. Host is "localhost" (not 127.0.0.1) because Google only accepts http redirect URIs on localhost.
function n8nEnv(env) {
  const port = env.N8N_PORT || '5679';
  return {
    ...process.env,
    N8N_USER_FOLDER: env.N8N_USER_FOLDER ? path.resolve(ROOT, env.N8N_USER_FOLDER) : path.join(ROOT, '.n8n'),
    N8N_PORT: port,
    N8N_LISTEN_ADDRESS: '127.0.0.1',
    N8N_HOST: 'localhost',
    N8N_PROTOCOL: 'http',
    N8N_EDITOR_BASE_URL: `http://localhost:${port}`,
    WEBHOOK_URL: `http://localhost:${port}/`,
    N8N_DIAGNOSTICS_ENABLED: 'false',
    N8N_VERSION_NOTIFICATIONS_ENABLED: 'false',
    N8N_PERSONALIZATION_ENABLED: 'false',
    N8N_TEMPLATES_ENABLED: 'false',
    N8N_HIRING_BANNER_ENABLED: 'false',
    N8N_RUNNERS_ENABLED: 'true',
    N8N_RUNNERS_BROKER_PORT: '5781', // default 5679 would collide with our editor port
    N8N_SECURE_COOKIE: 'false',
    N8N_RESTRICT_FILE_ACCESS_TO: ROOT,
    NODES_EXCLUDE: '[]', // enables the Execute Command node, used by workflow 01 to call lead-verify
    EXECUTIONS_DATA_SAVE_ON_SUCCESS: 'all',
    EXECUTIONS_DATA_SAVE_ON_ERROR: 'all',
    GENERIC_TIMEZONE: env.APP_TZ || 'UTC',
    TZ: env.APP_TZ || 'UTC',
  };
}
const n8nBin = path.join(RUNTIME, 'node_modules', 'n8n', 'bin', 'n8n');
const baseUrl = (env) => `http://localhost:${env.N8N_PORT || 5679}`;

module.exports = { ROOT, RUNTIME, SECRETS_FILE, parseEnvFile, loadEnv, loadSecrets, ensureEnv, n8nEnv, n8nBin, baseUrl };
