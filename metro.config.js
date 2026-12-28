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

/** A chat app does not let you tap an `exps://` address. This page has a normal one, `https://<address>/play`, and opens Expo Go. */
const DOOR = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Physi</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#e9e5d6}
a{font:bold 26px Georgia,serif;color:#fff8ea;background:#a82f20;border:4px solid #c99a3b;border-radius:20px;padding:26px 44px;text-decoration:none}</style>
<a id="go">Play Physi</a>
<script>const to=(location.protocol==='https:'?'exps://':'exp://')+location.host;document.getElementById('go').href=to;location.href=to</script></html>`;
const door = (res) => { res.setHeader('content-type', 'text/html; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.end(DOOR); };

const before = config.server.enhanceMiddleware;
config.server.enhanceMiddleware = (metro, server) => {
  const next = before ? before(metro, server) : metro;
  return (req, res, done) => {
    const at = req.url?.split('?')[0];
    if (at === '/play') return door(res);
    if (at === '/playtest' && folder) return keep(req, res);
    return next(req, res, done);
  };
};

module.exports = config;
