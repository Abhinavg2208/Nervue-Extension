import React from 'react';

export function SkeletonLoader() {
  return (
    <div style={{ padding: '16px 0' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
        <div style={{ ...p, width: 24, height: 24, borderRadius: '50%' }} />
        <span style={{ color: '#8b949e', fontSize: '14px' }}>Tailoring your resume...</span>
      </div>
      {[1, 2, 3].map((i) => (
        <div key={i} style={{ background: '#161b22', border: '1px solid #21262d', borderRadius: '10px', padding: '14px', marginBottom: '10px' }}>
          <div style={{ ...p, width: '60px', height: '10px', borderRadius: '4px', marginBottom: '8px' }} />
          <div style={{ ...p, width: '100%', height: '14px', borderRadius: '4px', marginBottom: '6px' }} />
          <div style={{ ...p, width: '85%', height: '14px', borderRadius: '4px' }} />
        </div>
      ))}
      <style>{`@keyframes np{0%,100%{opacity:.3}50%{opacity:.6}}`}</style>
    </div>
  );
}
const p: React.CSSProperties = { background: '#21262d', animation: 'np 1.5s ease-in-out infinite' };
