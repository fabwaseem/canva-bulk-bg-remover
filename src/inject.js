// Inject Script: Canva Image URL Interceptor
// This script intercepts Canva's network requests to extract download URLs

(function () {
  console.log("Canva URL interceptor injected");

  // Store the original XMLHttpRequest.prototype.open method
  const originalXMLHttpRequestOpen = window.XMLHttpRequest.prototype.open;

  // Override XMLHttpRequest.prototype.open to intercept requests
  window.XMLHttpRequest.prototype.open = function (
    method,
    url,
    async,
    user,
    password
  ) {
    // Store method and URL for later use
    this._method = method;
    this._url = url;

    // Add event listener for when the request completes
    this.addEventListener("load", function () {
      // Check if this is a transformation job request or export request
      if (
        this._url.includes("/transformationjob") ||
        this._url.includes("/export")
      ) {
        let requestBody = {};

        // If it's a POST request with a body, try to parse it
        if (this._method === "POST" && this._body) {
          try {
            requestBody = JSON.parse(this._body);
          } catch (error) {
            console.error("Failed to parse request body:", error);
          }
        }

        // Process response to extract download URLs
        const responseText = this.responseText;

        // Look for various Canva media URLs in the response
        const mediaUrlPatterns = [
          "https://media-transformation.canva.com/",
          "https://export-download.canva.com/",
          "https://document-export.canva.com/",
        ];

        mediaUrlPatterns.forEach((pattern) => {
          const mediaUrlStartIndex = responseText.indexOf(pattern);

          // skip if "-mask.png" is present
          if (mediaUrlStartIndex !== -1 && responseText.includes("-mask.png")) {
            return; // Skip this URL if it contains "-mask.png"
          }

          if (mediaUrlStartIndex !== -1) {
            // Find the end of the URL (next quote character)
            const mediaUrlEndIndex = responseText.indexOf(
              '"',
              mediaUrlStartIndex
            );

            if (mediaUrlEndIndex !== -1) {
              // Extract the full media URL
              const mediaUrl = responseText.substring(
                mediaUrlStartIndex,
                mediaUrlEndIndex
              );

              // Create a hidden div to store the URL in the DOM
              const hiddenDiv = document.createElement("div");
              hiddenDiv.style.height = "0px";
              hiddenDiv.style.overflow = "hidden";
              hiddenDiv.style.position = "absolute";
              hiddenDiv.style.left = "-9999px";
              hiddenDiv.setAttribute("id", "hiddenDownloadUrl");
              hiddenDiv.setAttribute("data-url-type", "download");
              hiddenDiv.textContent = mediaUrl;
              document.body.appendChild(hiddenDiv);

              console.log("Intercepted download URL:", mediaUrl);
            }
          }
        });
      }
    });

    // Call the original open method with all arguments
    originalXMLHttpRequestOpen.apply(this, arguments);
  };

  // Store the original XMLHttpRequest.prototype.send method
  const originalXMLHttpRequestSend = window.XMLHttpRequest.prototype.send;

  // Override XMLHttpRequest.prototype.send to capture request bodies
  window.XMLHttpRequest.prototype.send = function (requestBody) {
    // Store the request body for the load event listener
    this._body = requestBody;

    // Call the original send method
    originalXMLHttpRequestSend.apply(this, [requestBody]);
  };

  // Store the original fetch function
  const originalFetch = window.fetch;

  // Override the global fetch function
  window.fetch = async function (url, options) {
    // Make the request
    const response = await originalFetch.apply(this, arguments);

    // Check if this is a request to export or transformation endpoints
    if (
      typeof url === "string" &&
      (url.includes("/transformationjob") || url.includes("/export"))
    ) {
      try {
        const responseClone = response.clone();
        const responseText = await responseClone.text();

        // Look for Canva's media URLs in the response
        const mediaUrlPatterns = [
          "https://media-transformation.canva.com/",
          "https://export-download.canva.com/",
          "https://document-export.canva.com/",
        ];

        mediaUrlPatterns.forEach((pattern) => {
          const mediaUrlStartIndex = responseText.indexOf(pattern);

          if (mediaUrlStartIndex !== -1) {
            const mediaUrlEndIndex = responseText.indexOf(
              '"',
              mediaUrlStartIndex
            );

            if (mediaUrlEndIndex !== -1) {
              const mediaUrl = responseText.substring(
                mediaUrlStartIndex,
                mediaUrlEndIndex
              );

              // Create a hidden div to store the URL in the DOM
              const hiddenDiv = document.createElement("div");
              hiddenDiv.style.height = "0px";
              hiddenDiv.style.overflow = "hidden";
              hiddenDiv.style.position = "absolute";
              hiddenDiv.style.left = "-9999px";
              hiddenDiv.setAttribute("id", "hiddenDownloadUrl");
              hiddenDiv.setAttribute("data-url-type", "download");
              hiddenDiv.textContent = mediaUrl;
              document.body.appendChild(hiddenDiv);

              console.log("Intercepted download URL via fetch:", mediaUrl);
            }
          }
        });
      } catch (error) {
        console.error("Error processing fetch response:", error);
      }
    }

    return response;
  };

  // Listen for download requests from content script
  window.addEventListener("message", function (event) {
    if (event.source !== window) return;

    if (event.data.type === "TRIGGER_DOWNLOAD") {
      console.log("Triggering download for current image");
      // This can be used to trigger specific download actions if needed
    }
  });
})();
