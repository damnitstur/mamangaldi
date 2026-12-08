import axios, { AxiosInstance } from 'axios';
import {
  ChatRoom,
  ChatMessage,
  ChatListResponse,
  ChatHistoryResponse,
  ChatDetailResponse,
  SendMessageResponse,
  EditMessageResponse,
  ToggleMarkResponse
} from '../types/chat';

class ChatApiClient {
  private api: AxiosInstance;
  private apiPath = '/api/v1/admin/chat';

  constructor() {
    this.api = axios.create({
      baseURL: '',
      timeout: 30000,
    });

    // Add token to all requests
    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Handle session expiry
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('auth_token');
          window.location.href = '/login';
        }
        throw error;
      }
    );
  }

  /**
   * Get all active chat rooms
   */
  async getChatRooms(filters?: { status?: string; channel_id?: number }): Promise<ChatRoom[]> {
    try {
      const response = await this.api.get<ChatListResponse>(`${this.apiPath}/rooms`, {
        params: filters,
      });
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching chat rooms:', error);
      throw error;
    }
  }

  /**
   * Get waiting chat rooms
   */
  async getWaitingChats(): Promise<ChatRoom[]> {
    try {
      const response = await this.api.get<ChatListResponse>(`${this.apiPath}/rooms/waiting`);
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching waiting chats:', error);
      throw error;
    }
  }

  /**
   * Get specific chat room details
   */
  async getChatRoom(roomId: number): Promise<ChatRoom> {
    try {
      const response = await this.api.get<ChatDetailResponse>(`${this.apiPath}/rooms/${roomId}`);
      return response.data.data;
    } catch (error) {
      console.error(`Error fetching chat room ${roomId}:`, error);
      throw error;
    }
  }

  /**
   * Get message history for a chat room
   */
  async getMessageHistory(roomId: number): Promise<ChatMessage[]> {
    try {
      const response = await this.api.get<ChatHistoryResponse>(`${this.apiPath}/rooms/${roomId}/history`);
      return response.data.data.messages || [];
    } catch (error) {
      console.error(`Error fetching message history for room ${roomId}:`, error);
      throw error;
    }
  }

  /**
   * Send message as admin
   */
  async sendMessage(roomId: number, message: string): Promise<ChatMessage> {
    try {
      const response = await this.api.post<SendMessageResponse>(`${this.apiPath}/rooms/${roomId}/messages`, {
        message
      });
      return response.data.data;
    } catch (error) {
      console.error(`Error sending message to room ${roomId}:`, error);
      throw error;
    }
  }

  /**
   * Assign admin to a chat room
   */
  async assignChat(roomId: number): Promise<ChatRoom> {
    try {
      const response = await this.api.post<ChatDetailResponse>(`${this.apiPath}/rooms/${roomId}/assign`);
      return response.data.data;
    } catch (error) {
      console.error(`Error assigning chat room ${roomId}:`, error);
      throw error;
    }
  }

  /**
   * Update chat room status
   */
  async updateRoomStatus(roomId: number, status: string): Promise<ChatRoom> {
    try {
      const response = await this.api.post<ChatDetailResponse>(`${this.apiPath}/rooms/${roomId}/status`, {
        status
      });
      return response.data.data;
    } catch (error) {
      console.error(`Error updating room ${roomId} status:`, error);
      throw error;
    }
  }

  /**
   * Close a chat room
   */
  async closeChat(roomId: number): Promise<ChatRoom> {
    try {
      const response = await this.api.post<ChatDetailResponse>(`${this.apiPath}/rooms/${roomId}/close`);
      return response.data.data;
    } catch (error) {
      console.error(`Error closing room ${roomId}:`, error);
      throw error;
    }
  }

  /**
   * Reply to a specific message
   */
  async replyToMessage(roomId: number, replyToMessageId: number, message: string): Promise<ChatMessage> {
    try {
      const response = await this.api.post<SendMessageResponse>(
        `${this.apiPath}/rooms/${roomId}/messages/${replyToMessageId}/reply`,
        { message }
      );
      return response.data.data;
    } catch (error) {
      console.error(`Error replying to message ${replyToMessageId} in room ${roomId}:`, error);
      throw error;
    }
  }

  /**
   * Edit an existing message
   */
  async editMessage(roomId: number, messageId: number, message: string): Promise<{ id: number; message: string; edited_at: string | null }> {
    try {
      const response = await this.api.post<EditMessageResponse>(
        `${this.apiPath}/rooms/${roomId}/messages/${messageId}/edit`,
        { message }
      );
      return response.data.data;
    } catch (error) {
      console.error(`Error editing message ${messageId} in room ${roomId}:`, error);
      throw error;
    }
  }

  /**
   * Toggle mark/unmark a message
   */
  async toggleMarkMessage(roomId: number, messageId: number): Promise<boolean> {
    try {
      const response = await this.api.post<ToggleMarkResponse>(
        `${this.apiPath}/rooms/${roomId}/messages/${messageId}/mark`
      );
      return response.data.data.is_marked;
    } catch (error) {
      console.error(`Error toggling mark on message ${messageId} in room ${roomId}:`, error);
      throw error;
    }
  }

  /**
   * Delete a message (admin only)
   */
  async deleteMessage(roomId: number, messageId: number): Promise<void> {
    try {
      await this.api.delete(`${this.apiPath}/rooms/${roomId}/messages/${messageId}`);
    } catch (error) {
      console.error(`Error deleting message ${messageId} in room ${roomId}:`, error);
      throw error;
    }
  }
}

export const chatApiClient = new ChatApiClient();
export default chatApiClient;
