# tg-bodega-cat

A small interactive ASCII cat living inside a single Telegram channel message, running on Cloudflare Workers.

    +----------------------------+
    |  *          .         .-   |
    |       .          .   (     |
    |   .       zZz         '-   |
    |                            |
    |                            |
    |     /\_/\            )     |
    |    ( -.- )          (      |
    |    /     \         |~~~|)  |
    |    (")_(")_/       |___|   |
    |============================|
    +----------------------------+

Edits the same message on button clicks (feed / pet) instead of sending temporary messages.

## Setup

1. Deploy with `wrangler deploy`, or paste `dist/worker.js` directly into the Cloudflare Workers dashboard.
2. Add three environment variables to the Worker:
   - `BOT_TOKEN` — bot token (admin with edit permission in the channel)
   - `CHANNEL_ID` — `@channel` or `-100...`
   - `MESSAGE_ID` — ID of an existing message sent by the bot
3. Open `https://<your-worker>.workers.dev/setup` once to register the webhook and render the cat.

Dialogues are in `src/scripts.js`.

## License

MIT
