# Claude API Cost — TRMNL Plugin

A [TRMNL](https://usetrmnl.com) plugin that shows your Anthropic API spending at a glance.

Displays your current 28-day total alongside the previous 28-day total for comparison, so you always have a sense of whether your usage is trending up or down.

## How it works

TRMNL polls a Cloudflare Worker, which fetches paginated cost data from the [Anthropic Admin API](https://docs.anthropic.com/en/api/admin-api/cost) and returns a simple JSON summary. Your Anthropic Admin API key is entered once in TRMNL plugin settings and forwarded directly to the Worker — it is never stored in Cloudflare.

```
TRMNL → Cloudflare Worker → Anthropic Admin API
```

## Setup

1. **Get an Anthropic Admin API key.** In the [Anthropic Console](https://console.anthropic.com), go to Settings → API Keys and create an Admin key (starts with `sk-ant-admin`). Admin keys are required to access cost data.

2. **Add the plugin to your TRMNL device.** Install it from the TRMNL plugin directory, or sideload it via the dashboard.

3. **Enter your Admin API key.** When prompted for the *Anthropic Admin API Key* field, paste in the key from step 1.

That's it. TRMNL polls every 15 minutes by default.

## Limitations

- **UTC bucketing.** The Anthropic cost API buckets usage by UTC day regardless of your timezone. The date range displayed uses your local timezone for labels, but the underlying data windows are UTC-aligned.
- **28-day window only.** The plugin shows a fixed trailing 28-day window; there is no way to view historical periods beyond that.
- **Organization-level data.** The cost report covers your entire Anthropic organization, not per-user or per-project breakdowns.

## Self-hosting the Worker

If you prefer to run your own Cloudflare Worker instead of using the one bundled with this plugin:

```bash
cd cloudflare-worker
npm install -g wrangler
npx wrangler deploy
```

Then update the polling URL in `src/settings.yml` to point to your Worker.

## License

GPL v3 — see [LICENSE](LICENSE).
