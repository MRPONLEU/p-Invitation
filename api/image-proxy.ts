export default async function handler(req: any, res: any) {
  try {
    const url = new URL(req.url || '', `https://${req.headers.host || 'localhost'}`);
    const targetUrl = (req.query?.url || url.searchParams.get('url') || '').toString().trim();
    if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
      res.statusCode = 400;
      res.end('Invalid url parameter');
      return;
    }

    const response = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    if (!response.ok) {
      res.statusCode = response.status;
      res.end('Failed to fetch image');
      return;
    }

    const contentType = response.headers.get('content-type') || 'image/jpeg';
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.statusCode = 200;
    res.end(buffer);
  } catch {
    res.statusCode = 500;
    res.end('Image proxy error');
  }
}
