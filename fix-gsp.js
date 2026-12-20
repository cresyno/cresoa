const fs = require('fs');
const path = require('path');

function walk(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) files.push(full);
  }
  return files;
}

function removeGSP(content) {
  const re = /export\s+(async\s+)?function\s+generateStaticParams\s*\([^)]*\)\s*\{/;
  const match = re.exec(content);
  if (!match) return null;
  const start = match.index;
  let pos = match.index + match[0].length;
  let depth = 1;
  while (pos < content.length && depth > 0) {
    const ch = content[pos];
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    pos++;
  }
  let end = pos;
  while (end < content.length && (content[end] === '\n' || content[end] === '\r')) end++;
  return content.slice(0, start) + content.slice(end);
}

const files = walk('app');
let fixed = 0;

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  const hasClient = content.includes("'use client'") || content.includes('"use client"');
  const hasGSP = /generateStaticParams/.test(content);
  if (hasClient && hasGSP) {
    const out = removeGSP(content);
    if (out !== null) {
      fs.writeFileSync(file, out);
      console.log('✅', file);
      fixed++;
    } else {
      console.log('⚠️  Manual check needed:', file);
    }
  }
}

console.log('\nFixed:', fixed, 'files');
