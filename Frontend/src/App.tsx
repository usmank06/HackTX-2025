import { useState, useEffect } from 'react';
import { NavBar } from './components/NavBar';
import { InitialInput } from './components/InitialInput';
import { MapCanvas } from './components/MapCanvas';
import { BlockSkeleton } from './components/BlockSkeleton';
import type { BlockData } from './components/MapCanvas';
import { api } from './services/api';
import type { Map, Block, Message } from './services/api';
import { toast } from 'sonner@2.0.3';
import { Toaster } from './components/ui/sonner';

interface BlockWithMessages extends BlockData {
  messages: Message[];
}

export default function App() {
  const [maps, setMaps] = useState<Map[]>([]);
  const [currentMapId, setCurrentMapId] = useState<string | null>(null);
  const [blocks, setBlocks] = useState<BlockWithMessages[]>([]);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMap, setIsLoadingMap] = useState(false);
  const [showInitialInput, setShowInitialInput] = useState(true);
  const [skipMapLoad, setSkipMapLoad] = useState(false); // Flag to prevent auto-reload
  const [zoom, setZoom] = useState(1);
  const [triggerRecenter, setTriggerRecenter] = useState(0);

  // Load maps on mount
  useEffect(() => {
    loadMaps();
  }, []);

  // Load blocks when map changes
  useEffect(() => {
    if (currentMapId && !skipMapLoad) {
      loadMap(currentMapId);
    }
    if (skipMapLoad) {
      setSkipMapLoad(false); // Reset the flag
    }
  }, [currentMapId]);

  // Keyboard shortcut for new map
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'n') {
        e.preventDefault();
        handleNewMap();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const loadMaps = async () => {
    try {
      const response = await api.getMaps();
      setMaps(response.maps);
    } catch (error) {
      console.error('Failed to load maps:', error);
      toast.error('Error loading maps');
    }
  };

  const loadMap = async (mapId: string) => {
    setIsLoadingMap(true);
    try {
      const response = await api.getMap(mapId);
      
      // Convert API blocks to BlockData format
      const blockData: BlockWithMessages[] = await Promise.all(
        response.blocks.map(async (block) => {
          // Determine content based on block state
          let content = '';
          let messages: Message[] = [];
          
          if (block.isFinalized) {
            // Finalized blocks: use reformattedContent for root, summary for children
            content = block.parentBlockId === null 
              ? (block.reformattedContent || block.summary || '') 
              : (block.summary || '');
          } else {
            // Non-finalized blocks: fetch conversation history
            try {
              const reopenResponse = await api.reopenBlock(block.blockId);
              messages = reopenResponse.messages;
              content = reopenResponse.messages
                .filter((m) => m.role === 'assistant')
                .map((m) => m.content)
                .join('\n\n');
            } catch (error) {
              console.error(`Failed to load messages for block ${block.blockId}:`, error);
              content = block.summary || '';
            }
          }
          
          return {
            blockId: block.blockId,
            title: block.title,
            content,
            isFinalized: block.isFinalized,
            parentBlockId: block.parentBlockId,
            position: { x: 0, y: 0 }, // Will be calculated by MapCanvas
            highlightedRanges: [],
            messages,
          };
        })
      );

      console.log('Setting blocks:', blockData.length, 'blocks');
      console.log('Block data:', blockData);
      
      setBlocks(blockData);
      setShowInitialInput(blockData.length === 0);
      setActiveBlockId(null);
    } catch (error) {
      console.error('Failed to load map:', error);
      toast.error('Error loading map');
    } finally {
      setIsLoadingMap(false);
    }
  };

  const handleNewMap = async () => {
    setCurrentMapId(null);
    setBlocks([]);
    setActiveBlockId(null);
    setShowInitialInput(true);
  };

  const handleSelectMap = (mapId: string) => {
    setCurrentMapId(mapId);
  };

  const handleDeleteMap = async (mapId: string) => {
    if (!confirm('Delete this map and all its blocks?')) return;
    
    try {
      await api.deleteMap(mapId);
      setMaps((prev) => prev.filter((m) => m.mapId !== mapId));
      
      if (currentMapId === mapId) {
        handleNewMap();
      }
      
      toast.success('Map deleted');
    } catch (error) {
      console.error('Failed to delete map:', error);
      toast.error('Error deleting map');
    }
  };

  const handleInitialSubmit = async (message: string) => {
    setIsLoading(true);
    try {
      // Create a new map if we don't have one
      let mapId = currentMapId;
      if (!mapId) {
        const mapResponse = await api.createMap(undefined, message);
        mapId = mapResponse.mapId;
        
        // Set skip flag to prevent auto-reload when currentMapId changes
        setSkipMapLoad(true);
        setCurrentMapId(mapId);
        
        // Add to maps list
        setMaps([
          {
            mapId: mapResponse.mapId,
            title: mapResponse.title,
            createdAt: mapResponse.createdAt,
            lastModified: mapResponse.createdAt,
          },
          ...maps,
        ]);
      }

      // Create the first block
      const blockResponse = await api.createBlock(mapId, message);
      
      const newBlock: BlockWithMessages = {
        blockId: blockResponse.blockId,
        title: blockResponse.title,
        content: blockResponse.response || '',
        isFinalized: false,
        parentBlockId: null,
        position: { x: window.innerWidth / 2, y: 300 },
        highlightedRanges: [],
        messages: [
          { messageId: 'user-1', role: 'user', content: message, timestamp: blockResponse.timestamp },
          { messageId: blockResponse.timestamp, role: 'assistant', content: blockResponse.response || '', timestamp: blockResponse.timestamp },
        ],
      };
      
      setBlocks([newBlock]);
      setActiveBlockId(newBlock.blockId);
      setShowInitialInput(false);
    } catch (error) {
      console.error('Failed to create block:', error);
      toast.error('Error creating block');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (blockId: string, message: string) => {
    setIsLoading(true);
    try {
      const response = await api.sendMessage(blockId, message);
      
      // Update the block's messages and content
      setBlocks((prev) =>
        prev.map((block) =>
          block.blockId === blockId
            ? {
                ...block,
                content: block.content + '\n\n' + response.response,
                messages: [
                  ...block.messages,
                  { messageId: `user-${Date.now()}`, role: 'user' as const, content: message, timestamp: response.timestamp },
                  { messageId: response.messageId, role: 'assistant' as const, content: response.response, timestamp: response.timestamp },
                ],
              }
            : block
        )
      );
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error('Error sending message');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFinalize = async (blockId: string) => {
    setIsLoading(true);
    try {
      const response = await api.finalizeBlock(blockId);
      
      // Update the block
      setBlocks((prev) =>
        prev.map((block) => {
          if (block.blockId === blockId) {
            // Root blocks show reformattedContent, child blocks show summary
            const content = block.parentBlockId === null 
              ? response.reformattedContent 
              : response.summary;
            
            return {
              ...block,
              content,
              isFinalized: true,
            };
          }
          return block;
        })
      );
      
      setActiveBlockId(null);
      toast.success('Block finalized');
    } catch (error) {
      console.error('Failed to finalize block:', error);
      toast.error('Error finalizing block');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = async (blockId: string) => {
    // If there's an active block, finalize it first
    if (activeBlockId && activeBlockId !== blockId) {
      await handleFinalize(activeBlockId);
    }

    setIsLoading(true);
    try {
      const response = await api.reopenBlock(blockId);
      
      // Update the block with the messages from the conversation
      setBlocks((prev) =>
        prev.map((block) =>
          block.blockId === blockId
            ? {
                ...block,
                isFinalized: false,
                messages: response.messages,
                // Show the conversation history
                content: response.messages
                  .filter((m) => m.role === 'assistant')
                  .map((m) => m.content)
                  .join('\n\n'),
              }
            : block
        )
      );
      
      setActiveBlockId(blockId);
    } catch (error) {
      console.error('Failed to reopen block:', error);
      toast.error('Error reopening block');
    } finally {
      setIsLoading(false);
    }
  };

  const handleHighlight = async (blockId: string, text: string, range: { start: number; end: number }) => {
    if (!currentMapId || activeBlockId) return;

    setIsLoading(true);
    try {
      // Get surrounding context
      const block = blocks.find((b) => b.blockId === blockId);
      if (!block) return;

      const contextStart = Math.max(0, range.start - 150);
      const contextEnd = Math.min(block.content.length, range.end + 150);
      const contextRange = block.content.substring(contextStart, contextEnd);

      // Create a new child block
      const blockResponse = await api.createBlock(
        currentMapId,
        `Tell me more about: "${text}"`,
        blockId,
        text,
        contextRange
      );

      // Add highlighted range to parent block
      setBlocks((prev) =>
        prev.map((b) =>
          b.blockId === blockId
            ? {
                ...b,
                highlightedRanges: [
                  ...(b.highlightedRanges || []),
                  { start: range.start, end: range.end, text },
                ],
              }
            : b
        )
      );

      // Add new child block
      const newBlock: BlockWithMessages = {
        blockId: blockResponse.blockId,
        title: blockResponse.title,
        content: blockResponse.response,
        isFinalized: false,
        parentBlockId: blockId,
        position: { x: 0, y: 0 }, // Will be calculated
        highlightedRanges: [],
        highlightedText: text,
        messages: [
          { messageId: 'user-1', role: 'user', content: `Tell me more about: "${text}"`, timestamp: blockResponse.timestamp },
          { messageId: blockResponse.timestamp, role: 'assistant', content: blockResponse.response, timestamp: blockResponse.timestamp },
        ],
      };

      setBlocks((prev) => [...prev, newBlock]);
      setActiveBlockId(newBlock.blockId);
    } catch (error) {
      console.error('Failed to create child block:', error);
      toast.error('Error creating child block');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteBlock = async (blockId: string) => {
    if (!confirm('Delete this block and all its children?')) return;
    
    try {
      const response = await api.deleteBlock(blockId);
      const deletedIds = response.deletedBlockIds;
      
      setBlocks((prev) => prev.filter((b) => !deletedIds.includes(b.blockId)));
      
      if (activeBlockId && deletedIds.includes(activeBlockId)) {
        setActiveBlockId(null);
      }
      
      toast.success('Block deleted');
    } catch (error) {
      console.error('Failed to delete block:', error);
      toast.error('Error deleting block');
    }
  };

  const handleUpdateBlockPosition = (blockId: string, position: { x: number; y: number }) => {
    setBlocks((prev) =>
      prev.map((block) =>
        block.blockId === blockId ? { ...block, position } : block
      )
    );
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-background">
      <Toaster position="top-right" />
      
      <NavBar
        maps={maps}
        currentMapId={currentMapId}
        onSelectMap={handleSelectMap}
        onNewMap={handleNewMap}
        onDeleteMap={handleDeleteMap}
        zoom={zoom}
        onZoomIn={() => setZoom((prev) => Math.min(prev + 0.1, 3))}
        onZoomOut={() => setZoom((prev) => Math.max(prev - 0.1, 0.1))}
        onRecenter={() => setTriggerRecenter((prev) => prev + 1)}
      />

      {isLoadingMap ? (
        <div className="fixed inset-0 top-14 overflow-auto">
          <div className="relative min-h-full" style={{ minWidth: '100%', paddingBottom: '500px' }}>
            <BlockSkeleton position={{ x: window.innerWidth / 2, y: 300 }} />
          </div>
        </div>
      ) : showInitialInput ? (
        <InitialInput onSubmit={handleInitialSubmit} isLoading={isLoading} />
      ) : (
        <MapCanvas
          blocks={blocks}
          activeBlockId={activeBlockId}
          onSendMessage={handleSendMessage}
          onFinalize={handleFinalize}
          onEdit={handleEdit}
          onHighlight={handleHighlight}
          onDeleteBlock={handleDeleteBlock}
          onUpdateBlockPosition={handleUpdateBlockPosition}
          isLoading={isLoading}
          zoom={zoom}
          onZoomChange={setZoom}
          recenterTrigger={triggerRecenter}
        />
      )}
    </div>
  );
}
