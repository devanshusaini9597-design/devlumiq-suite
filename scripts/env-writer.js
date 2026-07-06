/**
 * Read / merge / write KEY=value lines in .env files.
 */
const fs = require('fs');

const PLACEHOLDER_RE =
  /^(REPLACE_WITH|generate-with|change-this|sk_live|pk_live|whsec_|price_|smtp\.yourprovider)/i;

function parseEnv(content) {
  const map = new Map();
  for (const line of content.split('\n')) {
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    map.set(m[1], v);
  }
  return map;
}

function serializeEnv(map, originalContent) {
  const lines = originalContent.split('\n');
  const written = new Set();
  const out = [];

  for (const line of lines) {
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=/);
    if (m && map.has(m[1])) {
      out.push(`${m[1]}="${escapeEnv(map.get(m[1]))}"`);
      written.add(m[1]);
    } else {
      out.push(line);
    }
  }

  for (const [key, value] of map.entries()) {
    if (!written.has(key)) {
      out.push(`${key}="${escapeEnv(value)}"`);
    }
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
}

function escapeEnv(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function isPlaceholder(value) {
  if (!value || !value.trim()) return true;
  return PLACEHOLDER_RE.test(value.trim());
}

/**
 * Merge updates into env file. Creates from examplePath if dest missing.
 * Only overwrites keys when current value is empty/placeholder or forceKeys includes key.
 */
function mergeEnvFile({ destPath, examplePath, updates, forceKeys = [] }) {
  if (!fs.existsSync(destPath) && fs.existsSync(examplePath)) {
    fs.copyFileSync(examplePath, destPath);
  }
  if (!fs.existsSync(destPath)) {
    fs.writeFileSync(destPath, '');
  }

  const original = fs.readFileSync(destPath, 'utf8');
  const map = parseEnv(original);

  for (const [key, value] of Object.entries(updates)) {
    const current = map.get(key);
    const force = forceKeys.includes(key);
    if (force || current === undefined || isPlaceholder(current)) {
      map.set(key, value);
    }
  }

  fs.writeFileSync(destPath, serializeEnv(map, original));
}

module.exports = { mergeEnvFile, isPlaceholder, parseEnv };
