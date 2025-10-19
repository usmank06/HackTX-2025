interface BlockArrowProps {
  from: { x: number; y: number };
  to: { x: number; y: number };
  label: string;
}

export function BlockArrow({ from, to, label }: BlockArrowProps) {
  // Calculate the midpoint for the label
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2;

  // Calculate the angle for the arrow
  const angle = Math.atan2(to.y - from.y, to.x - from.x) * (180 / Math.PI);

  // Calculate the length of the arrow
  const length = Math.sqrt(Math.pow(to.x - from.x, 2) + Math.pow(to.y - from.y, 2));

  return (
    <div className="absolute inset-0 pointer-events-none">
      <svg className="w-full h-full" style={{ position: 'absolute', top: 0, left: 0 }}>
        <defs>
          <marker
            id="arrowhead"
            markerWidth="10"
            markerHeight="10"
            refX="9"
            refY="3"
            orient="auto"
            fill="#ff1b8d"
          >
            <polygon points="0 0, 10 3, 0 6" />
          </marker>
        </defs>
        
        {/* Arrow line */}
        <line
          x1={from.x}
          y1={from.y}
          x2={to.x}
          y2={to.y}
          stroke="#ff1b8d"
          strokeWidth="2"
          markerEnd="url(#arrowhead)"
          opacity="0.6"
        />
      </svg>

      {/* Label */}
      <div
        className="absolute px-3 py-1 glass rounded-full text-xs max-w-[150px] truncate border border-accent/30 text-accent"
        style={{
          left: `${midX}px`,
          top: `${midY}px`,
          transform: 'translate(-50%, -50%)',
        }}
      >
        {label}
      </div>
    </div>
  );
}
