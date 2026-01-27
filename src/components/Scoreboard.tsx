interface ScoreboardProps {
  score: number;
  initialScore: number;
  total: number;
  currentIndex: number;
}

export default function Scoreboard({ score, initialScore, total, currentIndex }: ScoreboardProps) {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const scoreChange = score - initialScore;
  
  return (
    <div
      style={{
        padding: isMobile ? '12px' : '16px',
        backgroundColor: '#f9fafb',
        borderRadius: '8px',
        border: '1px solid #e5e7eb',
        display: 'flex',
        flexDirection: 'column',
        gap: isMobile ? '6px' : '8px',
      }}
    >
      <div style={{ fontSize: isMobile ? '18px' : '24px', fontWeight: 'bold', color: '#1f2937' }}>
        Taškai: {score}
      </div>
      {scoreChange !== 0 && (
        <div style={{ 
          fontSize: isMobile ? '12px' : '14px', 
          color: scoreChange > 0 ? '#10b981' : '#ef4444',
          fontWeight: 'bold'
        }}>
          {scoreChange > 0 ? '+' : ''}{scoreChange}
        </div>
      )}
      <div style={{ fontSize: isMobile ? '14px' : '16px', color: '#6b7280' }}>
        Progresas: {currentIndex} / {total}
      </div>
    </div>
  );
}
