/*
 * 好友列表页面
 * 功能：在线状态、点击聊天、通过 ID 添加好友、好友请求管理
 */
import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users, Search, UserPlus, MessageCircle, Check, X,
  Copy, Circle, Clock, ArrowLeft
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { BEAR_IMAGES } from "@/lib/bearAssets";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

type Tab = "friends" | "requests" | "add";

export default function Friends() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("friends");
  const [searchQuery, setSearchQuery] = useState("");
  const [addId, setAddId] = useState("");
  const [searching, setSearching] = useState(false);

  // Queries
  const friends = trpc.social.getFriendsWithStatus.useQuery(undefined, {
    refetchInterval: 30000,
  });
  const requests = trpc.social.getPendingRequests.useQuery();
  const myDisplayId = trpc.social.getMyDisplayId.useQuery();
  const searchResult = trpc.social.searchByDisplayId.useQuery(
    { displayId: addId },
    { enabled: searching && addId.length >= 4 }
  );

  // Mutations
  const sendRequest = trpc.social.sendFriendRequestByDisplayId.useMutation({
    onSuccess: () => {
      toast.success("好友请求已发送！");
      setAddId("");
      setSearching(false);
    },
    onError: (err) => toast.error(err.message),
  });
  const acceptRequest = trpc.social.acceptFriendRequest.useMutation({
    onSuccess: () => {
      toast.success("已接受好友请求");
      requests.refetch();
      friends.refetch();
    },
  });
  const rejectRequest = trpc.social.rejectFriendRequest.useMutation({
    onSuccess: () => {
      toast.success("已拒绝好友请求");
      requests.refetch();
    },
  });

  const friendList = friends.data || [];
  const onlineFriends = useMemo(() => friendList.filter((f: any) => f.isOnline), [friendList]);
  const offlineFriends = useMemo(() => friendList.filter((f: any) => !f.isOnline), [friendList]);
  const filteredOnline = useMemo(() =>
    searchQuery ? onlineFriends.filter((f: any) => f.name?.toLowerCase().includes(searchQuery.toLowerCase())) : onlineFriends,
    [onlineFriends, searchQuery]
  );
  const filteredOffline = useMemo(() =>
    searchQuery ? offlineFriends.filter((f: any) => f.name?.toLowerCase().includes(searchQuery.toLowerCase())) : offlineFriends,
    [offlineFriends, searchQuery]
  );

  const pendingRequests = (requests.data || []).filter((r: any) => r.status === "pending");

  const [copied, setCopied] = useState(false);
  const copyMyId = () => {
    if (myDisplayId.data?.displayId) {
      navigator.clipboard.writeText(myDisplayId.data.displayId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container max-w-2xl py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/")} className="p-1.5 rounded-lg hover:bg-secondary transition">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-xl font-black" style={{ color: "oklch(0.30 0.06 55)" }}>好友列表</h1>
              <p className="text-xs text-muted-foreground">{friendList.length} 位好友 · {onlineFriends.length} 人在线</p>
            </div>
          </div>
          {/* My ID badge */}
          <button
            onClick={copyMyId}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono bg-[oklch(0.52_0.09_55/0.06)] hover:bg-[oklch(0.52_0.09_55/0.12)] transition-all"
            style={{ color: "oklch(0.52 0.09 55)" }}
          >
            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            我的 ID: {myDisplayId.data?.displayId || "..."}
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 p-1 bg-secondary/50 rounded-xl mb-4">
          {[
            { key: "friends" as Tab, label: "好友", icon: Users, badge: 0 },
            { key: "requests" as Tab, label: "请求", icon: Clock, badge: pendingRequests.length },
            { key: "add" as Tab, label: "添加好友", icon: UserPlus, badge: 0 },
          ].map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-semibold transition-all relative ${
                tab === t.key ? "bg-white shadow-sm" : "hover:bg-white/50"
              }`}
              style={tab === t.key ? { color: "oklch(0.52 0.09 55)" } : { color: "oklch(0.40 0.03 55)" }}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
              {t.badge > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center">
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Friends Tab */}
        {tab === "friends" && (
          <div>
            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索好友..."
                className="pl-9 bg-white border-[oklch(0.52_0.09_55/0.1)]"
              />
            </div>

            {friends.isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl animate-pulse bg-white">
                    <div className="w-10 h-10 rounded-full bg-secondary" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3.5 w-24 bg-secondary rounded" />
                      <div className="h-2.5 w-32 bg-secondary rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : friendList.length === 0 ? (
              <div className="text-center py-16">
                <Users className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-sm font-semibold text-muted-foreground">还没有好友</p>
                <p className="text-xs text-muted-foreground mt-1">点击「添加好友」通过 ID 搜索</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => setTab("add")}
                >
                  <UserPlus className="w-4 h-4 mr-1" />
                  添加好友
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Online friends */}
                {filteredOnline.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2 px-1 flex items-center gap-1.5">
                      <Circle className="w-2 h-2 fill-green-400 text-green-400" />
                      在线 — {filteredOnline.length}
                    </p>
                    <div className="space-y-1">
                      {filteredOnline.map((friend: any) => (
                        <FriendCard key={friend.id} friend={friend} isOnline navigate={navigate} />
                      ))}
                    </div>
                  </div>
                )}

                {/* Offline friends */}
                {filteredOffline.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2 px-1 flex items-center gap-1.5">
                      <Circle className="w-2 h-2 fill-gray-300 text-gray-300" />
                      离线 — {filteredOffline.length}
                    </p>
                    <div className="space-y-1">
                      {filteredOffline.map((friend: any) => (
                        <FriendCard key={friend.id} friend={friend} isOnline={false} navigate={navigate} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Requests Tab */}
        {tab === "requests" && (
          <div>
            {pendingRequests.length === 0 ? (
              <div className="text-center py-16">
                <Clock className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-sm font-semibold text-muted-foreground">暂无好友请求</p>
              </div>
            ) : (
              <div className="space-y-2">
                {pendingRequests.map((req: any) => (
                  <motion.div
                    key={req.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-3 p-3 rounded-xl bg-white border border-[oklch(0.52_0.09_55/0.06)] shadow-sm"
                  >
                    <div className="w-10 h-10 rounded-full bg-[oklch(0.52_0.09_55/0.1)] flex items-center justify-center text-sm font-bold" style={{ color: "oklch(0.52 0.09 55)" }}>
                      {(req.senderName || "U").charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: "oklch(0.30 0.06 55)" }}>
                        {req.senderName || "用户"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(req.createdAt).toLocaleDateString("zh-CN")}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-xs"
                        onClick={() => rejectRequest.mutate({ requestId: req.id })}
                        disabled={rejectRequest.isPending}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                      <Button
                        size="sm"
                        className="h-7 px-3 text-xs text-white"
                        style={{ background: "oklch(0.52 0.09 55)" }}
                        onClick={() => acceptRequest.mutate({ requestId: req.id })}
                        disabled={acceptRequest.isPending}
                      >
                        <Check className="w-3 h-3 mr-1" />
                        接受
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Add Friend Tab */}
        {tab === "add" && (
          <div className="max-w-md mx-auto">
            <div className="bg-white rounded-2xl border border-[oklch(0.52_0.09_55/0.06)] shadow-sm p-6">
              <div className="text-center mb-6">
                <div className="w-16 h-16 rounded-2xl mx-auto mb-3 flex items-center justify-center" style={{ background: "oklch(0.52 0.09 55 / 0.08)" }}>
                  <UserPlus className="w-8 h-8" style={{ color: "oklch(0.52 0.09 55)" }} />
                </div>
                <h2 className="text-lg font-bold" style={{ color: "oklch(0.30 0.06 55)" }}>添加好友</h2>
                <p className="text-xs text-muted-foreground mt-1">输入好友的 ID 搜索并添加</p>
              </div>

              <div className="flex items-center gap-2 mb-4">
                <Input
                  value={addId}
                  onChange={(e) => { setAddId(e.target.value.toUpperCase()); setSearching(false); }}
                  onKeyDown={(e) => e.key === "Enter" && addId.length >= 4 && setSearching(true)}
                  placeholder="输入好友 ID（如 BEAR60055）"
                  className="bg-secondary/30 border-[oklch(0.52_0.09_55/0.1)] font-mono"
                />
                <Button
                  onClick={() => addId.length >= 4 && setSearching(true)}
                  disabled={addId.length < 4}
                  className="shrink-0 text-white"
                  style={{ background: "oklch(0.52 0.09 55)" }}
                >
                  <Search className="w-4 h-4" />
                </Button>
              </div>

              {/* Search result */}
              <AnimatePresence>
                {searching && searchResult.data && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="p-4 rounded-xl bg-[oklch(0.52_0.09_55/0.04)] border border-[oklch(0.52_0.09_55/0.08)]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-[oklch(0.52_0.09_55/0.1)] flex items-center justify-center text-lg font-bold" style={{ color: "oklch(0.52 0.09 55)" }}>
                        {(searchResult.data.name || "U").charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold truncate" style={{ color: "oklch(0.30 0.06 55)" }}>
                          {searchResult.data.name}
                        </p>
                        <p className="text-xs text-muted-foreground font-mono">{searchResult.data.displayId}</p>
                      </div>
                      {searchResult.data.friendshipStatus?.status === "accepted" ? (
                        <span className="text-xs text-green-600 font-semibold bg-green-50 px-2.5 py-1 rounded-full">已是好友</span>
                      ) : searchResult.data.friendshipStatus?.status === "pending" ? (
                        <span className="text-xs text-amber-600 font-semibold bg-amber-50 px-2.5 py-1 rounded-full">已申请</span>
                      ) : (
                        <Button
                          onClick={() => sendRequest.mutate({ displayId: addId })}
                          disabled={sendRequest.isPending}
                          className="text-white"
                          style={{ background: "oklch(0.52 0.09 55)" }}
                        >
                          <UserPlus className="w-4 h-4 mr-1" />
                          {sendRequest.isPending ? "发送中..." : "加好友"}
                        </Button>
                      )}
                    </div>
                  </motion.div>
                )}
                {searching && !searchResult.isLoading && !searchResult.data && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center py-6 text-muted-foreground text-sm"
                  >
                    未找到 ID 为「{addId}」的用户
                  </motion.div>
                )}
              </AnimatePresence>

              {/* My ID share */}
              <div className="mt-6 pt-4 border-t border-[oklch(0.52_0.09_55/0.06)]">
                <p className="text-xs text-muted-foreground text-center mb-2">分享你的 ID 给好友</p>
                <button
                  onClick={copyMyId}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-secondary/50 hover:bg-secondary transition-all text-sm font-mono font-semibold"
                  style={{ color: "oklch(0.52 0.09 55)" }}
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {myDisplayId.data?.displayId || "..."}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function FriendCard({ friend, isOnline, navigate }: { friend: any; isOnline: boolean; navigate: (path: string) => void }) {
  return (
    <motion.button
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      onClick={() => navigate(`/messages/${friend.id}`)}
      className="w-full flex items-center gap-3 p-3 rounded-xl bg-white border border-[oklch(0.52_0.09_55/0.04)] hover:border-[oklch(0.52_0.09_55/0.12)] hover:shadow-sm transition-all text-left group"
    >
      <div className="relative shrink-0">
        <div className="w-10 h-10 rounded-full bg-[oklch(0.52_0.09_55/0.08)] flex items-center justify-center overflow-hidden">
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
        <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
          isOnline ? "bg-green-400" : "bg-gray-300"
        }`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold truncate" style={{ color: "oklch(0.30 0.06 55)" }}>
          {friend.name || "用户"}
        </p>
        <p className="text-xs text-muted-foreground truncate">
          {friend.bearName ? `🐻 ${friend.bearName}` : (isOnline ? "在线" : "离线")}
        </p>
      </div>
      <MessageCircle className="w-4 h-4 text-muted-foreground/40 group-hover:text-[oklch(0.52_0.09_55)] transition-colors" />
    </motion.button>
  );
}
