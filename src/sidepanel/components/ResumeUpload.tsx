import React, { useState, useCallback } from 'react';
import { useStore } from '../store';
import { parseFile } from '../lib/file_parser';

const RESUME_KEY = 'nervue_resume';

export function ResumeUpload() {
  const { setResume, setScreen, resumeText } = useStore();
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [pasteText, setPasteText] = useState('');

  if (resumeText) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 16px' }}>
        <div style={{ fontSize: '40px', marginBottom: '12px' }}>&#10003;</div>
        <h3 style={{ marginBottom: '8px' }}>Resume Ready</h3>
        <p style={{ color: '#8b949e', fontSize: '13px', marginBottom: '16px' }}>Highlight a job description to start tailoring.</p>
        <button onClick={() => setScreen('preview')} style={btnStyle}>Continue</button>
        <button onClick={() => useStore.setState({ resumeText: '', resumeName: '' })} style={{ ...btnStyle, background: '#21262d', marginTop: '8px' }}>Upload Different Resume</button>
      </div>
    );
  }

  const save = async (text: string, name: string) => {
    await chrome.storage.local.set({ [RESUME_KEY]: text });
    setResume(text, name);
  };

  const handleFile = useCallback(async (file: File) => {
    if (!file) return;
    setParsing(true);
    try {
      const text = await parseFile(file);
      if (!text.trim()) throw new Error('No text extracted from file.');
      await save(text.trim(), file.name);
    } catch (e: any) {
      alert(e.message || 'Failed to parse file. Try pasting your resume text instead.');
    } finally {
      setParsing(false);
    }
  }, []);

  return (
    <div style={{ padding: '24px 16px' }}>
      <h3 style={{ marginBottom: '8px', textAlign: 'center' }}>Add Your Resume</h3>
      <p style={{ color: '#8b949e', fontSize: '13px', marginBottom: '20px', textAlign: 'center' }}>Your resume stays local — PII is masked before AI processing.</p>
      <div onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }} onClick={() => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.pdf,.docx,.txt'; i.onchange = () => { if (i.files?.[0]) handleFile(i.files[0]); }; i.click(); }} style={{ border: `2px dashed ${dragging ? '#7c3aed' : '#30363d'}`, borderRadius: '12px', padding: '28px 24px', cursor: 'pointer', textAlign: 'center', background: dragging ? 'rgba(124,58,237,0.05)' : 'transparent' }}>
        {parsing ? (
          <p style={{ color: '#8b949e', margin: 0 }}>Parsing resume...</p>
        ) : (
          <>
            <div style={{ fontSize: '28px', marginBottom: '8px' }}>&#128196;</div>
            <p style={{ color: '#8b949e', fontSize: '13px', margin: 0 }}>Drop a PDF, DOCX, or TXT file — or click to browse</p>
          </>
        )}
      </div>
      <div style={{ textAlign: 'center', color: '#484f58', fontSize: '12px', margin: '16px 0' }}>or paste your resume text</div>
      <textarea value={pasteText} onChange={(e) => setPasteText(e.target.value)} placeholder="Paste your full resume text here..." style={{ width: '100%', minHeight: '120px', padding: '10px', background: '#0d1117', border: '1px solid #30363d', borderRadius: '8px', color: '#e6edf3', fontSize: '12px', lineHeight: 1.6, resize: 'vertical', boxSizing: 'border-box' }} />
      <button onClick={() => { if (pasteText.trim().length >= 50) save(pasteText.trim(), 'Pasted resume'); else alert('Paste at least 50 characters.'); }} disabled={pasteText.trim().length < 50} style={{ ...btnStyle, marginTop: '8px', opacity: pasteText.trim().length < 50 ? 0.5 : 1 }}>Use This Resume</button>
    </div>
  );
}

const btnStyle: React.CSSProperties = { width: '100%', padding: '10px', background: 'linear-gradient(135deg, #7c3aed, #a855f7)', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: 600 };
