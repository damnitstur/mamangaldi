import { ChatMessage } from '../types/chat';
import { chatApiClient } from '../api/ChatApiClient';

/**
 * Polling Chat Service
 * Handles "pseudo-realtime" by polling the API for new messages
 */
class PollingChatService {
  private intervals: Map<number, any> = new Map();
  private lastMessageIds: Map<number, Set<number>> = new Map();

  /**
   * Listen to room messages via polling
   */
  listenToRoomMessages(
    roomId: number,
    onMessagesChange: (messages: ChatMessage[]) => void,
    pollInterval: number = 3000
  ): () => void {
    
    const pollMessages = async () => {
      try {
        const messages = await chatApiClient.getMessageHistory(roomId);
        
        // Simple optimization: only trigger callback if message count changed
        // You could also do a deeper comparison if needed
        const messageIds = new Set(messages.map(m => m.id));
        const lastIds = this.lastMessageIds.get(roomId) || new Set();
        
        if (messageIds.size !== lastIds.size) {
          this.lastMessageIds.set(roomId, messageIds);
          onMessagesChange(messages);
        }
      } catch (error) {
        console.error(`[Chat Polling] Error for room ${roomId}:`, error);
      }
    };

    // Initial fetch
    pollMessages();

    // Setup interval
    const interval = setInterval(pollMessages, pollInterval);
    this.intervals.set(roomId, interval);

    // Return unsubscribe function
    return () => {
      this.stopListening(roomId);
    };
  }

  stopListening(roomId: number): void {
    const interval = this.intervals.get(roomId);
    if (interval) {
      clearInterval(interval);
      this.intervals.delete(roomId);
    }
    this.lastMessageIds.delete(roomId);
  }

  stopAllListeners(): void {
    this.intervals.forEach((interval) => clearInterval(interval));
    this.intervals.clear();
    this.lastMessageIds.clear();
  }
}

export const pollingChatService = new PollingChatService();
export default pollingChatService;
