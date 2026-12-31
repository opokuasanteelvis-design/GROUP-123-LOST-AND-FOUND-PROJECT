import { metric } from '@vercel/functions';

const ARKESEL_ENDPOINT = 'https://sms.arkesel.com/api/v2/sms/send';
const VALID_KINDS = new Set(['claim', 'lead', 'approved', 'test']);

function getApiKey() {
  return String(process.env.ARKESEL_API_KEY || '').trim();
}

function getSenderId() {
  const raw = String(process.env.ARKESEL_SENDER_ID || 'QuadFind').trim() || 'QuadFind';
  return raw.slice(0, 11);
}

function isSandboxFlag() {
  return String(process.env.ARKESEL_SANDBOX || '').trim().toLowerCase() === 'true';
}

function isSmsConfigured() {
  return Boolean(getApiKey());
}

/**
 * Normalizes Ghana local numbers (e.g. 024 123 4567 -> 233241234567)
 * and international E.164 numbers (+233241234567 -> 233241234567)
 * for Arkesel SMS V2 recipients array.
 */
export function normalizeGhanaPhone(raw) {
  let cleaned = String(raw || '').trim().replace(/[\s\-().]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) cleaned = cleaned.slice(1);
  if (cleaned.startsWith('00')) cleaned = cleaned.slice(2);

  if (/^0[235]\d{8}$/.test(cleaned)) {
    cleaned = '233' + cleaned.slice(1);
  } else if (/^[235]\d{8}$/.test(cleaned)) {
    cleaned = '233' + cleaned;
  }

  if (!/^[1-9]\d{9,14}$/.test(cleaned)) return '';
  return cleaned;
}

export async function GET() {
  return Response.json(
    {
      configured: isSmsConfigured(),
      provider: 'arkesel',
      sender: getSenderId(),
      sandbox: isSandboxFlag()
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
          error: 'ARKESEL_API_KEY is not configured on Vercel yet.'
        },
        { status: 503 }
      );
    }

    const recipient = normalizeGhanaPhone(body.to_phone);
    const message = String(body.message || '').trim().slice(0, 480);

    if (!recipient || !message) {
      outcome = 'bad_request';
      return Response.json(
        { ok: false, error: 'Invalid Ghana/international phone number or empty SMS message.' },
        { status: 400 }
      );
    }

    const payload = {
      sender: getSenderId(),
      message,
      recipients: [recipient]
    };
    if (isSandboxFlag()) payload.sandbox = true;

    const upstream = await fetch(ARKESEL_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': getApiKey()
      },
      body: JSON.stringify(payload)
    });

    const data = await upstream.json().catch(() => ({}));
    const okStatus = upstream.ok && (!data.status || String(data.status).toLowerCase() === 'success');

    if (!okStatus) {
      outcome = 'provider_error';
      const detail = String(data.message || data.error || ('Arkesel HTTP ' + upstream.status)).trim();
      return Response.json(
        { ok: false, mode: 'live', error: 'Arkesel error: ' + detail },
        { status: upstream.status >= 400 ? upstream.status : 502 }
      );
    }

    return Response.json({
      ok: true,
      mode: isSandboxFlag() ? 'arkesel-sandbox' : 'live',
      provider: 'arkesel',
      recipient,
      detail: 'SMS delivered via Arkesel (' + getSenderId() + ').'
    });
  } catch (error) {
    outcome = 'error';
    console.error('[api/send-sms] Failed to send Arkesel SMS:', error);
    return Response.json(
      { ok: false, error: 'SMS delivery failed. Verify ARKESEL_API_KEY and ARKESEL_SENDER_ID.' },
      { status: 500 }
    );
  } finally {
    metric('sms.sent', 1, { outcome, kind, provider: 'arkesel' });
    metric('sms.duration_ms', performance.now() - startedAt, { outcome, kind, provider: 'arkesel' });
  }
}
