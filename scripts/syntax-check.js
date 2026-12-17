// Extracts the inline <script> from index.html and runs `node --check` on it.
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) { console.error('No inline script found'); process.exit(1); }
const tmp = path.join(os.tmpdir(), 'sb-inline-check.js');
fs.writeFileSync(tmp, m[1]);
try { cp.execFileSync(process.execPath, ['--check', tmp], { stdio: 'inherit' }); console.log('SYNTAX_OK'); }
catch (e) { process.exit(1); }
