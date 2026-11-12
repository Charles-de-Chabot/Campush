import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Send,
  Bell,
  MessageSquare,
  CheckCheck,
  Check,
  Search,
  Star,
  UserPlus,
  ArrowLeft,
  Image as ImageIcon,
  Phone,
  Sparkles,
  Trash2,
} from 'lucide-react';
import api, { resolveMediaUrl } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { triggerHaptic } from '../utils/campusGeo';

const ROLE_BADGES = {
  user: { label: 'Étudiant', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  bde: { label: 'BDE', cls: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
  agent: { label: 'Tech', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
  admin: { label: 'Direction', cls: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
};

const QUICK_REPLIES = [
  '👋 Salut !',
  '📍 T’es où sur le campus ?',
  '👍 J’arrive dans 2 min !',
  '🙏 Merci beaucoup !',
];

const formatTime = (iso) => {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch (e) {
    return '';
  }
};

const UserAvatar = ({ userObj, size = 'w-10 h-10', textSize = 'text-xs', isOnline = false }) => {
  const avatarSrc = userObj?.avatar ? resolveMediaUrl(userObj.avatar) : null;
  const initials = `${userObj?.prenom?.[0] || ''}${userObj?.nom?.[0] || ''}`.toUpperCase();

  return (
    <div className="relative shrink-0">
      {avatarSrc ? (
        <img
          src={avatarSrc}
          alt={userObj?.nickname || 'Avatar'}
          className={`${size} rounded-full object-cover border border-white/15 bg-[#0F1115]`}
        />
      ) : (
        <div
          className={`${size} rounded-full bg-gradient-to-br from-slate-800 to-slate-900 border border-white/15 flex items-center justify-center font-extrabold text-white ${textSize}`}
        >
          {initials || '👤'}
        </div>
      )}
      {(isOnline || userObj?.isRadarActive) && (
        <span
          title="En ligne sur le Radar Campus"
          className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#10B981] ring-2 ring-[#181B22]"
        />
      )}
    </div>
  );
};

/**
 * Système complet de Messagerie Campus :
 * - Discussions en direct (texte + photos + accusés de lecture + indicateur de frappe)
 * - Recherche d'étudiants / BDE / Staff sur le campus
 * - Gestion des Favoris ⭐
 * - Centre d'Alertes
 */
const ChatDrawer = ({
  isOpen,
  onClose,
  currentUser,
  onUpdateCurrentUser,
  activeConversation,
  setActiveConversation,
  notifications = [],
  onMarkNotificationsRead,
  onMarkSingleNotificationRead,
}) => {
  const { socket, radarUsers } = useSocket();

  // Navigation principale : 'chats' | 'favorites' | 'search' | 'notifs'
  const [tab, setTab] = useState('chats');

  // Données
  const [conversations, setConversations] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchRoleFilter, setSearchRoleFilter] = useState('all');
  const [loadingSearch, setLoadingSearch] = useState(false);

  // Conversation ouverte
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [sending, setSending] = useState(false);
  const [typingUsers, setTypingUsers] = useState({}); // { [conversationId]: prenom }

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const onlineUserIds = useMemo(
    () => new Set((radarUsers || []).map((u) => String(u._id))),
    [radarUsers]
  );

  const favoriteIdsSet = useMemo(() => {
    return new Set((favorites || []).map((f) => String(f._id)));
  }, [favorites]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  // 1. Chargement initial des conversations et des favoris à l'ouverture
  const fetchConversationsAndFavorites = async () => {
    try {
      const [convRes, favRes] = await Promise.all([
        api.get('/chat/conversations'),
        api.get('/users/favorites'),
      ]);
      if (convRes.data.success) {
        setConversations(convRes.data.conversations || []);
      }
      if (favRes.data.success) {
        setFavorites(favRes.data.favorites || []);
      }
    } catch (err) {
      // Ignore
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    fetchConversationsAndFavorites();
  }, [isOpen]);

  // 2. Recherche d'utilisateurs dans l'annuaire du campus
  useEffect(() => {
    if (!isOpen || tab !== 'search') return;
    const timer = setTimeout(async () => {
      setLoadingSearch(true);
      try {
        const { data } = await api.get('/users/search', {
          params: { q: searchQuery, role: searchRoleFilter },
        });
        if (data.success) {
          setSearchResults(data.users || []);
        }
      } catch (err) {
        // Ignore
      } finally {
        setLoadingSearch(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [isOpen, tab, searchQuery, searchRoleFilter]);

  // 3. Chargement des messages lorsqu'une conversation est ouverte + marquage comme lu
  useEffect(() => {
    if (!activeConversation?._id || !isOpen) return;

    const fetchMsgs = async () => {
      try {
        const { data } = await api.get(
          `/chat/conversations/${activeConversation._id}/messages`
        );
        if (data.success) {
          setMessages(data.messages || []);
          scrollToBottom();
        }
        await api.patch(`/chat/conversations/${activeConversation._id}/read`);
        setConversations((prev) =>
          prev.map((c) =>
            String(c._id) === String(activeConversation._id)
              ? { ...c, unreadCount: 0 }
              : c
          )
        );
      } catch (err) {
        // Ignore
      }
    };
    fetchMsgs();
  }, [activeConversation?._id, isOpen]);

  // 4. Écouteurs Socket.io temps réel (nouveaux messages, lecture, indicateur de frappe)
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = ({ conversationId, conversation, message }) => {
      // Met à jour la liste des conversations et remonte la conversation active en haut
      setConversations((prev) => {
        const exists = prev.some((c) => String(c._id) === String(conversationId));
        const isCurrentOpen =
          isOpen && String(activeConversation?._id) === String(conversationId);
        const isFromMe =
          String(message.id_sender?._id || message.id_sender) ===
          String(currentUser?._id);

        if (exists) {
          const updatedList = prev.map((c) => {
            if (String(c._id) !== String(conversationId)) return c;
            return {
              ...c,
              ...(conversation || {}),
              lastMessage: {
                content: message.content,
                id_sender: message.id_sender?._id || message.id_sender,
                createdAt: message.createdAt,
              },
              unreadCount:
                isCurrentOpen || isFromMe ? 0 : (c.unreadCount || 0) + 1,
            };
          });
          return updatedList.sort(
            (a, b) =>
              new Date(b.lastMessage?.createdAt || b.updatedAt || 0) -
              new Date(a.lastMessage?.createdAt || a.updatedAt || 0)
          );
        } else if (conversation) {
          return [
            {
              ...conversation,
              unreadCount: isCurrentOpen || isFromMe ? 0 : 1,
            },
            ...prev,
          ];
        }
        return prev;
      });

      // Si c'est la conversation actuellement ouverte, on ajoute le message au fil
      if (String(conversationId) === String(activeConversation?._id)) {
        setMessages((prev) => {
          if (prev.some((m) => String(m._id) === String(message._id))) return prev;
          return [...prev, message];
        });
        scrollToBottom();

        // Si le message vient de l'autre personne et que la fenêtre est ouverte, on le marque lu
        if (
          isOpen &&
          String(message.id_sender?._id || message.id_sender) !==
            String(currentUser?._id)
        ) {
          api.patch(`/chat/conversations/${conversationId}/read`).catch(() => {});
        }
      }
    };

    const handleMessagesRead = ({ conversationId, readerId, readAt }) => {
      if (
        String(conversationId) === String(activeConversation?._id) &&
        String(readerId) !== String(currentUser?._id)
      ) {
        setMessages((prev) =>
          prev.map((m) =>
            String(m.id_sender?._id || m.id_sender) === String(currentUser?._id) &&
            !m.readAt
              ? { ...m, readAt }
              : m
          )
        );
      }
    };

    const handleTyping = ({ conversationId, userId, prenom, isTyping }) => {
      if (String(userId) === String(currentUser?._id)) return;
      setTypingUsers((prev) => ({
        ...prev,
        [conversationId]: isTyping ? prenom : null,
      }));
    };

    socket.on('chat:newMessage', handleNewMessage);
    socket.on('chat:messagesRead', handleMessagesRead);
    socket.on('chat:typing', handleTyping);

    return () => {
      socket.off('chat:newMessage', handleNewMessage);
      socket.off('chat:messagesRead', handleMessagesRead);
      socket.off('chat:typing', handleTyping);
    };
  }, [socket, activeConversation?._id, currentUser?._id, isOpen]);

  if (!isOpen) return null;

  // Trouve l'interlocuteur d'une conversation
  const getOtherParticipant = (conv) => {
    if (!conv?.participants) return null;
    return (
      conv.participants.find((p) => String(p._id) !== String(currentUser?._id)) ||
      conv.participants[0]
    );
  };

  // Ouvre ou crée une conversation directe avec un utilisateur (depuis Favoris ou Recherche)
  const handleStartDirectChat = async (targetUser) => {
    triggerHaptic(35);
    try {
      const { data } = await api.post('/chat/conversations', {
        recipientId: targetUser._id,
      });
      if (data.success && data.conversation) {
        setConversations((prev) => {
          const exists = prev.some(
            (c) => String(c._id) === String(data.conversation._id)
          );
          return exists ? prev : [data.conversation, ...prev];
        });
        setActiveConversation(data.conversation);
        setTab('chats');
      }
    } catch (err) {
      // Ignore
    }
  };

  // Ajoute ou retire un utilisateur des favoris
  const handleToggleFavorite = async (targetUserId, e) => {
    if (e) e.stopPropagation();
    triggerHaptic(40);
    try {
      const { data } = await api.post(`/users/favorites/${targetUserId}`);
      if (data.success) {
        setFavorites(data.favorites || []);
        setSearchResults((prev) =>
          prev.map((u) =>
            String(u._id) === String(targetUserId)
              ? { ...u, isFavorite: data.isFavorite }
              : u
          )
        );
        if (onUpdateCurrentUser && currentUser) {
          onUpdateCurrentUser({
            ...currentUser,
            favorites: data.favoritesIds,
          });
        }
      }
    } catch (err) {
      // Ignore
    }
  };

  // Gestion de la saisie avec indicateur "est en train d'écrire..."
  const handleInputChange = (e) => {
    const val = e.target.value;
    setInput(val);

    if (socket && activeConversation) {
      const other = getOtherParticipant(activeConversation);
      if (other?._id) {
        socket.emit('chat:typing', {
          conversationId: activeConversation._id,
          recipientId: other._id,
          isTyping: val.trim().length > 0,
        });

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
          socket.emit('chat:typing', {
            conversationId: activeConversation._id,
            recipientId: other._id,
            isTyping: false,
          });
        }, 2000);
      }
    }
  };

  const handleSelectImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    triggerHaptic(30);
  };

  const handleClearImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Envoi d'un message (texte et/ou photo) ou d'une réponse rapide
  const sendChatMessage = async (textOverride = null) => {
    const textToSend = textOverride !== null ? textOverride : input.trim();
    if ((!textToSend && !imageFile) || !activeConversation?._id || sending) return;

    setSending(true);
    triggerHaptic(30);

    try {
      if (textOverride === null) setInput('');

      const other = getOtherParticipant(activeConversation);
      if (socket && other?._id) {
        socket.emit('chat:typing', {
          conversationId: activeConversation._id,
          recipientId: other._id,
          isTyping: false,
        });
      }

      if (imageFile && textOverride === null) {
        const formData = new FormData();
        if (textToSend) formData.append('content', textToSend);
        formData.append('image', imageFile);
        handleClearImage();
        await api.post(
          `/chat/conversations/${activeConversation._id}/messages`,
          formData
        );
      } else {
        await api.post(`/chat/conversations/${activeConversation._id}/messages`, {
          content: textToSend,
        });
      }
    } catch (err) {
      // Ignore
    } finally {
      setSending(false);
    }
  };

  const handleSendForm = (e) => {
    e.preventDefault();
    sendChatMessage();
  };

  const totalUnreadMessages = conversations.reduce(
    (sum, c) => sum + (c.unreadCount || 0),
    0
  );
  const unreadNotifs = notifications.filter((n) => !n.isOpen).length;
  const activePartner = activeConversation
    ? getOtherParticipant(activeConversation)
    : null;
  const isActivePartnerFav =
    activePartner && favoriteIdsSet.has(String(activePartner._id));

  const tabTitles = {
    chats: 'Discussions',
    favorites: `Mes Favoris (${favorites.length})`,
    search: 'Annuaire du Campus',
    notifs: `Alertes (${unreadNotifs})`,
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[700] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg h-[82dvh] sm:h-[78dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#181B22] border border-white/10 shadow-2xl text-slate-100 overflow-hidden"
      >
        {/* =====================================================================
            MODE 1 : VUE CONVERSATION OUVERTE (PLEIN ÉCRAN DANS LE TIROIR)
           ===================================================================== */}
        {activeConversation && tab === 'chats' ? (
          <>
            {/* En-tête de la conversation active */}
            <div className="flex items-center justify-between px-4 py-3 bg-[#14171D] border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(25);
                    setActiveConversation(null);
                  }}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
                  title="Retour aux conversations"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>

                <UserAvatar
                  userObj={activePartner}
                  size="w-10 h-10"
                  isOnline={onlineUserIds.has(String(activePartner?._id))}
                />

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-xs sm:text-sm text-white truncate">
                      {activePartner?.prenom} {activePartner?.nom}
                    </span>
                    {activePartner?.role && (
                      <span
                        className={`px-1.5 py-0.2 text-[9px] font-bold rounded-full border ${
                          (ROLE_BADGES[activePartner.role] || ROLE_BADGES.user).cls
                        }`}
                      >
                        {(ROLE_BADGES[activePartner.role] || ROLE_BADGES.user).label}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <span className="truncate">@{activePartner?.nickname}</span>
                    {onlineUserIds.has(String(activePartner?._id)) && (
                      <span className="text-[#10B981] font-semibold">• En ligne</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {/* Bouton Appel Téléphonique si renseigné */}
                {activePartner?.telephone && (
                  <a
                    href={`tel:${activePartner.telephone}`}
                    className="p-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-[#10B981] border border-emerald-500/30 transition-colors"
                    title={`Appeler ${activePartner.telephone}`}
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                )}

                {/* Bouton Favori ⭐ direct */}
                {activePartner && (
                  <button
                    type="button"
                    onClick={(e) => handleToggleFavorite(activePartner._id, e)}
                    title={
                      isActivePartnerFav
                        ? 'Retirer des favoris'
                        : 'Ajouter aux favoris'
                    }
                    className={`p-2 rounded-xl border transition-all ${
                      isActivePartnerFav
                        ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-amber-300'
                    }`}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        isActivePartnerFav ? 'fill-amber-400' : ''
                      }`}
                    />
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Bandeau contextuel si la conversation est liée à un Push */}
            {activeConversation.id_signalement?.title && (
              <div className="px-4 py-1.5 bg-blue-500/10 border-b border-blue-500/20 text-[11px] text-blue-300 flex items-center justify-between">
                <span className="truncate">
                  📌 Lié au Push :{' '}
                  <strong className="text-white">
                    {activeConversation.id_signalement.title}
                  </strong>
                </span>
              </div>
            )}

            {/* Fil de messages */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
              {messages.length === 0 ? (
                <div className="text-center py-10 space-y-2">
                  <p className="text-xs text-slate-400">
                    Démarrez la discussion avec{' '}
                    <strong className="text-white">
                      {activePartner?.prenom} (@{activePartner?.nickname})
                    </strong>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Utilisez les messages rapides ci-dessous ou écrivez votre message.
                  </p>
                </div>
              ) : (
                messages.map((m) => {
                  const isMe =
                    String(m.id_sender?._id || m.id_sender) ===
                    String(currentUser?._id);
                  const imgUrl = m.metadata?.imageUrl
                    ? resolveMediaUrl(m.metadata.imageUrl)
                    : null;

                  return (
                    <div
                      key={m._id}
                      className={`flex flex-col ${
                        isMe ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[82%] px-3.5 py-2 rounded-2xl text-xs shadow-md ${
                          isMe
                            ? 'bg-gradient-to-r from-[#3B82F6] to-blue-600 text-white rounded-br-xs'
                            : 'bg-[#0F1115] border border-white/10 text-slate-100 rounded-bl-xs'
                        }`}
                      >
                        {imgUrl && (
                          <a
                            href={imgUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="block mb-1.5"
                          >
                            <img
                              src={imgUrl}
                              alt="Photo partagée"
                              className="max-h-44 rounded-xl object-cover border border-white/15"
                            />
                          </a>
                        )}
                        {m.content && <p className="leading-relaxed">{m.content}</p>}

                        <div
                          className={`flex items-center justify-end gap-1 mt-1 text-[9px] ${
                            isMe ? 'text-blue-100/80' : 'text-slate-500'
                          }`}
                        >
                          <span>{formatTime(m.createdAt)}</span>
                          {isMe &&
                            (m.readAt ? (
                              <CheckCheck
                                className="w-3 h-3 text-[#10B981]"
                                title="Lu"
                              />
                            ) : (
                              <Check className="w-3 h-3 opacity-75" title="Envoyé" />
                            ))}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Indicateur "est en train d'écrire..." */}
              {typingUsers[activeConversation._id] && (
                <div className="flex items-center gap-2 text-[11px] text-emerald-400 italic px-1 animate-pulse">
                  <span>
                    ✍️ {typingUsers[activeConversation._id]} est en train d'écrire...
                  </span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Prévisualisation d'image jointe */}
            {imagePreview && (
              <div className="px-4 py-2 bg-[#0F1115] border-t border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img
                    src={imagePreview}
                    alt="Aperçu"
                    className="w-10 h-10 rounded-lg object-cover border border-[#10B981]"
                  />
                  <span className="text-[11px] text-slate-300">
                    Photo prête à être envoyée
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleClearImage}
                  className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400 hover:bg-rose-500/30"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Barre de réponses rapides en 1 clic */}
            <div className="px-3 py-1.5 bg-[#14171D] border-t border-white/5 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {QUICK_REPLIES.map((qr) => (
                <button
                  key={qr}
                  type="button"
                  onClick={() => sendChatMessage(qr)}
                  className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-[10px] font-semibold text-slate-300 hover:text-white shrink-0 transition-colors"
                >
                  {qr}
                </button>
              ))}
            </div>

            {/* Formulaire d'envoi (Photo + Texte + Bouton Envoyer) */}
            <form
              onSubmit={handleSendForm}
              className="p-3 bg-[#14171D] border-t border-white/10 flex items-center gap-2 shrink-0"
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-[#10B981] transition-colors shrink-0"
                title="Envoyer une photo"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleSelectImage}
                className="hidden"
              />

              <input
                type="text"
                value={input}
                onChange={handleInputChange}
                placeholder={`Écrire à @${activePartner?.nickname || 'camarade'}...`}
                className="flex-1 px-3.5 py-2.5 rounded-2xl bg-[#0F1115] border border-white/15 text-xs text-white focus:outline-none focus:border-[#3B82F6]"
              />

              <button
                type="submit"
                disabled={sending || (!input.trim() && !imageFile)}
                className="p-2.5 px-4 rounded-2xl bg-[#3B82F6] hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center transition-all shrink-0 shadow-lg shadow-blue-500/25"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          /* =====================================================================
              MODE 2 : HUB MESSAGERIE (DISCUSSIONS / FAVORIS / RECHERCHER / ALERTES)
             ===================================================================== */
          <>
            {/* Barre supérieure et 4 cases icônes uniquement */}
            <div className="px-4 pt-3.5 pb-2.5 bg-[#14171D] border-b border-white/10 shrink-0 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#3B82F6]" />
                  <h2 className="text-sm font-extrabold tracking-tight text-white">
                    {tabTitles[tab] || 'Campush Messenger'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  title="Discussions"
                  onClick={() => {
                    triggerHaptic(20);
                    setTab('chats');
                  }}
                  className={`relative flex items-center justify-center h-10 rounded-xl transition-all ${
                    tab === 'chats'
                      ? 'bg-[#3B82F6] text-white shadow-md shadow-blue-500/25'
                      : 'bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  {totalUnreadMessages > 0 && (
                    <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-[#E11D48] text-white text-[9px] font-bold">
                      {totalUnreadMessages}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  title="Favoris"
                  onClick={() => {
                    triggerHaptic(20);
                    setTab('favorites');
                  }}
                  className={`relative flex items-center justify-center h-10 rounded-xl transition-all ${
                    tab === 'favorites'
                      ? 'bg-amber-500 text-[#0F1115] shadow-md shadow-amber-500/25'
                      : 'bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  <Star className="w-4 h-4" />
                  {favorites.length > 0 && (
                    <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[9px] font-bold">
                      {favorites.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  title="Annuaire / Rechercher"
                  onClick={() => {
                    triggerHaptic(20);
                    setTab('search');
                  }}
                  className={`relative flex items-center justify-center h-10 rounded-xl transition-all ${
                    tab === 'search'
                      ? 'bg-[#10B981] text-[#0F1115] shadow-md shadow-emerald-500/25'
                      : 'bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  <Search className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  title="Alertes & Notifications"
                  onClick={() => {
                    triggerHaptic(20);
                    setTab('notifs');
                  }}
                  className={`relative flex items-center justify-center h-10 rounded-xl transition-all ${
                    tab === 'notifs'
                      ? 'bg-[#F59E0B] text-[#0F1115] shadow-md shadow-amber-500/25'
                      : 'bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  <Bell className="w-4 h-4" />
                  {unreadNotifs > 0 && (
                    <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-[#E11D48] text-white text-[9px] font-bold">
                      {unreadNotifs}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* ONGLET 1 : LISTE DES CONVERSATIONS + ACCÈS RAPIDE FAVORIS */}
            {tab === 'chats' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* Carrousel horizontal des Favoris en haut */}
                {favorites.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-amber-400">
                      <span>⭐ Accès rapide Favoris</span>
                    </div>
                    <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-1">
                      {favorites.map((fav) => (
                        <button
                          key={fav._id}
                          type="button"
                          onClick={() => handleStartDirectChat(fav)}
                          className="flex flex-col items-center gap-1 shrink-0 group"
                        >
                          <UserAvatar
                            userObj={fav}
                            size="w-11 h-11"
                            isOnline={onlineUserIds.has(String(fav._id))}
                          />
                          <span className="text-[10px] font-semibold text-slate-300 group-hover:text-white max-w-[64px] truncate">
                            @{fav.nickname || fav.prenom}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Liste des discussions */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Discussions récentes ({conversations.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setTab('search')}
                      className="text-[11px] font-bold text-[#10B981] hover:underline flex items-center gap-1"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Nouveau message</span>
                    </button>
                  </div>

                  {conversations.length === 0 ? (
                    <div className="text-center py-10 px-4 rounded-2xl bg-[#0F1115] border border-white/5 space-y-3">
                      <p className="text-xs text-slate-400">
                        Vous n'avez pas encore de conversation active.
                      </p>
                      <button
                        type="button"
                        onClick={() => setTab('search')}
                        className="px-4 py-2 rounded-xl bg-[#10B981] text-[#0F1115] text-xs font-extrabold shadow-lg shadow-emerald-500/20"
                      >
                        🔍 Rechercher quelqu'un sur le campus
                      </button>
                    </div>
                  ) : (
                    conversations.map((conv) => {
                      const other = getOtherParticipant(conv);
                      const isFav = other && favoriteIdsSet.has(String(other._id));
                      const roleBadge =
                        ROLE_BADGES[other?.role] || ROLE_BADGES.user;

                      return (
                        <div
                          key={conv._id}
                          onClick={() => {
                            triggerHaptic(25);
                            setActiveConversation(conv);
                          }}
                          className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#0F1115] hover:bg-white/5 border border-white/10 cursor-pointer transition-all"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <UserAvatar
                              userObj={other}
                              size="w-11 h-11"
                              isOnline={onlineUserIds.has(String(other?._id))}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-xs text-white truncate">
                                  {other?.prenom} {other?.nom}
                                </span>
                                <span className="text-[11px] text-slate-400 truncate">
                                  @{other?.nickname}
                                </span>
                                <span
                                  className={`px-1.5 py-0.2 text-[9px] font-bold rounded-full border ${roleBadge.cls}`}
                                >
                                  {roleBadge.label}
                                </span>
                              </div>

                              {conv.id_signalement?.title && (
                                <div className="text-[10px] text-blue-400 truncate">
                                  📌 {conv.id_signalement.title}
                                </div>
                              )}

                              <p
                                className={`text-xs truncate mt-0.5 ${
                                  conv.unreadCount > 0
                                    ? 'text-white font-bold'
                                    : 'text-slate-400'
                                }`}
                              >
                                {conv.lastMessage?.content ||
                                  'Cliquez pour envoyer un message...'}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1 shrink-0">
                            {conv.lastMessage?.createdAt && (
                              <span className="text-[10px] text-slate-500">
                                {formatTime(conv.lastMessage.createdAt)}
                              </span>
                            )}

                            <div className="flex items-center gap-1.5">
                              {conv.unreadCount > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-[#3B82F6] text-white text-[10px] font-extrabold">
                                  {conv.unreadCount}
                                </span>
                              )}

                              {other && (
                                <button
                                  type="button"
                                  onClick={(e) => handleToggleFavorite(other._id, e)}
                                  className="p-1 rounded-lg hover:bg-white/10"
                                  title={
                                    isFav
                                      ? 'Retirer des favoris'
                                      : 'Ajouter aux favoris'
                                  }
                                >
                                  <Star
                                    className={`w-3.5 h-3.5 ${
                                      isFav
                                        ? 'text-amber-400 fill-amber-400'
                                        : 'text-slate-600 hover:text-amber-300'
                                    }`}
                                  />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* ONGLET 2 : FAVORIS ⭐ */}
            {tab === 'favorites' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                {favorites.length === 0 ? (
                  <div className="text-center py-12 px-4 rounded-2xl bg-[#0F1115] border border-white/5 space-y-3">
                    <Star className="w-8 h-8 text-amber-400 mx-auto opacity-75" />
                    <p className="text-xs text-slate-300 font-semibold">
                      Aucun contact en favori pour le moment
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Recherchez vos amis, membres du BDE ou agents techniques dans
                      l'annuaire et cliquez sur l'étoile ⭐ pour les retrouver ici.
                    </p>
                    <button
                      type="button"
                      onClick={() => setTab('search')}
                      className="px-4 py-2 rounded-xl bg-amber-500 text-[#0F1115] text-xs font-extrabold"
                    >
                      Explorer l'annuaire du campus
                    </button>
                  </div>
                ) : (
                  favorites.map((fav) => {
                    const roleBadge = ROLE_BADGES[fav.role] || ROLE_BADGES.user;
                    return (
                      <div
                        key={fav._id}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#0F1115] border border-amber-500/20"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <UserAvatar
                            userObj={fav}
                            size="w-11 h-11"
                            isOnline={onlineUserIds.has(String(fav._id))}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-xs text-white truncate">
                                {fav.prenom} {fav.nom}
                              </span>
                              <span
                                className={`px-1.5 py-0.2 text-[9px] font-bold rounded-full border ${roleBadge.cls}`}
                              >
                                {roleBadge.label}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              @{fav.nickname}
                              {fav.filiere ? ` • ${fav.filiere}` : ''}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartDirectChat(fav)}
                            className="px-3 py-1.5 rounded-xl bg-[#3B82F6] hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Message</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleToggleFavorite(fav._id, e)}
                            title="Retirer des favoris"
                            className="p-2 rounded-xl bg-amber-500/15 text-amber-400 hover:bg-rose-500/20 hover:text-rose-400 transition-colors"
                          >
                            <Star className="w-4 h-4 fill-amber-400" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* ONGLET 3 : RECHERCHER DANS L'ANNUAIRE DU CAMPUS */}
            {tab === 'search' && (
              <div className="flex-1 flex flex-col overflow-hidden p-4 space-y-3">
                {/* Barre de recherche */}
                <div className="relative shrink-0">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher par @nickname, prénom, nom ou filière..."
                    className="w-full pl-9 pr-4 py-2.5 rounded-2xl bg-[#0F1115] border border-white/15 text-xs text-white focus:outline-none focus:border-[#10B981]"
                  />
                </div>

                {/* Filtres par rôle */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
                  {[
                    { id: 'all', label: 'Tout le campus' },
                    { id: 'user', label: '🎓 Étudiants' },
                    { id: 'bde', label: '🎉 Membres BDE' },
                    { id: 'staff_admin', label: '🛠️ Tech & Direction' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSearchRoleFilter(f.id)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 border transition-all ${
                        searchRoleFilter === f.id
                          ? 'bg-[#10B981] text-[#0F1115] border-transparent'
                          : 'bg-[#0F1115] text-slate-400 border-white/10 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {/* Résultats */}
                <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
                  {loadingSearch ? (
                    <p className="text-center text-xs text-slate-500 py-8">
                      Recherche dans l'annuaire L'IDEM...
                    </p>
                  ) : searchResults.length === 0 ? (
                    <p className="text-center text-xs text-slate-500 py-8">
                      Aucun membre trouvé pour cette recherche.
                    </p>
                  ) : (
                    searchResults.map((u) => {
                      const isFav =
                        u.isFavorite || favoriteIdsSet.has(String(u._id));
                      const roleBadge = ROLE_BADGES[u.role] || ROLE_BADGES.user;

                      return (
                        <div
                          key={u._id}
                          className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#0F1115] border border-white/10 hover:border-white/20 transition-all"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <UserAvatar
                              userObj={u}
                              size="w-11 h-11"
                              isOnline={onlineUserIds.has(String(u._id))}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-xs text-white truncate">
                                  {u.prenom} {u.nom}
                                </span>
                                <span
                                  className={`px-1.5 py-0.2 text-[9px] font-bold rounded-full border ${roleBadge.cls}`}
                                >
                                  {roleBadge.label}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">
                                @{u.nickname}
                                {u.filiere ? ` • ${u.filiere}` : ''}
                              </div>
                              {u.id_building?.label && (
                                <div className="text-[10px] text-emerald-400/90 truncate mt-0.5">
                                  📍 {u.id_building.label}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => handleToggleFavorite(u._id, e)}
                              title={
                                isFav
                                  ? 'Retirer des favoris'
                                  : 'Ajouter en favori'
                              }
                              className={`p-2 rounded-xl border transition-all ${
                                isFav
                                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                                  : 'bg-white/5 border-white/10 text-slate-400 hover:text-amber-300'
                              }`}
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  isFav ? 'fill-amber-400' : ''
                                }`}
                              />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleStartDirectChat(u)}
                              className="px-3 py-2 rounded-xl bg-[#3B82F6] hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1 shadow-md shadow-blue-500/20"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>Discuter</span>
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* ONGLET 4 : ALERTES & NOTIFICATIONS */}
            {tab === 'notifs' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                <div className="flex justify-end mb-1">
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
                      onClick={() => {
                        if (!n.isOpen && onMarkSingleNotificationRead) {
                          triggerHaptic(20);
                          onMarkSingleNotificationRead(n._id);
                        }
                      }}
                      className={`p-3 rounded-2xl border text-xs transition-all ${
                        n.isOpen
                          ? 'bg-[#0F1115] border-white/5 text-slate-400'
                          : 'bg-amber-500/10 border-amber-500/30 text-slate-100 font-medium cursor-pointer hover:bg-amber-500/15'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="whitespace-pre-line leading-relaxed">{n.label}</span>
                        {!n.isOpen && (
                          <span className="w-2 h-2 rounded-full bg-[#F59E0B] shrink-0 mt-1" />
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-1">
                        {new Date(n.createdAt).toLocaleString('fr-FR')}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ChatDrawer;
