/*
 * Apple 风格用户悬停面板
 * 鼠标悬停右上角用户头像时展开，包含四个入口：
 * 1. 好友列表（在线状态 + 聊天入口）
 * 2. 个人资料
 * 3. 博客记录
 * 4. 小熊状态
 */
import { useState, useRef, useEffect, useCallback } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users, User, BookOpen, Heart, MessageCircle,
  Circle, Search, UserPlus, Copy, Check, PawPrint
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { BEAR_IMAGES } from "@/lib/bearAssets";

// 面板标签
type PanelTab = "friends" | "profile" | "blog" | "bear";

const tabConfig = [
  { key: "friends" as PanelTab, label: "好友", icon: Users, href: "/friends" },
  { key: "profile" as PanelTab, label: "资料", icon: User, href: "/profile" },
  { key: "blog" as PanelTab, label: "博客", icon: BookOpen, href: "/blog" },
  { key: "bear" as PanelTab, label: "小熊", icon: PawPrint, href: "/bear-status" },
];

function OnlineIndicator({ isOnline }: { isOnline: boolean }) {
  return (
    <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${
      isOnline ? "bg-green-400" : "bg-gray-300"
    }`} />
  );
}

function FriendsPreview() {
  const friends = trpc.social.getFriendsWithStatus.useQuery(undefined, {
    refetchInterval: 30000, // 30s refresh
  });
  const [, navigate] = useLocation();

  if (friends.isLoading) {
    return (
      <div className="space-y-2 p-1">
        {[1, 2, 3].map(i => (
          <div key={i} className="flex items-center gap-2.5 p-2 rounded-lg animate-pulse">
            <div className="w-8 h-8 rounded-full bg-secondary" />
            <div className="flex-1 space-y-1">
              <div className="h-3 w-16 bg-secondary rounded" />
              <div className="h-2 w-24 bg-secondary rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const friendList = friends.data || [];
  const onlineCount = friendList.filter((f: any) => f.isOnline).length;

  if (friendList.length === 0) {
    return (
      <div className="text-center py-6 text-muted-foreground text-xs">
        <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
        <p>还没有好友</p>
        <p className="mt-1 text-[10px]">通过 ID 搜索添加好友吧</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between px-1 mb-2">
        <span className="text-[10px] text-muted-foreground">
          {onlineCount} 人在线 / {friendList.length} 位好友
        </span>
      </div>
      <div className="space-y-0.5 max-h-[200px] overflow-y-auto">
        {friendList.slice(0, 8).map((friend: any) => (
          <button
            key={friend.id}
            onClick={() => navigate(`/messages/${friend.id}`)}
            className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-[oklch(0.52_0.09_55/0.06)] transition-all group text-left"
          >
            <div className="relative shrink-0">
              <div className="w-8 h-8 rounded-full bg-[oklch(0.52_0.09_55/0.1)] flex items-center justify-center overflow-hidden">
                {friend.bearType ? (
                  <img
                    src={BEAR_IMAGES[friend.bearType as keyof typeof BEAR_IMAGES] || BEAR_IMAGES.grizzly}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs font-bold" style={{ color: "oklch(0.52 0.09 55)" }}>
                    {(friend.name || "U").charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <OnlineIndicator isOnline={friend.isOnline} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold truncate" style={{ color: "oklch(0.30 0.06 55)" }}>
                {friend.name || "用户"}
              </p>
              <p className="text-[10px] text-muted-foreground truncate">
                {friend.bearName ? `🐻 ${friend.bearName}` : (friend.isOnline ? "在线" : "离线")}
              </p>
            </div>
            <MessageCircle className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        ))}
      </div>
      {friendList.length > 8 && (
        <Link href="/friends">
          <span className="block text-center text-[10px] text-muted-foreground hover:text-foreground mt-2 py-1">
            查看全部 {friendList.length} 位好友 →
          </span>
        </Link>
      )}
    </div>
  );
}

function ProfilePreview() {
  const profile = trpc.social.getMyProfile.useQuery();
  const displayId = trpc.social.getMyDisplayId.useQuery();
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);

  const copyId = useCallback(() => {
    if (displayId.data?.displayId) {
      navigator.clipboard.writeText(displayId.data.displayId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [displayId.data]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[oklch(0.52_0.09_55/0.08)] flex items-center justify-center text-lg">
          {profile.data?.emoji || "🐻"}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-sm truncate" style={{ color: "oklch(0.30 0.06 55)" }}>
            {user?.name || user?.username || "用户"}
          </p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-[10px] font-mono text-muted-foreground bg-secondary/60 px-1.5 py-0.5 rounded">
              {displayId.data?.displayId || "..."}
            </span>
            <button
              onClick={copyId}
              className="text-muted-foreground hover:text-foreground transition-colors"
              title="复制 ID"
            >
              {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
            </button>
          </div>
        </div>
      </div>
      {profile.data?.bio && (
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
          {profile.data.bio}
        </p>
      )}
      <Link href="/profile">
        <span className="block text-center text-xs font-medium py-1.5 rounded-lg bg-[oklch(0.52_0.09_55/0.08)] hover:bg-[oklch(0.52_0.09_55/0.12)] transition-colors" style={{ color: "oklch(0.52 0.09 55)" }}>
          编辑个人资料 →
        </span>
      </Link>
    </div>
  );
}

function BlogPreview() {
  const myPosts = trpc.blog.myPosts.useQuery({ limit: 5, offset: 0 });
  const [, navigate] = useLocation();

  if (myPosts.isLoading) {
    return (
      <div className="space-y-2 p-1">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-10 bg-secondary rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  const posts = myPosts.data || [];

  if (posts.length === 0) {
    return (
      <div className="text-center py-6 text-muted-foreground text-xs">
        <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-40" />
        <p>还没有博客记录</p>
        <Link href="/blog/new">
          <span className="inline-block mt-2 text-[10px] font-medium px-3 py-1 rounded-full" style={{ color: "oklch(0.52 0.09 55)", background: "oklch(0.52 0.09 55 / 0.08)" }}>
            写第一篇 →
          </span>
        </Link>
      </div>
    );
  }

  const categoryLabels: Record<string, string> = {
    note: "📝 笔记",
    daily: "📅 日常",
    bear_story: "🐻 小熊故事",
    study_tips: "💡 学习心得",
  };

  return (
    <div>
      <div className="space-y-0.5 max-h-[200px] overflow-y-auto">
        {posts.map((post: any) => (
          <button
            key={post.id}
            onClick={() => navigate(`/blog/${post.id}`)}
            className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-[oklch(0.52_0.09_55/0.06)] transition-all text-left"
          >
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold truncate" style={{ color: "oklch(0.30 0.06 55)" }}>
                {post.title}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {categoryLabels[post.category] || "📝"} · {post.status === "draft" ? "草稿" : `${post.viewCount || 0} 阅读`}
              </p>
            </div>
          </button>
        ))}
      </div>
      <Link href="/blog">
        <span className="block text-center text-[10px] text-muted-foreground hover:text-foreground mt-2 py-1">
          查看全部博客 →
        </span>
      </Link>
    </div>
  );
}

function BearPreview() {
  const bearStatus = trpc.bearMood.getStatus.useQuery();

  if (bearStatus.isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-16 h-16 rounded-full bg-secondary animate-pulse" />
      </div>
    );
  }

  if (!bearStatus.data) {
    return (
      <div className="text-center py-6 text-muted-foreground text-xs">
        <PawPrint className="w-8 h-8 mx-auto mb-2 opacity-40" />
        <p>还没有领养小熊</p>
        <Link href="/adopt">
          <span className="inline-block mt-2 text-[10px] font-medium px-3 py-1 rounded-full" style={{ color: "oklch(0.52 0.09 55)", background: "oklch(0.52 0.09 55 / 0.08)" }}>
            去领养 →
          </span>
        </Link>
      </div>
    );
  }

  const mood = bearStatus.data;
  const moodEmojis: Record<string, string> = {
    happy: "😊", normal: "😐", hungry: "😋", sleepy: "😴", sad: "😢", excited: "🤩",
  };

  const statBars = [
    { label: "饱食", value: mood.hunger ?? 80, color: "oklch(0.65 0.15 145)" },
    { label: "精力", value: mood.energy ?? 70, color: "oklch(0.60 0.15 250)" },
    { label: "心情", value: mood.happiness ?? 90, color: "oklch(0.65 0.20 15)" },
    { label: "清洁", value: mood.cleanliness ?? 60, color: "oklch(0.55 0.15 200)" },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="text-3xl">{moodEmojis[mood.mood] || "🐻"}</div>
        <div>
          <p className="text-xs font-bold" style={{ color: "oklch(0.30 0.06 55)" }}>
            {mood.mood === "happy" ? "开心" :
             mood.mood === "hungry" ? "饿了" :
             mood.mood === "tired" ? "累了" :
             mood.mood === "sleeping" ? "睡觉中" :
             mood.mood === "studying" ? "学习中" :
             mood.mood === "playing" ? "玩耍中" :
             mood.mood === "excited" ? "兴奋" : "思考中"}
          </p>
          <p className="text-[10px] text-muted-foreground">
            上次互动：{mood.updatedAt ? new Date(mood.updatedAt).toLocaleString("zh-CN", { hour: "2-digit", minute: "2-digit" }) : "未知"}
          </p>
        </div>
      </div>
      <div className="space-y-1.5">
        {statBars.map(bar => (
          <div key={bar.label} className="flex items-center gap-2">
            <span className="text-[10px] text-muted-foreground w-6">{bar.label}</span>
            <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${bar.value}%`, background: bar.color }}
              />
            </div>
            <span className="text-[10px] font-mono text-muted-foreground w-6 text-right">{bar.value}</span>
          </div>
        ))}
      </div>
      <Link href="/bear-status">
        <span className="block text-center text-xs font-medium py-1.5 rounded-lg bg-[oklch(0.52_0.09_55/0.08)] hover:bg-[oklch(0.52_0.09_55/0.12)] transition-colors" style={{ color: "oklch(0.52 0.09 55)" }}>
          查看小熊状态 →
        </span>
      </Link>
    </div>
  );
}

function AddFriendSearch() {
  const [searchId, setSearchId] = useState("");
  const [searching, setSearching] = useState(false);
  const searchResult = trpc.social.searchByDisplayId.useQuery(
    { displayId: searchId },
    { enabled: searching && searchId.length >= 4 }
  );
  const sendRequest = trpc.social.sendFriendRequestByDisplayId.useMutation();

  const handleSearch = () => {
    if (searchId.length >= 4) {
      setSearching(true);
    }
  };

  return (
    <div className="border-t border-[oklch(0.52_0.09_55/0.08)] pt-2 mt-2">
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
          <input
            type="text"
            value={searchId}
            onChange={(e) => { setSearchId(e.target.value.toUpperCase()); setSearching(false); }}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="输入好友 ID 添加"
            className="w-full pl-6 pr-2 py-1.5 text-[11px] rounded-lg bg-secondary/50 border-none outline-none focus:ring-1 focus:ring-[oklch(0.52_0.09_55/0.3)] placeholder:text-muted-foreground/50"
          />
        </div>
        <button
          onClick={handleSearch}
          className="shrink-0 p-1.5 rounded-lg hover:bg-[oklch(0.52_0.09_55/0.08)] transition-colors"
          style={{ color: "oklch(0.52 0.09 55)" }}
        >
          <UserPlus className="w-3.5 h-3.5" />
        </button>
      </div>
      {searching && searchResult.data && (
        <div className="mt-2 p-2 rounded-lg bg-[oklch(0.52_0.09_55/0.04)] flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-[oklch(0.52_0.09_55/0.1)] flex items-center justify-center text-xs font-bold" style={{ color: "oklch(0.52 0.09 55)" }}>
            {(searchResult.data.name || "U").charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold truncate">{searchResult.data.name}</p>
            <p className="text-[10px] text-muted-foreground">{searchResult.data.displayId}</p>
          </div>
          {searchResult.data.friendshipStatus?.status === "accepted" ? (
            <span className="text-[10px] text-green-600 font-medium">已是好友</span>
          ) : searchResult.data.friendshipStatus?.status === "pending" ? (
            <span className="text-[10px] text-amber-600 font-medium">已申请</span>
          ) : (
            <button
              onClick={() => sendRequest.mutate({ displayId: searchId })}
              disabled={sendRequest.isPending}
              className="text-[10px] font-medium px-2 py-1 rounded-full text-white"
              style={{ background: "oklch(0.52 0.09 55)" }}
            >
              {sendRequest.isPending ? "..." : "加好友"}
            </button>
          )}
        </div>
      )}
      {searching && searchResult.data === null && (
        <p className="text-[10px] text-muted-foreground text-center mt-2">未找到该用户</p>
      )}
    </div>
  );
}

export default function UserHoverPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<PanelTab>("friends");
  const panelRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { user, isAuthenticated } = useAuth();

  // Heartbeat for online status
  const heartbeat = trpc.social.heartbeat.useMutation();
  useEffect(() => {
    if (!isAuthenticated) return;
    heartbeat.mutate();
    const interval = setInterval(() => heartbeat.mutate(), 60000); // every 60s
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const handleMouseEnter = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsOpen(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    timeoutRef.current = setTimeout(() => setIsOpen(false), 300);
  }, []);

  if (!isAuthenticated) return null;

  return (
    <div
      ref={panelRef}
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Trigger: User avatar */}
      <button className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[oklch(0.52_0.09_55/0.06)] hover:bg-[oklch(0.52_0.09_55/0.12)] transition-all">
        <div className="w-5 h-5 rounded-full bg-[oklch(0.52_0.09_55/0.15)] flex items-center justify-center">
          <span className="text-[10px] font-bold" style={{ color: "oklch(0.52 0.09 55)" }}>
            {(user?.name || user?.username || "U").charAt(0).toUpperCase()}
          </span>
        </div>
        <span className="text-xs font-semibold max-w-[80px] truncate" style={{ color: "oklch(0.35 0.06 55)" }}>
          {user?.name || user?.username || "用户"}
        </span>
      </button>

      {/* Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            className="absolute top-full right-0 mt-2 w-[320px] bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-[oklch(0.52_0.09_55/0.08)] overflow-hidden"
            style={{ boxShadow: "0 20px 60px -12px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.03)" }}
          >
            {/* Tab bar */}
            <div className="flex items-center border-b border-[oklch(0.52_0.09_55/0.06)] px-1 pt-1">
              {tabConfig.map(tab => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-semibold transition-all relative ${
                      isActive ? "" : "text-muted-foreground hover:text-foreground"
                    }`}
                    style={isActive ? { color: "oklch(0.52 0.09 55)" } : {}}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                    {isActive && (
                      <motion.div
                        layoutId="hover-panel-tab"
                        className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full"
                        style={{ background: "oklch(0.52 0.09 55)" }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Tab content */}
            <div className="p-3 min-h-[180px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.15 }}
                >
                  {activeTab === "friends" && (
                    <>
                      <FriendsPreview />
                      <AddFriendSearch />
                    </>
                  )}
                  {activeTab === "profile" && <ProfilePreview />}
                  {activeTab === "blog" && <BlogPreview />}
                  {activeTab === "bear" && <BearPreview />}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
