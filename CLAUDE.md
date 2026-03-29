# TRMNL Claude Cost Plugin

A TRMNL plugin that shows Anthropic API spending over the last 28 days. Designed to be publishable to the TRMNL plugin library — the user provides their own Anthropic Admin API key when adding the plugin.

For general TRMNL plugin dev guidance (local preview, xhrSelectSearch, etc.) see `../CLAUDE.md`.

## What it shows

- Current 28-day period total spend (dollar figure, prominently)
- The Claude / Anthropic logo
- Start and end dates of the 28-day window (today minus 28 days → today)
- Previous 28-day period spend (smaller, for comparison)

## Project structure

```txt
.trmnlp.yml            # Local preview config (not committed — edit as needed)
.ruby-version          # 3.4.9
cloudflare-worker/
  index.js             # Worker source
  wrangler.toml        # Deploy config (name: trmnl-claude-cost)
src/
  settings.yml
  full.liquid
  half_horizontal.liquid
  half_vertical.liquid
  quadrant.liquid
  shared.liquid
```

## Architecture

TRMNL polls the Cloudflare Worker, which fetches paginated cost data from the Anthropic Admin API and returns a simple JSON object. No secrets stored in Cloudflare — the user's Anthropic Admin API key is entered as a custom field in TRMNL plugin settings and forwarded to the Worker via `polling_headers`.

```
TRMNL polling → Cloudflare Worker → Anthropic Admin API /v1/organizations/cost_report
```

Deploy: `cd cloudflare-worker && npx wrangler deploy`

## Anthropic Admin API

- **Endpoint:** `GET https://api.anthropic.com/v1/organizations/cost_report`
- **Auth:** `x-api-key` header (admin key, starts with `sk-ant-admin...`)
- **Key params:** `starting_at`, `ending_at` (RFC 3339), `bucket_width=1d`
- **Pagination:** max 7 days per page; follow `next_page` token while `has_more: true`
- **Amount field:** decimal string in **cents** — divide by 100 to get dollars
- **Bucketing:** `bucket_width=1d` always snaps to UTC midnight regardless of timezone in `starting_at`/`ending_at`. There is no timezone parameter. The Worker uses UTC windows; local-time date labels are computed in Liquid using `trmnl.user.utc_offset`.

## Local preview

The `.trmnlp.yml` reads the admin key from the environment:

```yaml
custom_fields:
  anthropic_admin_key: "{{ env.ANTHROPIC_ADMIN_KEY }}"
```

Export `ANTHROPIC_ADMIN_KEY` to your shell, then run `trmnlp serve`.

