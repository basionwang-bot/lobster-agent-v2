/*
 * 私信聊天页面
 * 用户与用户之间的一对一聊天，独立于小熊 AI 对话
 */
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useLocation, useParams, Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, ArrowLeft, Loader2, MessageCircle, Users,
  Circle, MoreHorizontal, Trash2
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { BEAR_IMAGES } from "@/lib/bearAssets";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

/* ────────────────────────────────────────────────────────────────────────── */
/*  Conversation List View                                                    */
/* ────────────────────────────────────────────────────────────────────────── */

function ConversationList({ onSelectPartner }: { onSelectPartner: (id: number) => void }) {
  const conversations = trpc.social.getConversations.useQuery(undefined, {
    refetchInterval: 5000,
  });
  const friends = trpc.social.getFriendsWithStatus.useQuery(undefined, {
    refetchInterval: 30000,
  });

  const friendList = friends.data || [];
  const onlineFriends = useMemo(() => friendList.filter((f: any) => f.isOnline), [friendList]);
  const convList = conversations.data || [];

  return (
    <div className="flex flex-col h-full">
      {/* Online friends strip */}
      {onlineFriends.length > 0 && (
        <div className="px-4 py-3 border-b border-[oklch(0.52_0.09_55/0.06)]">
          <p className="text-[10px] font-semibold text-muted-foreground mb-2 flex items-center gap-1.5">
            <Circle className="w-2 h-2 fill-green-400 text-green-400" />
            在线好友 ({onlineFriends.length})
          </p>
          <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-thin">
            {onlineFriends.map((friend: any) => (
              <button
                key={friend.id}
                onClick={() => onSelectPartner(friend.id)}
                className="flex flex-col items-center gap-1 shrink-0 group"
              >
                <div className="relative">
                  <div className="w-11 h-11 rounded-full bg-[oklch(0.52_0.09_55/0.08)] flex items-center justify-center overflow-hidden ring-2 ring-green-400/30 group-hover:ring-green-400/60 transition-all">
                    {friend.bearType ? (
                      <img
                        src={BEAR_IMAGES[friend.bearType as keyof typeof BEAR_IMAGES] || BEAR_IMAGES.grizzly}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-sm font-bold" style={{ color: "oklch(0.52 0.09 55)" }}>
                        {(friend.name || "U").charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white bg-green-400" />
                </div>
                <span className="text-[10px] font-medium truncate max-w-[52px]">
                  {friend.name || "用户"}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto">
        {conversations.isLoading ? (
          <div className="space-y-1 p-2">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl animate-pulse">
                <div className="w-11 h-11 rounded-full bg-secondary" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-24 bg-secondary rounded" />
                  <div className="h-2.5 w-40 bg-secondary rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : convList.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-16 text-muted-foreground">
            <MessageCircle className="w-12 h-12 mb-3 opacity-20" />
            <p className="text-sm font-semibold">暂无聊天记录</p>
            <p className="text-xs mt-1">去好友列表开始聊天吧</p>
            <Link href="/friends">
              <Button variant="outline" size="sm" className="mt-4 rounded-xl">
                <Users className="w-4 h-4 mr-1.5" />
                查看好友
              </Button>
            </Link>
          </div>
        ) : (
          <div className="p-2 space-y-0.5">
            {convList.map((conv: any) => (
              <button
                key={conv.partnerId}
                onClick={() => onSelectPartner(conv.partnerId)}
                className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-[oklch(0.52_0.09_55/0.04)] transition-all text-left group"
              >
                <div className="relative shrink-0">
                  <div className="w-11 h-11 rounded-full bg-[oklch(0.52_0.09_55/0.08)] flex items-center justify-center overflow-hidden">
                    <span className="text-sm font-bold" style={{ color: "oklch(0.52 0.09 55)" }}>
                      {(conv.partnerName || "U").charAt(0).toUpperCase()}
                    </span>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold truncate" style={{ color: "oklch(0.30 0.06 55)" }}>
                      {conv.partnerName || "用户"}
                    </p>
                    <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                      {conv.lastMessageAt ? formatTime(conv.lastMessageAt) : ""}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-0.5">
                    <p className="text-xs text-muted-foreground truncate flex-1">
                      {conv.lastMessage || "开始聊天"}
                    </p>
                    {conv.unreadCount > 0 && (
                      <span className="shrink-0 ml-2 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                        {conv.unreadCount > 9 ? "9+" : conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  Chat View                                                                 */
/* ────────────────────────────────────────────────────────────────────────── */

function ChatView({ partnerId, onBack }: { partnerId: number; onBack: () => void }) {
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Fetch partner info
  const partnerCard = trpc.social.getUserCard.useQuery({ userId: partnerId });

  // Fetch messages
  const messagesQuery = trpc.social.getMessages.useQuery(
    { partnerId, limit: 100 },
    { refetchInterval: 3000 }
  );

  // Send message mutation
  const utils = trpc.useUtils();
  const sendMutation = trpc.social.sendMessage.useMutation({
    onSuccess: () => {
      setMessage("");
      utils.social.getMessages.invalidate({ partnerId });
      utils.social.getConversations.invalidate();
      utils.social.getUnreadCount.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  // Mark as read
  const markAsReadMutation = trpc.social.markAsRead.useMutation();
  useEffect(() => {
    markAsReadMutation.mutate({ senderId: partnerId });
  }, [partnerId]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messagesQuery.data]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, [partnerId]);

  const handleSend = useCallback(() => {
    if (!message.trim()) return;
    sendMutation.mutate({ receiverId: partnerId, content: message.trim() });
  }, [message, partnerId]);

  const messages = [...(messagesQuery.data || [])].reverse();
  const partnerName = partnerCard.data?.user?.name || partnerCard.data?.user?.username || "用户";
  const partnerBearType = partnerCard.data?.bear?.bearType;

  return (
    <div className="flex flex-col h-full">
      {/* Chat header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[oklch(0.52_0.09_55/0.08)] bg-white/80 backdrop-blur-sm shrink-0">
        <button
          onClick={onBack}
          className="p-1.5 rounded-lg hover:bg-secondary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="relative shrink-0">
          <div className="w-9 h-9 rounded-full bg-[oklch(0.52_0.09_55/0.08)] flex items-center justify-center overflow-hidden">
            {partnerBearType ? (
              <img
                src={BEAR_IMAGES[partnerBearType as keyof typeof BEAR_IMAGES] || BEAR_IMAGES.grizzly}
                alt=""
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-sm font-bold" style={{ color: "oklch(0.52 0.09 55)" }}>
                {partnerName.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold truncate" style={{ color: "oklch(0.30 0.06 55)" }}>
            {partnerName}
          </p>
          {partnerCard.data?.bear?.bearName && (
            <p className="text-[10px] text-muted-foreground">🐻 {partnerCard.data.bear.bearName}</p>
          )}
        </div>
      </div>

      {/* Messages area */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-4 py-3 space-y-2"
        style={{ background: "oklch(0.97 0.005 85)" }}
      >
        {messagesQuery.isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <MessageCircle className="w-10 h-10 mb-3 opacity-20" />
            <p className="text-sm font-medium">开始和 {partnerName} 聊天吧</p>
            <p className="text-xs mt-1">发送第一条消息</p>
          </div>
        ) : (
          <>
            {/* Date separator for first message */}
            {messages.length > 0 && (
              <div className="text-center py-2">
                <span className="text-[10px] text-muted-foreground bg-white/80 px-3 py-1 rounded-full shadow-sm">
                  {formatDate(messages[0].createdAt)}
                </span>
              </div>
            )}
            {messages.map((msg, idx) => {
              const isMine = msg.senderId === user?.id;
              // Show date separator when date changes
              const showDateSep = idx > 0 && !isSameDay(messages[idx - 1].createdAt, msg.createdAt);

              return (
                <div key={msg.id}>
                  {showDateSep && (
                    <div className="text-center py-2">
                      <span className="text-[10px] text-muted-foreground bg-white/80 px-3 py-1 rounded-full shadow-sm">
                        {formatDate(msg.createdAt)}
                      </span>
                    </div>
                  )}
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                  >
                    {/* Partner avatar (left side) */}
                    {!isMine && (
                      <div className="w-8 h-8 rounded-full bg-[oklch(0.52_0.09_55/0.08)] flex items-center justify-center overflow-hidden shrink-0 mr-2 mt-1">
                        {partnerBearType ? (
                          <img
                            src={BEAR_IMAGES[partnerBearType as keyof typeof BEAR_IMAGES] || BEAR_IMAGES.grizzly}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[10px] font-bold" style={{ color: "oklch(0.52 0.09 55)" }}>
                            {partnerName.charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>
                    )}
                    <div
                      className={`max-w-[70%] px-3.5 py-2.5 text-sm leading-relaxed ${
                        isMine
                          ? "text-white rounded-2xl rounded-br-md shadow-sm"
                          : "bg-white text-foreground rounded-2xl rounded-bl-md shadow-sm"
                      }`}
                      style={isMine ? { background: "oklch(0.52 0.09 55)" } : {}}
                    >
                      <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                      <p className={`text-[9px] mt-1 ${isMine ? "text-white/50" : "text-muted-foreground/60"}`}>
                        {new Date(msg.createdAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  </motion.div>
                </div>
              );
            })}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="px-4 py-3 border-t border-[oklch(0.52_0.09_55/0.06)] bg-white/80 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={`给 ${partnerName} 发消息...`}
            className="flex-1 px-4 py-2.5 rounded-2xl border text-sm focus:outline-none focus:ring-2 bg-white"
            style={{ borderColor: "oklch(0.52 0.09 55 / 0.15)" }}
          />
          <Button
            size="sm"
            className="rounded-2xl h-10 w-10 p-0 text-white shrink-0"
            style={{ background: message.trim() ? "oklch(0.52 0.09 55)" : "oklch(0.52 0.09 55 / 0.4)" }}
            disabled={!message.trim() || sendMutation.isPending}
            onClick={handleSend}
          >
            {sendMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  Main Page                                                                 */
/* ────────────────────────────────────────────────────────────────────────── */

export default function DirectMessage() {
  const params = useParams<{ id?: string }>();
  const [, navigate] = useLocation();
  const { isAuthenticated, loading } = useAuth();
  const [selectedPartnerId, setSelectedPartnerId] = useState<number | null>(
    params.id ? parseInt(params.id, 10) : null
  );

  // Update selected partner when URL changes
  useEffect(() => {
    if (params.id) {
      setSelectedPartnerId(parseInt(params.id, 10));
    }
  }, [params.id]);

  // Redirect if not authenticated
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate("/auth");
    }
  }, [loading, isAuthenticated]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin" style={{ color: "oklch(0.52 0.09 55)" }} />
      </div>
    );
  }

  const handleSelectPartner = (partnerId: number) => {
    setSelectedPartnerId(partnerId);
    navigate(`/messages/${partnerId}`);
  };

  const handleBack = () => {
    setSelectedPartnerId(null);
    navigate("/messages");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <div className="flex-1 container max-w-3xl py-4 flex flex-col" style={{ height: "calc(100vh - 56px)" }}>
        {/* Page header */}
        <div className="flex items-center gap-3 mb-4 shrink-0">
          <button
            onClick={() => navigate("/friends")}
            className="p-1.5 rounded-lg hover:bg-secondary transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-lg font-black" style={{ color: "oklch(0.30 0.06 55)" }}>
              {selectedPartnerId ? "" : "私信"}
            </h1>
            {!selectedPartnerId && (
              <p className="text-xs text-muted-foreground">和好友聊天</p>
            )}
          </div>
        </div>

        {/* Content area */}
        <div className="flex-1 bg-white rounded-2xl border border-[oklch(0.52_0.09_55/0.06)] shadow-sm overflow-hidden flex flex-col min-h-0">
          {selectedPartnerId ? (
            <ChatView partnerId={selectedPartnerId} onBack={handleBack} />
          ) : (
            <ConversationList onSelectPartner={handleSelectPartner} />
          )}
        </div>
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  Helpers                                                                   */
/* ────────────────────────────────────────────────────────────────────────── */

function formatTime(dateStr: string | Date): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes}分钟前`;
  if (hours < 24) return `${hours}小时前`;
  if (days < 7) return `${days}天前`;
  return d.toLocaleDateString("zh-CN", { month: "numeric", day: "numeric" });
}

function formatDate(dateStr: string | Date): string {
  const d = new Date(dateStr);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday = d.toDateString() === yesterday.toDateString();

  if (isToday) return "今天";
  if (isYesterday) return "昨天";
  return d.toLocaleDateString("zh-CN", { month: "long", day: "numeric" });
}

function isSameDay(a: string | Date, b: string | Date): boolean {
  return new Date(a).toDateString() === new Date(b).toDateString();
}
