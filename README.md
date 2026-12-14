# Canva Bulk Background Remover

Chrome extension that removes the background from every image in a Canva folder in one run. It drives Canva's own "BG Remover" tool for each image, one after another, and can save each result to your Downloads folder.

Background removal is a Canva feature that needs a Canva plan that includes it. The extension only automates the clicks you would otherwise make by hand.

## Features

- Detects when you are inside a Canva folder (`canva.com/folder/...`)
- Works through the folder automatically: open image, open the editor, run BG Remover, wait for it to finish, go back, next image
- Optional auto-download of each processed image into a `canva-bg-removed` folder, named after the image
- Live progress with a download counter in the side panel
- Export a CSV list of downloaded files and clear the history
- Runs only on `www.canva.com`; nothing is sent to any server

## Install from source

```bash
git clone https://github.com/fabwaseem/canva-bulk-bg-remover.git
cd canva-bulk-bg-remover
pnpm install
pnpm build
```

Open `chrome://extensions/`, enable Developer mode, click "Load unpacked" and choose the `dist` folder.

## Use

1. Open a Canva folder that contains images.
2. Click the extension icon to open the side panel. It shows "Canva Folder Detected".
3. Optionally switch auto-download on or off.
4. Click the start button and leave the tab open until the run finishes.

## Tech stack

React, TypeScript, Vite, Tailwind CSS, Chrome Extension Manifest V3 (side panel, content script, service worker).

## Notes

Canva can change its interface at any time, which can break the automation. This is an independent project and is not affiliated with Canva.

## License

MIT, see [LICENSE](LICENSE).

Built by [Waseem Anjum](https://fabwaseem.com).
