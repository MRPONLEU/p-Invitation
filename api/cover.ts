const PROJECT_ID = 'local-marker-0hl8x';
const DATABASE_ID = 'ai-studio-remixponleueinvi-1f163072-b234-4cc8-b058-2bf71658a4a6';

async function fetchCoupleDoc(id: string): Promise<any | null> {
  const candidates = [id];
  if (!id.startsWith('couple_')) {
    if (/^\d+$/.test(id)) {
      candidates.push(`couple_${id}`);
    } else if (/^[0-9a-z]{5,12}$/i.test(id)) {
      const parsed = parseInt(id, 36);
      if (Number.isSafeInteger(parsed) && parsed > 0) {
        candidates.push(`couple_${parsed}`);
      }
    }
  }

  for (const cand of candidates) {
    const docUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents/couples/${encodeURIComponent(cand)}`;
    const res = await fetch(docUrl);
    if (res.ok) {
      return await res.json();
    }
  }

  // Fallback: query by slug
  const queryUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents:runQuery`;
  const qRes = await fetch(queryUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'couples' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'slug' },
            op: 'EQUAL',
            value: { stringValue: id }
          }
        },
        limit: 1
      }
    })
  });
  if (qRes.ok) {
    const rows = await qRes.json();
    if (Array.isArray(rows) && rows[0]?.document) {
      return rows[0].document;
    }
  }
  return null;
}

function getCandidateImageUrls(rawUrl: string): string[] {
  const clean = rawUrl.trim();
  if (clean.includes('dropbox.com')) {
    if (clean.includes('dl=0')) return [clean.replace('dl=0', 'raw=1')];
    if (!clean.includes('raw=1')) return [clean.includes('?') ? `${clean}&raw=1` : `${clean}?raw=1`];
    return [clean];
  }

  if (clean.includes('drive.google.com') || clean.includes('drive.usercontent.google.com') || clean.includes('lh3.googleusercontent.com')) {
    const match =
      clean.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
      clean.match(/\/d\/([a-zA-Z0-9_-]+)/) ||
      clean.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      const fileId = match[1];
      return [
        `https://lh3.googleusercontent.com/d/${fileId}=w1200`,
        `https://drive.google.com/thumbnail?id=${fileId}&sz=w1200`,
        `https://drive.usercontent.google.com/download?id=${fileId}&export=view`
      ];
    }
  }

  return [clean];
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
      res.setHeader('Content-Length', buffer.length);
      res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
      res.statusCode = 200;
      res.end(buffer);
      return;
    }

    const candidates = getCandidateImageUrls(coverPhoto);
    for (const candidate of candidates) {
      try {
        const imgRes = await fetch(candidate, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        });
        const contentType = imgRes.headers.get('content-type') || '';
        if (imgRes.ok && contentType.startsWith('image/')) {
          const buffer = Buffer.from(await imgRes.arrayBuffer());
          res.setHeader('Content-Type', contentType);
          res.setHeader('Content-Length', buffer.length);
          res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
          res.statusCode = 200;
          res.end(buffer);
          return;
        }
      } catch {
        // try next candidate
      }
    }

    res.statusCode = 502;
    res.end('Failed to fetch cover image');
  } catch {
    res.statusCode = 500;
    res.end('Internal error');
  }
}
