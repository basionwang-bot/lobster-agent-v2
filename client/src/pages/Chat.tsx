/*
 * 熊 Agent — 对话页（微信风格重设计）
 * 清爽简洁的聊天界面，左侧对话列表 + 右侧消息区
 */
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Plus, Loader2, MessageCircle, Trash2, ChevronLeft } from "lucide-react";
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
  }, [input, isStreaming, activeConversationId, bearQuery]);

  const bear = bearQuery.data;
  const currentTier = bear ? BEAR_TIERS[TIER_INDEX[bear.tier] ?? 0] : BEAR_TIERS[0];
  const bearMood: BearMoodState = bear?.emotion ? emotionToMood(bear.emotion) : "happy";
  const bearImage = bear ? getBearStateImage(bear.bearType, bearMood) : BEAR_IMAGES.grizzly;
  const bearAvatar = bear ? getBearAvatar(bear.bearType) : BEAR_IMAGES.grizzly;
  const activeBearImage = isStreaming ? getBearStateImage(bear?.bearType || "grizzly", "studying") : bearImage;

  // User avatar: first character of name
  const userInitial = user?.name?.charAt(0) || "我";

  if (authLoading || bearQuery.isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#EDEDED]">
        <Loader2 className="w-8 h-8 animate-spin text-[#07C160]" />
      </div>
    );
  }

  if (!bear) return null;

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[#F5F5F5]">
      <Navbar />

      <div className="flex-1 flex overflow-hidden relative">
        {/* ========== Left Sidebar: Conversation List ========== */}
        <aside
          className={`${
            showSidebar ? "flex" : "hidden lg:flex"
          } w-full lg:w-72 xl:w-80 flex-col bg-[#E9E9E9] border-r border-[#D9D9D9] shrink-0`}
        >
          {/* Sidebar Header */}
          <div className="px-4 py-3 flex items-center justify-between border-b border-[#D9D9D9]">
            <div className="flex items-center gap-2.5">
              <img
                src={bearAvatar}
                alt={bear.bearName}
                className="w-9 h-9 rounded-lg object-cover"
              />
              <div>
                <h3 className="text-sm font-semibold text-[#191919]">{bear.bearName}</h3>
                <span className="text-[11px] text-[#999]">
                  {currentTier.rank} · Lv.{bear.level}
                </span>
              </div>
            </div>
            <button
              onClick={handleNewConversation}
              disabled={createConvMutation.isPending}
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#D4D4D4] transition-colors"
              title="新建对话"
            >
              <Plus className="w-4.5 h-4.5 text-[#555]" />
            </button>
          </div>

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto">
            {convQuery.data?.map((conv) => (
              <div
                key={conv.id}
                onClick={() => {
                  setActiveConversationId(conv.id);
                  setShowSidebar(false);
                }}
                className={`group flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors border-b border-[#D9D9D9]/50 ${
                  activeConversationId === conv.id
                    ? "bg-[#C9C9C9]"
                    : "hover:bg-[#DBDBDB]"
                }`}
              >
                <div className="w-10 h-10 rounded-lg bg-[#07C160]/10 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5 text-[#07C160]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#191919] truncate">
                      {conv.title}
                    </span>
                    <span className="text-[10px] text-[#B2B2B2] shrink-0 ml-2">
                      {new Date(conv.createdAt).toLocaleDateString("zh-CN", { month: "numeric", day: "numeric" })}
                    </span>
                  </div>
                  <p className="text-xs text-[#999] truncate mt-0.5">
                    点击继续对话
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeletingConvId(conv.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg hover:bg-[#C0C0C0]"
                  title="删除对话"
                >
                  <Trash2 className="w-3.5 h-3.5 text-[#999] hover:text-red-500" />
                </button>
              </div>
            ))}
            {(!convQuery.data || convQuery.data.length === 0) && (
              <div className="flex flex-col items-center justify-center py-16 text-[#999]">
                <MessageCircle className="w-10 h-10 mb-3 opacity-30" />
                <p className="text-sm">暂无对话</p>
                <p className="text-xs mt-1">点击右上角 + 开始新对话</p>
              </div>
            )}
          </div>
        </aside>

        {/* ========== Main Chat Area ========== */}
        <div className={`${!showSidebar ? "flex" : "hidden lg:flex"} flex-1 flex-col relative`}>
          {/* Apple AI Glow Ring */}
          <ChatGlowRing isPlaying={isTtsPlaying} />

          {/* Chat Header */}
          <div className="px-4 py-2.5 flex items-center gap-3 bg-[#EDEDED] border-b border-[#D9D9D9] relative z-10">
            {/* Back button for mobile */}
            <button
              onClick={() => setShowSidebar(true)}
              className="lg:hidden w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#D9D9D9] transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-[#191919]" />
            </button>
            <img
              src={activeBearImage}
              alt={bear.bearName}
              className="w-9 h-9 rounded-lg object-cover"
            />
            <div className="flex-1 min-w-0">
              <h2 className="text-sm font-semibold text-[#191919] truncate">
                {bear.bearName}
              </h2>
              <p className="text-[11px] text-[#999]">
                {isStreaming ? "正在输入..." : `${currentTier.rank} · 经验值 ${bear.experience}`}
              </p>
            </div>
          </div>

          {/* Messages Area */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto relative z-10"
            style={{ background: "#EDEDED" }}
          >
            {/* Empty state */}
            {messages.length === 0 && !isStreaming && (
              <div className="flex flex-col items-center justify-center h-full">
                <img
                  src={activeBearImage}
                  alt={bear.bearName}
                  className="w-24 h-24 object-contain mb-4 opacity-60"
                />
                <p className="text-sm text-[#999]">
                  嗨！我是{bear.bearName}，今天想学点什么呢？
                </p>
                <p className="text-xs text-[#B2B2B2] mt-1">发送消息开始对话吧</p>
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
                          <span className="text-[11px] text-[#B2B2B2] bg-[#DADADA] px-2.5 py-0.5 rounded">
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
                      className="w-10 h-10 rounded-lg object-cover shrink-0"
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
                      <div className="bg-white rounded-lg px-3 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.06)] text-sm text-[#191919] leading-relaxed">
                        {streamContent ? (
                          <ChatMarkdown isStreaming>{streamContent}</ChatMarkdown>
                        ) : (
                          <div className="flex gap-1 py-1 px-1">
                            {[0, 1, 2].map((i) => (
                              <motion.div
                                key={i}
                                className="w-1.5 h-1.5 rounded-full bg-[#999]"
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
          <div className="bg-[#F5F5F5] border-t border-[#D9D9D9] px-3 py-2.5 relative z-10">
            {user?.isChatDisabled ? (
              <div className="flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-orange-50 border border-orange-200">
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
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#D9D9D9] focus:border-[#07C160] focus:outline-none text-sm text-[#191919] placeholder:text-[#B2B2B2] transition-colors"
                    disabled={isStreaming}
                  />
                </div>
                {/* Send Button */}
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || isStreaming}
                  className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all shrink-0 ${
                    input.trim() && !isStreaming
                      ? "bg-[#07C160] text-white shadow-sm hover:bg-[#06AD56]"
                      : "bg-[#E0E0E0] text-[#B2B2B2]"
                  }`}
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
              className="bg-white rounded-xl p-6 shadow-xl max-w-sm mx-4"
            >
              <h3 className="text-base font-semibold text-[#191919] mb-2 text-center">确认删除</h3>
              <p className="text-sm text-[#999] mb-5 text-center">
                删除后该对话的所有消息将无法恢复
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeletingConvId(null)}
                  className="flex-1 px-4 py-2.5 rounded-lg text-sm text-[#191919] bg-[#F0F0F0] hover:bg-[#E5E5E5] transition-colors font-medium"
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
                  className="flex-1 px-4 py-2.5 rounded-lg text-sm bg-[#FA5151] text-white hover:bg-[#E84545] transition-colors disabled:opacity-50 font-medium"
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
        <div className="w-10 h-10 rounded-lg bg-[#07C160] flex items-center justify-center text-white text-sm font-bold shrink-0">
          {userInitial}
        </div>
      ) : (
        <img
          src={bearAvatar}
          alt={bearName}
          className="w-10 h-10 rounded-lg object-cover shrink-0"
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
              borderLeft: "8px solid #95EC69",
            }}
          />
        ) : (
          <div
            className="absolute top-3 -left-2 w-0 h-0"
            style={{
              borderTop: "6px solid transparent",
              borderBottom: "6px solid transparent",
              borderRight: "8px solid #fff",
            }}
          />
        )}

        <div
          className={`rounded-lg px-3 py-2.5 text-sm leading-relaxed shadow-[0_1px_2px_rgba(0,0,0,0.06)] ${
            isUser
              ? "bg-[#95EC69] text-[#191919]"
              : "bg-white text-[#191919]"
          }`}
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
