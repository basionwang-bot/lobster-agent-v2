/**
 * 熊 Agent — 对话页（温暖森林系风格）
 * 左侧：小熊信息 + 对话列表 | 右侧：消息区
 * 保留 TTS 播放、Apple AI 炫彩光效
 */
import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Plus, Loader2, MessageCircle, Trash2, ChevronLeft, Sparkles } from "lucide-react";
import VoiceRecorder from "@/components/VoiceRecorder";
import TTSButton from "@/components/TTSButton";
import ChatGlowRing from "@/components/ChatGlowRing";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import Navbar from "@/components/Navbar";
import { BEAR_IMAGES, BEAR_TIERS, getBearStateImage, getBearAvatar, emotionToMood, type BearMoodState } from "@/lib/bearAssets";
import ChatMarkdown from "@/components/ChatMarkdown";
import { toast } from "sonner";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

const TIER_INDEX: Record<string, number> = {
  bronze: 0, silver: 1, gold: 2, platinum: 3, diamond: 4, starlight: 5, king: 6,
};

/** Format time for message time separators */
function formatTimeLabel(date: Date): string {
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday = date.toDateString() === yesterday.toDateString();

  const timeStr = date.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });

  if (isToday) return timeStr;
  if (isYesterday) return `昨天 ${timeStr}`;
  return `${date.getMonth() + 1}/${date.getDate()} ${timeStr}`;
}

/** Check if we should show a time separator between two messages */
function shouldShowTimeSeparator(prev: ChatMessage | null, curr: ChatMessage): boolean {
  if (!prev) return true;
  return curr.timestamp.getTime() - prev.timestamp.getTime() > 5 * 60 * 1000; // 5 minutes
}

// Warm color palette
const C = {
  brown: "oklch(0.52 0.09 55)",
  brownLight: "oklch(0.52 0.09 55 / 0.08)",
  brownMedium: "oklch(0.52 0.09 55 / 0.15)",
  brownDark: "oklch(0.42 0.09 55)",
  forest: "oklch(0.50 0.10 155)",
  forestLight: "oklch(0.50 0.10 155 / 0.08)",
  cream: "oklch(0.97 0.01 85)",
  warmBg: "oklch(0.96 0.015 75)",
  sidebarBg: "oklch(0.94 0.02 70)",
  sidebarActive: "oklch(0.52 0.09 55 / 0.12)",
  sidebarHover: "oklch(0.52 0.09 55 / 0.06)",
  textDark: "oklch(0.25 0.04 55)",
  textMuted: "oklch(0.55 0.03 55)",
  textLight: "oklch(0.70 0.02 55)",
  border: "oklch(0.90 0.015 85)",
  userBubble: "oklch(0.52 0.09 55)",
  userBubbleText: "#fff",
  bearBubble: "#fff",
  bearBubbleText: "oklch(0.25 0.04 55)",
};

export default function Chat() {
  const [, navigate] = useLocation();
  const { isAuthenticated, loading: authLoading, user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamContent, setStreamContent] = useState("");
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isTtsPlaying, setIsTtsPlaying] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch bear data
  const bearQuery = trpc.bear.mine.useQuery(undefined, {
    enabled: isAuthenticated,
    retry: false,
  });

  // Fetch conversations
  const convQuery = trpc.conversation.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  // Fetch messages for active conversation
  const msgQuery = trpc.conversation.messages.useQuery(
    { conversationId: activeConversationId! },
    { enabled: !!activeConversationId }
  );

  // Create conversation mutation
  const createConvMutation = trpc.conversation.create.useMutation({
    onSuccess: (data) => {
      if (data) {
        setActiveConversationId(data.id);
        setMessages([]);
        convQuery.refetch();
      }
    },
  });

  // Delete conversation mutation
  const deleteConvMutation = trpc.conversation.delete.useMutation({
    onSuccess: () => {
      toast.success("对话已删除");
      convQuery.refetch();
      if (activeConversationId === deletingConvId) {
        setActiveConversationId(null);
        setMessages([]);
      }
      setDeletingConvId(null);
    },
    onError: (err) => {
      toast.error("删除失败：" + err.message);
      setDeletingConvId(null);
    },
  });
  const [deletingConvId, setDeletingConvId] = useState<number | null>(null);

  const utils = trpc.useUtils();

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/auth");
    }
  }, [authLoading, isAuthenticated, navigate]);

  // Redirect if no bear
  useEffect(() => {
    if (!authLoading && isAuthenticated && bearQuery.isFetched && !bearQuery.data) {
      toast.info("请先领养一只小熊");
      navigate("/adopt");
    }
  }, [authLoading, isAuthenticated, bearQuery.isFetched, bearQuery.data, navigate]);

  // Auto-select first conversation or create new one
  useEffect(() => {
    if (convQuery.data && convQuery.data.length > 0 && !activeConversationId) {
      setActiveConversationId(convQuery.data[0].id);
    }
  }, [convQuery.data, activeConversationId]);

  // Load messages when conversation changes
  useEffect(() => {
    if (msgQuery.data) {
      setMessages(
        msgQuery.data.map((m) => ({
          id: m.id.toString(),
          role: m.role as "user" | "assistant",
          content: m.content,
          timestamp: new Date(m.createdAt),
        }))
      );
    }
  }, [msgQuery.data]);

  // Auto-scroll
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, streamContent, isStreaming]);

  const handleNewConversation = () => {
    createConvMutation.mutate({ title: "新对话" });
  };

  const handleSend = useCallback(async () => {
    if (!input.trim() || isStreaming || !activeConversationId) return;

    const userMessage = input.trim();
    setInput("");

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: userMessage,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsStreaming(true);
    setStreamContent("");

    try {
      const response = await fetch("/api/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          conversationId: activeConversationId,
          message: userMessage,
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || "请求失败");
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("无法读取响应");

      const decoder = new TextDecoder();
      let fullContent = "";
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith("data: ")) continue;
          const data = trimmed.slice(6);
          if (data === "[DONE]") continue;

          try {
            const parsed = JSON.parse(data);
            if (parsed.type === "chunk") {
              fullContent += parsed.content;
              setStreamContent(fullContent);
            } else if (parsed.type === "done") {
              // Refetch conversation list to get auto-generated title
              convQuery.refetch();
              if (parsed.xp) {
                bearQuery.refetch();
                if (parsed.xp.tierChanged) {
                  toast.success(`恭喜！你的小熊升级到了${parsed.xp.newTier}段位！`);
                }
              }
            } else if (parsed.type === "error") {
              throw new Error(parsed.message);
            }
          } catch (e) {
            // Skip malformed JSON
          }
        }
      }

      if (fullContent) {
        const assistantMsg: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: fullContent,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      }
    } catch (error: any) {
      toast.error(error.message || "对话出错了");
    } finally {
      setIsStreaming(false);
      setStreamContent("");
    }
  }, [input, isStreaming, activeConversationId, bearQuery, convQuery]);

  const bear = bearQuery.data;
  const currentTier = bear ? BEAR_TIERS[TIER_INDEX[bear.tier] ?? 0] : BEAR_TIERS[0];
  const bearMood: BearMoodState = bear?.emotion ? emotionToMood(bear.emotion) : "happy";
  const bearImage = bear ? getBearStateImage(bear.bearType, bearMood) : BEAR_IMAGES.grizzly;
  const bearAvatar = bear ? getBearAvatar(bear.bearType) : BEAR_IMAGES.grizzly;
  const activeBearImage = isStreaming ? getBearStateImage(bear?.bearType || "grizzly", "studying") : bearImage;

  // User avatar: first character of name
  const userInitial = user?.name?.charAt(0) || "我";

  // Experience progress bar
  const expForNextLevel = (bear?.level || 1) * 10;
  const expProgress = bear ? Math.min(100, ((bear.experience % expForNextLevel) / expForNextLevel) * 100) : 0;

  if (authLoading || bearQuery.isLoading) {
    return (
      <div className="h-screen flex items-center justify-center" style={{ background: C.cream }}>
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: C.brown }} />
      </div>
    );
  }

  if (!bear) return null;

  return (
    <div className="h-screen flex flex-col overflow-hidden" style={{ background: C.warmBg }}>
      <Navbar />

      <div className="flex-1 flex overflow-hidden relative">
        {/* ========== Left Sidebar ========== */}
        <aside
          className={`${
            showSidebar ? "flex" : "hidden lg:flex"
          } w-full lg:w-72 xl:w-80 flex-col shrink-0`}
          style={{ background: C.sidebarBg, borderRight: `1px solid ${C.border}` }}
        >
          {/* Bear Info Card */}
          <div className="px-4 pt-4 pb-3">
            <div
              className="rounded-2xl p-3.5 flex items-center gap-3"
              style={{ background: C.brownLight, border: `1px solid ${C.border}` }}
            >
              <motion.img
                src={activeBearImage}
                alt={bear.bearName}
                className="w-14 h-14 rounded-xl object-cover"
                animate={isStreaming ? { rotate: [0, -3, 3, 0] } : {}}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold truncate" style={{ color: C.textDark }}>
                  {bear.bearName}
                </h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span
                    className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                    style={{ background: currentTier.color + "20", color: currentTier.color }}
                  >
                    {currentTier.rank}
                  </span>
                  <span className="text-[11px]" style={{ color: C.textMuted }}>
                    Lv.{bear.level}
                  </span>
                </div>
                {/* XP Progress Bar */}
                <div className="mt-1.5 flex items-center gap-1.5">
                  <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: C.brownMedium }}>
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: C.brown }}
                      initial={{ width: 0 }}
                      animate={{ width: `${expProgress}%` }}
                      transition={{ duration: 0.5 }}
                    />
                  </div>
                  <span className="text-[9px] font-medium shrink-0" style={{ color: C.textLight }}>
                    {bear.experience} XP
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* New Conversation Button */}
          <div className="px-4 pb-2">
            <button
              onClick={handleNewConversation}
              disabled={createConvMutation.isPending}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-sm font-semibold transition-all hover:opacity-90 disabled:opacity-50"
              style={{ background: C.brown, color: "#fff" }}
            >
              <Plus className="w-4 h-4" />
              新建对话
            </button>
          </div>

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto px-2 pb-2">
            {convQuery.data?.map((conv) => (
              <div
                key={conv.id}
                onClick={() => {
                  setActiveConversationId(conv.id);
                  setShowSidebar(false);
                }}
                className="group flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer transition-all mb-0.5"
                style={{
                  background: activeConversationId === conv.id ? C.sidebarActive : "transparent",
                }}
                onMouseEnter={(e) => {
                  if (activeConversationId !== conv.id) {
                    e.currentTarget.style.background = C.sidebarHover;
                  }
                }}
                onMouseLeave={(e) => {
                  if (activeConversationId !== conv.id) {
                    e.currentTarget.style.background = "transparent";
                  }
                }}
              >
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: C.forestLight }}
                >
                  <MessageCircle className="w-4.5 h-4.5" style={{ color: C.forest }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium truncate" style={{ color: C.textDark }}>
                      {conv.title}
                    </span>
                    <span className="text-[10px] shrink-0 ml-2" style={{ color: C.textLight }}>
                      {new Date(conv.createdAt).toLocaleDateString("zh-CN", { month: "numeric", day: "numeric" })}
                    </span>
                  </div>
                  <p className="text-xs truncate mt-0.5" style={{ color: C.textMuted }}>
                    {conv.messageCount > 0 ? `${conv.messageCount} 条消息` : "点击开始对话"}
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeletingConvId(conv.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg"
                  style={{ color: C.textLight }}
                  title="删除对话"
                >
                  <Trash2 className="w-3.5 h-3.5 hover:text-red-500" />
                </button>
              </div>
            ))}
            {(!convQuery.data || convQuery.data.length === 0) && (
              <div className="flex flex-col items-center justify-center py-16" style={{ color: C.textLight }}>
                <MessageCircle className="w-10 h-10 mb-3 opacity-30" />
                <p className="text-sm">暂无对话</p>
                <p className="text-xs mt-1">点击上方按钮开始新对话</p>
              </div>
            )}
          </div>
        </aside>

        {/* ========== Main Chat Area ========== */}
        <div className={`${!showSidebar ? "flex" : "hidden lg:flex"} flex-1 flex-col relative`}>
          {/* Apple AI Glow Ring */}
          <ChatGlowRing isPlaying={isTtsPlaying} />

          {/* Chat Header */}
          <div
            className="px-4 py-2.5 flex items-center gap-3 relative z-10"
            style={{ background: C.cream, borderBottom: `1px solid ${C.border}` }}
          >
            {/* Back button for mobile */}
            <button
              onClick={() => setShowSidebar(true)}
              className="lg:hidden w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
              style={{ color: C.textDark }}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <img
              src={activeBearImage}
              alt={bear.bearName}
              className="w-9 h-9 rounded-xl object-cover"
            />
            <div className="flex-1 min-w-0">
              <h2 className="text-sm font-bold truncate" style={{ color: C.textDark }}>
                {bear.bearName}
              </h2>
              <p className="text-[11px]" style={{ color: C.textMuted }}>
                {isStreaming ? (
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3 h-3 animate-pulse" style={{ color: C.brown }} />
                    正在思考...
                  </span>
                ) : (
                  `${currentTier.rank} · 经验值 ${bear.experience}`
                )}
              </p>
            </div>
          </div>

          {/* Messages Area */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto relative z-10"
            style={{ background: C.warmBg }}
          >
            {/* Empty state */}
            {messages.length === 0 && !isStreaming && (
              <div className="flex flex-col items-center justify-center h-full">
                <motion.img
                  src={activeBearImage}
                  alt={bear.bearName}
                  className="w-28 h-28 object-contain mb-4"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 3, repeat: Infinity }}
                  style={{ opacity: 0.7 }}
                />
                <p className="text-sm font-medium" style={{ color: C.textMuted }}>
                  嗨！我是{bear.bearName}，今天想学点什么呢？
                </p>
                <p className="text-xs mt-1" style={{ color: C.textLight }}>
                  发送消息开始对话吧 🐾
                </p>
              </div>
            )}

            {/* Message List */}
            {(messages.length > 0 || isStreaming) && (
              <div className="px-4 py-3 space-y-1">
                {messages.map((msg, idx) => {
                  const prevMsg = idx > 0 ? messages[idx - 1] : null;
                  const showTime = shouldShowTimeSeparator(prevMsg, msg);
                  return (
                    <div key={msg.id}>
                      {/* Time Separator */}
                      {showTime && (
                        <div className="flex justify-center py-2">
                          <span
                            className="text-[11px] px-2.5 py-0.5 rounded-full"
                            style={{ background: C.brownLight, color: C.textMuted }}
                          >
                            {formatTimeLabel(msg.timestamp)}
                          </span>
                        </div>
                      )}
                      {/* Message Bubble */}
                      <MessageBubble
                        msg={msg}
                        bearAvatar={bearAvatar}
                        userInitial={userInitial}
                        bearName={bear.bearName}
                        onTtsPlayingChange={setIsTtsPlaying}
                      />
                    </div>
                  );
                })}

                {/* Streaming message */}
                {isStreaming && (
                  <div className="flex items-start gap-2.5 py-1.5">
                    <img
                      src={activeBearImage}
                      alt={bear.bearName}
                      className="w-10 h-10 rounded-xl object-cover shrink-0"
                    />
                    <div className="relative max-w-[75%]">
                      {/* Bubble arrow */}
                      <div
                        className="absolute top-3 -left-2 w-0 h-0"
                        style={{
                          borderTop: "6px solid transparent",
                          borderBottom: "6px solid transparent",
                          borderRight: "8px solid #fff",
                        }}
                      />
                      <div className="bg-white rounded-2xl rounded-tl-sm px-3.5 py-2.5 shadow-sm text-sm leading-relaxed" style={{ color: C.bearBubbleText }}>
                        {streamContent ? (
                          <ChatMarkdown isStreaming>{streamContent}</ChatMarkdown>
                        ) : (
                          <div className="flex gap-1.5 py-1 px-1">
                            {[0, 1, 2].map((i) => (
                              <motion.div
                                key={i}
                                className="w-2 h-2 rounded-full"
                                style={{ background: C.brown }}
                                animate={{ opacity: [0.3, 1, 0.3] }}
                                transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Input Area */}
          <div
            className="px-3 py-2.5 relative z-10"
            style={{ background: C.cream, borderTop: `1px solid ${C.border}` }}
          >
            {user?.isChatDisabled ? (
              <div className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-orange-50 border border-orange-200">
                <span className="text-sm text-orange-700">你的 AI 聊天功能已被管理员停用，请联系老师了解详情</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {/* Voice Recorder */}
                <VoiceRecorder
                  onTranscribed={(text) => {
                    setInput((prev) => (prev ? prev + " " + text : text));
                  }}
                  disabled={isStreaming}
                />
                {/* Input Field */}
                <div className="flex-1 relative">
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
                    placeholder={`问${bear.bearName}任何问题...`}
                    className="w-full px-3.5 py-2 rounded-xl bg-white text-sm placeholder:opacity-50 transition-colors focus:outline-none"
                    style={{
                      border: `1px solid ${C.border}`,
                      color: C.textDark,
                    }}
                    onFocus={(e) => { e.currentTarget.style.borderColor = C.brown; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = C.border; }}
                    disabled={isStreaming}
                  />
                </div>
                {/* Send Button */}
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || isStreaming}
                  className="w-10 h-10 rounded-xl flex items-center justify-center transition-all shrink-0 disabled:opacity-40"
                  style={{
                    background: input.trim() && !isStreaming ? C.brown : C.brownLight,
                    color: input.trim() && !isStreaming ? "#fff" : C.textLight,
                  }}
                >
                  {isStreaming ? (
                    <Loader2 className="w-4.5 h-4.5 animate-spin" />
                  ) : (
                    <Send className="w-4.5 h-4.5" />
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <AnimatePresence>
        {deletingConvId !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
            onClick={() => setDeletingConvId(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl p-6 shadow-xl max-w-sm mx-4"
            >
              <h3 className="text-base font-bold mb-2 text-center" style={{ color: C.textDark }}>确认删除</h3>
              <p className="text-sm mb-5 text-center" style={{ color: C.textMuted }}>
                删除后该对话的所有消息将无法恢复
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeletingConvId(null)}
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors"
                  style={{ background: C.brownLight, color: C.textDark }}
                >
                  取消
                </button>
                <button
                  onClick={() => {
                    if (deletingConvId) {
                      deleteConvMutation.mutate({ conversationId: deletingConvId });
                    }
                  }}
                  disabled={deleteConvMutation.isPending}
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm text-white font-medium transition-colors disabled:opacity-50"
                  style={{ background: "oklch(0.55 0.20 25)" }}
                >
                  {deleteConvMutation.isPending ? "删除中..." : "删除"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** ========== Message Bubble Component ========== */
function MessageBubble({
  msg,
  bearAvatar,
  userInitial,
  bearName,
  onTtsPlayingChange,
}: {
  msg: ChatMessage;
  bearAvatar: string;
  userInitial: string;
  bearName: string;
  onTtsPlayingChange: (playing: boolean) => void;
}) {
  const isUser = msg.role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`flex items-start gap-2.5 py-1.5 ${isUser ? "flex-row-reverse" : ""}`}
    >
      {/* Avatar */}
      {isUser ? (
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-bold shrink-0"
          style={{ background: C.brown }}
        >
          {userInitial}
        </div>
      ) : (
        <img
          src={bearAvatar}
          alt={bearName}
          className="w-10 h-10 rounded-xl object-cover shrink-0"
        />
      )}

      {/* Bubble */}
      <div className={`relative max-w-[75%] ${isUser ? "items-end" : "items-start"}`}>
        {/* Bubble Arrow */}
        {isUser ? (
          <div
            className="absolute top-3 -right-2 w-0 h-0"
            style={{
              borderTop: "6px solid transparent",
              borderBottom: "6px solid transparent",
              borderLeft: `8px solid ${C.userBubble}`,
            }}
          />
        ) : (
          <div
            className="absolute top-3 -left-2 w-0 h-0"
            style={{
              borderTop: "6px solid transparent",
              borderBottom: "6px solid transparent",
              borderRight: `8px solid ${C.bearBubble}`,
            }}
          />
        )}

        <div
          className={`px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
            isUser
              ? "rounded-2xl rounded-tr-sm"
              : "rounded-2xl rounded-tl-sm"
          }`}
          style={{
            background: isUser ? C.userBubble : C.bearBubble,
            color: isUser ? C.userBubbleText : C.bearBubbleText,
          }}
        >
          {msg.role === "assistant" ? (
            <ChatMarkdown>{msg.content}</ChatMarkdown>
          ) : (
            <div className="whitespace-pre-wrap break-words">{msg.content}</div>
          )}
        </div>

        {/* TTS Button for assistant messages */}
        {msg.role === "assistant" && msg.content && (
          <div className="mt-0.5 ml-1">
            <TTSButton
              text={msg.content}
              onPlayingChange={onTtsPlayingChange}
            />
          </div>
        )}
      </div>
    </motion.div>
  );
}
