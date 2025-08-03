import browser from "webextension-polyfill";

class CanvaBulkBgRemover {
  private isProcessing = false;
  private currentImageIndex = 0;
  private totalImages = 0;
  private imageButtons: HTMLElement[] = [];

  constructor() {
    this.setupMessageListener();
  }

  private setupMessageListener() {
    browser.runtime.onMessage.addListener(
      (message: any, sender: any, sendResponse: (response?: any) => void) => {
        if (message.action === 'startBulkRemoval') {
          this.startBulkBackgroundRemoval()
            .then(result => sendResponse(result))
            .catch(error => sendResponse({ success: false, error: error.message }));
          return true; // Will respond asynchronously
        } else if (message.action === 'checkCanvaFolder') {
          const result = this.checkIfCanvaFolder();
          sendResponse(result);
        } else if (message.action === 'getStatus') {
          sendResponse({
            isProcessing: this.isProcessing,
            currentImageIndex: this.currentImageIndex,
            totalImages: this.totalImages
          });
        }
      }
    );
  }

  public checkIfCanvaFolder(): { isCanvaFolder: boolean; folderUrl?: string } {
    const currentUrl = window.location.href;
    const canvaFolderRegex = /^https:\/\/www\.canva\.com\/folder\/[A-Za-z0-9]+/;

    if (canvaFolderRegex.test(currentUrl)) {
      return { isCanvaFolder: true, folderUrl: currentUrl };
    }

    return { isCanvaFolder: false };
  }

  private async startBulkBackgroundRemoval(): Promise<{ success: boolean; message: string; processed?: number }> {
    if (this.isProcessing) {
      return { success: false, message: 'Already processing images' };
    }

    const folderCheck = this.checkIfCanvaFolder();
    if (!folderCheck.isCanvaFolder) {
      return { success: false, message: 'Not in a Canva folder. Please navigate to a Canva folder first.' };
    }

    this.isProcessing = true;
    this.currentImageIndex = 0;

    try {
      // Get all image buttons directly without relying on container
      // Look for divs with role="button" and the three stable classes
      this.imageButtons = Array.from(document.querySelectorAll('div[role="button"]')).filter(
        (div) => div.classList.contains('Fjcg6g') &&
                 div.classList.contains('Lmvvew') &&
                 div.classList.contains('_3zJSg')
      ) as HTMLElement[];

      this.totalImages = this.imageButtons.length;

      if (this.totalImages === 0) {
        throw new Error('No images found in this folder.');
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
        processed: this.totalImages
      };

    } catch (error) {
      console.error('Error during bulk processing:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    } finally {
      this.isProcessing = false;
      this.currentImageIndex = 0;
    }
  }

  private async processImage(imageButton: HTMLElement, imageNumber: number): Promise<void> {
    console.log(`Processing image ${imageNumber}/${this.totalImages}`);

    // Click on the image to open it
    imageButton.click();

    // Wait for the image to load and the editor to open
    await this.sleep(2000);

    // Wait for and click the BG Remover button
    const bgRemoverButton = await this.waitForBgRemoverButton();

    if (!bgRemoverButton) {
      console.warn(`BG Remover button not found for image ${imageNumber}, skipping...`);
      await this.goBackToFolder();
      return;
    }

    // Click the BG Remover button
    bgRemoverButton.click();
    console.log(`Clicked BG Remover for image ${imageNumber}`);

    // Wait for background removal to complete by monitoring the download button
    const downloadReady = await this.waitForDownloadButtonReady();

    if (!downloadReady) {
      console.warn(`Download button not ready for image ${imageNumber}, skipping download...`);
      await this.goBackToFolder();
      return;
    }

    // Download the processed image
    await this.downloadImage(imageNumber);

    // Go back to the folder view
    await this.goBackToFolder();
  }

  private async waitForBgRemoverButton(maxWaitTime = 10000): Promise<HTMLElement | null> {
    const startTime = Date.now();

    while (Date.now() - startTime < maxWaitTime) {
      const button = document.querySelector('button[aria-label="BG Remover"]') as HTMLElement;

      if (button && button.offsetParent !== null) { // Check if button is visible
        return button;
      }

      await this.sleep(500);
    }

    return null;
  }

  private async waitForDownloadButtonReady(maxWaitTime = 60000): Promise<boolean> {
    const startTime = Date.now();
    console.log('Waiting for background removal to complete and download button to be ready...');

    while (Date.now() - startTime < maxWaitTime) {
      // Look for the download button with the arrow down SVG
      const downloadButton = document.querySelector('button[aria-label="Download"]') as HTMLElement;

      if (downloadButton && downloadButton.offsetParent !== null) {
        // Check if the button contains the arrow down SVG (indicates BG removal is complete)
        const arrowDownSvg = downloadButton.querySelector('svg path[d*="m11.25 15.85"]');

        if (arrowDownSvg) {
          console.log('Download button is ready with arrow down icon');
          // Wait a bit more to ensure the image is fully loaded
          await this.sleep(1000);
          return true;
        }

        // Also check for any loading indicators in the button
        const loadingIndicator = downloadButton.querySelector('[role="progressbar"], .loading, .spinner');
        if (loadingIndicator) {
          console.log('Download button still has loading indicator, waiting...');
        }
      }

      await this.sleep(1000);
    }

    console.warn('Download button did not become ready within timeout');
    return false;
  }

  private async downloadImage(imageNumber: number): Promise<void> {
    console.log(`Downloading processed image ${imageNumber}`);

    // Find and click the download button
    const downloadButton = document.querySelector('button[aria-label="Download"]') as HTMLElement;

    if (downloadButton && downloadButton.offsetParent !== null) {
      downloadButton.click();
      console.log(`Initiated download for image ${imageNumber}`);

      // Wait a bit for the download to start
      await this.sleep(1500);
    } else {
      console.warn(`Download button not found for image ${imageNumber}`);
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
      '.back-button',
      '.close-button'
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
    console.warn('No back button found, using browser navigation');
    window.history.back();
    await this.sleep(2000);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Initialize the content script
new CanvaBulkBgRemover();
