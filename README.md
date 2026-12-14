# Film Room

A local-first video tagging and clipping tool for coaches and community sports. Open footage, mark plays at the current timestamp, and save a selected range as WebM. There is no account, analytics, or upload endpoint.

## Run locally

Run this from the project directory:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open http://127.0.0.1:8765 in Chrome or Edge. No JavaScript package installation is needed. You can use your own video or `synthetic-demo.webm`, a generated, silent test pattern.

1. Choose a video. Enter a label and select **Add at playhead**. Click a tag to seek to it. Outside controls, keys **1–9** add quick markers and **Space** plays or pauses.
2. **Download tags CSV** before refreshing or opening a different file. Tags aren't saved between sessions.
3. Set the start and end of a clip, preview it, then select **Export WebM**. Export runs in real time and the boundaries are approximate. Keep the tab active.

This is an early release. WebM export depends on browser recording and source codec support. Firefox, Safari, and Windows export have not been verified. Do not post real athlete footage in GitHub issues; a synthetic reproduction is enough.

## Checks and contributing

Use Node.js 20 or later to run `node --test test.mjs`. For a browser smoke test, open the synthetic video, tag two points, download the CSV, and preview/export seconds 1–3. Reopen the exported WebM to confirm it plays. Issues and small pull requests with reproduction steps are welcome.

## License

MIT. See [LICENSE](LICENSE).
