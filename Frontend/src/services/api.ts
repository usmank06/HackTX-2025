// API Service Layer
import { API_BASE_URL, USER_ID } from '../config';

interface Map {
  mapId: string;
  title: string;
  createdAt: string;
  lastModified: string;
}

interface Block {
  blockId: string;
  title: string;
  parentBlockId: string | null;
  isFinalized: boolean;
  summary?: string;
  reformattedContent?: string;
  createdAt: string;
  updatedAt: string;
}

interface Message {
  messageId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface CreateMapResponse {
  mapId: string;
  title: string;
  createdAt: string;
}

interface CreateBlockResponse {
  blockId: string;
  title: string;
  response: string;
  timestamp: string;
}

interface SendMessageResponse {
  messageId: string;
  response: string;
  timestamp: string;
}

interface FinalizeBlockResponse {
  summary: string;
  reformattedContent: string;
  isFinalized: boolean;
  timestamp: string;
}

interface GetMapResponse {
  mapId: string;
  title: string;
  blocks: Block[];
}

const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': USER_ID,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || `Request failed with status ${response.status}`);
  }

  return response.json();
};

export const api = {
  // Create a new map
  createMap: async (title?: string, initialMessage?: string): Promise<CreateMapResponse> => {
    return apiRequest('/api/map/create', {
      method: 'POST',
      body: JSON.stringify({ title, message: initialMessage }),
    });
  },

  // Get all maps for the user
  getMaps: async (): Promise<{ maps: Map[] }> => {
    return apiRequest('/api/user/maps');
  },

  // Delete a map
  deleteMap: async (mapId: string): Promise<{ success: boolean; deletedMapId: string }> => {
    return apiRequest(`/api/map/${mapId}`, {
      method: 'DELETE',
    });
  },

  // Create a new block
  createBlock: async (
    mapId: string,
    message: string,
    parentBlockId?: string,
    highlightedText?: string,
    contextRange?: string
  ): Promise<CreateBlockResponse> => {
    return apiRequest('/api/block/create', {
      method: 'POST',
      body: JSON.stringify({
        mapId,
        message,
        parentBlockId,
        highlightedText,
        contextRange,
      }),
    });
  },

  // Send a message to an existing block
  sendMessage: async (blockId: string, message: string): Promise<SendMessageResponse> => {
    return apiRequest(`/api/block/${blockId}/message`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  },

  // Finalize a block
  finalizeBlock: async (blockId: string): Promise<FinalizeBlockResponse> => {
    return apiRequest(`/api/block/${blockId}/finalize`, {
      method: 'POST',
    });
  },

  // Reopen a finalized block
  reopenBlock: async (blockId: string): Promise<{ blockId: string; isFinalized: boolean; messages: Message[] }> => {
    return apiRequest(`/api/block/${blockId}/reopen`, {
      method: 'POST',
    });
  },

  // Delete a block
  deleteBlock: async (blockId: string): Promise<{ success: boolean; deletedBlockIds: string[] }> => {
    return apiRequest(`/api/block/${blockId}`, {
      method: 'DELETE',
    });
  },

  // Get entire map with all blocks
  getMap: async (mapId: string): Promise<GetMapResponse> => {
    return apiRequest(`/api/map/${mapId}`);
  },
};

export type { Map, Block, Message, CreateBlockResponse, SendMessageResponse, FinalizeBlockResponse };
