import { SIDE_PANEL_PORT } from '../shared/messages';
import type { ContentMessage, PanelMessage, BackgroundMessage } from '../shared/messages';
import { tailorResume, retailorResume } from '../shared/tailor';

// Open side panel on toolbar icon click
chrome.action.onClicked.addListener((tab) => {
  if (tab.id) chrome.sidePanel.open({ tabId: tab.id });
});

// Port registry
const panelPorts = new Map<string | number, chrome.runtime.Port>();

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== SIDE_PANEL_PORT) return;
  const id = port.sender?.tab?.id ?? 'popup';
  panelPorts.set(id, port);

  port.onMessage.addListener((msg: PanelMessage) => handlePanelMessage(msg, port));
  port.onDisconnect.addListener(() => panelPorts.delete(id));

  // Send stored JD on connect
  chrome.storage.session.get('latestJD').then((r) => {
    if (r.latestJD) send(port, { type: 'JD_READY', payload: r.latestJD });
  }).catch(() => {});
});

// Messages from content scripts
chrome.runtime.onMessage.addListener((msg: ContentMessage, sender, sendResponse) => {
  if (msg.type === 'JD_EXTRACTED') {
    handleJD(msg.payload).then(() => sendResponse({ ack: true })).catch(() => sendResponse({ ack: false }));
    return true;
  }
  return false;
});

async function handleJD(payload: { text: string; title: string; url: string }) {
  const hash = await hashText(payload.text);
  const jdData = { ...payload, hash };
  await chrome.storage.session.set({ latestJD: jdData });
  for (const [, port] of panelPorts) send(port, { type: 'JD_READY', payload: jdData });
}

async function handlePanelMessage(msg: PanelMessage, port: chrome.runtime.Port) {
  switch (msg.type) {
    case 'TAILOR_REQUEST':
      try {
        const result = await tailorResume(msg.resumeText, msg.jdText, msg.jobTitle);
        send(port, { type: 'TAILOR_DONE', result });
      } catch (e: any) {
        send(port, { type: 'ERROR', error: e?.message || 'Tailoring failed' });
      }
      break;

    case 'RETAILOR_REQUEST':
      try {
        const result = await retailorResume(msg.currentResumeText, msg.jdText, msg.targetRole, msg.instructions);
        send(port, { type: 'RETAILOR_DONE', result });
      } catch (e: any) {
        send(port, { type: 'ERROR', error: e?.message || 'Re-tailoring failed' });
      }
      break;

    case 'GET_STATE':
      try {
        const r = await chrome.storage.session.get('latestJD');
        if (r.latestJD) send(port, { type: 'JD_READY', payload: r.latestJD });
      } catch {}
      break;
  }
}

function send(port: chrome.runtime.Port, msg: BackgroundMessage) {
  try { port.postMessage(msg); } catch {}
}

async function hashText(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

// Tab cleanup
chrome.tabs.onRemoved.addListener(() => {});
chrome.alarms.onAlarm.addListener(() => {});
