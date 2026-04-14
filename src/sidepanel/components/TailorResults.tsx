import React, { useState, useMemo } from 'react';
import { useStore } from '../store';
import { unmaskPII } from '../lib/pii_masker';
import { downloadPDF, downloadDOCX } from '../lib/download';
import type { PIIReplacement } from '../../shared/types';

interface Props { port: React.MutableRefObject<{ postMessage: (m: any) => void }>; }

export function TailorResults({ port }: Props) {
  const { tailorResult, jdText, jdTitle, isRetailoring, setRetailoring, setError } = useStore();
  const [editInstructions, setEditInstructions] = useState('');
  const [accepted, setAccepted] = useState(false);

  if (!tailorResult) return null;
  const { originalScore, newScore, tailoredText, keywordsAdded } = tailorResult;
  const scoreImproved = newScore > originalScore;
  const gradeFor = (s: number) => s >= 85 ? 'A' : s >= 70 ? 'B' : s >= 55 ? 'C' : 'D';
  const colorFor = (g: string) => ({ A: '#22c55e', B: '#60a5fa', C: '#f59e0b', D: '#f87171' }[g] || '#8b949e');
  const og = gradeFor(originalScore), ng = gradeFor(newScore);

  const handleRetailor = () => {
    if (!editInstructions.trim()) { setError('Describe what changes you want.'); return; }
    setRetailoring(true);
    port.current.postMessage({ type: 'RETAILOR_REQUEST', currentResumeText: tailoredText, jdText, targetRole: jdTitle, instructions: editInstructions });
    setEditInstructions('');
  };

  const getFullText = async () => {
    const r = await chrome.storage.session.get('pii_replacements');
    const reps: PIIReplacement[] = r.pii_replacements || [];
    return unmaskPII(tailoredText, reps);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(await getFullText());
    alert('Copied to clipboard!');
  };

  const handleDownloadPDF = async () => {
    await downloadPDF(await getFullText());
  };

  const handleDownloadDOCX = async () => {
    await downloadDOCX(await getFullText());
  };

  const startOver = () => { chrome.storage.session.remove('latestJD'); useStore.setState({ jdText: '', jdTitle: '', jdHash: '', tailorResult: null }); useStore.getState().setScreen('preview'); };

  return (
    <div>
      {/* Scores */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
        <div style={{ flex: 1, background: '#161b22', border: '1px solid #21262d', borderRadius: '10px', padding: '14px', textAlign: 'center' }}>
          <p style={{ margin: '0 0 6px', fontSize: '11px', color: '#8b949e', textTransform: 'uppercase' }}>Before</p>
          <div style={{ fontSize: '28px', fontWeight: 700, color: colorFor(og) }}>{originalScore}%</div>
          <div style={{ fontSize: '12px', color: colorFor(og), fontWeight: 600 }}>Grade {og}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: '20px', color: scoreImproved ? '#22c55e' : '#8b949e' }}>&rarr;</div>
        <div style={{ flex: 1, background: '#161b22', border: `1px solid ${colorFor(ng)}33`, borderRadius: '10px', padding: '14px', textAlign: 'center' }}>
          <p style={{ margin: '0 0 6px', fontSize: '11px', color: '#8b949e', textTransform: 'uppercase' }}>After</p>
          <div style={{ fontSize: '28px', fontWeight: 700, color: colorFor(ng) }}>{newScore}%</div>
          <div style={{ fontSize: '12px', color: colorFor(ng), fontWeight: 600 }}>Grade {ng}</div>
        </div>
      </div>
      {scoreImproved && <div style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: '8px', padding: '10px', marginBottom: '16px', textAlign: 'center', fontSize: '13px', color: '#22c55e' }}>+{(newScore - originalScore).toFixed(1)}% improvement</div>}

      {/* Added Keywords */}
      {keywordsAdded.length > 0 && (
        <div style={{ marginBottom: '16px' }}>
          <p style={{ margin: '0 0 8px', fontSize: '11px', color: '#8b949e', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Added Keywords</p>
          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
            {keywordsAdded.map((kw, i) => <span key={i} style={{ background: 'rgba(34,197,94,0.15)', color: '#4ade80', padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 500 }}>{kw}</span>)}
          </div>
        </div>
      )}

      {/* Resume Preview */}
      <div style={{ marginBottom: '16px' }}>
        <p style={{ margin: '0 0 6px', fontSize: '11px', color: '#8b949e', textTransform: 'uppercase' }}>Tailored Resume</p>
        <div style={{ background: '#fff', border: '1px solid #d0d7de', borderRadius: '4px', padding: '24px 20px', maxHeight: '400px', overflowY: 'auto', fontSize: '12px', lineHeight: 1.8, color: '#1a1a1a', whiteSpace: 'pre-wrap', fontFamily: "'Georgia','Times New Roman',serif", boxShadow: '0 1px 4px rgba(0,0,0,0.1)' }}>
          <HighlightedResume text={tailoredText} keywords={keywordsAdded} />
        </div>
      </div>

      {/* Actions */}
      {!accepted ? (
        <div style={{ marginBottom: '16px' }}>
          <button onClick={() => setAccepted(true)} style={{ width: '100%', padding: '12px', background: 'linear-gradient(135deg,#22c55e,#16a34a)', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '15px', fontWeight: 600, marginBottom: '8px' }}>Accept Tailored Resume</button>
          <div style={{ background: '#161b22', border: '1px solid #21262d', borderRadius: '8px', padding: '12px' }}>
            <p style={{ margin: '0 0 8px', fontSize: '12px', color: '#8b949e' }}>Want changes? Tell me in your own words:</p>
            <textarea value={editInstructions} onChange={(e) => setEditInstructions(e.target.value)} placeholder='"make summary shorter", "add more SQL", "focus on leadership"' style={{ width: '100%', minHeight: '60px', padding: '8px', background: '#0d1117', border: '1px solid #30363d', borderRadius: '6px', color: '#e6edf3', fontSize: '12px', lineHeight: 1.5, resize: 'vertical', boxSizing: 'border-box' }} />
            <button onClick={handleRetailor} disabled={isRetailoring || !editInstructions.trim()} style={{ width: '100%', padding: '10px', background: isRetailoring ? '#21262d' : 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff', border: 'none', borderRadius: '6px', cursor: isRetailoring ? 'not-allowed' : 'pointer', fontSize: '13px', fontWeight: 600, marginTop: '8px' }}>{isRetailoring ? 'Re-tailoring...' : 'Re-tailor with My Changes'}</button>
          </div>
        </div>
      ) : (
        <div style={{ marginBottom: '16px' }}>
          <div style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: '8px', padding: '10px', marginBottom: '12px', textAlign: 'center', fontSize: '13px', color: '#22c55e' }}>Resume accepted!</div>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
            <button onClick={handleDownloadPDF} style={{ flex: 1, padding: '10px', background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>Download PDF</button>
            <button onClick={handleDownloadDOCX} style={{ flex: 1, padding: '10px', background: 'linear-gradient(135deg,#2563eb,#3b82f6)', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>Download DOCX</button>
          </div>
          <button onClick={handleCopy} style={{ width: '100%', padding: '10px', background: '#21262d', color: '#e6edf3', border: '1px solid #30363d', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>Copy to Clipboard</button>
          <button onClick={() => setAccepted(false)} style={{ width: '100%', padding: '8px', background: 'none', border: 'none', color: '#484f58', cursor: 'pointer', fontSize: '12px' }}>Go back to edit</button>
        </div>
      )}
      <button onClick={startOver} style={{ width: '100%', padding: '8px', background: 'none', border: 'none', color: '#484f58', cursor: 'pointer', fontSize: '12px' }}>Tailor for a different job</button>
    </div>
  );
}

function HighlightedResume({ text, keywords }: { text: string; keywords: string[] }) {
  const parts = useMemo(() => {
    if (!keywords.length) return null;
    const words = new Set<string>();
    for (const kw of keywords) for (const w of kw.split(/[\s,;:]+/)) { const c = w.replace(/[^a-zA-Z0-9+#.-]/g, '').trim(); if (c.length > 2) words.add(c); }
    if (!words.size) return null;
    const regex = new RegExp(`\\b(${Array.from(words).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'gi');
    const result: Array<{ text: string; hl: boolean }> = [];
    let last = 0; let m: RegExpExecArray | null;
    while ((m = regex.exec(text)) !== null) { if (m.index > last) result.push({ text: text.slice(last, m.index), hl: false }); result.push({ text: m[0], hl: true }); last = regex.lastIndex; }
    if (last < text.length) result.push({ text: text.slice(last), hl: false });
    return result;
  }, [text, keywords]);
  if (!parts) return <>{text}</>;
  return <>{parts.map((p, i) => p.hl ? <mark key={i} style={{ background: '#bbf7d0', color: '#14532d', padding: '0 2px', borderRadius: '2px' }}>{p.text}</mark> : <span key={i}>{p.text}</span>)}</>;
}
