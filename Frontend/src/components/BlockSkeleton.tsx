export function BlockSkeleton({ position }: { position: { x: number; y: number } }) {
  return (
    <div
      className="absolute"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: 'translate(-50%, -50%)',
      }}
    >
      <div className="w-[400px] glass rounded-2xl shadow-lg border border-border/50 overflow-hidden animate-pulse">
        <div className="px-5 py-3 border-b border-border/50 bg-white/40">
          <div className="h-5 bg-muted rounded w-2/3"></div>
        </div>
        <div className="px-5 py-4 space-y-3">
          <div className="h-4 bg-muted rounded w-full"></div>
          <div className="h-4 bg-muted rounded w-5/6"></div>
          <div className="h-4 bg-muted rounded w-4/6"></div>
        </div>
      </div>
    </div>
  );
}
