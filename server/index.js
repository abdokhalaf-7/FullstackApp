const fs = require('node:fs');
const path = require('node:path');

const distEntry = path.join(__dirname, 'dist', 'index.js');

if (!fs.existsSync(distEntry)) {
  console.error(
    '[server] dist/index.js not found. Run "npm run dev" for TypeScript dev mode or "npm run build && npm start".',
  );
  process.exit(1);
}

require(distEntry);
