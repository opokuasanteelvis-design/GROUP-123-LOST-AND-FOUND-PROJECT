import { metric } from '@vercel/functions';

const HUBTEL_ENDPOINT = 'https://smsc.hubtel.com/v1/messages/send';
const VALID_KINDS = new Set(['claim', 'lead', 'approved', 'test']);

function getClientId() {
  return String(process.env.HUBTEL_CLIENT_ID || '').trim();
}

function getClientSecret() {
  return String(process.env.HUBTEL_CLIENT_SECRET || '').trim();
}

function getSenderId() {
  const raw = String(process.env.HUBTEL_SENDER_ID || 'QuadFind').trim() || 'QuadFind';
  return raw.slice(0, 11);
}

function isSmsConfigured() {
  return Boolean(getClientId() && getClientSecret());
}

/**
 * Normalizes Ghana local numbers (e.g. 024 123 4567 -> 233241234567)
 * and international E.164 numbers (+233241234567 -> 233241234567)
 * for Hubtel SMS V1 ("To" expects international digits without '+').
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
      provider: 'hubtel',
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
          error: 'HUBTEL_CLIENT_ID and HUBTEL_CLIENT_SECRET are not configured on Vercel yet.'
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

    const basicToken = Buffer.from(`${getClientId()}:${getClientSecret()}`).toString('base64');
    const payload = {
      From: getSenderId(),
      To: recipient,
      Content: message
    };

    const upstream = await fetch(HUBTEL_ENDPOINT, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${basicToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data = await upstream.json().catch(() => ({}));
    const statusOk = upstream.ok && (data.status === undefined || Number(data.status) === 0);

    if (!statusOk) {
      outcome = 'provider_error';
      const detail = String(
        data.statusDescription || data.message || data.Message || data.error || ('Hubtel HTTP ' + upstream.status)
      ).trim();
      return Response.json(
        { ok: false, mode: 'live', error: 'Hubtel error: ' + detail },
        { status: upstream.status >= 400 ? upstream.status : 502 }
      );
    }

    return Response.json({
      ok: true,
      mode: 'live',
      provider: 'hubtel',
      recipient,
      messageId: data.messageId || null,
      detail: 'SMS delivered via Hubtel (' + getSenderId() + ').'
    });
  } catch (error) {
    outcome = 'error';
    console.error('[api/send-sms] Failed to send Hubtel SMS:', error);
    return Response.json(
      { ok: false, error: 'SMS delivery failed. Verify HUBTEL_CLIENT_ID, HUBTEL_CLIENT_SECRET, and HUBTEL_SENDER_ID.' },
      { status: 500 }
    );
  } finally {
    metric('sms.sent', 1, { outcome, kind, provider: 'hubtel' });
    metric('sms.duration_ms', performance.now() - startedAt, { outcome, kind, provider: 'hubtel' });
  }
}
