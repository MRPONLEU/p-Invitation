const PROJECT_ID = 'local-marker-0hl8x';
const DATABASE_ID = 'ai-studio-remixponleueinvi-1f163072-b234-4cc8-b058-2bf71658a4a6';

async function fetchCoupleDoc(id: string): Promise<any | null> {
  const docUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents/couples/${encodeURIComponent(id)}`;
  const res = await fetch(docUrl);
  if (res.ok) {
    return await res.json();
  }
  return null;
}

function normalizeImageUrl(url: string): string {
  const clean = url.trim();
  if (clean.includes('dropbox.com')) {
    if (clean.includes('dl=0')) return clean.replace('dl=0', 'raw=1');
    if (!clean.includes('raw=1')) return clean.includes('?') ? `${clean}&raw=1` : `${clean}?raw=1`;
  }
  if (clean.includes('drive.google.com') || clean.includes('drive.usercontent.google.com')) {
    const match = clean.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || clean.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      return `https://drive.usercontent.google.com/download?id=${match[1]}&export=view`;
    }
  }
  return clean;
}

export default async function handler(req: any, res: any) {
  try {
    const url = new URL(req.url || '', `https://${req.headers.host || 'localhost'}`);
    const id = (req.query?.id || url.searchParams.get('id') || '').toString().trim();
    if (!id) {
      res.statusCode = 400;
      res.end('Missing id');
      return;
    }

    const doc = await fetchCoupleDoc(id);
    const coverPhoto =
      doc?.fields?.coverPhoto?.stringValue ||
      doc?.fields?.couplePhoto?.stringValue ||
      '';

    if (!coverPhoto) {
      res.statusCode = 404;
      res.end('Cover photo not found');
      return;
    }

    if (coverPhoto.startsWith('data:image/')) {
      const match = coverPhoto.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!match) {
        res.statusCode = 400;
        res.end('Invalid data URI');
        return;
      }
      const mimeType = match[1];
      const buffer = Buffer.from(match[2], 'base64');
      res.setHeader('Content-Type', mimeType);
      res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
      res.statusCode = 200;
      res.end(buffer);
      return;
    }

    const targetUrl = normalizeImageUrl(coverPhoto);
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
    res.writeHead(302, { Location: targetUrl });
    res.end();
  } catch (err) {
    res.statusCode = 500;
    res.end('Internal error');
  }
}
