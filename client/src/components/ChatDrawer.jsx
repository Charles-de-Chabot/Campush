import React, { useState, useEffect } from 'react';
import { X, Send, Bell, MessageSquare, CheckCheck } from 'lucide-react';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';

/**
 * Tiroir combiné Messagerie Instantanée (Socket.io) & Notifications en direct
 */
const ChatDrawer = ({
  isOpen,
  onClose,
  currentUser,
  activeConversation,
  setActiveConversation,
  notifications = [],
  onMarkNotificationsRead,
}) => {
  const { socket } = useSocket();
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [tab, setTab] = useState('chat'); // 'chat' | 'notifs'

  useEffect(() => {
    if (!isOpen) return;
    const fetchConvs = async () => {
      try {
        const { data } = await api.get('/chat/conversations');
        if (data.success) {
          setConversations(data.conversations);
          if (!activeConversation && data.conversations.length > 0) {
            setActiveConversation(data.conversations[0]);
          }
        }
      } catch (err) {
        // Ignore error
      }
    };
    fetchConvs();
  }, [isOpen]);

  useEffect(() => {
    if (!activeConversation?._id) return;
    const fetchMsgs = async () => {
      try {
        const { data } = await api.get(
          `/chat/conversations/${activeConversation._id}/messages`
        );
        if (data.success) {
          setMessages(data.messages);
        }
      } catch (err) {
        // Ignore
      }
    };
    fetchMsgs();
  }, [activeConversation?._id]);

  useEffect(() => {
    if (!socket) return;
    const handleNewMessage = ({ conversationId, message }) => {
      if (String(conversationId) === String(activeConversation?._id)) {
        setMessages((prev) => [...prev, message]);
      }
    };
    socket.on('chat:newMessage', handleNewMessage);
    return () => socket.off('chat:newMessage', handleNewMessage);
  }, [socket, activeConversation?._id]);

  if (!isOpen) return null;

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || !activeConversation?._id) return;
    try {
      const text = input.trim();
      setInput('');
      await api.post(`/chat/conversations/${activeConversation._id}/messages`, {
        content: text,
      });
    } catch (err) {
      // Ignore
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-20 z-[650] px-3 max-w-xl mx-auto">
      <div className="rounded-3xl bg-[#181B22]/95 backdrop-blur-xl border border-white/15 p-4 shadow-2xl text-slate-100 h-[68dvh] flex flex-col">
        {/* Barre d'onglets Chat / Notifications */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('chat')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                tab === 'chat'
                  ? 'bg-[#3B82F6] text-white'
                  : 'bg-white/5 text-slate-400 hover:text-white'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Conversations ({conversations.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('notifs')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                tab === 'notifs'
                  ? 'bg-[#F59E0B] text-[#0F1115]'
                  : 'bg-white/5 text-slate-400 hover:text-white'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Alertes ({notifications.filter((n) => !n.isOpen).length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {tab === 'notifs' ? (
          <div className="flex-1 overflow-y-auto py-3 space-y-2">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={onMarkNotificationsRead}
                className="flex items-center gap-1 text-[11px] text-emerald-400 hover:underline"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Tout marquer comme lu</span>
              </button>
            </div>
            {notifications.length === 0 ? (
              <p className="text-center text-xs text-slate-500 py-10">
                Aucune notification pour le moment.
              </p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n._id}
                  className={`p-3 rounded-2xl border text-xs ${
                    n.isOpen
                      ? 'bg-white/5 border-white/5 text-slate-400'
                      : 'bg-amber-500/10 border-amber-500/30 text-slate-100 font-medium'
                  }`}
                >
                  <div>{n.label}</div>
                  <div className="text-[10px] text-slate-500 mt-1">
                    {new Date(n.createdAt).toLocaleString('fr-FR')}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden pt-2">
            {/* Liste horizontale des conversations */}
            <div className="flex gap-2 overflow-x-auto pb-2 border-b border-white/10 shrink-0">
              {conversations.map((conv) => {
                const other =
                  conv.participants?.find(
                    (p) => String(p._id) !== String(currentUser?._id)
                  ) || conv.participants?.[0];
                const isSelected = String(activeConversation?._id) === String(conv._id);
                return (
                  <button
                    key={conv._id}
                    type="button"
                    onClick={() => setActiveConversation(conv)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 border transition-all ${
                      isSelected
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-white/5 text-slate-400 border-white/10'
                    }`}
                  >
                    @{other?.nickname || other?.prenom || 'Contact'}
                  </button>
                );
              })}
            </div>

            {/* Fil de messages */}
            <div className="flex-1 overflow-y-auto py-3 space-y-2.5 pr-1">
              {!activeConversation ? (
                <p className="text-center text-xs text-slate-500 py-10">
                  Cliquez sur "Discuter" depuis un Push sur la carte pour démarrer une discussion.
                </p>
              ) : messages.length === 0 ? (
                <p className="text-center text-xs text-slate-500 py-8">
                  Aucun message. Envoyez le premier message !
                </p>
              ) : (
                messages.map((m) => {
                  const isMe =
                    String(m.id_sender?._id || m.id_sender) === String(currentUser?._id);
                  return (
                    <div
                      key={m._id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[10px] text-slate-500 mb-0.5 px-1">
                        {isMe ? 'Moi' : m.id_sender?.prenom || 'Camarade'}
                      </span>
                      <div
                        className={`max-w-[80%] px-3.5 py-2 rounded-2xl text-xs ${
                          isMe
                            ? 'bg-[#3B82F6] text-white rounded-br-xs'
                            : 'bg-white/10 text-slate-100 rounded-bl-xs'
                        }`}
                      >
                        {m.content}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Champ d'envoi */}
            {activeConversation && (
              <form onSubmit={handleSend} className="pt-2 border-t border-white/10 flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Écrire un message en direct..."
                  className="flex-1 px-3.5 py-2 rounded-2xl bg-[#0F1115] border border-white/15 text-xs text-white focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-2xl bg-[#3B82F6] text-white text-xs font-bold hover:bg-blue-500"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatDrawer;

