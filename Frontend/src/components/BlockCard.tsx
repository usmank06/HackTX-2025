import { useState, useRef, useEffect } from 'react';
import { Send, CheckCircle, Edit3, Loader2, Trash2, GripVertical } from 'lucide-react';
import { Button } from './ui/button';
import ReactMarkdown from 'react-markdown';

interface Message {
  messageId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface BlockCardProps {
  blockId: string;
  title: string;
  content: string;
  isFinalized: boolean;
  isActive: boolean;
  canHighlight: boolean;
  position: { x: number; y: number };
  highlightedRanges?: Array<{ start: number; end: number; text: string }>;
  messages?: Message[];
  onSendMessage: (message: string) => void;
  onFinalize: () => void;
  onEdit: () => void;
  onHighlight: (text: string, range: { start: number; end: number }) => void;
  onDelete: () => void;
  onDragStart: () => void;
  onDrag: (dx: number, dy: number) => void;
  onDragEnd: () => void;
  isLoading?: boolean;
}

export function BlockCard({
  blockId,
  title,
  content,
  isFinalized,
  isActive,
  canHighlight,
  position,
  highlightedRanges = [],
  messages = [],
  onSendMessage,
  onFinalize,
  onEdit,
  onHighlight,
  onDelete,
  onDragStart,
  onDrag,
  onDragEnd,
  isLoading,
}: BlockCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [message, setMessage] = useState('');
  const [cardWidth, setCardWidth] = useState(400);
  const [cardHeight, setCardHeight] = useState(400);
  const [isResizing, setIsResizing] = useState(false);
  const [tempResize, setTempResize] = useState({ width: 0, height: 0 });
  const contentRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const dragStartPos = useRef({ x: 0, y: 0 });
  const dragGrabOffset = useRef({ x: 0, y: 0 }); // Where on the card the user clicked
  const chatEndRef = useRef<HTMLDivElement>(null);
  const dragStartOffset = useRef({ x: 0, y: 0 });
  const resizeStartPos = useRef({ x: 0, y: 0, width: 0, height: 0 });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && !isLoading) {
      onSendMessage(message.trim());
      setMessage('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && isActive && !isFinalized) {
      onFinalize();
    }
  };

  const handleDragMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    
    // Store where on the block the user clicked (offset from center)
    if (cardRef.current) {
      const rect = cardRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      dragGrabOffset.current = {
        x: e.clientX - centerX,
        y: e.clientY - centerY,
      };
    }
    
    setDragOffset({ x: 0, y: 0 });
    onDragStart();
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      // Calculate how far the cursor has moved from the start
      const cursorDx = e.clientX - dragStartPos.current.x;
      const cursorDy = e.clientY - dragStartPos.current.y;
      
      // The block should move so that the grab point stays under the cursor
      // This means: block center = cursor position - grab offset from center
      setDragOffset({ x: cursorDx, y: cursorDy });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      
      // Only update parent position on drag end
      if (dragOffset.x !== 0 || dragOffset.y !== 0) {
        onDrag(dragOffset.x, dragOffset.y);
      }
      
      setDragOffset({ x: 0, y: 0 });
      onDragEnd();
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset, onDrag, onDragEnd]);

  // Handle resize
  useEffect(() => {
    if (!isResizing) return;

    let animationFrameId: number | null = null;
    let pendingResize = { width: 0, height: 0 };

    const handleMouseMove = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      
      const deltaX = e.clientX - resizeStartPos.current.x;
      const deltaY = e.clientY - resizeStartPos.current.y;
      
      // Store the pending resize
      pendingResize = { width: deltaX, height: deltaY };
      
      // Use RAF for smooth 60fps updates
      if (animationFrameId === null) {
        animationFrameId = requestAnimationFrame(() => {
          setTempResize(pendingResize);
          animationFrameId = null;
        });
      }
    };

    const handleMouseUp = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      
      // Cancel any pending animation frame
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
      
      // Apply final dimensions
      const finalWidth = Math.max(300, resizeStartPos.current.width + tempResize.width);
      const finalHeight = Math.max(200, resizeStartPos.current.height + tempResize.height);
      setCardWidth(finalWidth);
      setCardHeight(finalHeight);
      setTempResize({ width: 0, height: 0 });
      setIsResizing(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [isResizing, tempResize]);

  const handleMouseUp = () => {
    if (!canHighlight || !isFinalized) return;

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;

    const selectedText = selection.toString().trim();
    if (!selectedText) return;

    // Get the range information
    const range = selection.getRangeAt(0);
    const preSelectionRange = range.cloneRange();
    preSelectionRange.selectNodeContents(contentRef.current!);
    preSelectionRange.setEnd(range.startContainer, range.startOffset);
    const start = preSelectionRange.toString().length;
    const end = start + selectedText.length;

    onHighlight(selectedText, { start, end });
    selection.removeAllRanges();
  };

  const handleResizeMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    setTempResize({ width: 0, height: 0 });
    resizeStartPos.current = {
      x: e.clientX,
      y: e.clientY,
      width: cardWidth,
      height: cardHeight,
    };
  };

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (isActive && !isFinalized && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isActive, isFinalized]);

  const renderChatMessages = () => {
    return (
      <div className="flex flex-col gap-3">
        {messages.map((msg) => (
          <div
            key={msg.messageId}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2 ${
                msg.role === 'user'
                  ? 'bg-accent text-white ml-auto'
                  : 'bg-white/80 border border-border/50'
              }`}
            >
              {msg.role === 'assistant' ? (
                <div className="prose prose-sm max-w-none">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              ) : (
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
              )}
            </div>
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>
    );
  };

  const renderContentWithHighlights = () => {
    // If no highlights, render with markdown
    if (highlightedRanges.length === 0) {
      try {
        return (
          <div className="prose prose-sm max-w-none">
            <ReactMarkdown>{content || ''}</ReactMarkdown>
          </div>
        );
      } catch (error) {
        // Fallback to plain text if markdown fails
        console.error('Markdown render error:', error);
        return <div className="prose prose-sm max-w-none whitespace-pre-wrap">{content}</div>;
      }
    }

    // If there are highlights, render markdown with highlighted sections marked
    let lastIndex = 0;
    const parts: React.ReactNode[] = [];

    // Sort ranges by start position
    const sortedRanges = [...highlightedRanges].sort((a, b) => a.start - b.start);

    sortedRanges.forEach((range, index) => {
      // Add text before highlight (render as markdown)
      if (range.start > lastIndex) {
        const beforeText = content.substring(lastIndex, range.start);
        parts.push(
          <span key={`text-${index}`} className="inline">
            <ReactMarkdown>{beforeText}</ReactMarkdown>
          </span>
        );
      }

      // Add highlighted text (render as markdown with highlight background)
      const highlightedText = content.substring(range.start, range.end);
      parts.push(
        <mark key={`highlight-${index}`} className="highlight-pink inline">
          <ReactMarkdown>{highlightedText}</ReactMarkdown>
        </mark>
      );

      lastIndex = range.end;
    });

    // Add remaining text (render as markdown)
    if (lastIndex < content.length) {
      const remainingText = content.substring(lastIndex);
      parts.push(
        <span key="text-end" className="inline">
          <ReactMarkdown>{remainingText}</ReactMarkdown>
        </span>
      );
    }

    return <div className="prose prose-sm max-w-none">{parts}</div>;
  };

  return (
    <div
      ref={cardRef}
      className="absolute block-card"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        transform: `translate(${dragOffset.x}px, ${dragOffset.y}px)`,
        cursor: isDragging ? 'grabbing' : 'default',
        pointerEvents: 'auto',
        transition: isDragging || isResizing ? 'none' : 'transform 0.1s ease-out',
      }}
      onKeyDown={handleKeyDown}
      tabIndex={-1}
    >
      <div
        className="w-[400px] glass glass-hover rounded-2xl shadow-lg border border-border/50 flex flex-col"
        style={{ 
          width: `${Math.max(300, cardWidth + tempResize.width)}px`,
          height: `${Math.max(400, cardHeight + tempResize.height)}px`,
          position: 'relative',
          marginLeft: `-${Math.max(300, cardWidth + tempResize.width) / 2}px`,
          marginTop: `-${Math.max(400, cardHeight + tempResize.height) / 2}px`,
          willChange: isResizing ? 'width, height' : 'auto',
          overflow: 'hidden',
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Header */}
        <div className="px-5 py-3 border-b border-border/50 flex items-center justify-between bg-white/40">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <button
              onMouseDown={handleDragMouseDown}
              className="cursor-grab active:cursor-grabbing hover:bg-accent/10 rounded p-1 flex-shrink-0"
            >
              <GripVertical className="w-4 h-4 text-muted-foreground" />
            </button>
            <h3 className="truncate">{title}</h3>
          </div>
          <div className="flex items-center gap-2">
            {isLoading && <Loader2 className="w-4 h-4 animate-spin text-accent" />}
            {isFinalized && !isActive && (
              <Button
                size="icon"
                variant="ghost"
                onClick={onEdit}
                className="h-7 w-7 hover:bg-accent/10 hover:text-accent"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </Button>
            )}
            {!isFinalized && isActive && (
              <Button
                size="icon"
                variant="ghost"
                onClick={onFinalize}
                className="h-7 w-7 hover:bg-accent/10 hover:text-accent"
                title="Finish (Esc)"
              >
                <CheckCircle className="w-3.5 h-3.5" />
              </Button>
            )}
            <Button
              size="icon"
              variant="ghost"
              onClick={onDelete}
              className="h-7 w-7 hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div
          ref={contentRef}
          className={`px-5 py-4 overflow-y-auto flex-1 ${
            canHighlight && isFinalized ? 'select-text cursor-text' : ''
          }`}
          onMouseUp={handleMouseUp}
        >
          {isActive && !isFinalized && messages.length > 0
            ? renderChatMessages()
            : renderContentWithHighlights()}
        </div>

        {/* Input (always shown if active and not finalized) */}
        {isActive && !isFinalized && (
          <div className="px-5 py-3 border-t border-border/50 bg-white/60">
            <form onSubmit={handleSubmit} className="relative">
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Continue the conversation... (Enter to send, Esc to finish)"
                disabled={isLoading}
                className="w-full px-4 py-2 pr-10 rounded-full border border-border/50 bg-white/80 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent/50 placeholder:text-muted-foreground/60 disabled:opacity-50"
                autoFocus
              />
              <Button
                type="submit"
                size="icon"
                disabled={!message.trim() || isLoading}
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full bg-accent hover:bg-accent/90 text-white disabled:opacity-30"
              >
                <Send className="w-3 h-3" />
              </Button>
            </form>
          </div>
        )}

        {/* Highlight instruction */}
        {canHighlight && isFinalized && (
          <div className="px-5 py-2 bg-accent/5 border-t border-accent/20">
            <p className="text-xs text-accent">
              Highlight text to create a new branch
            </p>
          </div>
        )}

        {/* Resize handle */}
        <div
          onMouseDown={handleResizeMouseDown}
          className="absolute w-10 h-10 cursor-nwse-resize group"
          style={{
            bottom: 0,
            right: 0,
            borderBottomRightRadius: '1rem',
            zIndex: 50,
          }}
          title="Drag to resize"
        >
          <div 
            className="absolute w-full h-full opacity-50 group-hover:opacity-80 transition-opacity"
            style={{
              bottom: 0,
              right: 0,
              background: 'linear-gradient(135deg, transparent 50%, #ff1b8d 50%)',
              borderBottomRightRadius: '1rem',
            }}
          />
          {/* Visual grip lines */}
          <div className="absolute flex flex-col gap-0.5 opacity-70 group-hover:opacity-100 transition-opacity pointer-events-none"
            style={{
              bottom: '4px',
              right: '4px',
            }}
          >
            <div className="w-3 h-0.5 bg-white rounded-full ml-auto" />
            <div className="w-2 h-0.5 bg-white rounded-full ml-auto" />
          </div>
        </div>
      </div>
    </div>
  );
}
