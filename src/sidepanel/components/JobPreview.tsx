import React from 'react';
import { useStore } from '../store';
import { maskPII } from '../lib/pii_masker';

interface Props { port: React.MutableRefObject<{ postMessage: (m: any) => void }>; }

export function JobPreview({ port }: Props) {
  const { jdText, jdTitle, resumeText, setScreen } = useStore();

  const handleTailor = () => {
    if (!resumeText) { useStore.getState().setError('Upload your resume first.'); setScreen('upload'); return; }
    if (!jdText || jdText.length < 30) { useStore.getState().setError('Highlight a job description first.'); return; }
    const { masked, replacements } = maskPII(resumeText);
    chrome.storage.session.set({ pii_replacements: replacements });
    useStore.getState().setLoading(true);
    setScreen('loading');
    port.current.postMessage({ type: 'TAILOR_REQUEST', resumeText: masked, jdText, jobTitle: jdTitle });
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
        <StepDot n={1} label="Resume" done={!!resumeText} />
        <div style={{ flex: 1, borderBottom: '2px solid #21262d', alignSelf: 'center', marginBottom: '10px' }} />
        <StepDot n={2} label="Highlight JD" done={jdText.length > 30} active={jdText.length <= 30} />
        <div style={{ flex: 1, borderBottom: '2px solid #21262d', alignSelf: 'center', marginBottom: '10px' }} />
        <StepDot n={3} label="Tailor" done={false} />
      </div>

      {jdText.length <= 30 ? (
        <div style={{ textAlign: 'center', padding: '40px 8px' }}>
          <div style={{ fontSize: '48px', marginBottom: '12px' }}>&#9997;&#65039;</div>
          <h3 style={{ margin: '0 0 8px', fontSize: '16px' }}>Highlight a Job Description</h3>
          <p style={{ color: '#8b949e', fontSize: '13px', lineHeight: 1.6, maxWidth: '280px', margin: '0 auto 20px' }}>Select the job description text on any page. It will appear here automatically.</p>
          <div style={{ background: '#161b22', border: '1px solid #21262d', borderRadius: '8px', padding: '12px', textAlign: 'left', fontSize: '12px', color: '#8b949e', lineHeight: 1.8 }}>
            <strong style={{ color: '#e6edf3' }}>Tip:</strong> Select from "About the job" through "Requirements" for best results.
          </div>
        </div>
      ) : (
        <div>
          <div style={{ background: '#161b22', border: '1px solid #22c55e33', borderRadius: '10px', padding: '14px', marginBottom: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h3 style={{ margin: 0, fontSize: '15px' }}>{jdTitle || 'Job Description'}</h3>
              <span style={{ fontSize: '11px', color: '#22c55e', background: 'rgba(34,197,94,0.1)', padding: '2px 8px', borderRadius: '4px' }}>Captured</span>
            </div>
            <p style={{ margin: 0, fontSize: '11px', color: '#8b949e' }}>{jdText.length.toLocaleString()} characters</p>
          </div>
          <div style={{ background: '#0d1117', border: '1px solid #21262d', borderRadius: '8px', padding: '10px', maxHeight: '250px', overflowY: 'auto', fontSize: '12px', lineHeight: 1.6, color: '#c9d1d9', marginBottom: '14px' }}>
            {jdText.slice(0, 800)}{jdText.length > 800 && <span style={{ color: '#484f58' }}> ...({(jdText.length / 1000).toFixed(1)}k chars)</span>}
          </div>
          <button onClick={handleTailor} style={{ width: '100%', padding: '14px', background: 'linear-gradient(135deg, #7c3aed, #a855f7)', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '15px', fontWeight: 700 }}>Score &amp; Tailor My Resume</button>
          <button onClick={() => { chrome.storage.session.remove('latestJD'); useStore.setState({ jdText: '', jdTitle: '', jdHash: '' }); }} style={{ width: '100%', padding: '8px', background: 'none', border: 'none', color: '#484f58', cursor: 'pointer', fontSize: '12px', marginTop: '8px' }}>Highlight a different description</button>
        </div>
      )}
      <button onClick={() => setScreen('upload')} style={{ width: '100%', padding: '8px', background: 'none', border: 'none', color: '#484f58', cursor: 'pointer', fontSize: '11px', marginTop: '16px' }}>Change resume</button>
    </div>
  );
}

function StepDot({ n, label, done, active }: { n: number; label: string; done: boolean; active?: boolean }) {
  const bg = done ? '#22c55e' : active ? '#7c3aed' : '#21262d';
  const c = done || active ? '#fff' : '#484f58';
  return (<div style={{ textAlign: 'center' }}><div style={{ width: 28, height: 28, borderRadius: '50%', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: c, margin: '0 auto 4px' }}>{done ? '✓' : n}</div><div style={{ fontSize: 10, color: done ? '#22c55e' : active ? '#a78bfa' : '#484f58' }}>{label}</div></div>);
}
