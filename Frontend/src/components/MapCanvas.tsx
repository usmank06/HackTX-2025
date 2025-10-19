import { useEffect, useState, useRef } from 'react';
import { BlockCard } from './BlockCard';
import { BlockArrow } from './BlockArrow';
import { Button } from './ui/button';
import { Target } from 'lucide-react';

interface Message {
  messageId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface BlockData {
  blockId: string;
  title: string;
  content: string;
  isFinalized: boolean;
  parentBlockId: string | null;
  position: { x: number; y: number };
  highlightedRanges?: { start: number; end: number; text: string }[];
  highlightedText?: string;
  messages?: Message[];
}

interface MapCanvasProps {
  blocks: BlockData[];
  activeBlockId: string | null;
  onSendMessage: (blockId: string, message: string) => void;
  onFinalize: (blockId: string) => void;
  onEdit: (blockId: string) => void;
  onHighlight: (blockId: string, text: string, range: { start: number; end: number }) => void;
  onDeleteBlock: (blockId: string) => void;
  onUpdateBlockPosition: (blockId: string, position: { x: number; y: number }) => void;
  isLoading?: boolean;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  recenterTrigger: number;
}

export function MapCanvas({
  blocks,
  activeBlockId,
  onSendMessage,
  onFinalize,
  onEdit,
  onHighlight,
  onDeleteBlock,
  onUpdateBlockPosition,
  isLoading,
  zoom,
  onZoomChange,
  recenterTrigger,
}: MapCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const latestBlockRef = useRef<string | null>(null);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [tempPanOffset, setTempPanOffset] = useState({ x: 0, y: 0 });
  const panStartPos = useRef({ x: 0, y: 0 });
  const lastPanOffset = useRef({ x: 0, y: 0 });

  // Auto-scroll to latest block
  useEffect(() => {
    if (blocks.length > 0) {
      const latestBlock = blocks[blocks.length - 1];
      if (latestBlock.blockId !== latestBlockRef.current) {
        latestBlockRef.current = latestBlock.blockId;
        
        // Center on the latest block
        const position = getBlockPosition(latestBlock.blockId);
        setPanOffset({
          x: window.innerWidth / 2 - position.x * zoom,
          y: window.innerHeight / 2 - position.y * zoom,
        });
      }
    }
  }, [blocks.length, zoom]);

  // Recenter when blocks first load
  useEffect(() => {
    if (blocks.length > 0 && blocks[0]?.blockId) {
      // Small delay to ensure blocks are rendered
      setTimeout(() => {
        const rootBlock = blocks.find((b) => !b.parentBlockId) || blocks[0];
        const position = getBlockPosition(rootBlock.blockId);
        
        console.log('Recentering on block:', rootBlock.blockId, 'at position:', position);
        console.log('Window size:', window.innerWidth, window.innerHeight);
        
        const newPanOffset = {
          x: window.innerWidth / 2 - position.x * zoom,
          y: (window.innerHeight - 56) / 2 - position.y * zoom, // Subtract navbar height
        };
        
        console.log('Setting panOffset to:', newPanOffset);
        
        setPanOffset(newPanOffset);
        lastPanOffset.current = newPanOffset;
      }, 50);
    }
  }, [blocks.length > 0 ? blocks[0]?.blockId : null, zoom]);

  // Handle panning
  useEffect(() => {
    if (!isPanning) return;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - panStartPos.current.x;
      const deltaY = e.clientY - panStartPos.current.y;
      
      // Update temporary offset for smooth visual feedback
      setTempPanOffset({ x: deltaX, y: deltaY });
    };

    const handleMouseUp = () => {
      // Apply the final offset to the actual state
      const finalOffset = {
        x: lastPanOffset.current.x + tempPanOffset.x,
        y: lastPanOffset.current.y + tempPanOffset.y,
      };
      setPanOffset(finalOffset);
      lastPanOffset.current = finalOffset;
      setTempPanOffset({ x: 0, y: 0 });
      setIsPanning(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isPanning, tempPanOffset]);

  // Handle zoom with mouse wheel
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        // Increased to 0.005 for even faster zooming while staying smooth
        const delta = -e.deltaY * 0.005;
        const newZoom = Math.min(Math.max(0.1, zoom + delta), 3);
        onZoomChange(newZoom);
      }
    };

    const canvas = canvasRef.current;
    if (canvas) {
      canvas.addEventListener('wheel', handleWheel, { passive: false });
      return () => canvas.removeEventListener('wheel', handleWheel);
    }
  }, [zoom, onZoomChange]);

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    // Only start panning if clicking on the canvas background (not on blocks)
    const target = e.target as HTMLElement;
    if (target === canvasRef.current || target.classList.contains('canvas-background')) {
      setIsPanning(true);
      setTempPanOffset({ x: 0, y: 0 });
      panStartPos.current = { x: e.clientX, y: e.clientY };
      lastPanOffset.current = panOffset;
    }
  };

  const handleRecenter = () => {
    if (blocks.length > 0) {
      const rootBlock = blocks.find((b) => !b.parentBlockId) || blocks[0];
      const position = getBlockPosition(rootBlock.blockId);
      const newPanOffset = {
        x: window.innerWidth / 2 - position.x * zoom,
        y: (window.innerHeight - 56) / 2 - position.y * zoom,
      };
      setPanOffset(newPanOffset);
      lastPanOffset.current = newPanOffset;
    } else {
      setPanOffset({ x: 0, y: 0 });
      lastPanOffset.current = { x: 0, y: 0 };
      onZoomChange(1);
    }
  };

  // Handle recenter trigger from navbar
  useEffect(() => {
    if (recenterTrigger > 0) {
      handleRecenter();
    }
  }, [recenterTrigger]);

  // Calculate positions for blocks in a tree layout
  const getBlockPosition = (blockId: string): { x: number; y: number } => {
    const block = blocks.find((b) => b.blockId === blockId);
    if (!block) return { x: window.innerWidth / 2, y: 300 };

    // If position is already set and not default, return it
    if (block.position.x !== 0 || block.position.y !== 0) {
      return block.position;
    }

    // Root block (no parent) should be centered
    if (!block.parentBlockId) {
      return { x: window.innerWidth / 2, y: 300 };
    }

    // Child blocks should be positioned below and to the side of parent
    const parent = blocks.find((b) => b.blockId === block.parentBlockId);
    if (!parent) return { x: window.innerWidth / 2, y: 300 };

    const parentPos = getBlockPosition(parent.blockId);
    const siblings = blocks.filter((b) => b.parentBlockId === block.parentBlockId);
    const siblingIndex = siblings.findIndex((b) => b.blockId === blockId);
    const totalSiblings = siblings.length;

    // Increased spacing to prevent overlaps (cards are ~400px wide + padding)
    const horizontalSpacing = 550; // Increased from 500
    const verticalSpacing = 500; // Increased from 450
    const startX = parentPos.x - ((totalSiblings - 1) * horizontalSpacing) / 2;

    // Calculate initial position
    let proposedX = startX + siblingIndex * horizontalSpacing;
    let proposedY = parentPos.y + verticalSpacing;

    // Check for collisions with other blocks and adjust if needed
    const cardWidth = 400;
    const cardHeight = 400;
    const padding = 50; // Minimum space between cards

    let attempts = 0;
    const maxAttempts = 50;
    
    while (attempts < maxAttempts) {
      let hasCollision = false;
      
      // Check collision with all other positioned blocks
      for (const otherBlock of blocks) {
        if (otherBlock.blockId === blockId) continue;
        
        const otherPos = otherBlock.position.x !== 0 || otherBlock.position.y !== 0
          ? otherBlock.position
          : (otherBlock.parentBlockId ? null : { x: window.innerWidth / 2, y: 300 });
        
        if (!otherPos) continue;

        // Calculate bounding boxes (centered cards)
        const thisLeft = proposedX - cardWidth / 2 - padding;
        const thisRight = proposedX + cardWidth / 2 + padding;
        const thisTop = proposedY - cardHeight / 2 - padding;
        const thisBottom = proposedY + cardHeight / 2 + padding;

        const otherLeft = otherPos.x - cardWidth / 2;
        const otherRight = otherPos.x + cardWidth / 2;
        const otherTop = otherPos.y - cardHeight / 2;
        const otherBottom = otherPos.y + cardHeight / 2;

        // Check if boxes overlap
        const overlaps = !(thisRight < otherLeft || 
                          thisLeft > otherRight || 
                          thisBottom < otherTop || 
                          thisTop > otherBottom);

        if (overlaps) {
          hasCollision = true;
          // Try moving horizontally first, then diagonally
          if (attempts % 2 === 0) {
            proposedX += horizontalSpacing * 0.5;
          } else {
            proposedY += verticalSpacing * 0.3;
          }
          break;
        }
      }

      if (!hasCollision) break;
      attempts++;
    }

    return {
      x: proposedX,
      y: proposedY,
    };
  };

  // Get arrows between connected blocks
  const getArrows = () => {
    return blocks
      .filter((block) => block.parentBlockId)
      .map((block) => {
        const parent = blocks.find((b) => b.blockId === block.parentBlockId);
        if (!parent) return null;

        const fromPos = getBlockPosition(parent.blockId);
        const toPos = getBlockPosition(block.blockId);

        // If there's highlighted text, estimate its position in the parent block
        // Position the arrow origin at the bottom-center of the parent (where content ends)
        // This gives the appearance of emanating from the highlighted section
        const fromAdjusted = {
          x: fromPos.x,
          y: fromPos.y + 150, // Offset down to approximate content area (adjust as needed)
        };

        return {
          from: fromAdjusted,
          to: toPos,
          label: block.highlightedText || '',
        };
      })
      .filter((arrow): arrow is NonNullable<typeof arrow> => arrow !== null);
  };

  return (
    <div
      ref={canvasRef}
      className="fixed inset-0 top-14 overflow-hidden"
      style={{ 
        backgroundImage: `
          radial-gradient(circle at 50% 50%, rgba(255, 27, 141, 0.03) 0%, transparent 50%),
          repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.02) 0px, transparent 1px, transparent 20px, rgba(0, 0, 0, 0.02) 21px),
          repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.02) 0px, transparent 1px, transparent 20px, rgba(0, 0, 0, 0.02) 21px)
        `,
        backgroundPosition: `${panOffset.x}px ${panOffset.y}px, ${panOffset.x}px ${panOffset.y}px, ${panOffset.x}px ${panOffset.y}px`,
        backgroundSize: `auto, ${20 * zoom}px ${20 * zoom}px, ${20 * zoom}px ${20 * zoom}px`,
        cursor: isPanning ? 'grabbing' : 'grab',
      }}
      onMouseDown={handleCanvasMouseDown}
    >

      {/* Canvas content */}
      <div
        ref={contentRef}
        className="canvas-background absolute"
        style={{
          transform: `translate(${panOffset.x + tempPanOffset.x}px, ${panOffset.y + tempPanOffset.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          transition: isPanning ? 'none' : 'transform 0.1s ease-out',
        }}
      >
        {/* Render arrows first (behind blocks) */}
        {getArrows().map((arrow, index) => (
          <BlockArrow key={`arrow-${index}`} from={arrow.from} to={arrow.to} label={arrow.label} />
        ))}

        {/* Render blocks */}
        {blocks.map((block) => {
          const position = getBlockPosition(block.blockId);
          const isActive = block.blockId === activeBlockId;
          const canHighlight = !activeBlockId && block.isFinalized;
          
          console.log('Rendering block:', block.blockId, 'at position:', position);

          return (
            <BlockCard
              key={block.blockId}
              blockId={block.blockId}
              title={block.title}
              content={block.content}
              isFinalized={block.isFinalized}
              isActive={isActive}
              canHighlight={canHighlight}
              position={position}
              highlightedRanges={block.highlightedRanges}
              messages={block.messages}
              onSendMessage={(msg) => onSendMessage(block.blockId, msg)}
              onFinalize={() => onFinalize(block.blockId)}
              onEdit={() => onEdit(block.blockId)}
              onHighlight={(text, range) => onHighlight(block.blockId, text, range)}
              onDelete={() => onDeleteBlock(block.blockId)}
              onDragStart={() => {}}
              onDrag={(dx, dy) => {
                // Adjust for zoom level
                const adjustedDx = dx / zoom;
                const adjustedDy = dy / zoom;
                const newPosition = { 
                  x: position.x + adjustedDx, 
                  y: position.y + adjustedDy 
                };
                onUpdateBlockPosition(block.blockId, newPosition);
              }}
              onDragEnd={() => {}}
              isLoading={isLoading && isActive}
            />
          );
        })}
      </div>
    </div>
  );
}
