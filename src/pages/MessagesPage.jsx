import {
  FileText,
  Image as ImageIcon,
  MessageSquarePlus,
  Paperclip,
  Send,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Modal from '../components/Modal';
import UserAvatar from '../components/UserAvatar';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { chatApi } from '../services/api';
import { formatRelativeTime, formatTime, getSafeMediaUrl } from '../utils/formatters';

export default function MessagesPage() {
  const { user } = useAuth();
  const { socket, onlineUserIds, fetchUnreadMessages } = useSocket();
  const [searchParams, setSearchParams] = useSearchParams();

  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(searchParams.get('c') || '');
  const [messages, setMessages] = useState([]);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [sending, setSending] = useState(false);
  const [typingUserId, setTypingUserId] = useState(null);

  const [newChatOpen, setNewChatOpen] = useState(false);
  const [directoryUsers, setDirectoryUsers] = useState([]);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const onlineSet = new Set(onlineUserIds);

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await chatApi.getConversations();
      const list = data.conversations || [];
      setConversations(list);
      setActiveId((prev) => {
        if (prev && list.some((c) => String(c._id) === String(prev))) return prev;
        return list[0]?._id ? String(list[0]._id) : '';
      });
    } catch {
      // Ignore
    } finally {
      setLoadingConvs(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    const paramId = searchParams.get('c');
    if (paramId) setActiveId(paramId);
  }, [searchParams]);

  const loadMessages = useCallback(
    async (convId) => {
      if (!convId) return;
      setLoadingMsgs(true);
      try {
        const { data } = await chatApi.getMessages(convId);
        setMessages(data.messages || []);
        setConversations((prev) =>
          prev.map((c) => (String(c._id) === String(convId) ? { ...c, unreadCount: 0 } : c))
        );
        fetchUnreadMessages();
      } catch {
        // Ignore
      } finally {
        setLoadingMsgs(false);
      }
    },
    [fetchUnreadMessages]
  );

  useEffect(() => {
    if (!activeId) return;
    loadMessages(activeId);
    if (socket) {
      socket.emit('chat:join', activeId);
    }
    return () => {
      if (socket) {
        socket.emit('chat:leave', activeId);
      }
    };
  }, [activeId, socket, loadMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!socket) return;

    const onMessage = ({ conversationId, message }) => {
      if (String(conversationId) === String(activeId)) {
        setMessages((prev) => {
          if (prev.some((m) => String(m._id) === String(message._id))) return prev;
          return [...prev, message];
        });
        chatApi.markRead(conversationId).catch(() => {});
      }
      loadConversations();
    };

    const onTyping = ({ conversationId, userId, isTyping }) => {
      if (String(conversationId) === String(activeId) && String(userId) !== String(user._id)) {
        setTypingUserId(isTyping ? userId : null);
      }
    };

    const onNewConv = () => loadConversations();

    socket.on('chat:message', onMessage);
    socket.on('chat:typing', onTyping);
    socket.on('chat:conversation_created', onNewConv);

    return () => {
      socket.off('chat:message', onMessage);
      socket.off('chat:typing', onTyping);
      socket.off('chat:conversation_created', onNewConv);
    };
  }, [socket, activeId, user._id, loadConversations]);

  const handleOpenNewChat = async () => {
    setNewChatOpen(true);
    try {
      const { data } = await chatApi.getUsers();
      setDirectoryUsers(data.users || []);
    } catch {
      // Ignore
    }
  };

  const startConversationWith = async (targetUser) => {
    try {
      const { data } = await chatApi.createOrGetConversation({
        recipientId: targetUser._id,
        contextType: 'general',
      });
      setNewChatOpen(false);
      await loadConversations();
      setActiveId(String(data.conversation._id));
      setSearchParams({ c: data.conversation._id });
    } catch {
      // Ignore
    }
  };

  const handleTextChange = (val) => {
    setText(val);
    if (!socket || !activeId) return;
    socket.emit('chat:typing', { conversationId: activeId, isTyping: true });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('chat:typing', { conversationId: activeId, isTyping: false });
    }, 1500);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!activeId || (!text.trim() && !attachment)) return;
    setSending(true);
    try {
      const fd = new FormData();
      fd.append('text', text.trim());
      if (attachment) fd.append('attachment', attachment);

      const { data } = await chatApi.sendMessage(activeId, fd);
      setMessages((prev) => {
        if (prev.some((m) => String(m._id) === String(data.message._id))) return prev;
        return [...prev, data.message];
      });
      setText('');
      setAttachment(null);
      if (socket) socket.emit('chat:typing', { conversationId: activeId, isTyping: false });
      loadConversations();
    } catch {
      // Ignore
    } finally {
      setSending(false);
    }
  };

  const activeConversation = conversations.find((c) => String(c._id) === String(activeId));
  const otherParticipant = activeConversation?.participants?.find(
    (p) => String(p._id) !== String(user._id)
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-bold text-[#191919]">Campus Messages</h2>
          <p className="text-sm text-[#878787]">
            Real-time direct messaging for Lost &amp; Found pickups and complaint support.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenNewChat}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <MessageSquarePlus className="w-4 h-4" />
          New Message
        </button>
      </div>

      <div className="bg-white rounded-xl border border-[#ECEEEF] overflow-hidden grid grid-cols-1 lg:grid-cols-12 h-[calc(100vh-220px)] min-h-[520px]">
        {/* Conversations Sidebar */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#F3F3F3] flex flex-col overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#F3F3F3]">
            <h3 className="text-xs font-semibold text-[#878787] uppercase tracking-wide">
              Conversations ({conversations.length})
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#F3F3F3]">
            {loadingConvs ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-14 bg-[#F4F5F7] rounded-lg animate-pulse" />
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-semibold text-[#191919]">No conversations yet</p>
                <p className="text-xs text-[#878787] mt-1">
                  Start a chat with a campus coordinator or another student.
                </p>
              </div>
            ) : (
              conversations.map((conv) => {
                const peer = conv.participants?.find((p) => String(p._id) !== String(user._id));
                const isSelected = String(conv._id) === String(activeId);
                const isPeerOnline = peer && onlineSet.has(String(peer._id));
                return (
                  <button
                    key={conv._id}
                    type="button"
                    onClick={() => {
                      setActiveId(String(conv._id));
                      setSearchParams({ c: conv._id });
                    }}
                    className={`w-full px-4 py-3.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#E8F5F3]/70' : 'hover:bg-[#FAFAFB]'
                    }`}
                  >
                    <UserAvatar user={peer} showOnline isOnline={isPeerOnline} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#191919] truncate">
                          {peer?.name || 'Campus User'}
                        </p>
                        {conv.lastMessage?.createdAt && (
                          <span className="text-[10px] text-[#878787] tabular-nums shrink-0">
                            {formatRelativeTime(conv.lastMessage.createdAt)}
                          </span>
                        )}
                      </div>
                      {conv.contextTitle && (
                        <p className="text-[11px] font-medium text-[#299D91] truncate">
                          {conv.contextTitle}
                        </p>
                      )}
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-xs text-[#878787] truncate">
                          {conv.lastMessage?.text || 'Conversation opened'}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#299D91] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Active Chat Thread */}
        <section className="lg:col-span-8 flex flex-col overflow-hidden bg-[#FAFAFB]">
          {!activeConversation ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <p className="text-base font-semibold text-[#191919]">Select a conversation</p>
              <p className="text-xs text-[#878787] mt-1 max-w-xs">
                Choose a thread on the left or click &ldquo;New Message&rdquo; to chat in real time.
              </p>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="px-5 py-3.5 bg-white border-b border-[#F3F3F3] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar
                    user={otherParticipant}
                    showOnline
                    isOnline={otherParticipant && onlineSet.has(String(otherParticipant._id))}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#191919] truncate">
                      {otherParticipant?.name || 'Campus Member'}
                    </p>
                    <p className="text-xs text-[#878787] truncate">
                      {otherParticipant?.role}
                      {activeConversation.contextTitle ? ` · ${activeConversation.contextTitle}` : ''}
                    </p>
                  </div>
                </div>
              </div>

              {/* Message History */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {loadingMsgs ? (
                  <p className="text-xs text-[#878787] text-center py-8">Loading messages...</p>
                ) : messages.length === 0 ? (
                  <p className="text-xs text-[#878787] text-center py-8">
                    No messages yet. Say hello to start the conversation.
                  </p>
                ) : (
                  messages.map((msg) => {
                    const senderId = msg.sender?._id || msg.sender;
                    const isMine = String(senderId) === String(user._id);
                    const safeUrl = getSafeMediaUrl(msg.attachmentUrl);

                    return (
                      <div
                        key={msg._id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-xl px-4 py-2.5 text-sm ${
                            isMine
                              ? 'bg-[#299D91] text-white'
                              : 'bg-white border border-[#ECEEEF] text-[#191919]'
                          }`}
                        >
                          {safeUrl && (
                            <div className="mb-2">
                              {msg.attachmentType === 'pdf' ? (
                                <a
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`inline-flex items-center gap-1.5 text-xs underline ${
                                    isMine ? 'text-white' : 'text-[#299D91]'
                                  }`}
                                >
                                  <FileText className="w-4 h-4" />
                                  Open PDF Attachment
                                </a>
                              ) : (
                                <img
                                  src={safeUrl}
                                  alt="Chat attachment"
                                  referrerPolicy="no-referrer"
                                  className="max-h-52 rounded-lg object-cover"
                                />
                              )}
                            </div>
                          )}
                          {msg.text && <p className="whitespace-pre-wrap break-words">{msg.text}</p>}
                          <p
                            className={`text-[10px] mt-1 text-right tabular-nums ${
                              isMine ? 'text-white/75' : 'text-[#878787]'
                            }`}
                          >
                            {formatTime(msg.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}

                {typingUserId && (
                  <p className="text-xs text-[#878787] italic">
                    {otherParticipant?.name || 'User'} is typing...
                  </p>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Composer */}
              <form
                onSubmit={handleSend}
                className="p-3.5 bg-white border-t border-[#F3F3F3] space-y-2"
              >
                {attachment && (
                  <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#E8F5F3] text-xs text-[#191919]">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <ImageIcon className="w-3.5 h-3.5 text-[#299D91]" />
                      {attachment.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachment(null)}
                      className="text-[#878787] hover:text-[#191919] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <label
                    title="Attach image or PDF"
                    className="w-10 h-10 rounded-lg border border-[#ECEEEF] hover:border-[#299D91] flex items-center justify-center text-[#525256] hover:text-[#299D91] shrink-0 cursor-pointer"
                  >
                    <Paperclip className="w-4 h-4" />
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      className="hidden"
                      onChange={(e) => setAttachment(e.target.files?.[0] || null)}
                    />
                  </label>

                  <input
                    type="text"
                    value={text}
                    onChange={(e) => handleTextChange(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 h-10 px-3.5 rounded-lg border border-[#ECEEEF] text-sm text-[#191919] focus:outline-none focus:border-[#299D91]"
                  />

                  <button
                    type="submit"
                    disabled={sending || (!text.trim() && !attachment)}
                    className="h-10 px-4 rounded-lg bg-[#299D91] hover:bg-[#22847A] text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>

      {/* New Conversation User Picker Modal */}
      <Modal
        isOpen={newChatOpen}
        onClose={() => setNewChatOpen(false)}
        title="Start New Conversation"
      >
        <div className="space-y-2 max-h-[340px] overflow-y-auto divide-y divide-[#F3F3F3]">
          {directoryUsers.length === 0 ? (
            <p className="text-sm text-[#878787] text-center py-6">
              No other campus members registered yet.
            </p>
          ) : (
            directoryUsers.map((u) => (
              <button
                key={u._id}
                type="button"
                onClick={() => startConversationWith(u)}
                className="w-full py-3 px-2 flex items-center justify-between gap-3 text-left hover:bg-[#F4F5F7] rounded-lg transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar user={u} showOnline isOnline={onlineSet.has(String(u._id))} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#191919] truncate">{u.name}</p>
                    <p className="text-xs text-[#878787] truncate">
                      {u.role} · {u.department || u.email}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#299D91] shrink-0">Message</span>
              </button>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
