import browser from "webextension-polyfill";

class CanvaBulkBgRemover {
  private isProcessing = false;
  private currentImageIndex = 0;
  private totalImages = 0;
  private imageButtons: HTMLElement[] = [];
  private downloadEnabled = true;
  private downloadedCount = 0;

  constructor() {
    this.setupMessageListener();
    this.injectUrlInterceptor();
    this.setupDownloadUrlListener();
  }

  private setupMessageListener() {
    browser.runtime.onMessage.addListener(
      (message: any, sender: any, sendResponse: (response?: any) => void) => {
        if (message.action === "startBulkRemoval") {
          this.startBulkBackgroundRemoval()
            .then((result) => sendResponse(result))
            .catch((error) =>
              sendResponse({ success: false, error: error.message })
            );
          return true; // Will respond asynchronously
        } else if (message.action === "checkCanvaFolder") {
          const result = this.checkIfCanvaFolder();
          sendResponse(result);
        } else if (message.action === "getStatus") {
          sendResponse({
            isProcessing: this.isProcessing,
            currentImageIndex: this.currentImageIndex,
            totalImages: this.totalImages,
            downloadedCount: this.downloadedCount,
          });
        } else if (message.action === "toggleDownload") {
          this.downloadEnabled = message.enabled;
          sendResponse({
            success: true,
            downloadEnabled: this.downloadEnabled,
          });
        }
      }
    );
  }

  private injectUrlInterceptor() {
    try {
      const script = document.createElement("script");
      script.src = browser.runtime.getURL("src/inject.js");
      script.onload = () => {
        console.log("URL interceptor script injected successfully");
        script.remove();
      };
      script.onerror = () => {
        console.error("Failed to inject URL interceptor script");
        script.remove();
      };
      (document.head || document.documentElement).appendChild(script);
    } catch (error) {
      console.error("Error injecting URL interceptor:", error);
    }
  }

  private setupDownloadUrlListener() {
    // Monitor DOM changes to detect when hidden download URLs are added
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.addedNodes) {
          this.checkForDownloadUrl();
        }
      });
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  private checkForDownloadUrl() {
    const hiddenUrlElement = document.getElementById("hiddenDownloadUrl");
    if (hiddenUrlElement && this.downloadEnabled) {
      const extractedUrl = hiddenUrlElement.textContent;
      if (extractedUrl) {
        console.log("Found download URL:", extractedUrl);
        this.handleDownloadUrl(extractedUrl);
        hiddenUrlElement.remove();
      }
    }
  }

  private async handleDownloadUrl(url: string) {
    try {
      const response = await browser.runtime.sendMessage({
        type: "DOWNLOAD_IMAGE",
        url: url,
      });

      if (response.success) {
        this.downloadedCount++;
        console.log(`Downloaded image: ${response.filename}`);
      } else {
        console.error("Download failed:", response.error);
      }
    } catch (error) {
      console.error("Error handling download URL:", error);
    }
  }

  public checkIfCanvaFolder(): { isCanvaFolder: boolean; folderUrl?: string } {
    const currentUrl = window.location.href;
    const canvaFolderRegex = /^https:\/\/www\.canva\.com\/folder\/[A-Za-z0-9]+/;

    if (canvaFolderRegex.test(currentUrl)) {
      return { isCanvaFolder: true, folderUrl: currentUrl };
    }

    return { isCanvaFolder: false };
  }

  private async startBulkBackgroundRemoval(): Promise<{
    success: boolean;
    message: string;
    processed?: number;
  }> {
    if (this.isProcessing) {
      return { success: false, message: "Already processing images" };
    }

    const folderCheck = this.checkIfCanvaFolder();
    if (!folderCheck.isCanvaFolder) {
      return {
        success: false,
        message:
          "Not in a Canva folder. Please navigate to a Canva folder first.",
      };
    }

    this.isProcessing = true;
    this.currentImageIndex = 0;

    try {
      // Get all image buttons directly without relying on container
      // Look for divs with role="button" and the three stable classes
      this.imageButtons = Array.from(
        document.querySelectorAll('div[role="button"]')
      ).filter(
        (div) =>
          div.classList.contains("Fjcg6g") &&
          div.classList.contains("Lmvvew") &&
          div.classList.contains("_3zJSg")
      ) as HTMLElement[];

      this.totalImages = this.imageButtons.length;

      if (this.totalImages === 0) {
        throw new Error("No images found in this folder.");
      }

      console.log(`Found ${this.totalImages} images to process`);

      // Process each image
      for (let i = 0; i < this.imageButtons.length; i++) {
        this.currentImageIndex = i;
        await this.processImage(this.imageButtons[i], i + 1);

        // Add a small delay between images to avoid overwhelming Canva
        await this.sleep(1500);
      }

      return {
        success: true,
        message: `Successfully processed ${this.totalImages} images`,
        processed: this.totalImages,
      };
    } catch (error) {
      console.error("Error during bulk processing:", error);
      return {
        success: false,
        message:
          error instanceof Error ? error.message : "Unknown error occurred",
      };
    } finally {
      this.isProcessing = false;
      this.currentImageIndex = 0;
    }
  }

  private async processImage(
    imageButton: HTMLElement,
    imageNumber: number
  ): Promise<void> {
    console.log(`Processing image ${imageNumber}/${this.totalImages}`);

    // Try to get image name from various possible selectors
    const imageName = this.getImageName(imageButton, imageNumber);

    // Set current image name for download
    await browser.runtime.sendMessage({
      type: "SET_CURRENT_IMAGE_NAME",
      imageName: imageName,
    });

    // Click on the image to open it
    imageButton.click();

    // Wait for the image to load and the editor to open
    await this.sleep(2000);

    // Wait for and click the BG Remover button
    const bgRemoverButton = await this.waitForBgRemoverButton();

    if (!bgRemoverButton) {
      console.warn(
        `BG Remover button not found for image ${imageNumber}, skipping...`
      );
      await this.goBackToFolder();
      return;
    }

    // Click the BG Remover button
    bgRemoverButton.click();
    console.log(`Clicked BG Remover for image ${imageNumber}`);

    // Wait for background removal to complete
    await this.waitForBackgroundRemovalComplete();

    // If download is enabled, trigger download process
    if (this.downloadEnabled) {
      await this.triggerDownload();
    }

    // Go back to the folder view
    await this.goBackToFolder();
  }

  private getImageName(imageButton: HTMLElement, imageNumber: number): string {
    // Try to find image name from various selectors
    const possibleSelectors = [
      'span.okuB5A[role="none"]',
      "[aria-label]",
      "img[alt]",
      "[title]",
    ];

    for (const selector of possibleSelectors) {
      try {
        const element =
          imageButton.querySelector(selector) ||
          imageButton.closest("div")?.querySelector(selector);

        if (element) {
          const name =
            element.getAttribute("aria-label") ||
            element.getAttribute("alt") ||
            element.getAttribute("title") ||
            element.textContent?.trim();

          if (name && name.length > 0) {
            return this.sanitizeFilename(name);
          }
        }
      } catch (error) {
        console.warn(`Error getting name with selector ${selector}:`, error);
      }
    }

    // Fallback to generic name with timestamp
    const timestamp = new Date()
      .toISOString()
      .slice(0, 19)
      .replace(/[:.]/g, "-");
    return `canva-image-${imageNumber}-${timestamp}`;
  }

  private sanitizeFilename(filename: string): string {
    // Remove or replace invalid filename characters
    return filename
      .replace(/[<>:"/\\|?*]/g, "-")
      .replace(/\s+/g, "_")
      .substring(0, 100); // Limit length
  }

  private async triggerDownload(): Promise<void> {
    // Wait a bit for any download URLs to be intercepted
    await this.sleep(1000);

    // Send message to inject script to trigger any pending downloads
    window.postMessage({ type: "TRIGGER_DOWNLOAD" }, "*");

    // Wait for download to process
    await this.sleep(2000);
  }
  private async waitForBgRemoverButton(
    maxWaitTime = 10000
  ): Promise<HTMLElement | null> {
    const startTime = Date.now();

    while (Date.now() - startTime < maxWaitTime) {
      const button = document.querySelector(
        'button[aria-label="BG Remover"]'
      ) as HTMLElement;

      if (button && button.offsetParent !== null) {
        // Check if button is visible
        return button;
      }

      await this.sleep(500);
    }

    return null;
  }

  private async waitForBackgroundRemovalComplete(
    maxWaitTime = 30000
  ): Promise<void> {
    const startTime = Date.now();

    // Wait for the background removal process to complete
    // This is a bit tricky as we need to detect when Canva has finished processing
    // We'll wait for any loading indicators to disappear
    while (Date.now() - startTime < maxWaitTime) {
      // Check if there are any loading spinners or processing indicators
      const loadingIndicators = document.querySelectorAll(
        '[role="progressbar"], .loading, [aria-label*="Loading"], [aria-label*="Processing"]'
      );

      if (loadingIndicators.length === 0) {
        // Wait a bit more to ensure processing is complete
        await this.sleep(2000);
        break;
      }

      await this.sleep(1000);
    }
  }

  private async goBackToFolder(): Promise<void> {
    // Try to find and click a back button or close button to return to folder view
    // This might need adjustment based on Canva's UI structure

    // Look for common back navigation patterns
    const backSelectors = [
      '[aria-label*="Back"]',
      '[aria-label*="Close"]',
      'button[data-testid*="back"]',
      'button[data-testid*="close"]',
      ".back-button",
      ".close-button",
    ];

    for (const selector of backSelectors) {
      const backButton = document.querySelector(selector) as HTMLElement;
      if (backButton && backButton.offsetParent !== null) {
        backButton.click();
        await this.sleep(1000);
        return;
      }
    }

    // If no back button found, try using browser back
    console.warn("No back button found, using browser navigation");
    window.history.back();
    await this.sleep(2000);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// Initialize the content script
new CanvaBulkBgRemover();
