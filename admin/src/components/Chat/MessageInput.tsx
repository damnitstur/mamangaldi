import React, { useState, useEffect, useRef } from 'react';
import { Send, X, Reply, Edit2 } from 'lucide-react';
import { ChatMessage } from '../../types/chat';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import titles from '@/config/titles.json';

interface MessageInputProps {
  onSend: (message: string) => Promise<void>;
  onSendReply?: (message: string) => Promise<void>;
  onSaveEdit?: (message: string) => Promise<void>;
  disabled?: boolean;
  replyingTo?: ChatMessage | null;
  onCancelReply?: () => void;
  editingMessage?: ChatMessage | null;
  onCancelEdit?: () => void;
}

export function MessageInput({
  onSend,
  onSendReply,
  onSaveEdit,
  disabled = false,
  replyingTo,
  onCancelReply,
  editingMessage,
  onCancelEdit,
}: MessageInputProps) {
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editingMessage) {
      setMessage(editingMessage.message);
      textareaRef.current?.focus();
    } else if (replyingTo) {
      textareaRef.current?.focus();
    } else {
      setMessage('');
    }
  }, [editingMessage, replyingTo]);

  const handleSend = async () => {
    if (!message.trim() || isSending) return;

    setIsSending(true);
    try {
      if (editingMessage && onSaveEdit) {
        await onSaveEdit(message);
      } else if (replyingTo && onSendReply) {
        await onSendReply(message);
      } else {
        await onSend(message);
      }
      setMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className='border-t bg-background'>
      {/* Context Bar */}
      {(replyingTo || editingMessage) && (
        <div className='px-4 py-2 bg-muted/50 border-b flex items-start justify-between gap-3 animate-in fade-in slide-in-from-bottom-2'>
          <div className='flex items-center gap-2 flex-1 min-w-0'>
            <div className='w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0'>
              {editingMessage ? <Edit2 className="w-4 h-4" /> : <Reply className="w-4 h-4" />}
            </div>
            <div className='flex-1 min-w-0'>
              <div className='text-[10px] font-bold uppercase tracking-wider text-muted-foreground'>
                {editingMessage ? titles.pages.chat.messageInput.editingMessage : titles.pages.chat.messageInput.replyingTo}
              </div>
              <div className='text-xs text-foreground truncate'>
                {editingMessage ? editingMessage.message : replyingTo?.message}
              </div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className='h-8 w-8 rounded-full'
            onClick={editingMessage ? onCancelEdit : onCancelReply}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      )}

      {/* Input Area */}
      <div className='p-4'>
        <div className='flex items-end gap-2'>
          <div className='flex-1 relative'>
            <Textarea
              ref={textareaRef}
              rows={1}
              value={message}
              onChange={e => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={editingMessage ? titles.pages.chat.messageInput.editPlaceholder : replyingTo ? titles.pages.chat.messageInput.replyPlaceholder : titles.pages.chat.messageInput.messagePlaceholder}
              disabled={disabled || isSending}
              className='min-h-[44px] max-h-32 py-3 px-4 resize-none bg-muted/30 border-none focus-visible:ring-1 focus-visible:ring-primary/20 transition-all font-medium leading-relaxed'
            />
          </div>
          <Button
            onClick={handleSend}
            disabled={disabled || isSending || !message.trim()}
            className={cn(
              "h-11 w-11 rounded-xl shadow-lg shadow-primary/20 shrink-0 p-0 transition-transform active:scale-95",
              isSending && "animate-pulse"
            )}
          >
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
