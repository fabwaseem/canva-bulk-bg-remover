import React, { useEffect, useState } from 'react';
import browser from 'webextension-polyfill';
import "./Popup.css";

interface ProcessingStatus {
  isProcessing: boolean;
  currentImageIndex: number;
  totalImages: number;
}

export default function Popup() {
  const [isCanvaFolder, setIsCanvaFolder] = useState(false);
  const [folderUrl, setFolderUrl] = useState('');
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState<ProcessingStatus>({
    isProcessing: false,
    currentImageIndex: 0,
    totalImages: 0
  });
  const [message, setMessage] = useState('');

  useEffect(() => {
    checkCurrentPage();
  }, []);

  const checkCurrentPage = async () => {
    try {
      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      
      if (tab.id) {
        const response = await browser.tabs.sendMessage(tab.id, { action: 'checkCanvaFolder' });
        setIsCanvaFolder(response.isCanvaFolder);
        if (response.folderUrl) {
          setFolderUrl(response.folderUrl);
        }
      }
    } catch (error) {
      console.error('Error checking current page:', error);
      setMessage('Error: Make sure you are on a Canva page');
    }
  };

  const startBulkRemoval = async () => {
    if (processing) return;

    setProcessing(true);
    setMessage('Starting bulk background removal and download...');

    try {
      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      
      if (tab.id) {
        const response = await browser.tabs.sendMessage(tab.id, { action: 'startBulkRemoval' });
        
        if (response.success) {
          setMessage(`✅ ${response.message}`);
        } else {
          setMessage(`❌ ${response.message}`);
        }
      }
    } catch (error) {
      console.error('Error starting bulk removal:', error);
      setMessage('❌ Error: Could not start background removal');
    } finally {
      setProcessing(false);
    }
  };

  const getStatus = async () => {
    try {
      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      
      if (tab.id) {
        const response = await browser.tabs.sendMessage(tab.id, { action: 'getStatus' });
        setStatus(response);
        
        if (response.isProcessing) {
          setMessage(`Processing and downloading image ${response.currentImageIndex + 1} of ${response.totalImages}...`);
        }
      }
    } catch (error) {
      console.error('Error getting status:', error);
    }
  };

  // Poll for status updates when processing
  useEffect(() => {
    let interval: number;
    
    if (processing || status.isProcessing) {
      interval = setInterval(getStatus, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [processing, status.isProcessing]);

  return (
    <div className="popup-container">
      <div className="header">
        <img src="/icon-with-shadow.svg" alt="Extension Icon" />
        <h1>Canva Bulk BG Remover</h1>
      </div>
      
      <div className="content">
        {isCanvaFolder ? (
          <div className="folder-detected">
            <div className="status-indicator success">✅ Canva Folder Detected</div>
            <p className="folder-url">{folderUrl}</p>
            
            {!processing && !status.isProcessing ? (
              <button 
                className="primary-button"
                onClick={startBulkRemoval}
              >
                Start Bulk BG Removal & Download
              </button>
            ) : (
              <div className="processing-status">
                <div className="spinner"></div>
                <p>Processing...</p>
                {status.totalImages > 0 && (
                  <div className="progress">
                    <div className="progress-bar">
                      <div 
                        className="progress-fill"
                        style={{ 
                          width: `${((status.currentImageIndex + 1) / status.totalImages) * 100}%` 
                        }}
                      ></div>
                    </div>
                    <span className="progress-text">
                      {status.currentImageIndex + 1} / {status.totalImages}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="not-canva-folder">
            <div className="status-indicator error">❌ Not a Canva Folder</div>
            <p>
              Please navigate to a Canva folder URL like:
              <br />
              <code>https://www.canva.com/folder/YOUR_FOLDER_ID</code>
            </p>
            <button 
              className="secondary-button"
              onClick={checkCurrentPage}
            >
              Refresh
            </button>
          </div>
        )}
        
        {message && (
          <div className={`message ${message.startsWith('✅') ? 'success' : message.startsWith('❌') ? 'error' : 'info'}`}>
            {message}
          </div>
        )}
      </div>
      
      <div className="footer">
        <p>Extension will remove backgrounds and download all processed images automatically.</p>
      </div>
    </div>
  );
}
