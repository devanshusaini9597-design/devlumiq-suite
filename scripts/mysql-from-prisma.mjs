/**
 * Parse Prisma MySQL schema into CREATE TABLE + missing-column ALTER defs.
 * Shared by coverage tests (this file) and mirrored in src/lib/mysql-from-prisma.ts.
 */

const SCALARS = new Set(['String', 'Boolean', 'Int', 'DateTime', 'Float', 'BigInt', 'Decimal', 'Bytes', 'Json']);

export function parsePrismaMysqlColumns(schemaText) {
  const enums = new Set();
  const modelNames = [];
  for (const m of schemaText.matchAll(/^enum\s+([A-Za-z0-9_]+)/gm)) enums.add(m[1]);
  for (const m of schemaText.matchAll(/^model\s+([A-Za-z0-9_]+)/gm)) modelNames.push(m[1]);
  const models = new Set(modelNames);
  /** @type {Record<string, Record<string, string>>} */
  const out = {};

  const blocks = schemaText.split(/model\s+/).slice(1);
  for (const block of blocks) {
    const name = block.match(/^([A-Za-z0-9_]+)/)?.[1];
    if (!name) continue;
    const body = block.slice(block.indexOf('{') + 1, block.lastIndexOf('}'));
    const cols = {};
    for (const raw of body.split('\n')) {
      const line = raw.replace(/\/\/.*$/, '').trim();
      if (!line || line.startsWith('@@') || line.startsWith('@') || line.includes('@relation')) continue;
      const m = line.match(/^([A-Za-z0-9_]+)\s+([A-Za-z0-9_]+)(\[\])?(\?)?/);
      if (!m) continue;
      const [, field, type, arr] = m;
      if (arr) continue;
      if (models.has(type)) continue;
      if (!SCALARS.has(type) && !enums.has(type)) continue;
      cols[field] = mysqlDefForField(type, line, enums.has(type));
    }
    if (Object.keys(cols).length) out[name] = cols;
  }
  return out;
}

function mysqlDefForField(type, line, isEnum) {
  const optional = /\w+\s+[A-Za-z0-9_]+\[\s*\]?\s*\?/.test(line) || /\?\s/.test(line) || line.includes('?');
  const dbText = /@db\.(LongText|MediumText|TinyText|Text)\b/i.exec(line);
  const dbVarChar = /@db\.VarChar\(\s*(\d+)\s*\)/i.exec(line);
  const dbDecimal = /@db\.Decimal\(\s*(\d+)\s*,\s*(\d+)\s*\)/i.exec(line);

  let sqlType = 'VARCHAR(191)';
  if (isEnum) sqlType = 'VARCHAR(191)';
  else if (type === 'Boolean') sqlType = 'TINYINT(1)';
  else if (type === 'Int') sqlType = 'INT';
  else if (type === 'BigInt') sqlType = 'BIGINT';
  else if (type === 'Float') sqlType = 'DOUBLE';
  else if (type === 'Decimal') sqlType = dbDecimal ? `DECIMAL(${dbDecimal[1]},${dbDecimal[2]})` : 'DECIMAL(65,30)';
  else if (type === 'DateTime') sqlType = 'DATETIME(3)';
  else if (type === 'Bytes') sqlType = 'LONGBLOB';
  else if (type === 'Json') sqlType = 'TEXT';
  else if (type === 'String') {
    if (dbText) sqlType = dbText[1].toUpperCase() === 'TEXT' ? 'TEXT' : dbText[1].toUpperCase();
    else if (dbVarChar) sqlType = `VARCHAR(${dbVarChar[1]})`;
    else sqlType = 'VARCHAR(191)';
  }

  const defMatch = line.match(/@default\(([^)]*)\)/);
  let defaultSql = '';
  if (defMatch) {
    const raw = defMatch[1].trim();
    if (raw === 'true') defaultSql = ' DEFAULT 1';
    else if (raw === 'false') defaultSql = ' DEFAULT 0';
    else if (raw === 'now()' || raw === 'now().now()') defaultSql = ' DEFAULT CURRENT_TIMESTAMP(3)';
    else if (/^".*"$/.test(raw) || /^'.*'$/.test(raw)) defaultSql = ` DEFAULT '${raw.slice(1, -1).replace(/'/g, "''")}'`;
    else if (/^-?\d+(\.\d+)?$/.test(raw)) defaultSql = ` DEFAULT ${raw}`;
  }

  if (optional) return `${sqlType} NULL`;
  if (defaultSql) return `${sqlType} NOT NULL${defaultSql}`;
  return `${sqlType} NOT NULL`;
}

/** ALTER-safe: NOT NULL columns get a default so existing rows do not block ADD COLUMN. */
export function alterColumnDef(def) {
  if (/\bNULL\b/.test(def) && !/\bNOT NULL\b/.test(def)) return def;
  if (/\bDEFAULT\b/i.test(def)) return def;
  if (/\bDATETIME\b/i.test(def)) return `${def} DEFAULT CURRENT_TIMESTAMP(3)`;
  if (/\b(TINYINT|INT|BIGINT|DOUBLE|DECIMAL|FLOAT)\b/i.test(def)) return `${def} DEFAULT 0`;
  return `${def} DEFAULT ''`;
}

export function createTableSql(table, cols) {
  const lines = Object.entries(cols).map(([name, def]) => `      \`${name}\` ${def}`);
  return `CREATE TABLE IF NOT EXISTS \`${table}\` (
${lines.join(',\n')},
      PRIMARY KEY (\`id\`)
    ) DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_unicode_ci`;
}

export function extractTsColumnMap(tsSource, exportName = 'MYSQL_LANDING_COLUMNS') {
  const start = tsSource.indexOf(`export const ${exportName}`);
  if (start < 0) throw new Error(`missing ${exportName}`);
  const brace = tsSource.indexOf('{', start);
  let depth = 0;
  let end = brace;
  for (let i = brace; i < tsSource.length; i++) {
    const ch = tsSource[i];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  const objText = tsSource.slice(brace, end + 1);
  // Keys are unquoted identifiers; wrap for JSON-ish eval via Function
  const js = objText
    .replace(/\/\/[^\n]*/g, '')
    .replace(/(\w+)\s*:/g, '"$1":');
  return Function(`"use strict"; return (${js});`)();
}

export function missingColumns(prismaCols, ensureCols) {
  const missing = [];
  for (const [model, fields] of Object.entries(prismaCols)) {
    const got = ensureCols[model] || {};
    for (const field of Object.keys(fields)) {
      if (!(field in got)) missing.push(`${model}.${field}`);
    }
  }
  return missing;
}

/** Live ALTER/CREATE against an already-running MySQL. Does not restart Node. */
export async function applyMysqlSchema(prisma, columns) {
  let errors = 0;
  let added = 0;
  for (const [table, cols] of Object.entries(columns)) {
    try {
      await prisma.$executeRawUnsafe(createTableSql(table, cols));
    } catch (err) {
      console.warn('[mysql-schema] CREATE skipped', table, err);
    }

    let existing = new Set();
    try {
      const rows = await prisma.$queryRawUnsafe(`SHOW COLUMNS FROM \`${table}\``);
      existing = new Set((rows || []).map((r) => String(r.Field || '')));
    } catch (err) {
      console.warn('[mysql-schema] SHOW COLUMNS skipped', table, err);
      errors += 1;
      continue;
    }

    for (const [col, def] of Object.entries(cols)) {
      if (col === 'id' || existing.has(col)) continue;
      const sql = `ALTER TABLE \`${table}\` ADD COLUMN \`${col}\` ${alterColumnDef(def)}`;
      try {
        await prisma.$executeRawUnsafe(sql);
        added += 1;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/duplicate column/i.test(msg)) continue;
        console.warn('[mysql-schema] ADD COLUMN skipped', table, col, err);
        errors += 1;
      }
    }
  }
  return { errors, added };
}
