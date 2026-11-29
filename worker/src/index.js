const MIN_FILL_MS = 3000;
const MAX_FILL_MS = 24 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 10 * 1024;
const PHONE_PATTERN = /^\+?[0-9()\s-]{9,25}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function getAllowedOrigins(env) {
    return String(env.ALLOWED_ORIGINS || '')
        .split(',')
        .map(origin => origin.trim())
        .filter(Boolean);
}

function corsHeaders(origin, env) {
    const allowed = getAllowedOrigins(env);
    const headers = {
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
        'Vary': 'Origin'
    };
    if (origin && allowed.includes(origin)) {
        headers['Access-Control-Allow-Origin'] = origin;
    }
    return headers;
}

function json(body, status, origin, env) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders(origin, env) }
    });
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function clean(value, maxLength) {
    return String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

function isValidDate(value) {
    if (!DATE_PATTERN.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function daysBetween(start, end) {
    return Math.round((new Date(`${end}T00:00:00Z`) - new Date(`${start}T00:00:00Z`)) / 86400000);
}

function validate(payload) {
    const data = {
        name: clean(payload.name, 120),
        phone: clean(payload.phone, 25),
        checkin: clean(payload.checkin, 10),
        checkout: clean(payload.checkout, 10),
        roomId: clean(payload.roomId, 40),
        room: clean(payload.room, 120),
        guests: clean(payload.guests, 2),
        wishes: clean(payload.wishes, 1000),
        estimate: clean(payload.estimate, 60),
        lang: payload.lang === 'en' ? 'en' : 'uk'
    };

    if (data.name.length < 2) return { error: 'invalid_name' };
    if (!PHONE_PATTERN.test(data.phone) || data.phone.replace(/\D/g, '').length < 9) return { error: 'invalid_phone' };
    if (!isValidDate(data.checkin) || !isValidDate(data.checkout)) return { error: 'invalid_dates' };

    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const nights = daysBetween(data.checkin, data.checkout);
    if (data.checkin < yesterday || nights < 1 || nights > 365) return { error: 'invalid_dates' };

    const guests = Number.parseInt(data.guests, 10);
    if (!Number.isInteger(guests) || guests < 1 || guests > 4) return { error: 'invalid_guests' };
    if (!data.room) return { error: 'invalid_room' };

    return { data: { ...data, guests, nights } };
}

function buildMessage(data, request) {
    const lines = [
        '<b>🏨 Нова заявка на бронювання — Newport</b>',
        '',
        `<b>Гість:</b> ${escapeHtml(data.name)}`,
        `<b>Телефон:</b> ${escapeHtml(data.phone)}`,
        `<b>Заїзд:</b> ${escapeHtml(data.checkin)}`,
        `<b>Виїзд:</b> ${escapeHtml(data.checkout)} (${data.nights} ноч.)`,
        `<b>Номер:</b> ${escapeHtml(data.room)}${data.roomId ? ` [${escapeHtml(data.roomId)}]` : ''}`,
        `<b>Гостей:</b> ${data.guests}`
    ];

    if (data.estimate) lines.push(`<b>Орієнтовна вартість:</b> ${escapeHtml(data.estimate)}`);
    if (data.wishes) lines.push('', `<b>Побажання:</b>\n${escapeHtml(data.wishes)}`);

    const country = request.cf && request.cf.country ? request.cf.country : '—';
    lines.push('', `<i>Мова сайту: ${data.lang.toUpperCase()} · Країна: ${escapeHtml(country)}</i>`);

    return lines.join('\n');
}

async function sendToTelegram(env, text) {
    const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            chat_id: env.TELEGRAM_CHAT_ID,
            text,
            parse_mode: 'HTML',
            disable_web_page_preview: true
        })
    });

    if (!response.ok) {
        const details = await response.text();
        throw new Error(`Telegram API ${response.status}: ${details}`);
    }
}

export default {
    async fetch(request, env) {
        const origin = request.headers.get('Origin') || '';
        const allowedOrigins = getAllowedOrigins(env);

        if (request.method === 'OPTIONS') {
            return new Response(null, { status: 204, headers: corsHeaders(origin, env) });
        }

        if (request.method !== 'POST') {
            return json({ ok: false, error: 'method_not_allowed' }, 405, origin, env);
        }

        if (!allowedOrigins.includes(origin)) {
            return json({ ok: false, error: 'forbidden_origin' }, 403, origin, env);
        }

        if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
            return json({ ok: false, error: 'not_configured' }, 500, origin, env);
        }

        const contentType = request.headers.get('Content-Type') || '';
        if (!contentType.includes('application/json')) {
            return json({ ok: false, error: 'unsupported_media_type' }, 415, origin, env);
        }

        const raw = await request.text();
        if (raw.length > MAX_BODY_BYTES) {
            return json({ ok: false, error: 'payload_too_large' }, 413, origin, env);
        }

        let payload;
        try {
            payload = JSON.parse(raw);
        } catch (error) {
            return json({ ok: false, error: 'invalid_json' }, 400, origin, env);
        }

        if (clean(payload.website, 200) !== '') {
            return json({ ok: true }, 200, origin, env);
        }

        const fillTimeMs = Number(payload.fillTimeMs);
        if (!Number.isFinite(fillTimeMs) || fillTimeMs < MIN_FILL_MS || fillTimeMs > MAX_FILL_MS) {
            return json({ ok: false, error: 'time_gate' }, 400, origin, env);
        }

        const { data, error } = validate(payload);
        if (error) {
            return json({ ok: false, error }, 422, origin, env);
        }

        try {
            await sendToTelegram(env, buildMessage(data, request));
        } catch (sendError) {
            console.error(sendError);
            return json({ ok: false, error: 'delivery_failed' }, 502, origin, env);
        }

        return json({ ok: true }, 200, origin, env);
    }
};
