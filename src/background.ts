import browser from "webextension-polyfill";

console.log("Canva Bulk BG Remover background script loaded");

browser.runtime.onInstalled.addListener((details) => {
  console.log("Extension installed:", details);
});

// Handle extension icon click and popup
browser.action.onClicked.addListener(async (tab) => {
  if (tab.url?.includes('canva.com')) {
    // Open popup for Canva pages
    console.log('Opening popup for Canva page');
  } else {
    // Show notification for non-Canva pages
    browser.notifications.create({
      type: 'basic',
      iconUrl: 'icon/48.png',
      title: 'Canva Bulk BG Remover',
      message: 'Please navigate to a Canva folder to use this extension.'
    });
  }
});

// Listen for messages from content script or popup
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Background received message:', message);

  if (message.action === 'logMessage') {
    console.log('Content script log:', message.message);
  }

  return true;
});
