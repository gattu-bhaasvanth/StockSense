import React from 'react';

export default function AnimatedBackground() {
  return (
    <>
      {/* Aurora glow layer */}
      <div
        className="aurora-glow-layer"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 0,
          pointerEvents: 'none',
          overflow: 'hidden',
          background: '#050608',
        }}
      >
        {/* Top indigo ambient glow spanning search section and stock hero header */}
        <div style={{
          position: 'absolute',
          width: '920px',
          height: '520px',
          top: '-80px',
          left: '8%',
          borderRadius: '50%',
          background: 'radial-gradient(ellipse at center, rgba(99,102,241,0.14) 0%, rgba(79,70,229,0.06) 45%, transparent 72%)',
          animation: 'aurora1 14s ease-in-out infinite alternate',
          filter: 'blur(70px)',
          willChange: 'transform',
          pointerEvents: 'none',
        }} />

        {/* Top right emerald ambient glow spanning search and hero header */}
        <div style={{
          position: 'absolute',
          width: '780px',
          height: '480px',
          top: '10px',
          right: '-6%',
          borderRadius: '50%',
          background: 'radial-gradient(ellipse at center, rgba(16,185,129,0.12) 0%, rgba(34,197,94,0.05) 45%, transparent 72%)',
          animation: 'aurora2 16s ease-in-out infinite alternate',
          filter: 'blur(70px)',
          willChange: 'transform',
          pointerEvents: 'none',
        }} />

        {/* Bottom center indigo glow */}
        <div style={{
          position: 'absolute',
          width: '600px',
          height: '500px',
          bottom: '-200px',
          left: '50%',
          transform: 'translateX(-50%)',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(79,70,229,0.20) 0%, transparent 65%)',
          animation: 'aurora3 18s ease-in-out infinite alternate',
          filter: 'blur(65px)',
          willChange: 'transform',
          pointerEvents: 'none',
        }} />
      </div>

      {/* Dot grid overlay */}
      <div
        className="grid-overlay"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 0,
          pointerEvents: 'none',
          backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          WebkitMaskImage: 'radial-gradient(ellipse 100% 120% at 50% 50%, black 70%, transparent 100%)',
          maskImage: 'radial-gradient(ellipse 100% 120% at 50% 50%, black 70%, transparent 100%)',
        }}
      />

      <style>{`
        .aurora-glow-layer,
        .aurora-glow-layer div,
        .grid-overlay {
          pointer-events: none !important;
        }
        @keyframes aurora1 {
          0%   { transform: translate(0px, 0px) scale(1); }
          33%  { transform: translate(40px, -30px) scale(1.1); }
          66%  { transform: translate(-20px, 40px) scale(0.95); }
          100% { transform: translate(30px, 20px) scale(1.05); }
        }
        @keyframes aurora2 {
          0%   { transform: translate(0px, 0px) scale(1); }
          50%  { transform: translate(-50px, 30px) scale(1.15); }
          100% { transform: translate(20px, -40px) scale(0.9); }
        }
        @keyframes aurora3 {
          0%   { transform: translateX(-50%) scale(1); }
          50%  { transform: translateX(-40%) scale(1.2); }
          100% { transform: translateX(-60%) scale(0.85); }
        }
      `}</style>
    </>
  );
}
