const fs = require('fs');
const path = require('path');

function timestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

const EXCLUDE_DIRS = new Set(['node_modules', 'uploads', '.cache', 'dist', 'build', 'coverage', '.git']);
const EXCLUDE_FILES_PREFIX = ['debug_', 'test_'];

function isExcludedDir(name) {
  return EXCLUDE_DIRS.has(name);
}

function isExcludedFile(name) {
  return EXCLUDE_FILES_PREFIX.some((p) => name.startsWith(p));
}

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    const dirName = path.basename(src);
    if (isExcludedDir(dirName)) return;
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      const s = path.join(src, entry);
      const d = path.join(dest, entry);
      const entryStat = fs.statSync(s);
      if (entryStat.isDirectory()) {
        if (!isExcludedDir(entry)) copyRecursive(s, d);
      } else {
        if (!isExcludedFile(entry)) fs.copyFileSync(s, d);
      }
    }
  } else {
    const fileName = path.basename(src);
    if (!isExcludedFile(fileName)) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(src, dest);
    }
  }
}

function main() {
  const root = process.cwd();
  const backupsDir = path.join(root, 'backups');
  fs.mkdirSync(backupsDir, { recursive: true });

  const pointName = `ponto_restauracao_${timestamp()}`;
  const pointDir = path.join(backupsDir, pointName);
  fs.mkdirSync(pointDir, { recursive: true });

  const toCopy = ['server', 'client', 'package.json', 'package-lock.json'];

  for (const item of toCopy) {
    const src = path.join(root, item);
    if (!fs.existsSync(src)) continue;
    const dest = path.join(pointDir, item);
    copyRecursive(src, dest);
  }

  const meta = {
    created_at: new Date().toISOString(),
    note: 'Ponto de restauração do sistema de chamados',
    includes: toCopy.filter((i) => fs.existsSync(path.join(root, i))),
    excludes: Array.from(EXCLUDE_DIRS),
  };
  fs.writeFileSync(path.join(pointDir, 'metadata.json'), JSON.stringify(meta, null, 2));

  console.log('✅ Ponto de restauração criado em:', pointDir);
}

main();

