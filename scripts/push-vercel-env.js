// One-off script: run manually with `node scripts/push-vercel-env.js` from the project
// root, with the Vercel CLI already logged in and the project already linked (`.vercel/`
// present). Reads .env.local and pushes every var to Vercel's Production, Preview, and
// Development environments via `vercel env add`. Not part of the app; safe to delete
// after use, or keep for future re-syncs.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const envPath = path.join(__dirname, '..', '.env.local');
const content = fs.readFileSync(envPath, 'utf8');

const vars = {};
for (const line of content.split('\n')) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eqIndex = trimmed.indexOf('=');
  if (eqIndex === -1) continue;
  const key = trimmed.slice(0, eqIndex).trim();
  let value = trimmed.slice(eqIndex + 1).trim();
  // Strip a single layer of surrounding double quotes, if present.
  if (value.startsWith('"') && value.endsWith('"')) {
    value = value.slice(1, -1);
  }
  vars[key] = value;
}

const environments = ['production', 'preview', 'development'];

for (const [key, value] of Object.entries(vars)) {
  for (const env of environments) {
    // Remove any existing value first so re-runs don't fail on "already exists".
    spawnSync('vercel', ['env', 'rm', key, env, '--yes'], { stdio: 'ignore' });

    // 'preview' needs an explicit (empty-string) git-branch positional to apply to
    // "all preview branches" non-interactively - passing --value/--yes alone still
    // trips the CLI's "which Git branch?" prompt. 'production'/'development' work fine
    // via stdin, which handles long/special-character values (e.g. a PEM private key)
    // more reliably than passing them as a single CLI argument.
    const args =
      env === 'preview'
        ? ['env', 'add', key, env, '', '--value', value, '--yes']
        : ['env', 'add', key, env];

    const result = spawnSync('vercel', args, {
      input: env === 'preview' ? undefined : value,
      encoding: 'utf8',
    });

    if (result.status === 0) {
      console.log(`✓ ${key} -> ${env}`);
    } else {
      console.error(`✗ ${key} -> ${env}`);
      console.error(result.stderr || result.stdout);
    }
  }
}
