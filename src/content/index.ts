/**
 * Content script — polls for text selection every 1 second.
 * Sends highlighted text to the side panel via background.
 */
let lastSentText = '';

setInterval(() => {
  try {
    const text = window.getSelection()?.toString().trim() ?? '';
    if (text.length > 30 && text !== lastSentText) {
      lastSentText = text;
      chrome.runtime.sendMessage(
        {
          type: 'JD_EXTRACTED',
          payload: { text, title: document.title, url: window.location.href },
        },
        () => { if (chrome.runtime.lastError) { /* ignore */ } }
      );
    }
  } catch { /* extension context invalidated */ }
}, 1000);
