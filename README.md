# Canva Bulk Background Remover

A Chrome1. T3. The extension will automatically:

- Click on each image in the folder
- Open the image editor
- Click the "BG Remover" button
- Wait for processing to complete
- Download the processed image (if enabled)
- Navigate back to the folder
- Move to the next image

### Step 4: Monitor Progress and Downloadswill show "✅ Canva Folder Detected" if you're in the right place

2. Configure download settings (optional)
3. Click "Start Bulk BG Removal & Download" (or just "Start Bulk BG Removal" if downloads are disabled)xtension that automates the process of removing backgrounds from multiple images in Canva folders using Canva's built-in background removal feature.

## Features

- ✅ **Automatic Detection**: Detects when you're in a Canva folder
- 🚀 **Bulk Processing**: Removes backgrounds from all images in a folder automatically
- � **Auto Download**: Automatically downloads processed images with backgrounds removed
- �📊 **Progress Tracking**: Shows real-time progress with download counter
- 🎯 **Smart Navigation**: Automatically navigates between images and back to the folder
- 📁 **Download Management**: Export CSV list of downloaded files and clear history
- 🔒 **Safe**: Uses Canva's official background removal feature

## Installation

1. **Download/Clone** this repository
2. **Build the extension**:
   ```bash
   cd canva-bulk-bg-remover
   pnpm install
   pnpm build
   ```
3. **Load in Chrome**:
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top-right)
   - Click "Load unpacked"
   - Select the `dist` folder from this project

## How to Use

### Step 1: Navigate to a Canva Folder

1. Go to [Canva](https://www.canva.com)
2. Navigate to any folder containing images
3. Make sure the URL looks like: `https://www.canva.com/folder/YOUR_FOLDER_ID`

### Step 2: Configure Download Settings

1. Click the extension icon to open the side panel
2. Toggle "Auto-download processed images" if you want to save files locally
3. The extension will create a "canva-bg-removed" folder in your Downloads directory

### Step 3: Start Bulk Removal

1. Click the extension icon in your Chrome toolbar
2. The side panel will show "✅ Canva Folder Detected" if you're in the right place
3. Click "Start Bulk BG Removal"
4. The extension will automatically:
   - Click on each image in the folder
   - Open the image editor
   - Click the "BG Remover" button
   - Wait for processing to complete
   - Navigate back to the folder
   - Move to the next image

### Step 3: Monitor Progress

- The side panel shows real-time progress with download counter
- You can see which image is currently being processed
- A progress bar shows completion percentage
- Download count is updated in real-time
- Use "Export CSV" to get a list of all downloaded files
- Use "Clear History" to reset the download counter

## Important Notes

⚠️ **Before You Start:**

- Make sure all images you want to process are visible in the folder
- Scroll down if there are many images to load them all
- Don't interact with the browser while processing is running
- The extension works with Canva's built-in BG Remover feature (requires Canva Pro/subscription)
- Downloaded images will be saved to your browser's default download location

⚠️ **Download Notes:**

- Files are saved in PNG format with transparent backgrounds
- Downloads are organized in a "canva-bg-removed" subfolder
- Original image names are preserved when possible
- Turn off downloads if you only want to remove backgrounds without saving locally

⚠️ **Limitations:**

- Only works on Canva folder pages
- Requires Canva Pro subscription for background removal
- May need adjustments if Canva updates their UI structure
- Processing time depends on image complexity and Canva's servers

## Technical Details

### How It Works

1. **Content Script**: Injected into Canva pages to interact with the DOM
2. **URL Interceptor**: Captures download URLs from Canva's network requests
3. **Side Panel Interface**: Provides user controls, download settings, and status updates
4. **Background Script**: Handles extension lifecycle, downloads, and storage
5. **Download Manager**: Automatically downloads processed images and tracks statistics

### Selectors Used

- Image buttons: `div[role="button"]` with classes `Fjcg6g`, `Lmvvew`, and `_3zJSg`
- BG Remover button: `button[aria-label="BG Remover"]`
- Download URL patterns: Intercepts Canva's transformation and export API calls

### Error Handling

- Detects if not in a Canva folder
- Handles missing elements gracefully
- Provides feedback for failed operations
- Includes timeouts to prevent infinite waiting

## Development

```bash
# Install dependencies
pnpm install

# Development build with watch mode
pnpm dev

# Production build
pnpm build
```

## Troubleshooting

### Extension Not Working

1. **Refresh the page** and try again
2. **Check if you're in a Canva folder** (URL should contain `/folder/`)
3. **Make sure images are loaded** (scroll down to load all images)
4. **Check browser console** for error messages

### BG Remover Button Not Found

- Ensure you have Canva Pro subscription
- Check if Canva has updated their UI (selectors may need updating)
- Try manually clicking BG Remover on one image to see if it works

### Processing Stops Unexpectedly

- Check browser console for errors
- Refresh the page and restart the process
- Make sure you don't interact with the page during processing

## Contributing

Feel free to open issues or submit pull requests if you find bugs or want to improve the extension.

## Disclaimer

This extension automates interactions with Canva's website. Make sure you comply with Canva's Terms of Service. The extension is provided as-is without warranties.

## License

MIT License - feel free to use and modify as needed.
