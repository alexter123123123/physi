const fs = require('node:fs');
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

/**
 * Debug mode sends its notes to the computer that serves the game. They are kept only when PLAYTEST_DIR names a folder:
 * one file for each phone, always with everything that phone has noted so far.
 */
const folder = process.env.PLAYTEST_DIR;
const MOST = 4_000_000; // bytes

function keep(req, res) {
  const end = (code) => { res.statusCode = code; res.end(); };
  if (req.method !== 'POST') return end(405);
  let size = 0;
  const parts = [];
  req.on('data', (part) => {
    size += part.length;
    if (size > MOST) { end(413); req.destroy(); } else parts.push(part);
  });
  req.on('end', () => {
    try {
      const notes = JSON.parse(Buffer.concat(parts).toString('utf8'));
      if (!/^[a-z0-9]{4,16}$/.test(notes.id) || !Array.isArray(notes.visits)) return end(400);
      fs.mkdirSync(folder, { recursive: true });
      const file = path.join(folder, `${notes.id}.json`);
      fs.writeFileSync(`${file}.new`, JSON.stringify(notes));
      fs.renameSync(`${file}.new`, file);
      end(204);
    } catch { end(400); }
  });
}

if (folder) {
  const before = config.server.enhanceMiddleware;
  config.server.enhanceMiddleware = (metro, server) => {
    const next = before ? before(metro, server) : metro;
    return (req, res, done) => (req.url?.split('?')[0] === '/playtest' ? keep(req, res) : next(req, res, done));
  };
}

module.exports = config;
