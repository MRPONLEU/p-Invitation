export function extractFolderId(input: string): string {
  const match =
    input.match(/\/folders\/([a-zA-Z0-9_-]+)/) ||
    input.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return match && match[1] ? match[1] : '';
}

export async function listDriveFolderImages(folderId: string): Promise<{ id: string; name: string; url: string }[]> {
  const embedUrl = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}#list`;
  const response = await fetch(embedUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });

  if (!response.ok) {
    throw new Error(`Google Drive returned ${response.status}`);
  }

  const html = await response.text();
  const seen = new Set<string>();
  const results: { id: string; name: string; url: string }[] = [];

  // Match entry blocks in embeddedfolderview: id="entry-FILE_ID" ... flip-entry-title">NAME<
  const entryRegex = /id="entry-([a-zA-Z0-9_-]+)"([\s\S]*?)class="flip-entry-title">([^<]*)<\/div>/g;
  let match: RegExpExecArray | null;
  while ((match = entryRegex.exec(html)) !== null) {
    const fileId = match[1];
    const entryBody = match[2] || '';
    const name = (match[3] || '').trim();
    if (!fileId || fileId === folderId || seen.has(fileId)) continue;
    // Skip subfolders
    if (entryBody.includes('/drive/folders/') || entryBody.includes('aria-label="Folder"')) continue;
    // Skip obvious non-image files if extension is present
    if (/\.(mp4|mov|avi|mkv|pdf|zip|rar|doc|docx|txt|mp3|wav)$/i.test(name)) continue;
    seen.add(fileId);
    results.push({
      id: fileId,
      name,
      url: `https://lh3.googleusercontent.com/d/${fileId}=w1600`
    });
  }

  // Fallback regex for /file/d/FILE_ID links
  if (results.length === 0) {
    const linkRegex = /\/file\/d\/([a-zA-Z0-9_-]+)/g;
    while ((match = linkRegex.exec(html)) !== null) {
      const fileId = match[1];
      if (!fileId || fileId === folderId || seen.has(fileId)) continue;
      seen.add(fileId);
      results.push({
        id: fileId,
        name: `photo_${results.length + 1}`,
        url: `https://lh3.googleusercontent.com/d/${fileId}`
      });
    }
  }

  return results;
}

export default async function handler(req: any, res: any) {
  try {
    const url = new URL(req.url || '', `https://${req.headers.host || 'localhost'}`);
    const folderUrl = (req.query?.url || url.searchParams.get('url') || '').toString().trim();
    const folderId = extractFolderId(folderUrl);

    if (!folderId) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Invalid Google Drive folder link' }));
      return;
    }

    const files = await listDriveFolderImages(folderId);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.end(JSON.stringify({ folderId, files }));
  } catch (err: any) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: err?.message || 'Failed to read Google Drive folder' }));
  }
}
