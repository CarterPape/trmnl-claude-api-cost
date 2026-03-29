const ANTHROPIC_API_BASE = 'https://api.anthropic.com';
const ANTHROPIC_VERSION = '2023-06-01';

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

function addDays(date, n) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + n);
  return d;
}

function toISOString(date) {
  return date.toISOString().replace('.000Z', 'Z');
}

function toDateString(date) {
  return date.toISOString().slice(0, 10); // "YYYY-MM-DD"
}

function formatUSD(amount) {
  return '$' + amount.toFixed(2);
}

// Fetches the Anthropic cost_report API with pagination, summing all amounts.
// endingAt is optional; omit to let the API default to now.
async function sumCosts(apiKey, startingAt, endingAt) {
  let total = 0;
  let page = null;

  do {
    const url = new URL(`${ANTHROPIC_API_BASE}/v1/organizations/cost_report`);
    url.searchParams.set('starting_at', toISOString(startingAt));
    if (endingAt) url.searchParams.set('ending_at', toISOString(endingAt));
    url.searchParams.set('bucket_width', '1d');
    if (page) url.searchParams.set('page', page);

    const res = await fetch(url.toString(), {
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
      },
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Anthropic API ${res.status}: ${body}`);
    }

    const data = await res.json();

    for (const bucket of data.data) {
      for (const result of bucket.results) {
        total += parseFloat(result.amount); // amounts are in cents
      }
    }

    page = data.has_more ? data.next_page : null;
  } while (page);

  return total;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, x-api-key, anthropic-version',
        },
      });
    }

    if (url.pathname !== '/cost') {
      return new Response('Not found', { status: 404 });
    }

    const apiKey = request.headers.get('x-api-key') ?? '';
    if (!apiKey) {
      return jsonResponse({ error: 'missing x-api-key header' }, 401);
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const d28 = addDays(today, -28);
    const d56 = addDays(today, -56);

    try {
      const [currentTotal, previousTotal] = await Promise.all([
        sumCosts(apiKey, d28, null),  // no ending_at → up to now
        sumCosts(apiKey, d56, d28),
      ]);

      return jsonResponse({
        current_total: formatUSD(currentTotal / 100),
        previous_total: formatUSD(previousTotal / 100),
        current_start: toISOString(d28),
        current_end: toISOString(today),
      });
    } catch (err) {
      return jsonResponse({ error: err.message }, 502);
    }
  },
};
