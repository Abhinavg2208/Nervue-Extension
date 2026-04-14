import React from 'react';
import { useStore } from '../store';

export function ResumeViewer() {
  const { resumeText, resumeName, setShowResume, setScreen } = useStore();
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 100, display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid #21262d', background: '#161b22' }}>
        <div><h3 style={{ margin: 0, fontSize: '14px' }}>Uploaded Resume</h3><p style={{ margin: '2px 0 0', fontSize: '11px', color: '#8b949e' }}>{resumeName}</p></div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={() => { useStore.setState({ resumeText: '', resumeName: '' }); setShowResume(false); setScreen('upload'); }} style={{ padding: '4px 12px', background: '#21262d', border: '1px solid #30363d', color: '#e6edf3', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}>Change</button>
          <button onClick={() => setShowResume(false)} style={{ padding: '4px 12px', background: 'none', border: '1px solid #30363d', color: '#8b949e', borderRadius: '6px', cursor: 'pointer', fontSize: '16px' }}>&times;</button>
        </div>
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: '16px', fontSize: '12px', lineHeight: 1.7, color: '#c9d1d9', whiteSpace: 'pre-wrap', fontFamily: 'monospace', background: '#0d1117' }}>{resumeText}</div>
    </div>
  );
}
