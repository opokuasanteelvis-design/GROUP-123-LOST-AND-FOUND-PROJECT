import { metric } from '@vercel/functions';

const MNOTIFY_ENDPOINT = 'https://api.mnotify.com/api/sms/quick';
const MNOTIFY_SENDER_REGISTER_ENDPOINT = 'https://api.mnotify.com/api/senderid/register';
const VALID_KINDS = new Set(['claim', 'lead', 'approved', 'test']);

function getApiKey() {
  return String(process.env.MNOTIFY_API_KEY || '').trim();
}

function getSenderId() {
  const raw = String(process.env.MNOTIFY_SENDER_ID || 'QuadFind').trim() || 'QuadFind';
  return raw.slice(0, 11);
}

function isSmsConfigured() {
  return Boolean(getApiKey());
}

/**
 * Normalizes Ghana phone numbers to mNotify's native 10-digit local format
 * (e.g. "+233 24 123 4567", "233241234567", "024 123 4567" -> "0241234567")
 * so Ghana numbers are never dropped as international, while keeping valid
 * non-Ghana international digits intact.
 */
export function normalizeMnotifyPhone(raw) {
  let cleaned = String(raw || '').trim().replace(/[\s\-().]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) cleaned = cleaned.slice(1);
  if (cleaned.startsWith('00')) cleaned = cleaned.slice(2);

  if (/^2330([235]\d{8})$/.test(cleaned)) {
    return '0' + cleaned.slice(4);
  }
  if (/^233([235]\d{8})$/.test(cleaned)) {
    return '0' + cleaned.slice(3);
  }
  if (/^0[235]\d{8}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^[235]\d{8}$/.test(cleaned)) {
    return '0' + cleaned;
  }

  if (!/^[1-9]\d{9,14}$/.test(cleaned)) return '';
  return cleaned;
}

export async function GET() {
  return Response.json(
    {
      configured: isSmsConfigured(),
      provider: 'mnotify',
      sender: getSenderId()
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request) {
  const startedAt = performance.now();
  let outcome = 'success';
  let kind = 'claim';

  try {
    const body = await request.json().catch(() => ({}));
    const rawKind = String(body.kind || 'claim').trim().toLowerCase();
    kind = VALID_KINDS.has(rawKind) ? rawKind : 'claim';

    if (!isSmsConfigured()) {
      outcome = 'unconfigured';
      return Response.json(
        {
          ok: false,
          configured: false,
          error: 'MNOTIFY_API_KEY is not configured on Vercel yet.'
        },
        { status: 503 }
      );
    }

    const recipient = normalizeMnotifyPhone(body.to_phone);
    const message = String(body.message || '').trim().slice(0, 480);

    if (!recipient || !message) {
      outcome = 'bad_request';
      return Response.json(
        { ok: false, error: 'Invalid Ghana phone number or empty SMS message.' },
        { status: 400 }
      );
    }

    const url = `${MNOTIFY_ENDPOINT}?key=${encodeURIComponent(getApiKey())}`;
    const payload = {
      recipient: [recipient],
      sender: getSenderId(),
      message,
      is_schedule: false,
      schedule_date: ''
    };

    const upstream = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data = await upstream.json().catch(() => ({}));
    const okStatus = upstream.ok && (
      String(data.status || '').toLowerCase() === 'success' ||
      String(data.code || '') === '2000'
    );

    if (!okStatus) {
      outcome = 'provider_error';
      const detail = String(
        data.message || data.error || ('mNotify HTTP ' + upstream.status)
      ).trim();

      if (/sender id is not registered or approved/i.test(detail)) {
        const regUrl = `${MNOTIFY_SENDER_REGISTER_ENDPOINT}?key=${encodeURIComponent(getApiKey())}`;
        await fetch(regUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({
            sender_name: getSenderId(),
            purpose: 'QuadFind campus lost and found item claim and pickup notifications'
          })
        }).catch(() => null);

        return Response.json(
          {
            ok: false,
            mode: 'live',
            senderPending: true,
            error: `mNotify API key is connected! Sender ID "${getSenderId()}" has been submitted to mNotify and is awaiting approval under Sender IDs in bms.mnotify.com.`
          },
          { status: 422 }
        );
      }

      return Response.json(
        { ok: false, mode: 'live', error: 'mNotify error: ' + detail },
        { status: upstream.status >= 400 ? upstream.status : 502 }
      );
    }

    return Response.json({
      ok: true,
      mode: 'live',
      provider: 'mnotify',
      recipient,
      summary: data.summary || null,
      detail: 'SMS delivered via mNotify (' + getSenderId() + ').'
    });
  } catch (error) {
    outcome = 'error';
    console.error('[api/send-sms] Failed to send mNotify SMS:', error);
    return Response.json(
      { ok: false, error: 'SMS delivery failed. Verify MNOTIFY_API_KEY and MNOTIFY_SENDER_ID.' },
      { status: 500 }
    );
  } finally {
    metric('sms.sent', 1, { outcome, kind, provider: 'mnotify' });
    metric('sms.duration_ms', performance.now() - startedAt, { outcome, kind, provider: 'mnotify' });
  }
}
