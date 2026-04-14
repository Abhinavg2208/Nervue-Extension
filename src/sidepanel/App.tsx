import React, { useEffect, useRef, useCallback } from 'react';
import { useStore } from './store';
import { SIDE_PANEL_PORT } from '../shared/messages';
import type { BackgroundMessage } from '../shared/messages';
import { ResumeUpload } from './components/ResumeUpload';
import { JobPreview } from './components/JobPreview';
import { TailorResults } from './components/TailorResults';
import { SkeletonLoader } from './components/SkeletonLoader';
import { ResumeViewer } from './components/ResumeViewer';

const RESUME_KEY = 'nervue_resume';

export function App() {
  const portRef = useRef<chrome.runtime.Port | null>(null);

  const handleMessage = useCallback((msg: BackgroundMessage) => {
    const s = useStore.getState();
    switch (msg.type) {
      case 'JD_READY':
        if (s.screen === 'preview' || s.screen === 'upload') s.setJD(msg.payload.text, msg.payload.title, msg.payload.hash);
        break;
      case 'TAILOR_DONE': s.setTailorResult(msg.result); break;
      case 'RETAILOR_DONE': s.updateResult(msg.result); break;
      case 'ERROR': s.setError(msg.error); break;
    }
  }, []);

  const connectPort = useCallback(() => {
    try {
      const port = chrome.runtime.connect({ name: SIDE_PANEL_PORT });
      portRef.current = port;
      port.onMessage.addListener(handleMessage);
      port.onDisconnect.addListener(() => { portRef.current = null; setTimeout(() => { if (document.visibilityState !== 'hidden') connectPort(); }, 1000); });
      port.postMessage({ type: 'GET_STATE' });
    } catch { setTimeout(connectPort, 2000); }
  }, [handleMessage]);

  useEffect(() => {
    chrome.storage.local.get(RESUME_KEY, (r) => {
      if (r[RESUME_KEY]) useStore.setState({ resumeText: r[RESUME_KEY], resumeName: 'Saved resume', screen: 'preview' });
    });
    connectPort();

    chrome.storage.session.get('latestJD').then((r) => {
      if (r.latestJD) { const s = useStore.getState(); if (s.screen === 'preview' && !s.jdText) s.setJD(r.latestJD.text, r.latestJD.title, r.latestJD.hash); }
    }).catch(() => {});

    const onStorage = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'session' && changes.latestJD?.newValue) {
        const s = useStore.getState();
        if (s.screen === 'preview') { const jd = changes.latestJD.newValue; s.setJD(jd.text, jd.title, jd.hash); }
      }
    };
    chrome.storage.onChanged.addListener(onStorage);
    const onVis = () => { if (document.visibilityState === 'visible' && !portRef.current) connectPort(); };
    document.addEventListener('visibilitychange', onVis);

    return () => { chrome.storage.onChanged.removeListener(onStorage); document.removeEventListener('visibilitychange', onVis); portRef.current?.disconnect(); };
  }, [connectPort]);

  const sendMsg = useCallback((msg: any) => {
    try { portRef.current?.postMessage(msg); } catch { connectPort(); setTimeout(() => { try { portRef.current?.postMessage(msg); } catch {} }, 500); }
  }, [connectPort]);
  const safePort = useRef({ postMessage: sendMsg });
  safePort.current.postMessage = sendMsg;

  const { screen, error, showResume } = useStore();

  return (
    <div style={{ minHeight: '100vh', background: '#0d1117', color: '#e6edf3', padding: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', borderBottom: '1px solid #21262d', paddingBottom: '12px' }}>
        <h1 style={{ margin: 0, fontSize: '18px', fontWeight: 700, background: 'linear-gradient(135deg, #7c3aed, #a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Nervue</h1>
        {useStore.getState().resumeText && <button onClick={() => useStore.getState().setShowResume(true)} style={{ background: 'none', border: '1px solid #30363d', color: '#8b949e', padding: '4px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '11px' }}>View Resume</button>}
      </div>
      {error && <div style={{ background: '#3d1f1f', border: '1px solid #6b3030', borderRadius: '8px', padding: '10px', marginBottom: '12px', fontSize: '13px', color: '#f87171', display: 'flex', justifyContent: 'space-between' }}><span>{error}</span><button onClick={() => useStore.getState().setError(null)} style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', fontSize: '16px' }}>&times;</button></div>}
      {showResume && <ResumeViewer />}
      {screen === 'upload' && <ResumeUpload />}
      {screen === 'preview' && <JobPreview port={safePort as any} />}
      {screen === 'loading' && <SkeletonLoader />}
      {screen === 'results' && <TailorResults port={safePort as any} />}
    </div>
  );
}
