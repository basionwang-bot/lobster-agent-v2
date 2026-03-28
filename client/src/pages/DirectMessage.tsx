/*
 * 私信聊天页面 — 优化版
 * 浮窗式设计 + 炫彩光效 + 精美气泡 + 小熊头像
 */
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useLocation, useParams, Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, ArrowLeft, Loader2, MessageCircle, Users,
  Circle, Smile, Image as ImageIcon, Sparkles
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { BEAR_IMAGES } from "@/lib/bearAssets";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

/* ────────────────────────────────────────────────────────────────────────── */
/*  Quick Emoji Picker                                                        */
/* ────────────────────────────────────────────────────────────────────────── */

const QUICK_EMOJIS = ["😊", "😂", "❤️", "👍", "🎉", "🐻", "✨", "🔥", "💪", "🤗", "😎", "🌟"];

function QuickEmojiPicker({ onSelect, onClose }: { onSelect: (emoji: string) => void; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.95 }}
      className="absolute bottom-full mb-2 left-0 bg-white rounded-2xl shadow-xl border border-[oklch(0.52_0.09_55/0.08)] p-3 z-50"
    >
      <div className="grid grid-cols-6 gap-1.5">
        {QUICK_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            onClick={() => { onSelect(emoji); onClose(); }}
            className="w-9 h-9 rounded-xl hover:bg-[oklch(0.52_0.09_55/0.08)] flex items-center justify-center text-lg transition-all hover:scale-110"
          >
            {emoji}
          </button>
        ))}
      </div>
    </motion.div>
  );
}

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
      {/* Header with gradient */}
      <div
        className="px-5 pt-5 pb-4 shrink-0"
        style={{ background: "linear-gradient(135deg, oklch(0.52 0.09 55 / 0.06), oklch(0.50 0.10 155 / 0.04))" }}
      >
        <div className="flex items-center gap-3 mb-1">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "oklch(0.52 0.09 55 / 0.12)" }}>
            <MessageCircle className="w-4 h-4" style={{ color: "oklch(0.52 0.09 55)" }} />
          </div>
          <h2 className="text-lg font-black" style={{ color: "oklch(0.30 0.06 55)" }}>私信</h2>
        </div>
        <p className="text-xs text-muted-foreground ml-11">和好友畅聊吧</p>
      </div>

      {/* Online friends strip */}
      {onlineFriends.length > 0 && (
        <div className="px-4 py-3 border-b border-[oklch(0.52_0.09_55/0.06)]">
          <p className="text-[10px] font-semibold text-muted-foreground mb-2.5 flex items-center gap-1.5 uppercase tracking-wider">
            <Circle className="w-2 h-2 fill-green-400 text-green-400" />
            在线好友 ({onlineFriends.length})
          </p>
          <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-thin">
            {onlineFriends.map((friend: any) => (
              <button
                key={friend.id}
                onClick={() => onSelectPartner(friend.id)}
                className="flex flex-col items-center gap-1.5 shrink-0 group"
              >
                <div className="relative">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[oklch(0.52_0.09_55/0.12)] to-[oklch(0.50_0.10_155/0.08)] flex items-center justify-center overflow-hidden ring-2 ring-green-400/30 group-hover:ring-green-400/60 transition-all shadow-sm">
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
                  <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white bg-green-400 shadow-sm" />
                </div>
                <span className="text-[10px] font-medium truncate max-w-[56px] text-muted-foreground group-hover:text-foreground transition">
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
          <div className="space-y-1 p-3">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-2xl animate-pulse">
                <div className="w-12 h-12 rounded-full bg-secondary" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-24 bg-secondary rounded-full" />
                  <div className="h-2.5 w-40 bg-secondary rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : convList.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-16 text-muted-foreground">
            <div className="w-20 h-20 rounded-full bg-[oklch(0.52_0.09_55/0.06)] flex items-center justify-center mb-4">
              <MessageCircle className="w-10 h-10 opacity-30" style={{ color: "oklch(0.52 0.09 55)" }} />
            </div>
            <p className="text-sm font-semibold">暂无聊天记录</p>
            <p className="text-xs mt-1 text-muted-foreground/70">去好友列表开始聊天吧</p>
            <Link href="/friends">
              <Button variant="outline" size="sm" className="mt-4 rounded-xl border-[oklch(0.52_0.09_55/0.15)] hover:bg-[oklch(0.52_0.09_55/0.05)]">
                <Users className="w-4 h-4 mr-1.5" style={{ color: "oklch(0.52 0.09 55)" }} />
                查看好友
              </Button>
            </Link>
          </div>
        ) : (
          <div className="p-2 space-y-0.5">
            {convList.map((conv: any) => (
              <motion.button
                key={conv.partnerId}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => onSelectPartner(conv.partnerId)}
                className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-[oklch(0.52_0.09_55/0.04)] transition-all text-left group"
              >
                <div className="relative shrink-0">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[oklch(0.52_0.09_55/0.10)] to-[oklch(0.50_0.10_155/0.06)] flex items-center justify-center overflow-hidden shadow-sm">
                    <span className="text-sm font-bold" style={{ color: "oklch(0.52 0.09 55)" }}>
                      {(conv.partnerName || "U").charAt(0).toUpperCase()}
                    </span>
                  </div>
                  {conv.unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                      {conv.unreadCount > 9 ? "9+" : conv.unreadCount}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold truncate group-hover:text-[oklch(0.42_0.09_55)]" style={{ color: "oklch(0.30 0.06 55)" }}>
                      {conv.partnerName || "用户"}
                    </p>
                    <span className="text-[10px] text-muted-foreground/60 shrink-0 ml-2">
                      {conv.lastMessageAt ? formatTime(conv.lastMessageAt) : ""}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-0.5">
                    <p className="text-xs text-muted-foreground truncate flex-1">
                      {conv.lastMessage || "开始聊天"}
                    </p>
                    {conv.unreadCount > 0 && (
                      <span className="shrink-0 ml-2 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                        {conv.unreadCount > 9 ? "9+" : conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  Chat View — Enhanced                                                      */
/* ────────────────────────────────────────────────────────────────────────── */

function ChatView({ partnerId, onBack }: { partnerId: number; onBack: () => void }) {
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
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

  const handleEmojiSelect = useCallback((emoji: string) => {
    setMessage(prev => prev + emoji);
    inputRef.current?.focus();
  }, []);

  const messages = [...(messagesQuery.data || [])].reverse();
  const partnerName = partnerCard.data?.user?.name || partnerCard.data?.user?.username || "用户";
  const partnerBearType = partnerCard.data?.bear?.bearType;
  const partnerBearName = partnerCard.data?.bear?.bearName;

  // Get bear avatar for partner
  const partnerAvatar = partnerBearType
    ? BEAR_IMAGES[partnerBearType as keyof typeof BEAR_IMAGES] || BEAR_IMAGES.grizzly
    : null;

  return (
    <div className="flex flex-col h-full">
      {/* Chat header — frosted glass */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[oklch(0.52_0.09_55/0.06)] shrink-0 relative overflow-hidden"
        style={{ background: "linear-gradient(135deg, oklch(0.52 0.09 55 / 0.04), oklch(0.50 0.10 155 / 0.03))" }}
      >
        <button
          onClick={onBack}
          className="p-2 rounded-xl hover:bg-white/60 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" style={{ color: "oklch(0.42 0.09 55)" }} />
        </button>
        <div className="relative shrink-0">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[oklch(0.52_0.09_55/0.12)] to-[oklch(0.50_0.10_155/0.08)] flex items-center justify-center overflow-hidden shadow-sm ring-2 ring-white/60">
            {partnerAvatar ? (
              <img src={partnerAvatar} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="text-sm font-bold" style={{ color: "oklch(0.52 0.09 55)" }}>
                {partnerName.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white bg-green-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold truncate" style={{ color: "oklch(0.30 0.06 55)" }}>
            {partnerName}
          </p>
          {partnerBearName && (
            <p className="text-[10px] text-muted-foreground flex items-center gap-1">
              <span className="inline-block w-3 h-3 rounded-full overflow-hidden shrink-0">
                {partnerAvatar && <img src={partnerAvatar} alt="" className="w-full h-full object-cover" />}
              </span>
              {partnerBearName}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Sparkles className="w-4 h-4 text-muted-foreground/40" />
        </div>
      </div>

      {/* Messages area — forest-themed background */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-3"
        style={{
          background: "linear-gradient(180deg, oklch(0.97 0.005 85), oklch(0.98 0.003 100))",
          backgroundImage: `radial-gradient(circle at 20% 80%, oklch(0.52 0.09 55 / 0.02) 0%, transparent 50%),
                            radial-gradient(circle at 80% 20%, oklch(0.50 0.10 155 / 0.02) 0%, transparent 50%)`
        }}
      >
        {messagesQuery.isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex flex-col items-center gap-3">
              <div className="relative">
                <Loader2 className="w-8 h-8 animate-spin" style={{ color: "oklch(0.52 0.09 55 / 0.4)" }} />
              </div>
              <p className="text-xs text-muted-foreground">加载消息中...</p>
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="w-24 h-24 rounded-full bg-gradient-to-br from-[oklch(0.52_0.09_55/0.08)] to-[oklch(0.50_0.10_155/0.06)] flex items-center justify-center mb-4 shadow-sm"
            >
              {partnerAvatar ? (
                <img src={partnerAvatar} alt="" className="w-16 h-16 object-contain" />
              ) : (
                <MessageCircle className="w-10 h-10 opacity-30" style={{ color: "oklch(0.52 0.09 55)" }} />
              )}
            </motion.div>
            <p className="text-sm font-semibold" style={{ color: "oklch(0.40 0.06 55)" }}>
              开始和 {partnerName} 聊天吧
            </p>
            <p className="text-xs mt-1 text-muted-foreground/60">发送第一条消息，开启友谊之旅</p>
          </div>
        ) : (
          <>
            {/* Date separator for first message */}
            {messages.length > 0 && (
              <div className="text-center py-2">
                <span className="text-[10px] text-muted-foreground/70 bg-white/70 backdrop-blur-sm px-4 py-1.5 rounded-full shadow-sm border border-white/50">
                  {formatDate(messages[0].createdAt)}
                </span>
              </div>
            )}
            {messages.map((msg, idx) => {
              const isMine = msg.senderId === user?.id;
              const showDateSep = idx > 0 && !isSameDay(messages[idx - 1].createdAt, msg.createdAt);
              // Show time gap separator (>5 min between messages)
              const showTimeSep = idx > 0 && !showDateSep &&
                (new Date(msg.createdAt).getTime() - new Date(messages[idx - 1].createdAt).getTime() > 300000);

              return (
                <div key={msg.id}>
                  {showDateSep && (
                    <div className="text-center py-3">
                      <span className="text-[10px] text-muted-foreground/70 bg-white/70 backdrop-blur-sm px-4 py-1.5 rounded-full shadow-sm border border-white/50">
                        {formatDate(msg.createdAt)}
                      </span>
                    </div>
                  )}
                  {showTimeSep && (
                    <div className="text-center py-2">
                      <span className="text-[9px] text-muted-foreground/50">
                        {new Date(msg.createdAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  )}
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.2 }}
                    className={`flex items-end gap-2 ${isMine ? "justify-end" : "justify-start"}`}
                  >
                    {/* Partner avatar (left side) */}
                    {!isMine && (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[oklch(0.52_0.09_55/0.12)] to-[oklch(0.50_0.10_155/0.08)] flex items-center justify-center overflow-hidden shrink-0 shadow-sm ring-1 ring-white/60">
                        {partnerAvatar ? (
                          <img src={partnerAvatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-[10px] font-bold" style={{ color: "oklch(0.52 0.09 55)" }}>
                            {partnerName.charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Message bubble */}
                    <div className={`max-w-[72%] group relative ${isMine ? "order-1" : ""}`}>
                      <div
                        className={`px-4 py-2.5 text-sm leading-relaxed ${
                          isMine
                            ? "text-white rounded-2xl rounded-br-lg shadow-md"
                            : "bg-white text-foreground rounded-2xl rounded-bl-lg shadow-sm border border-[oklch(0.52_0.09_55/0.04)]"
                        }`}
                        style={isMine ? {
                          background: "linear-gradient(135deg, oklch(0.52 0.09 55), oklch(0.48 0.10 45))",
                        } : {}}
                      >
                        <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                      </div>
                      {/* Timestamp — appears on hover */}
                      <div className={`mt-1 opacity-0 group-hover:opacity-100 transition-opacity ${isMine ? "text-right" : "text-left"}`}>
                        <span className="text-[9px] text-muted-foreground/50">
                          {new Date(msg.createdAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                </div>
              );
            })}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input area — enhanced */}
      <div className="px-4 py-3 border-t border-[oklch(0.52_0.09_55/0.06)] bg-white/90 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-2 relative">
          {/* Emoji picker */}
          <AnimatePresence>
            {showEmoji && (
              <QuickEmojiPicker
                onSelect={handleEmojiSelect}
                onClose={() => setShowEmoji(false)}
              />
            )}
          </AnimatePresence>

          <button
            onClick={() => setShowEmoji(!showEmoji)}
            className={`p-2 rounded-xl transition-all ${showEmoji ? "bg-[oklch(0.52_0.09_55/0.10)]" : "hover:bg-[oklch(0.52_0.09_55/0.06)]"}`}
          >
            <Smile className="w-5 h-5" style={{ color: showEmoji ? "oklch(0.52 0.09 55)" : "oklch(0.52 0.09 55 / 0.5)" }} />
          </button>

          <div className="flex-1 relative">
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
              onFocus={() => setShowEmoji(false)}
              placeholder={`给 ${partnerName} 发消息...`}
              className="w-full px-4 py-2.5 rounded-2xl border text-sm focus:outline-none focus:ring-2 bg-[oklch(0.98_0.002_85)] transition-all"
              style={{
                borderColor: "oklch(0.52 0.09 55 / 0.12)",
                boxShadow: "0 1px 3px oklch(0.52 0.09 55 / 0.04)",
              }}
            />
          </div>

          <motion.div whileTap={{ scale: 0.9 }}>
            <Button
              size="sm"
              className="rounded-2xl h-10 w-10 p-0 text-white shrink-0 shadow-md transition-all"
              style={{
                background: message.trim()
                  ? "linear-gradient(135deg, oklch(0.52 0.09 55), oklch(0.48 0.10 45))"
                  : "oklch(0.52 0.09 55 / 0.3)",
              }}
              disabled={!message.trim() || sendMutation.isPending}
              onClick={handleSend}
            >
              {sendMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </motion.div>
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
        {/* Page header — only show when no chat selected */}
        {!selectedPartnerId && (
          <div className="flex items-center gap-3 mb-4 shrink-0">
            <button
              onClick={() => navigate("/friends")}
              className="p-2 rounded-xl hover:bg-[oklch(0.52_0.09_55/0.06)] transition"
            >
              <ArrowLeft className="w-4 h-4" style={{ color: "oklch(0.42 0.09 55)" }} />
            </button>
          </div>
        )}

        {/* Content area — card with subtle shadow */}
        <div className="flex-1 bg-white rounded-2xl border border-[oklch(0.52_0.09_55/0.06)] shadow-lg overflow-hidden flex flex-col min-h-0"
          style={{ boxShadow: "0 4px 24px oklch(0.52 0.09 55 / 0.06), 0 1px 4px oklch(0 0 0 / 0.04)" }}
        >
          <AnimatePresence mode="wait">
            {selectedPartnerId ? (
              <motion.div
                key="chat"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex flex-col h-full"
              >
                <ChatView partnerId={selectedPartnerId} onBack={handleBack} />
              </motion.div>
            ) : (
              <motion.div
                key="list"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="flex flex-col h-full"
              >
                <ConversationList onSelectPartner={handleSelectPartner} />
              </motion.div>
            )}
          </AnimatePresence>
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
