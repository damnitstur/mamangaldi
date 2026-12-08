/**
 * Chat Types & Models
 */

export interface ChatChannel {
  id: number;
  name: string;
  code: string;
  description: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ChatRoom {
  id: number;
  customer_id: number;
  channel_id: number;
  firebase_room_id: string;
  status: 'active' | 'archived' | 'closed' | 'waiting';
  assigned_admin_id: number | null;
  last_message?: string;
  last_message_at?: string;
  created_at: string;
  updated_at: string;
  // Relations
  channel?: ChatChannel;
  customer?: {
    id: number;
    name: string;
    email: string;
    is_online?: boolean;
    whatsapp_number?: string;
  };
  assignedAdmin?: {
    id: number;
    name: string;
  } | null;
}

export interface ChatMessage {
  id: number;
  chat_room_id: number;
  sender_type: 'customer' | 'admin';
  sender_id: number;
  message: string;
  is_read?: boolean;
  is_marked?: boolean;
  reply_to_message_id?: number | null;
  created_at: string;
  edited_at?: string | null;
  updated_at: string;
  // Relations
  replyTo?: ChatMessage;
}

export interface ChatListResponse {
  success: boolean;
  data: ChatRoom[];
}

export interface ChatHistoryResponse {
  success: boolean;
  data: {
    messages: ChatMessage[];
  };
}

export interface ChatDetailResponse {
  success: boolean;
  data: ChatRoom;
}

export interface SendMessageResponse {
  success: boolean;
  data: ChatMessage;
}
export interface EditMessageResponse {
  success: boolean;
  data: {
    id: number;
    message: string;
    edited_at: string | null;
  };
}

export interface ToggleMarkResponse {
  success: boolean;
  data: {
    id: number;
    is_marked: boolean;
  };
}