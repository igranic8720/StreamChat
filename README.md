# StreamChat

Live chat from Twitch, YouTube and Kick in one window, with two OBS browser-source overlays.
No accounts, API keys or `.env` file: chat is read anonymously.

## Use it

```sh
npm install
npm run dist     # builds dist/StreamChat-<version>.AppImage
```

Start the app, connect channels in the sidebar (a Twitch or Kick channel name, or a YouTube live
URL), then add Browser sources in OBS using the two "Copy URL" buttons:

| URL | Shows |
| --- | --- |
| `http://127.0.0.1:5757/chat` | Live chat, transparent, scales with the source size. |
| `http://127.0.0.1:5757/focused` | The message you clicked, with a sound. `Esc` clears it. |

Channels still connected when you close the app reconnect on the next start; **Disconnect** forgets
one. The lists only hold messages from connected chats.

Start StreamChat before OBS. After that the overlays reload themselves whenever the app restarts.

### Sidebar settings

| Section | What it does | Default |
| --- | --- | --- |
| Overlay style | A look for the chat and one for the focused message (11 each), and the focused message's maximum size. | Classic, 90% |
| Focused message | Sound, volume, and how long the message stays up. | Pop, 80%, 10s |
| Chat speed | Slows the list, and optionally the `/chat` overlay, when chat is fast. Skipping messages is opt-in. | List: 6/s. Overlay: off |
| Emote lane | Puts emote-only messages in their own column. | Off |

Links in the list open in your browser; point at one to see where it really goes. They are not
clickable in the overlays.

The list holds still while your pointer is over it. If you scroll, it stays put until you press **Resume**.

Set `STREAMCHAT_PORT` to use another port. Your saved channels and settings belong to the address,
so changing the port starts them fresh.

Kick and YouTube are read through the same unofficial public feeds their own websites use, so they
can break when those sites change.

## Work on it

Needs Node 22.12 or newer.

```sh
npm run dev      # http://127.0.0.1:5173
npm test         # unit and property tests
npm run check    # type-check
npm run app      # build and open the desktop app
npm start        # after `npm run build`: the server without a window
```

### Where things are

```
electron/main.js        desktop shell: starts the server, opens the window
src/routes/             pages: control panel, /chat, /focused; endpoints under api/
src/lib/
  shared/               types and rules used by both server and browser
  server/<platform>/    how each platform's chat is read and parsed
  server/chat/          shares one connection per channel between viewers
  server/state.ts       the values the panel shares with the overlays
  client/               the pages' logic: chat lists, shared state, saved preferences
  components/           panel/ settings/ overlay/ chat/
  dom/                  Svelte actions (scrolling, text fitting, row picking)
  styles/               panel theme; one file per overlay look in chat/ and focus/
```

Tests sit next to the file they test.

### How data flows

A page opens `/api/<platform>?channel=…` and receives messages as Server-Sent Events. The control
panel publishes its choices to `/api/state`; the overlays listen there and follow along.

### Adding things

- **A platform:** add it to `Platform` (`shared/types.ts`) and `PLATFORMS` (`shared/platforms.ts`),
  write a `Source` in `server/<name>/source.ts`, and register it in `server/chat/index.ts`. The
  type-checker points out anything missed.
- **An overlay look:** add its id to `STYLES` (`shared/look.ts`), create `styles/chat/<id>.css` and
  `styles/focus/<id>.css`, and import each in the `index.css` beside it. A test checks both exist.
- **A shared setting:** add it to `Shared` and `SHARED` (`shared/state.ts`), then give it a control
  in `components/settings/` and a setter in `client/preferences.svelte.ts`.
