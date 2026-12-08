import React, { useState, useEffect } from 'react';
import { MessageCircle, Loader, Search, RefreshCw, User } from 'lucide-react';
import { ChatRoom } from '../../types/chat';
import { chatApiClient } from '../../api/ChatApiClient';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow } from 'date-fns';
import titles from '@/config/titles.json';

interface ChatRoomListProps {
    selectedRoomId?: number;
    onSelectRoom: (room: ChatRoom) => void;
    onFilterChange?: (filter: 'all' | 'active' | 'closed' | 'waiting') => void;
}

export function ChatRoomList({ selectedRoomId, onSelectRoom, onFilterChange }: ChatRoomListProps) {
    const [rooms, setRooms] = useState<ChatRoom[]>([]);
    const [waitingCount, setWaitingCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<'all' | 'active' | 'closed' | 'waiting'>('active');
    const [searchQuery, setSearchQuery] = useState('');
    const scrollContainerRef = React.useRef<HTMLDivElement>(null);

    useEffect(() => {
        loadRooms();
        loadWaitingCount();

        // Notify parent when filter changes to clear selected room
        onFilterChange?.(filter);

        // Auto-refresh rooms every 3 seconds to catch status changes
        const refreshInterval = setInterval(() => {
            loadRooms();
            loadWaitingCount();
        }, 3000);

        return () => clearInterval(refreshInterval);
    }, [filter]);

    const loadWaitingCount = async () => {
        try {
            const waitingRooms = await chatApiClient.getWaitingChats();
            setWaitingCount(waitingRooms.length);
        } catch (error) {
            console.error('Error loading waiting count:', error);
        }
    };

    const loadRooms = async () => {
        setLoading(true);
        try {
            let data: ChatRoom[] = [];
            if (filter === 'waiting') {
                data = await chatApiClient.getWaitingChats();
                // Ensure all waiting rooms have status = 'waiting' (API might not always include status)
                data = data.map(room => ({ ...room, status: 'waiting' }));
            } else {
                data = await chatApiClient.getChatRooms({
                    status: filter === 'all' ? undefined : filter,
                });
            }
            // Data is already sorted newest to oldest from backend
            setRooms(data);
        } catch (error) {
            console.error('Error loading rooms:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredRooms = [...rooms]
        .filter(room => {
            const customerName = (room.customer?.name || `Customer #${room.customer_id}`).toLowerCase();
            return customerName.includes(searchQuery.toLowerCase());
        });

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'active':
                return 'bg-green-500';
            case 'waiting':
                return 'bg-amber-500';
            case 'closed':
                return 'bg-muted0';
            default:
                return 'bg-blue-500';
        }
    };

    return (
        <div className='flex flex-col h-full bg-background border-r'>
            {/* Header */}
            <div className='p-4 border-b space-y-4'>
                <div className='flex items-center justify-between'>
                    <h2 className='text-lg font-bold flex items-center gap-2'>
                        <MessageCircle className="w-5 h-5 text-primary" />
                        {titles.pages.chat.roomList.heading}
                    </h2>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={loadRooms}
                        disabled={loading}
                    >
                        <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
                    </Button>
                </div>

                {/* Search */}
                <div className='relative'>
                    <Search className='absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground' />
                    <Input
                        placeholder={titles.pages.chat.roomList.searchPlaceholder}
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className='pl-9 bg-muted/50 border-none'
                    />
                </div>

                {/* Filter Tabs */}
                <div className='flex gap-1 p-1 bg-muted rounded-lg'>
                    {(['active', 'waiting', 'closed', 'all'] as const).map(f => {
                        const filterLabels: Record<string, string> = {
                            'active': titles.pages.chat.roomList.filterActive,
                            'waiting': titles.pages.chat.roomList.filterWaiting,
                            'closed': titles.pages.chat.roomList.filterClosed,
                            'all': titles.pages.chat.roomList.filterAll
                        };
                        return (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={cn(
                                    'flex-1 px-2 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1',
                                    filter === f
                                        ? 'bg-background text-primary shadow-sm'
                                        : 'text-muted-foreground hover:text-foreground'
                                )}
                            >
                                {filterLabels[f]}
                                {f === 'waiting' && waitingCount > 0 && (
                                    <Badge variant="destructive" className="text-[9px] h-4 px-1 font-bold">
                                        {waitingCount}
                                    </Badge>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* List */}
            <ScrollArea className='flex-1' ref={scrollContainerRef}>
                {loading && rooms.length === 0 ? (
                    <div className='p-8 flex flex-col items-center justify-center text-muted-foreground'>
                        <Loader className='w-6 h-6 animate-spin mb-2' />
                        <span className='text-xs'>{titles.pages.chat.roomList.loading}</span>
                    </div>
                ) : filteredRooms.length === 0 ? (
                    <div className='p-8 text-center text-muted-foreground'>
                        <p className='text-xs'>{searchQuery ? titles.pages.chat.roomList.noCustomersFound : titles.pages.chat.roomList.noConversations}</p>
                    </div>
                ) : (
                    <div className='divide-y divide-border/50 flex flex-col'>
                        {filteredRooms.reverse().map(room => (
                            <button
                                key={room.id}
                                onClick={() => onSelectRoom(room)}
                                className={cn(
                                    'w-full p-4 text-left transition-all hover:bg-accent/50 group relative',
                                    selectedRoomId === room.id && 'bg-accent border-l-4 border-primary'
                                )}
                            >
                                <div className='flex items-start gap-3'>
                                    {/* Avatar */}
                                    <div className='relative shrink-0'>
                                        <div className='w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary border border-primary/20'>
                                            <User className="w-6 h-6" />
                                        </div>
                                        <div className={cn(
                                            'absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-background',
                                            getStatusColor(room.status)
                                        )} />
                                    </div>

                                    {/* Info */}
                                    <div className='flex-1 min-w-0'>
                                        <div className='flex items-center justify-between gap-2 mb-1'>
                                            <h3 className='font-bold text-sm truncate'>
                                                {room.customer?.name || `Guest #${room.customer_id}`}
                                            </h3>
                                            {room.last_message_at && (
                                                <span className='text-[10px] text-muted-foreground whitespace-nowrap'>
                                                    {formatDistanceToNow(new Date(room.last_message_at), { addSuffix: false })}
                                                </span>
                                            )}
                                        </div>

                                        <div className='flex items-center gap-2 mb-1'>
                                            <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 bg-muted/50 font-bold uppercase tracking-tight">
                                                {room.channel?.name || titles.pages.chat.roomList.defaultChannel}
                                            </Badge>
                                            {room.assignedAdmin && (
                                                <span className='text-[9px] text-muted-foreground truncate'>
                                                    • {room.assignedAdmin.name}
                                                </span>
                                            )}
                                        </div>

                                        <p className={cn(
                                            'text-xs truncate transition-colors',
                                            selectedRoomId === room.id ? 'text-foreground' : 'text-muted-foreground'
                                        )}>
                                            {room.last_message || titles.pages.chat.roomList.noMessagesYet}
                                        </p>
                                    </div>
                                </div>
                            </button>
                        ))}
                    </div>
                )}
            </ScrollArea>
        </div>
    );
}
