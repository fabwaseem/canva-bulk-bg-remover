import browser from "webextension-polyfill";

console.log("Canva Bulk BG Remover background script loaded");

// Global variables for download management
let currentImageName = "";
const downloadedImagesArray: Array<{
  filename: string;
  timestamp: number;
  url?: string;
}> = [];

browser.runtime.onInstalled.addListener((details) => {
  console.log("Extension installed:", details);

  // Initialize storage
  browser.storage.local.set({ downloadedImages: [] });
});

// Handle extension icon click to open sidepanel
browser.action.onClicked.addListener(async (tab) => {
  if (tab.url?.includes("canva.com")) {
    console.log("Opening sidepanel for Canva page");
    try {
      // Use chrome.sidePanel API for Chromium browsers
      if (typeof chrome !== 'undefined' && chrome.sidePanel && tab.windowId) {
        await chrome.sidePanel.open({ windowId: tab.windowId });
      }
    } catch (error) {
      console.error("Failed to open sidepanel:", error);
    }
  } else {
    // Show notification for non-Canva pages
    browser.notifications.create({
      type: "basic",
      iconUrl: "icon/48.png",
      title: "Canva Bulk BG Remover",
      message: "Please navigate to a Canva folder to use this extension.",
    });
  }
});

// Listen for messages from content script or sidepanel
browser.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
  console.log("Background received message:", message);

  if (message.type === "DOWNLOAD_IMAGE") {
    // Handle image download requests
    try {
      console.log("Download image request:", message.url);

      if (!currentImageName) {
        console.warn("No current image name set for download");
        return { success: false, error: "No image name set" };
      }

      // Create filename with timestamp to avoid conflicts
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const filename = `canva-bg-removed/${currentImageName}_${timestamp}.png`;

      // Start the download
      const downloadId = await browser.downloads.download({
        url: message.url,
        filename: filename,
        saveAs: false,
      });

      console.log(
        "Download started with ID:",
        downloadId,
        "Filename:",
        filename
      );

      // Track downloaded images
      const downloadRecord = {
        filename: currentImageName,
        timestamp: Date.now(),
        url: message.url,
      };

      downloadedImagesArray.push(downloadRecord);

      // Store download history in local storage
      await browser.storage.local.set({
        downloadedImages: downloadedImagesArray,
      });

      return { success: true, downloadId, filename };
    } catch (error) {
      console.error("Download failed:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  if (message.type === "SET_CURRENT_IMAGE_NAME") {
    // Set the current image name for downloads
    currentImageName = message.imageName;
    console.log("Current image name set to:", currentImageName);
    return { success: true };
  }

  if (message.type === "GET_DOWNLOADED_IMAGES") {
    // Return list of downloaded images
    try {
      const result = await browser.storage.local.get(["downloadedImages"]);
      return { success: true, data: result.downloadedImages || [] };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  if (message.type === "CLEAR_DOWNLOADED_IMAGES") {
    // Clear the downloaded images list
    try {
      downloadedImagesArray.length = 0;
      await browser.storage.local.set({ downloadedImages: [] });
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  if (message.action === "logMessage") {
    console.log("Content script log:", message.message);
  }

  return true;
});
