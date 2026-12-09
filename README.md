# Robox AI

A mobile-friendly Roblox game-building assistant that turns natural-language game ideas into structured development plans and Luau scripts.

## Deploy on Render

1. Sign in to Render and choose **New + → Blueprint**.
2. Connect this GitHub repository. Render detects `render.yaml`.
3. Deploy the web service.
4. To enable live AI, add `OPENROUTER_API_KEY` as a private environment variable in the Render service settings. Never put the key in frontend code or commit it to GitHub.
5. The default model is `openrouter/auto`. You may set `OPENROUTER_MODEL` to a model available to your provider account.

Do not add payment details just to test. If a provider requires billing or a paid plan, ask a parent or guardian to review that before proceeding.

## Run locally

Requires Node.js 18 or newer.

```bash
npm start
```

Then open http://localhost:3000.

## API

- `GET /api/status` reports whether the backend has an AI key configured.
- `POST /api/generate` accepts `{ "prompt": "...", "history": [] }`.

## Current limitations

This version creates build plans and Luau scripts for a person to add to Roblox Studio. It does not automatically generate 3D maps, edit a Roblox place, publish a game, or connect to Roblox Studio. Automatic Studio editing needs a separate integration running on a computer where Roblox Studio is available.
