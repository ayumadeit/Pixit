const fs = require('fs');
const path = require('path');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function handler(req, res) {
  try {
    const rawUrl = req.url || '/';
    const cleanUrl = rawUrl.split('?')[0];
    const targetFile = cleanUrl === '/' || cleanUrl === '' ? 'index.html' : cleanUrl.replace(/^\/+/, '');

    // Search candidates in public/ and root
    const candidates = [
      path.join(process.cwd(), 'public', targetFile),
      path.join(process.cwd(), targetFile),
      path.join(__dirname, targetFile),
      path.join(__dirname, 'public', targetFile)
    ];

    let foundPath = null;
    for (const p of candidates) {
      if (fs.existsSync(p) && fs.statSync(p).isFile()) {
        foundPath = p;
        break;
      }
    }

    if (foundPath) {
      const ext = path.extname(foundPath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const fileData = fs.readFileSync(foundPath);
      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600'
      });
      return res.end(fileData);
    }

    // Default fallback to index.html
    const fallbackCandidates = [
      path.join(process.cwd(), 'public', 'index.html'),
      path.join(process.cwd(), 'index.html'),
      path.join(__dirname, 'index.html')
    ];

    for (const fp of fallbackCandidates) {
      if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
        const html = fs.readFileSync(fp);
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(html);
      }
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('404 Not Found');
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    return res.end('Internal Server Error: ' + err.message);
  }
}

module.exports = handler;

// If started directly with `node index.js`
if (require.main === module) {
  const http = require('http');
  const port = process.env.PORT || 3000;
  const srv = http.createServer(handler);
  srv.listen(port, () => console.log(`Pixit server listening on port ${port}`));
}
