import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const patterns = [
  ['Supabase secret key', /sb_secret_[A-Za-z0-9_-]{16,}/],
  ['private key', /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/],
  ['GitHub token', /(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/],
  ['AWS access key', /(?:AKIA|ASIA)[A-Z0-9]{16}/],
];

function scan(content, location) {
  for (const [label, pattern] of patterns) {
    if (pattern.test(content)) throw new Error(`${label} pattern found in ${location}`);
  }

  const tokens = content.matchAll(/eyJ[A-Za-z0-9_-]+\.([A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+/g);
  for (const [, payload] of tokens) {
    let claims;
    try {
      claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    } catch {
      continue;
    }
    if (claims?.role === 'service_role') throw new Error(`Supabase service-role token found in ${location}`);
  }
}

function walk(root) {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name);
    if (entry.isDirectory()) return walk(path);
    if (!entry.isFile()) throw new Error('Unexpected non-regular file in Pages artifact');
    return [path];
  });
}

if (process.argv[2] === 'source') {
  const command = (...args) => execFileSync('git', args, { encoding: 'utf8' });
  const paths = command('ls-files', '-z').split('\0').filter(Boolean);
  for (const path of paths) scan(readFileSync(path, 'utf8'), path);
  const objects = command('rev-list', '--objects', '--all').trim().split('\n');
  for (const entry of objects) {
    const [id] = entry.split(' ');
    if (command('cat-file', '-t', id).trim() === 'blob') {
      scan(command('cat-file', 'blob', id), `Git blob ${id}`);
    }
  }
  console.log(`Scanned ${paths.length} tracked paths and ${objects.length} reachable Git objects.`);
} else if (process.argv[2] === 'pages') {
  const root = 'dist';
  const files = walk(root).sort();
  const verificationFile = 'googlec66dc41588e5636f.html';
  const origin = 'https://zypktglwwesoqslbprbq.supabase.co';
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  if (!readFileSync(join(root, verificationFile)).equals(readFileSync(join('public', verificationFile)))) {
    throw new Error('Google verification file differs from source');
  }
  if (!html.includes(`connect-src 'self' ${origin};`) ||
      !html.includes("script-src 'self';") ||
      !html.includes("form-action 'none';") ||
      !html.includes('name="referrer" content="no-referrer"')) {
    throw new Error('Expected Pages security policy is absent');
  }
  const references = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(([, url]) => url);
  const local = references.filter((url) => url.startsWith('/MemoryFlow/'));
  const allowedExternal = /^https:\/\/(?:fonts\.gstatic\.com\/?$|fonts\.googleapis\.com(?:\/?$|\/css2\?))/;
  if (!local.includes('/MemoryFlow/favicon.svg') ||
      !local.some((url) => /assets\/[^/]+\.js$/.test(url)) ||
      !local.some((url) => /assets\/[^/]+\.css$/.test(url)) ||
      references.some((url) => !local.includes(url) && !allowedExternal.test(url))) {
    throw new Error('Unexpected Pages resource references');
  }
  for (const url of local) {
    if (!files.includes(join(root, url.slice('/MemoryFlow/'.length)))) {
      throw new Error('Missing resource referenced from Pages HTML');
    }
  }
  for (const path of files) {
    if (!/^(?:index\.html|favicon\.svg|googlec66dc41588e5636f\.html|assets\/[\w.-]+\.(?:js|css))$/.test(relative(root, path))) {
      throw new Error('Unexpected file in Pages artifact');
    }
    const content = readFileSync(path);
    scan(content.toString('utf8'), relative(root, path));
    console.log(`${createHash('sha256').update(content).digest('hex')}  ${path}`);
  }
} else {
  throw new Error('Select source or pages verification');
}
