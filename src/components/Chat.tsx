import React, { useState, useEffect, useRef } from 'react';
import { Send, User, Users, Hash } from 'lucide-react';
import { Message } from '../types';

interface ChatProps {
  currentUser: any;
  targetId?: string; // classId or userId
  type: 'GLOBAL' | 'CLASS' | 'PRIVATE';
  title: string;
}

const Chat: React.FC<ChatProps> = ({ currentUser, targetId, type, title }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}`);

    ws.onopen = () => {
      console.log('Chat connected');
      ws.send(JSON.stringify({
        type: 'JOIN',
        userId: currentUser.id,
        role: currentUser.role,
        name: currentUser.name,
        classId: currentUser.class_id
      }));
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'MESSAGE_RECEIVED') {
          const msg = data.message;
          // Filter messages based on type and target
          if (type === 'GLOBAL' && msg.type === 'GLOBAL') {
            setMessages(prev => [...prev, msg]);
          } else if (type === 'CLASS' && msg.type === 'CLASS' && msg.classId === targetId) {
            setMessages(prev => [...prev, msg]);
          } else if (type === 'PRIVATE' && msg.type === 'PRIVATE' && (msg.receiverId === currentUser.id || msg.senderId === currentUser.id)) {
            setMessages(prev => [...prev, msg]);
          }
        } else if (data.type === 'HISTORY') {
          setMessages(data.messages || []);
        }
      } catch (e) {
        console.error('Chat message error:', e);
      }
    };

    setSocket(ws);
    return () => ws.close();
  }, [currentUser.id, targetId, type]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !socket) return;

    const messageData = {
      type: 'SEND_MESSAGE',
      senderId: currentUser.id,
      senderName: currentUser.name,
      content: newMessage,
      classId: type === 'CLASS' ? targetId : null,
      receiverId: type === 'PRIVATE' ? targetId : null,
      messageType: type
    };

    socket.send(JSON.stringify(messageData));
    setNewMessage('');
  };

  return (
    <div className="flex flex-col h-full glass rounded-[2.5rem] border border-white/10 overflow-hidden shadow-2xl">
      <div className="p-6 border-bottom border-white/10 bg-white/5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-500/20 rounded-xl text-blue-500">
            {type === 'GLOBAL' ? <Hash size={20} /> : type === 'CLASS' ? <Users size={20} /> : <User size={20} />}
          </div>
          <div>
            <h3 className="text-white font-bold uppercase tracking-tight">{title}</h3>
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{type} CHANNEL</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
        {messages.map((msg, i) => (
          <div key={i} className={`flex flex-col ${msg.senderId === currentUser.id ? 'items-end' : 'items-start'}`}>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{msg.senderName}</span>
              <span className="text-[8px] text-slate-600">{new Date(msg.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <div className={`px-4 py-2 rounded-2xl max-w-[80%] text-sm ${
              msg.senderId === currentUser.id 
                ? 'bg-blue-600 text-white rounded-tr-none' 
                : 'bg-white/10 text-slate-200 rounded-tl-none border border-white/5'
            }`}>
              {msg.content}
            </div>
          </div>
        ))}
        <div ref={scrollRef} />
      </div>

      <form onSubmit={handleSendMessage} className="p-6 bg-white/5 border-t border-white/10">
        <div className="relative">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message..."
            className="w-full bg-slate-900/50 border border-white/10 rounded-2xl px-6 py-4 text-white text-sm focus:outline-none focus:border-blue-500 transition-all pr-16"
          />
          <button
            type="submit"
            className="absolute right-2 top-2 bottom-2 px-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all flex items-center justify-center"
          >
            <Send size={18} />
          </button>
        </div>
      </form>
    </div>
  );
};

export default Chat;
