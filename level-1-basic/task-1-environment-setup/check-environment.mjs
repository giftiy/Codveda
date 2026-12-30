// Reports whether every tool the project needs is installed.
// Exits with code 1 if something is missing.
import { execSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

function run(command) {
  try {
    const output = execSync(command, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return output.trim().split(/\r?\n/)[0];
  } catch {
    return null;
  }
}

// The Windows installer does not add psql to PATH, so look in its default folder too.
function postgresVersion() {
  const onPath = run('psql --version');
  if (onPath) return onPath;

  const root = 'C:\\Program Files\\PostgreSQL';
  if (process.platform !== 'win32' || !existsSync(root)) return null;
  for (const version of readdirSync(root).sort().reverse()) {
    const psql = path.join(root, version, 'bin', 'psql.exe');
    if (existsSync(psql)) return run(`"${psql}" --version`);
  }
  return null;
}

const tools = [
  ['Node.js', process.version],
  ['npm', run('npm --version')],
  ['Git', run('git --version')],
  ['VS Code', run('code --version')],
  ['PostgreSQL', postgresVersion()],
];

for (const [name, version] of tools) {
  console.log(`${version ? 'OK     ' : 'MISSING'}  ${name.padEnd(11)} ${version ?? ''}`);
}

if (tools.some(([, version]) => !version)) process.exitCode = 1;
