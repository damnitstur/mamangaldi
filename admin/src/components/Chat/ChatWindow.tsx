import React, { useState, useEffect, useRef } from 'react';
import { Loader, X, Clock, Shield, CheckCircle2, AlertCircle, MessageCircle, Trash2 } from 'lucide-react';
import { ChatRoom, ChatMessage } from '../../types/chat';
import { chatApiClient } from '../../api/ChatApiClient';
import { pollingChatService } from '../../services/PollingChatService';
import { MessageBubble } from './MessageBubble';
import { MessageInput } from './MessageInput';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import titles from '@/config/titles.json';

interface ChatWindowProps {
    room: ChatRoom | null;
    onClose: () => void;
    onStatusChanged?: () => void;
}

export function ChatWindow({ room, onClose, onStatusChanged }: ChatWindowProps) {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [loading, setLoading] = useState(false);
    const [roomData, setRoomData] = useState<ChatRoom | null>(room);
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
    const [markingMessageId, setMarkingMessageId] = useState<number | null>(null);
    const [replyingToMessage, setReplyingToMessage] = useState<ChatMessage | null>(null);
    const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
    const [selectedMessages, setSelectedMessages] = useState<Set<number>>(new Set());
    const [isDeleting, setIsDeleting] = useState(false);

    const viewportRef = useRef<HTMLDivElement>(null);
    const shouldScrollRef = useRef(true);

    useEffect(() => {
        if (room) {
            setRoomData(room);
            setSelectedMessages(new Set()); // Clear selection

            // Load messages immediately (don't clear, just load fresh)
            loadInitialMessages();
            loadRoomDetail(); // Load fresh room data to get latest status

            // Setup polling - but don't replace loaded messages if polling returns empty
            let messageLoadCount = 0;
            const unsubscribe = pollingChatService.listenToRoomMessages(
                room.id,
                (newMessages) => {
                    // Only update if we got actual data (not empty array on first poll)
                    if (newMessages.length > 0 || messageLoadCount > 0) {
                        setMessages(newMessages);
                    }
                    messageLoadCount++;
                }
            );

            return () => {
                unsubscribe();
            };
        }
    }, [room?.id, room?.status]);

    useEffect(() => {
        if (shouldScrollRef.current && viewportRef.current) {
            const scrollContainer = viewportRef.current.querySelector('[data-radix-scroll-area-viewport]');
            if (scrollContainer) {
                scrollContainer.scrollTop = scrollContainer.scrollHeight;
                shouldScrollRef.current = false;
            }
        }
    }, [messages]);

    // Reload messages when status changes (e.g., waiting -> active after claim)
    useEffect(() => {
        if (roomData && roomData.status === 'active') {
            loadInitialMessages();
        }
    }, [roomData?.status]);

    const loadInitialMessages = async () => {
        if (!room) return;
        setLoading(true);
        try {
            const data = await chatApiClient.getMessageHistory(room.id);
            setMessages(data);
            shouldScrollRef.current = true;
        } catch (error) {
            console.error('Error loading messages:', error);
            toast.error('Failed to load message history');
        } finally {
            setLoading(false);
        }
    };

    const loadRoomDetail = async () => {
        if (!room) return;
        try {
            const updatedRoom = await chatApiClient.getChatRoom(room.id);
            setRoomData(updatedRoom);
        } catch (error) {
            console.error('Error loading room detail:', error);
        }
    };

    const handleSendMessage = async (text: string) => {
        if (!roomData) return;
        try {
            await chatApiClient.sendMessage(roomData.id, text);
            shouldScrollRef.current = true;
        } catch (error) {
            toast.error('Failed to send message');
            throw error;
        }
    };

    const handleUpdateStatus = async (newStatus: string) => {
        if (!roomData) return;
        setIsUpdatingStatus(true);
        try {
            const updated = await chatApiClient.updateRoomStatus(roomData.id, newStatus);
            setRoomData(updated);
            onStatusChanged?.();
            toast.success(`Chat marked as ${newStatus}`);
        } catch (error) {
            toast.error('Failed to update status');
        } finally {
            setIsUpdatingStatus(false);
        }
    };

    const handleDeleteMessage = async (messageId: number) => {
        if (!roomData) return;
        try {
            await chatApiClient.deleteMessage(roomData.id, messageId);
            setMessages(messages.filter(m => m.id !== messageId));
            toast.success('Message deleted');
        } catch (error) {
            console.error('Error deleting message:', error);
            toast.error('Failed to delete message');
        }
    };

    const handleToggleSelectMessage = (messageId: number) => {
        const newSelected = new Set(selectedMessages);
        if (newSelected.has(messageId)) {
            newSelected.delete(messageId);
        } else {
            newSelected.add(messageId);
        }
        setSelectedMessages(newSelected);
    };

    const handleSelectAll = () => {
        if (selectedMessages.size === messages.length) {
            setSelectedMessages(new Set());
        } else {
            setSelectedMessages(new Set(messages.map(m => m.id)));
        }
    };

    const handleBulkDelete = async () => {
        if (!roomData || selectedMessages.size === 0) return;

        if (!confirm(`Delete ${selectedMessages.size} message(s)? This cannot be undone.`)) {
            return;
        }

        setIsDeleting(true);
        try {
            const messageIds = Array.from(selectedMessages);
            let successCount = 0;
            let failureCount = 0;

            // Delete each message
            for (const messageId of messageIds) {
                try {
                    await chatApiClient.deleteMessage(roomData.id, messageId);
                    successCount++;
                } catch (error) {
                    console.error(`Failed to delete message ${messageId}:`, error);
                    failureCount++;
                }
            }

            // Update UI
            setMessages(messages.filter(m => !selectedMessages.has(m.id)));
            setSelectedMessages(new Set());

            if (failureCount === 0) {
                toast.success(`${successCount} message(s) deleted`);
            } else {
                toast.warning(`Deleted ${successCount}, failed ${failureCount}`);
            }
        } catch (error) {
            console.error('Error in bulk delete:', error);
            toast.error('Failed to delete messages');
        } finally {
            setIsDeleting(false);
        }
    };

    const handleAssign = async () => {
        if (!roomData) return;
        setIsUpdatingStatus(true);
        try {
            const updated = await chatApiClient.assignChat(roomData.id);
            setRoomData(updated);
            onStatusChanged?.();
            toast.success('Chat assigned to you');
        } catch (error) {
            toast.error('Failed to assign chat');
        } finally {
            setIsUpdatingStatus(false);
        }
    };

    if (!roomData) {
        return (
            <div className='flex flex-col items-center justify-center h-full text-muted-foreground bg-muted/10 p-8 text-center'>
                <div className='w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4'>
                    <MessageCircle className="w-8 h-8 opacity-20" />
                </div>
                <h3 className='font-bold text-lg text-foreground'>{titles.pages.chat.chatWindow.noConversationSelected}</h3>
                <p className='text-sm max-w-[240px]'>{titles.pages.chat.chatWindow.noConversationMessage}</p>
            </div>
        );
    }

    return (
        <div className='flex flex-col h-full bg-background'>
            {/* Header */}
            <header className='p-4 border-b flex items-center justify-between bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10'>
                {selectedMessages.size > 0 ? (
                    // Bulk delete mode
                    <div className='flex items-center gap-3 w-full'>
                        <div className='flex-1 flex items-center gap-2'>
                            <Badge variant="default" className="text-xs font-bold">
                                {selectedMessages.size} selected
                            </Badge>
                            <span className='text-xs text-muted-foreground'>
                                {selectedMessages.size} of {messages.length} messages
                            </span>
                        </div>
                        <div className='flex items-center gap-2'>
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-8 px-3 text-xs"
                                onClick={handleSelectAll}
                            >
                                {selectedMessages.size === messages.length ? 'Deselect All' : 'Select All'}
                            </Button>
                            <Button
                                size="sm"
                                variant="destructive"
                                className="h-8 px-3 text-xs"
                                onClick={handleBulkDelete}
                                disabled={isDeleting}
                            >
                                <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                                Delete ({selectedMessages.size})
                            </Button>
                            <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 px-3 text-xs"
                                onClick={() => setSelectedMessages(new Set())}
                            >
                                Cancel
                            </Button>
                        </div>
                    </div>
                ) : (
                    // Normal header
                    <>
                        <div className='flex items-center gap-3'>
                            <div className='relative'>
                                <div className='w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold border border-primary/20'>
                                    {(roomData.customer?.name || 'G').charAt(0).toUpperCase()}
                                </div>
                                {roomData.customer?.is_online && (
                                    <div className='absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-background' />
                                )}
                            </div>
                            <div className='flex-1'>
                                <h2 className='font-bold text-sm leading-none flex items-center gap-2'>
                                    {roomData.customer?.name || `Guest #${roomData.customer_id}`}
                                    <Badge variant={roomData.status === 'active' ? 'default' : 'secondary'} className="text-[9px] h-4 px-1 uppercase font-black tracking-tighter">
                                        {roomData.status}
                                    </Badge>
                                </h2>
                                <p className='text-[11px] text-muted-foreground mt-1'>
                                    {roomData.customer?.email || titles.pages.chat.chatWindow.noEmailProvided}
                                    {roomData.customer?.whatsapp_number && ` • ${roomData.customer.whatsapp_number}`}
                                </p>
                                {roomData.assignedAdmin && (
                                    <p className='text-[10px] text-muted-foreground mt-1 font-semibold'>
                                        {titles.pages.chat.chatWindow.assigned}: <span className='text-primary'>{roomData.assignedAdmin.name}</span>
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className='flex items-center gap-2'>
                            <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full">
                                <X className="w-5 h-5 text-muted-foreground" />
                            </Button>
                        </div>
                    </>
                )}
            </header>

            {/* Action Bar (Context Sensitive) */}
            <div className='px-4 py-2 border-b bg-muted/30 flex items-center justify-between gap-4'>
                <div className='flex gap-2 items-center overflow-x-auto no-scrollbar py-1'>
                    {roomData.status === 'waiting' && (
                        <Button size="sm" variant="default" className="h-8 px-3 text-xs font-bold" onClick={handleAssign} disabled={isUpdatingStatus}>
                            <Shield className="w-3.5 h-3.5 mr-1.5" />
                            {titles.pages.chat.chatWindow.claimConversation}
                        </Button>
                    )}
                    {roomData.status === 'active' && (
                        <>
                            <Button size="sm" variant="outline" className="h-8 px-3 text-xs font-bold border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100" onClick={() => handleUpdateStatus('waiting')} disabled={isUpdatingStatus}>
                                <Clock className="w-3.5 h-3.5 mr-1.5" />
                                {titles.pages.chat.chatWindow.markWaiting}
                            </Button>
                            <Button size="sm" variant="outline" className="h-8 px-3 text-xs font-bold border-slate-200 text-slate-700 bg-muted hover:bg-slate-100" onClick={() => handleUpdateStatus('closed')} disabled={isUpdatingStatus}>
                                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                                {titles.pages.chat.chatWindow.resolveChat}
                            </Button>
                        </>
                    )}
                    {roomData.status === 'closed' && (
                        <Button size="sm" variant="default" className="h-8 px-3 text-xs font-bold" onClick={() => handleUpdateStatus('active')} disabled={isUpdatingStatus}>
                            {titles.pages.chat.chatWindow.reopenConversation}
                        </Button>
                    )}
                </div>
                {!roomData.assigned_admin_id && (
                    <div className='flex items-center gap-1.5 text-[10px] text-amber-600 font-bold uppercase tracking-wider animate-pulse whitespace-nowrap'>
                        <AlertCircle className="w-3 h-3" />
                        {titles.pages.chat.chatWindow.unassigned}
                    </div>
                )}
            </div>

            {/* Messages */}
            <ScrollArea ref={viewportRef} className='flex-1 p-4'>
                <div className='flex flex-col min-h-full'>
                    {loading ? (
                        <div className='flex-1 flex flex-col items-center justify-center py-20 opacity-50'>
                            <Loader className='w-6 h-6 animate-spin mb-3' />
                            <span className='text-xs font-bold uppercase tracking-widest'>{titles.pages.chat.chatWindow.decryptingHistory}</span>
                        </div>
                    ) : messages.length === 0 ? (
                        <div className='flex-1 flex flex-col items-center justify-center py-20 text-muted-foreground'>
                            <div className='w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4'>
                                <MessageCircle className="w-6 h-6 opacity-30" />
                            </div>
                            <p className='text-xs font-medium'>
                                {roomData?.status === 'waiting'
                                    ? 'Pesan dari customer sudah diterima. Klaim percakapan untuk membalas.'
                                    : titles.pages.chat.chatWindow.noMessages
                                }
                            </p>
                        </div>
                    ) : (
                        <div className='space-y-1 pb-4'>
                            {[...messages].reverse().map((msg, idx) => {
                                const quoted = msg.reply_to_message_id ? messages.find(m => m.id === msg.reply_to_message_id) : null;
                                return (
                                    <MessageBubble
                                        key={msg.id}
                                        message={msg}
                                        isCurrentUser={msg.sender_type === 'admin'}
                                        quotedMessage={quoted}
                                        onReply={setReplyingToMessage}
                                        onToggleMark={(msgId) => {
                                            // TODO: implement toggle mark
                                            setMarkingMessageId(msgId);
                                        }}
                                        isMarkLoading={markingMessageId === msg.id}
                                        onEdit={setEditingMessage}
                                        onDelete={handleDeleteMessage}
                                        isSelected={selectedMessages.has(msg.id)}
                                        onToggleSelect={handleToggleSelectMessage}
                                        isBulkDeleteMode={selectedMessages.size > 0}
                                    />
                                );
                            })}
                        </div>
                    )}
                </div>
            </ScrollArea>

            {/* Input */}
            {roomData.status === 'closed' ? (
                <div className='p-4 bg-muted/30 text-center border-t'>
                    <p className='text-xs font-bold text-muted-foreground uppercase tracking-widest'>{titles.pages.chat.chatWindow.conversationResolved}</p>
                </div>
            ) : roomData.status === 'waiting' ? (
                <div className='p-4 bg-amber-50 dark:bg-amber-950/20 border-t border-amber-200 dark:border-amber-800'>
                    <div className='flex flex-col gap-3'>
                        <div className='flex items-start gap-2'>
                            <div className='w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center shrink-0 mt-0.5'>
                                <span className='text-[10px] text-white font-bold'>!</span>
                            </div>
                            <p className='text-[11px] text-amber-900 dark:text-amber-100 font-semibold'>
                                Klaim percakapan terlebih dahulu sebelum bisa membalas pesan
                            </p>
                        </div>
                        <Button
                            size="sm"
                            variant="default"
                            className="w-full h-8 text-xs font-bold"
                            onClick={handleAssign}
                            disabled={isUpdatingStatus}
                        >
                            <Shield className="w-3.5 h-3.5 mr-2" />
                            {titles.pages.chat.chatWindow.claimConversation}
                        </Button>
                    </div>
                </div>
            ) : (
                <MessageInput
                    onSend={handleSendMessage}
                    onSendReply={async (text) => {
                        if (replyingToMessage) {
                            await chatApiClient.sendMessage(roomData.id, text);
                            setReplyingToMessage(null);
                        }
                    }}
                    replyingTo={replyingToMessage}
                    onCancelReply={() => setReplyingToMessage(null)}
                    disabled={loading || isUpdatingStatus}
                />
            )}
        </div>
    );
}
