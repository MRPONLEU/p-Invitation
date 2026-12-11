const PROJECT_ID = 'local-marker-0hl8x';
const DATABASE_ID = 'ai-studio-remixponleueinvi-1f163072-b234-4cc8-b058-2bf71658a4a6';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function fetchCoupleDoc(id: string): Promise<any | null> {
  try {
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
  } catch {
    // ignore
  }
  return null;
}

export default async function handler(req: any, res: any) {
  const host = req.headers.host || 'ponleu-e-invitation.vercel.app';
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const baseUrl = `${proto}://${host}`;

  const url = new URL(req.url || '', baseUrl);
  const id = (req.query?.id || url.searchParams.get('id') || '').toString().trim();
  const guestCode = (req.query?.guest || url.searchParams.get('guest') || '').toString().trim();

  let html = '';
  try {
    const indexRes = await fetch(`${baseUrl}/index.html`);
    if (indexRes.ok) {
      html = await indexRes.text();
    }
  } catch {
    // ignore
  }

  if (!html) {
    res.statusCode = 500;
    res.end('Failed to load application');
    return;
  }

  if (id) {
    const doc = await fetchCoupleDoc(id);
    const fields = doc?.fields;
    if (fields) {
      const groom = fields.groomNameKh?.stringValue || fields.groomNickKh?.stringValue || '';
      const bride = fields.brideNameKh?.stringValue || fields.brideNickKh?.stringValue || '';
      const dateText = fields.weddingDateKh?.stringValue || fields.weddingDate?.stringValue || '';
      const venueText = fields.venueNameKh?.stringValue || '';
      const hasCover = Boolean(fields.coverPhoto?.stringValue || fields.couplePhoto?.stringValue);

      let guestDisplayName = '';
      if (guestCode && Array.isArray(fields.guests?.arrayValue?.values)) {
        const matchedGuest = fields.guests.arrayValue.values.find((item: any) => {
          const gFields = item?.mapValue?.fields;
          const code = gFields?.code?.stringValue || '';
          return code === guestCode || code.split('-').pop() === guestCode;
        })?.mapValue?.fields;
        if (matchedGuest) {
          const gTitle = matchedGuest.titleKh?.stringValue || '';
          const gName = matchedGuest.fullNameKh?.stringValue || '';
          guestDisplayName = [gTitle, gName].filter(Boolean).join(' ').trim();
        }
      }

      const title = groom && bride
        ? `សិរីមង្គលអាពាហ៍ពិពាហ៍ ${groom} & ${bride}`
        : 'សំបុត្រអញ្ជើញអាពាហ៍ពិពាហ៍ឌីជីថល';

      const description = [
        guestDisplayName
          ? `សូមគោរពអញ្ជើញ ${guestDisplayName} ចូលរួមកម្មវិធីអាពាហ៍ពិពាហ៍`
          : (groom && bride ? `យើងខ្ញុំ ${groom} & ${bride} សូមគោរពអញ្ជើញចូលរួមកម្មវិធីអាពាហ៍ពិពាហ៍` : 'សូមគោរពអញ្ជើញចូលរួមកម្មវិធីអាពាហ៍ពិពាហ៍'),
        dateText ? `នៅ${dateText}` : '',
        venueText ? `ស្ថិតនៅ ${venueText}` : ''
      ].filter(Boolean).join(' ');

      const ogImageUrl = hasCover ? `${baseUrl}/api/cover?id=${encodeURIComponent(id)}` : '';

      const safeTitle = escapeHtml(title);
      const safeDesc = escapeHtml(description);

      html = html
        .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
        .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/i, `$1${safeDesc}$2`)
        .replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/i, `$1${safeTitle}$2`)
        .replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/i, `$1${safeDesc}$2`)
        .replace(/(<meta\s+name="twitter:card"\s+content=")[^"]*(")/i, `$1summary_large_image$2`)
        .replace(/(<meta\s+name="twitter:title"\s+content=")[^"]*(")/i, `$1${safeTitle}$2`)
        .replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*(")/i, `$1${safeDesc}$2`);

      const canonicalUrl = guestCode
        ? `${baseUrl}/c/${encodeURIComponent(id)}?guest=${encodeURIComponent(guestCode)}`
        : `${baseUrl}/c/${encodeURIComponent(id)}`;
      const safeCanonical = escapeHtml(canonicalUrl);

      if (ogImageUrl) {
        const safeImg = escapeHtml(ogImageUrl);
        const imageTags = `\n    <meta property="og:url" content="${safeCanonical}" />\n    <meta property="og:site_name" content="eInvite Wedding" />\n    <meta property="og:image" content="${safeImg}" />\n    <meta property="og:image:secure_url" content="${safeImg}" />\n    <meta property="og:image:type" content="image/jpeg" />\n    <meta property="og:image:width" content="1200" />\n    <meta property="og:image:height" content="630" />\n    <meta name="twitter:image" content="${safeImg}" />`;
        html = html.replace('</head>', `${imageTags}\n  </head>`);
      } else {
        const urlTags = `\n    <meta property="og:url" content="${safeCanonical}" />\n    <meta property="og:site_name" content="eInvite Wedding" />`;
        html = html.replace('</head>', `${urlTags}\n  </head>`);
      }
    }
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300');
  res.statusCode = 200;
  res.end(html);
}
