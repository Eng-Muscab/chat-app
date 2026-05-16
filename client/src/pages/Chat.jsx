import { useEffect } from 'react';
import Topbar from '../components/Layout/Topbar';
import Sidebar from '../components/Layout/Sidebar';
import ChatWindow from '../components/Chat/ChatWindow';
import { useChatStore } from '../context/chatStore';
import { useSocket } from '../hooks/useSocket';

export default function Chat() {
  const { fetchRooms } = useChatStore();
  useSocket();

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  return (
    <div className="h-screen overflow-hidden flex flex-col">
      <Topbar />
      <div className="flex flex-1 min-h-0">
        <Sidebar />
        <ChatWindow />
      </div>
    </div>
  );
}
