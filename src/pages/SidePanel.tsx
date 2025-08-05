import React, { useEffect, useState } from "react";
import browser from "webextension-polyfill";

interface ProcessingStatus {
  isProcessing: boolean;
  currentImageIndex: number;
  totalImages: number;
  downloadedCount: number;
}

export default function SidePanel() {
  const [isCanvaFolder, setIsCanvaFolder] = useState(false);
  const [folderUrl, setFolderUrl] = useState("");
  const [processing, setProcessing] = useState(false);
  const [downloadEnabled, setDownloadEnabled] = useState(true);
  const [downloadedImages, setDownloadedImages] = useState<Array<any>>([]);
  const [status, setStatus] = useState<ProcessingStatus>({
    isProcessing: false,
    currentImageIndex: 0,
    totalImages: 0,
    downloadedCount: 0,
  });
  const [message, setMessage] = useState("");

  useEffect(() => {
    checkCurrentPage();
    loadDownloadedImages();
  }, []);

  const loadDownloadedImages = async () => {
    try {
      const response = await browser.runtime.sendMessage({
        type: "GET_DOWNLOADED_IMAGES",
      });
      if (response.success) {
        setDownloadedImages(response.data);
      }
    } catch (error) {
      console.error("Error loading downloaded images:", error);
    }
  };

  const toggleDownload = async () => {
    try {
      const [tab] = await browser.tabs.query({
        active: true,
        currentWindow: true,
      });

      if (tab.id) {
        const newDownloadState = !downloadEnabled;
        await browser.tabs.sendMessage(tab.id, {
          action: "toggleDownload",
          enabled: newDownloadState,
        });
        setDownloadEnabled(newDownloadState);
      }
    } catch (error) {
      console.error("Error toggling download:", error);
    }
  };

  const clearDownloadHistory = async () => {
    try {
      const response = await browser.runtime.sendMessage({
        type: "CLEAR_DOWNLOADED_IMAGES",
      });
      if (response.success) {
        setDownloadedImages([]);
        setMessage("✅ Download history cleared");
      }
    } catch (error) {
      console.error("Error clearing download history:", error);
      setMessage("❌ Failed to clear download history");
    }
  };

  const downloadCsv = () => {
    if (downloadedImages.length === 0) {
      setMessage("❌ No downloaded images to export");
      return;
    }

    const csvContent = [
      "Filename,Timestamp,URL",
      ...downloadedImages.map(
        (img) =>
          `"${img.filename}","${new Date(img.timestamp).toISOString()}","${
            img.url || ""
          }"`
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `canva-downloaded-images-${new Date().toISOString().slice(0, 10)}.csv`
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setMessage("✅ CSV downloaded");
  };

  const checkCurrentPage = async () => {
    try {
      const [tab] = await browser.tabs.query({
        active: true,
        currentWindow: true,
      });

      if (tab.id) {
        const response = await browser.tabs.sendMessage(tab.id, {
          action: "checkCanvaFolder",
        });
        setIsCanvaFolder(response.isCanvaFolder);
        if (response.folderUrl) {
          setFolderUrl(response.folderUrl);
        }
      }
    } catch (error) {
      console.error("Error checking current page:", error);
      setMessage("Error: Make sure you are on a Canva page");
    }
  };

  const startBulkRemoval = async () => {
    if (processing) return;

    setProcessing(true);

    try {
      const [tab] = await browser.tabs.query({
        active: true,
        currentWindow: true,
      });

      if (tab.id) {
        const response = await browser.tabs.sendMessage(tab.id, {
          action: "startBulkRemoval",
        });

        if (response.success) {
          setMessage(`✅ ${response.message}`);
        } else {
          setMessage(`❌ ${response.message}`);
        }
      }
    } catch (error) {
      console.error("Error starting bulk removal:", error);
      setMessage("❌ Error: Could not start background removal");
    } finally {
      setProcessing(false);
    }
  };

  const getStatus = async () => {
    try {
      const [tab] = await browser.tabs.query({
        active: true,
        currentWindow: true,
      });

      if (tab.id) {
        const response = await browser.tabs.sendMessage(tab.id, {
          action: "getStatus",
        });
        setStatus(response);
      }
    } catch (error) {
      console.error("Error getting status:", error);
    }
  };

  // Poll for status updates when processing
  useEffect(() => {
    let interval: NodeJS.Timeout | undefined;

    if (processing || status.isProcessing) {
      interval = setInterval(getStatus, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [processing, status.isProcessing]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-white flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-6 text-white sticky top-0 z-10">
        <div className="flex items-center justify-center space-x-3">
          <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2L2 7v10c0 5.55 3.84 10 9 10s9-4.45 9-10V7l-10-5z" />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-bold">Canva BG Remover</h1>
            <p className="text-purple-100 text-sm">Bulk automation tool</p>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-6 flex-1">
        {isCanvaFolder ? (
          <div className="space-y-4">
            {/* Status Indicator */}
            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-green-800 font-medium">
                  Canva Folder Detected
                </span>
              </div>
              <p className="text-green-600 text-xs mt-2 break-all bg-green-100 p-2 rounded-lg">
                {folderUrl}
              </p>
            </div>

            {/* Download Controls */}
            <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
              <h3 className="text-sm font-semibold text-gray-700">Download Settings</h3>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Auto-download processed images</span>
                <button
                  onClick={toggleDownload}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full ${
                    downloadEnabled ? 'bg-purple-600' : 'bg-gray-200'
                  } transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2`}
                >
                  <span
                    className={`${
                      downloadEnabled ? 'translate-x-6' : 'translate-x-1'
                    } inline-block h-4 w-4 transform rounded-full bg-white transition`}
                  />
                </button>
              </div>
            </div>

            {/* Action Button or Processing Status */}
            {!processing && !status.isProcessing ? (
              <button
                onClick={startBulkRemoval}
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold py-4 px-6 rounded-xl hover:from-purple-700 hover:to-blue-700 transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg hover:shadow-xl"
              >
                <div className="flex items-center justify-center space-x-2">
                  <svg
                    className="w-5 h-5"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M8.5,13.5L11,16.5L14.5,12L19,18H5M21,19V5C21,3.89 20.1,3 19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19Z" />
                  </svg>
                  <span>
                    Start Bulk BG Removal {downloadEnabled ? "& Download" : ""}
                  </span>
                </div>
              </button>
            ) : (
              <div className="bg-white border border-gray-200 rounded-xl p-6 text-center space-y-4">
                {/* Animated spinner */}
                <div className="w-12 h-12 mx-auto">
                  <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin"></div>
                </div>

                <div className="space-y-2">
                  <p className="text-gray-700 font-medium">
                    Processing images...
                  </p>
                  {status.totalImages > 0 && (
                    <>
                      <div className="bg-gray-200 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-purple-600 to-blue-600 h-full transition-all duration-300 ease-out"
                          style={{
                            width: `${
                              ((status.currentImageIndex + 1) /
                                status.totalImages) *
                              100
                            }%`,
                          }}
                        ></div>
                      </div>
                      <div className="text-sm text-gray-600 space-y-1">
                        <p>
                          Image {status.currentImageIndex + 1} of{" "}
                          {status.totalImages}
                        </p>
                        {downloadEnabled && (
                          <p className="text-blue-600">
                            Downloaded: {status.downloadedCount}
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Downloaded Images Section */}
            {downloadedImages.length > 0 && (
              <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-gray-700">
                    Downloaded Images ({downloadedImages.length})
                  </h3>
                  <div className="flex space-x-2">
                    <button
                      onClick={downloadCsv}
                      className="text-xs px-3 py-1 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                    >
                      Export CSV
                    </button>
                    <button
                      onClick={clearDownloadHistory}
                      className="text-xs px-3 py-1 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {downloadedImages.slice(-5).map((img, index) => (
                    <div key={index} className="text-xs p-2 bg-gray-50 rounded">
                      <div className="font-medium text-gray-700">{img.filename}</div>
                      <div className="text-gray-500">
                        {new Date(img.timestamp).toLocaleString()}
                      </div>
                    </div>
                  ))}
                  {downloadedImages.length > 5 && (
                    <div className="text-xs text-gray-500 text-center py-1">
                      ... and {downloadedImages.length - 5} more
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 mx-auto bg-red-100 rounded-full flex items-center justify-center">
              <svg
                className="w-8 h-8 text-red-600"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M13,13H11V7H13M12,17.3A1.3,1.3 0 0,1 10.7,16A1.3,1.3 0 0,1 12,14.7A1.3,1.3 0 0,1 13.3,16A1.3,1.3 0 0,1 12,17.3M15.73,3H8.27L3,8.27V15.73L8.27,21H15.73L21,15.73V8.27L15.73,3Z" />
              </svg>
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-gray-800">
                Not a Canva Folder
              </h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Please navigate to a Canva folder URL like:
              </p>
              <code className="inline-block bg-gray-100 text-gray-800 px-3 py-2 rounded-lg text-xs break-all">
                https://www.canva.com/folder/YOUR_FOLDER_ID
              </code>
            </div>

            <button
              onClick={checkCurrentPage}
              className="px-6 py-3 border-2 border-purple-600 text-purple-600 font-medium rounded-xl hover:bg-purple-600 hover:text-white transition-all duration-200"
            >
              Refresh Page Check
            </button>
          </div>
        )}

        {/* Message Display */}
        {message && (
          <div className={`p-3 rounded-lg text-sm ${
            message.includes('✅') 
              ? 'bg-green-100 text-green-800 border border-green-200' 
              : 'bg-red-100 text-red-800 border border-red-200'
          }`}>
            {message}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-gray-200 p-4 bg-gray-50 mt-auto">
        <div className="space-y-2 text-xs text-gray-600">
          <p className="flex items-center space-x-1">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
              <path d="M13,9H11V7H13M13,17H11V11H13M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z" />
            </svg>
            <span>Make sure all images are visible before starting</span>
          </p>
          <p className="flex items-center space-x-1">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
              <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" />
            </svg>
            <span>Downloads saved to 'canva-bg-removed' folder</span>
          </p>
        </div>
      </div>
    </div>
  );
}
