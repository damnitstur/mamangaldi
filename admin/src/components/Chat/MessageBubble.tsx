import React from 'react';
import { ChatMessage } from '../../types/chat';
import { Check, CheckCheck, Star, Reply, Edit2, User, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { format } from 'date-fns';
import titles from '@/config/titles.json';

interface MessageBubbleProps {
  message: ChatMessage;
  isCurrentUser: boolean;
  onToggleMark?: (messageId: number) => void;
  isMarkLoading?: boolean;
  onReply?: (message: ChatMessage) => void;
  onEdit?: (message: ChatMessage) => void;
  onDelete?: (messageId: number) => void;
  quotedMessage?: ChatMessage | null;
  isSelected?: boolean;
  onToggleSelect?: (messageId: number) => void;
  isBulkDeleteMode?: boolean;
}

export function MessageBubble({
  message,
  isCurrentUser,
  onToggleMark,
  isMarkLoading,
  onReply,
  onEdit,
  onDelete,
  quotedMessage,
  isSelected,
  onToggleSelect,
  isBulkDeleteMode
}: MessageBubbleProps) {
  const formattedTime = format(new Date(message.created_at), 'HH:mm');

  return (
    <div className={cn(
      "flex w-full mb-4 group rounded-lg transition-colors",
      isCurrentUser ? "justify-end" : "justify-start",
      isSelected && "bg-blue-50 dark:bg-blue-950/30 px-2 py-1 -mx-2 -my-0.5"
    )}>
      {/* Checkbox for bulk delete mode */}
      {isBulkDeleteMode && onToggleSelect && (
        <div className="flex items-start pt-2 mr-2">
          <Checkbox
            checked={isSelected || false}
            onCheckedChange={() => onToggleSelect(message.id)}
            className="mt-1"
          />
        </div>
      )}

      <div className={cn(
        "flex max-w-[80%] gap-2",
        isCurrentUser ? "flex-row-reverse" : "flex-row"
      )}>
        {/* Avatar (Optional for Admin) */}
        {!isCurrentUser && (
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0 self-end mb-4 border border-primary/20">
            <User className="w-4 h-4" />
          </div>
        )}

        <div className="flex flex-col gap-1">
          {/* Message Content */}
          <div className={cn(
            "relative px-4 py-2.5 rounded-2xl shadow-sm transition-all",
            isCurrentUser
              ? "bg-primary text-primary-foreground rounded-br-none"
              : "bg-muted text-foreground rounded-bl-none border border-border/50",
            message.is_marked && "ring-2 ring-amber-400 ring-offset-2 ring-offset-background"
          )}>
            {/* Quoted Message */}
            {message.reply_to_message_id && quotedMessage && (
              <div className={cn(
                "text-[10px] px-2 py-1.5 rounded-md border-l-2 mb-2 bg-black/5 dark:bg-white/5",
                isCurrentUser ? "border-primary-foreground/30" : "border-primary/30"
              )}>
                <div className='font-bold opacity-75 mb-0.5'>
                  {quotedMessage.sender_type === 'admin' ? titles.pages.chat.messageBubble.adminLabel : titles.pages.chat.messageBubble.customerLabel}
                </div>
                <div className='opacity-70 truncate line-clamp-1'>{quotedMessage.message}</div>
              </div>
            )}

            <p className='text-sm whitespace-pre-wrap leading-relaxed'>{message.message}</p>

            {message.edited_at && (
              <span className='text-[10px] opacity-50 italic block mt-1'>{titles.pages.chat.messageBubble.editedLabel}</span>
            )}

            {/* Meta Info */}
            <div className={cn(
              "flex items-center justify-end gap-1.5 mt-1 text-[10px]",
              isCurrentUser ? "text-primary-foreground/70" : "text-muted-foreground"
            )}>
              <span>{formattedTime}</span>

              {isCurrentUser && (
                <span className="flex items-center">
                  {message.is_read ? (
                    <CheckCheck className="w-3.5 h-3.5 text-blue-300" />
                  ) : (
                    <Check className="w-3.5 h-3.5 opacity-50" />
                  )}
                </span>
              )}
            </div>
          </div>

          {/* Quick Actions (Appear on Hover) */}
          <div className={cn(
            "flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity",
            isCurrentUser ? "flex-row-reverse" : "flex-row"
          )}>
            {!isBulkDeleteMode && isCurrentUser && onEdit && (
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => onEdit(message)}>
                <Edit2 className="w-3 h-3" />
              </Button>
            )}
            {!isBulkDeleteMode && onDelete && (
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 hover:text-destructive"
                onClick={() => {
                  if (confirm('Delete this message?')) {
                    onDelete(message.id);
                  }
                }}
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            )}
            {!isBulkDeleteMode && onToggleMark && (
              <Button
                variant="ghost"
                size="icon"
                className={cn("h-6 w-6", message.is_marked && "text-amber-500")}
                onClick={() => onToggleMark(message.id)}
                disabled={isMarkLoading}
              >
                <Star className={cn("w-3 h-3", message.is_marked && "fill-current")} />
              </Button>
            )}
            {!isBulkDeleteMode && onReply && (
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => onReply(message)}>
                <Reply className="w-3 h-3" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
