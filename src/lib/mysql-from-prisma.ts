/** Parse Prisma MySQL schema and add any missing tables/columns (MariaDB + MySQL 8). */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const SCALARS = new Set(['String', 'Boolean', 'Int', 'DateTime', 'Float', 'BigInt', 'Decimal', 'Bytes', 'Json']);

export function isMysqlSchemaGapError(err: unknown): boolean {
  const code = err && typeof err === 'object' && 'code' in err ? String((err as { code?: string }).code) : '';
  const msg = err instanceof Error ? err.message : String(err);
  return (
    code === 'P2021' ||
    code === 'P2022' ||
    /unknown column/i.test(msg) ||
    /er_bad_field_error/i.test(msg) ||
    /doesn't exist/i.test(msg) ||
    /does not exist/i.test(msg) ||
    /no such table/i.test(msg)
  );
}

export function findMysqlSchemaFile(): string | null {
  const starts = [process.cwd(), process.env.PWD, process.env.INIT_CWD];
  try {
    if (process.argv[1]) starts.push(dirname(process.argv[1]));
  } catch {
    /* ignore */
  }
  const files: string[] = [];
  const seen = new Set<string>();
  for (const start of starts) {
    if (!start) continue;
    let cur = start;
    for (let i = 0; i < 6; i++) {
      if (seen.has(cur)) break;
      seen.add(cur);
      files.push(join(cur, 'prisma', 'schema.mysql.prisma'));
      files.push(join(cur, 'schema.mysql.prisma'));
      const parent = dirname(cur);
      if (parent === cur) break;
      cur = parent;
    }
  }
  for (const p of files) {
    if (existsSync(p)) return p;
  }
  return null;
}

export function readMysqlSchemaText(): string | null {
  const p = findMysqlSchemaFile();
  if (!p) return null;
  return readFileSync(p, 'utf8');
}

export type MysqlColumnMap = Record<string, Record<string, string>>;

type SqlClient = {
  $executeRawUnsafe: (sql: string, ...values: unknown[]) => Promise<unknown>;
  $queryRawUnsafe: <T = unknown>(sql: string, ...values: unknown[]) => Promise<T>;
};

export function parsePrismaMysqlColumns(schemaText: string): MysqlColumnMap {
  const enums = new Set<string>();
  const modelNames: string[] = [];
  for (const m of schemaText.matchAll(/^enum\s+([A-Za-z0-9_]+)/gm)) enums.add(m[1]);
  for (const m of schemaText.matchAll(/^model\s+([A-Za-z0-9_]+)/gm)) modelNames.push(m[1]);
  const models = new Set(modelNames);
  const out: MysqlColumnMap = {};

  const blocks = schemaText.split(/model\s+/).slice(1);
  for (const block of blocks) {
    const name = block.match(/^([A-Za-z0-9_]+)/)?.[1];
    if (!name) continue;
    const body = block.slice(block.indexOf('{') + 1, block.lastIndexOf('}'));
    const cols: Record<string, string> = {};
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

function mysqlDefForField(type: string, line: string, isEnum: boolean): string {
  const optional = line.includes('?');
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
    if (dbText) {
      const t = dbText[1].toUpperCase();
      sqlType = t === 'TEXT' ? 'TEXT' : t;
    } else if (dbVarChar) sqlType = `VARCHAR(${dbVarChar[1]})`;
    else sqlType = 'VARCHAR(191)';
  }

  const defMatch = line.match(/@default\(([^)]*)\)/);
  let defaultSql = '';
  if (defMatch) {
    const raw = defMatch[1].trim();
    if (raw === 'true') defaultSql = ' DEFAULT 1';
    else if (raw === 'false') defaultSql = ' DEFAULT 0';
    else if (raw.startsWith('now()')) defaultSql = ' DEFAULT CURRENT_TIMESTAMP(3)';
    else if (/^".*"$/.test(raw) || /^'.*'$/.test(raw)) defaultSql = ` DEFAULT '${raw.slice(1, -1).replace(/'/g, "''")}'`;
    else if (/^-?\d+(\.\d+)?$/.test(raw)) defaultSql = ` DEFAULT ${raw}`;
  }

  if (optional) return `${sqlType} NULL`;
  if (defaultSql) return `${sqlType} NOT NULL${defaultSql}`;
  return `${sqlType} NOT NULL`;
}

export function alterColumnDef(def: string): string {
  if (/\bNULL\b/.test(def) && !/\bNOT NULL\b/.test(def)) return def;
  if (/\bDEFAULT\b/i.test(def)) return def;
  if (/\bDATETIME\b/i.test(def)) return `${def} DEFAULT CURRENT_TIMESTAMP(3)`;
  if (/\b(TINYINT|INT|BIGINT|DOUBLE|DECIMAL|FLOAT)\b/i.test(def)) return `${def} DEFAULT 0`;
  return `${def} DEFAULT ''`;
}

export function createTableSql(table: string, cols: Record<string, string>): string {
  const lines = Object.entries(cols).map(([name, def]) => `      \`${name}\` ${def}`);
  const pk = cols.id ? ',\n      PRIMARY KEY (`id`)' : '';
  return `CREATE TABLE IF NOT EXISTS \`${table}\` (
${lines.join(',\n')}${pk}
    ) DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_unicode_ci`;
}

export async function applyMysqlSchema(
  prisma: SqlClient,
  columns: MysqlColumnMap,
): Promise<{ errors: number; added: number }> {
  let errors = 0;
  let added = 0;
  for (const [table, cols] of Object.entries(columns)) {
    try {
      await prisma.$executeRawUnsafe(createTableSql(table, cols));
    } catch (err) {
      console.warn('[mysql-schema] CREATE skipped', table, err);
    }

    let existing = new Set<string>();
    try {
      const rows = await prisma.$queryRawUnsafe<Array<{ Field?: string }>>(`SHOW COLUMNS FROM \`${table}\``);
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
