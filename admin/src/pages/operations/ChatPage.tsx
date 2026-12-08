import React, { useState, useEffect } from 'react';
import { ChatRoom } from '../../types/chat';
import { ChatRoomList } from '../../components/Chat/ChatRoomList';
import { ChatWindow } from '../../components/Chat/ChatWindow';
import { ProtectedPage } from '@/components/ProtectedPage';
import titles from '@/config/titles.json';
import {
    SidebarTrigger
} from "@/components/ui/sidebar";
import { AdminLayout } from '@/components/layouts/AdminLayout';

export default function ChatPage() {
    return (
        <ProtectedPage requiredPermissions={['ViewAny:Booking']}>
            <ChatPageContent />
        </ProtectedPage>
    );
}

function ChatPageContent() {
    const [selectedRoom, setSelectedRoom] = useState<ChatRoom | null>(null);

    const handleSelectRoom = (room: ChatRoom) => {
        setSelectedRoom(room);
    };

    return (
        <AdminLayout title={titles.pages.chat.title} contentClassName="flex flex-row overflow-hidden p-0 md:p-0">
            <div className="w-[350px] flex-shrink-0 flex flex-col border-r h-full overflow-hidden">
                    <ChatRoomList
                        selectedRoomId={selectedRoom?.id}
                        onSelectRoom={handleSelectRoom}
                        onFilterChange={() => setSelectedRoom(null)}
                    />
                </div>

                <div className="flex-1 flex flex-col h-full overflow-hidden relative">
                    <ChatWindow
                        room={selectedRoom}
                        onClose={() => setSelectedRoom(null)}
                        onStatusChanged={() => {
                        }}
                    />
                </div>
        </AdminLayout>
    );
}
