import fs from 'fs';

const content = fs.readFileSync('ats/src/lib/translations.ts', 'utf-8');
const re = /const\s+ja\s*:\s*Record<string,\s*string>\s*=\s*\{/;
const match = content.match(re);
if (match) {
  console.log('MATCH:', match[0]);
  const braceStart = match.index + match[0].length - 1;
  let depth = 1, pos = braceStart + 1;
  while (depth > 0 && pos < content.length) {
    if (content[pos] === '{') depth++;
    else if (content[pos] === '}') depth--;
    pos++;
  }
  const blockBody = content.substring(braceStart + 1, pos - 1);
  
  const keys = ['resources.badge', 'bgChecks.title', 'faq.badge', 'users.title', 'auditLog.title'];
  for (const k of keys) {
    const idx = blockBody.indexOf(`'${k}'`);
    console.log(`${k}:`, idx > -1 ? 'FOUND' : 'NOT FOUND');
    if (idx > -1) {
      console.log('  Value:', blockBody.substring(idx, idx + 60));
    }
  }
  console.log('Block length:', blockBody.length);
}
