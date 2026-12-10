import React, { useEffect, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import {
  markConversationRead,
  sendChatMessage,
  subscribeConversationMessages,
} from '@/src/services/travelService';
import { VisualMedia } from '@/src/components/VisualMedia';
import type { Conversation, Message } from '@/src/types/travel';

interface MessagesPageProps {
  conversations: Conversation[];
  selectedConversationId: string | null;
  onSelectConversation: (convId: string) => void;
  onOpenAuth: () => void;
}

function formatTs(ts: unknown): string {
  const sec = (ts as { seconds?: number } | undefined)?.seconds;
  if (!sec) return 'Just now';
  return new Date(sec * 1000).toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function MessagesPage({
  conversations,
  selectedConversationId,
  onSelectConversation,
  onOpenAuth,
}: MessagesPageProps) {
  const { authReady, firebaseUser, userAccount, emailVerified } = useAuth();
  const { showToast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const activeConv =
    conversations.find((c) => c.id === selectedConversationId) || conversations[0] || null;

  useEffect(() => {
    if (!authReady || !firebaseUser || !emailVerified || !activeConv) {
      setMessages([]);
      return;
    }
    const unsub = subscribeConversationMessages(activeConv.id, setMessages);
    if (activeConv.unreadBy.includes(firebaseUser.uid)) {
      void markConversationRead(activeConv, firebaseUser.uid);
    }
    return unsub;
  }, [authReady, firebaseUser, emailVerified, activeConv?.id]);

  if (!firebaseUser || !emailVerified) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <MessageSquare className="w-8 h-8 text-[#2D6A4F] mx-auto mb-3" />
        <h1 className="font-display text-2xl font-semibold text-[#132A1E]">Sign in to read messages</h1>
        <p className="text-sm text-[#4A5D52] mt-2">
          Conversations with local hosts and travellers are private and protected by Firebase Authentication.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-5 rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Sign In
        </button>
      </div>
    );
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !draft.trim() || !firebaseUser) return;
    setSending(true);
    try {
      await sendChatMessage({
        conversation: activeConv,
        sender: {
          uid: firebaseUser.uid,
          fullName: userAccount?.fullName || firebaseUser.displayName || 'User',
          photoURL: userAccount?.photoURL || firebaseUser.photoURL || undefined,
        },
        text: draft,
      });
      setDraft('');
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Message failed',
        message: err instanceof Error ? err.message : 'Unable to send message.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <p className="text-sm font-medium text-[#2D6A4F]">Real-time Inbox</p>
        <h1 className="font-display text-3xl font-semibold text-[#132A1E] mt-1">Messages</h1>
      </div>

      {conversations.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E6DE] bg-white p-12 text-center">
          <p className="font-display text-xl font-semibold text-[#132A1E]">No conversations yet</p>
          <p className="text-sm text-[#4A5D52] mt-2">
            Open any local host profile or experience and click “Connect” or “Message” to start chatting.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 rounded-2xl border border-[#E2E6DE] bg-white overflow-hidden min-h-[540px]">
          {/* Conversation List */}
          <aside className="border-b md:border-b-0 md:border-r border-[#E2E6DE] divide-y divide-[#E2E6DE] max-h-[580px] overflow-y-auto">
            {conversations.map((conv) => {
              const isHostSide = conv.hostUid === firebaseUser.uid;
              const partnerName = isHostSide ? conv.travellerName : conv.hostName;
              const partnerPhoto = isHostSide ? conv.travellerPhoto : conv.hostPhoto;
              const unread = conv.unreadBy.includes(firebaseUser.uid);
              const selected = activeConv?.id === conv.id;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onSelectConversation(conv.id)}
                  className={`w-full text-left p-4 flex items-start gap-3 transition-colors ${
                    selected ? 'bg-[#F1F3EF]' : 'hover:bg-[#F9FAF8]'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full overflow-hidden border border-[#E2E6DE] shrink-0">
                    <VisualMedia
                      src={partnerPhoto}
                      alt={partnerName}
                      variant="avatar"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#132A1E] truncate">{partnerName}</p>
                      {unread && <span className="text-[11px] font-semibold text-[#C86D2D]">Unread</span>}
                    </div>
                    {conv.experienceTitle && (
                      <p className="text-[11px] text-[#2D6A4F] truncate mt-0.5">{conv.experienceTitle}</p>
                    )}
                    <p className="text-xs text-[#4A5D52] truncate mt-1">{conv.lastMessage}</p>
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Active Chat Thread */}
          <div className="md:col-span-2 flex flex-col justify-between">
            {activeConv ? (
              <>
                <div className="border-b border-[#E2E6DE] px-5 py-4 flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#132A1E]">
                      {activeConv.hostUid === firebaseUser.uid
                        ? activeConv.travellerName
                        : activeConv.hostName}
                    </h2>
                    {activeConv.experienceTitle && (
                      <p className="text-xs text-[#4A5D52]">{activeConv.experienceTitle}</p>
                    )}
                  </div>
                </div>

                <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[400px] bg-[#F9FAF8]">
                  {messages.map((msg) => {
                    const mine = msg.senderUid === firebaseUser.uid;
                    return (
                      <div key={msg.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                        <div className="flex items-center gap-2 mb-1 text-[11px] text-[#4A5D52]">
                          <span className="font-medium text-[#132A1E]">{mine ? 'You' : msg.senderName}</span>
                          <span className="tabular-nums">{formatTs(msg.createdAt)}</span>
                        </div>
                        <div
                          className={`max-w-[80%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                            mine
                              ? 'bg-[#1B4332] text-white'
                              : 'border border-[#E2E6DE] bg-white text-[#132A1E]'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={handleSend} className="border-t border-[#E2E6DE] p-4 flex gap-2.5 bg-white">
                  <input
                    type="text"
                    required
                    maxLength={1500}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Write a message..."
                    className="flex-1 rounded-lg border border-[#E2E6DE] bg-[#F9FAF8] px-3.5 py-2.5 text-sm text-[#132A1E] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#132A1E] disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    Send
                  </button>
                </form>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
