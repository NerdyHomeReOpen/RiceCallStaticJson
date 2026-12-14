const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const DIST = path.join(ROOT, 'dist');
const TMP = path.join(ROOT, 'dist.tmp');
const OLD = path.join(ROOT, 'dist.old');

// Cloudflare Pages reads _headers. App and Show read the translations cross-origin, so every file needs the CORS header.
const PAGES_HEADERS = ['/*', '  Access-Control-Allow-Origin: *', '  Cache-Control: public, max-age=600', ''].join('\n');

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function gitVersion() {
  if (process.env.CF_PAGES_COMMIT_SHA) return process.env.CF_PAGES_COMMIT_SHA.slice(0, 12);

  try {
    return execSync('git rev-parse --short=12 HEAD', { cwd: ROOT }).toString().trim();
  } catch {
    return 'unknown';
  }
}

function compareCodePoints(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function isPublished(entry) {
  if (entry.name.startsWith('.')) return false;
  return entry.isDirectory() || (entry.isFile() && entry.name.endsWith('.json'));
}

function readEntries(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter(isPublished)
    .sort((a, b) => compareCodePoints(a.name, b.name));
}

function walkRel(dir) {
  const out = [];

  (function recur(current) {
    for (const e of readEntries(current)) {
      const full = path.join(current, e.name);

      if (e.isDirectory()) recur(full);
      else out.push(path.relative(dir, full));
    }
  })(dir);

  return out;
}

function readSources(dir) {
  return walkRel(dir).map((rel) => ({
    path: rel.split(path.sep).join('/'),
    data: fs.readFileSync(path.join(dir, rel)),
  }));
}

function findInvalidJson(sources) {
  const errors = [];

  for (const source of sources) {
    try {
      JSON.parse(source.data.toString('utf8'));
    } catch (err) {
      errors.push(`docs/${source.path}: ${err.message}`);
    }
  }

  return errors;
}

function writeSources(sources, destDir) {
  return sources.map((source) => {
    const destPath = path.join(destDir, source.path);
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    fs.writeFileSync(destPath, source.data);
    return { path: source.path, size: source.data.length, sha256: sha256(source.data) };
  });
}

function buildTree(dir) {
  const tree = {};

  for (const e of readEntries(dir)) {
    tree[e.name] = e.isDirectory() ? buildTree(path.join(dir, e.name)) : null;
  }

  return tree;
}

function rmrf(p) {
  if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
}

function main() {
  const sources = readSources(DOCS);
  const invalid = findInvalidJson(sources);

  if (invalid.length > 0) {
    for (const message of invalid) console.error(message);
    console.error(`build failed: ${invalid.length} invalid JSON file(s)`);
    process.exit(1);
  }

  rmrf(TMP);
  fs.mkdirSync(TMP, { recursive: true });
  const files = writeSources(sources, TMP).sort((a, b) => compareCodePoints(a.path, b.path));
  const tree = buildTree(DOCS);

  const manifest = {
    version: gitVersion(),
    updatedAt: new Date().toISOString(),
    files,
    tree,
  };

  fs.writeFileSync(path.join(TMP, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  fs.writeFileSync(path.join(TMP, '_headers'), PAGES_HEADERS, 'utf8');
  rmrf(OLD);
  if (fs.existsSync(DIST)) fs.renameSync(DIST, OLD);
  fs.renameSync(TMP, DIST);
  rmrf(OLD);
  console.log(`built dist/ — ${files.length} files, version ${manifest.version}`);
}

main();
