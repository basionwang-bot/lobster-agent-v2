/*
 * 个人资料页面
 * 展示和编辑用户个人信息、小熊状态、社交统计
 */
import { useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  User, Copy, Check, Edit3, Save, X,
  Heart, Users, BookOpen, PawPrint, MessageCircle,
  ArrowLeft, Sparkles, Trophy,
} from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BEAR_IMAGES, BEAR_TIERS, getBearStateImage, emotionToMood, getBearSkin, RARITY_CONFIG, MOOD_LABELS, type BearMoodState } from "@/lib/bearAssets";
import { toast } from "sonner";

const TIER_INDEX: Record<string, number> = {
  bronze: 0, silver: 1, gold: 2, platinum: 3, diamond: 4, starlight: 5, king: 6,
};

const EMOJI_OPTIONS = [
  "🐻", "🐼", "🐻‍❄️", "🧸", "🎓", "🌟", "🔥", "💎",
  "🌈", "🎨", "🎵", "🚀", "🌸", "🍀", "⚡", "🦊",
];

const ROLE_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  junior: { label: "初级用户", color: "oklch(0.50 0.10 155)", bg: "oklch(0.50 0.10 155 / 0.08)" },
  intermediate: { label: "中级用户", color: "oklch(0.55 0.15 250)", bg: "oklch(0.55 0.15 250 / 0.08)" },
  senior: { label: "高级用户", color: "oklch(0.60 0.20 300)", bg: "oklch(0.60 0.20 300 / 0.08)" },
  admin: { label: "管理员", color: "oklch(0.65 0.20 15)", bg: "oklch(0.65 0.20 15 / 0.08)" },
};

export default function Profile() {
  const { user, isAuthenticated } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [editEmoji, setEditEmoji] = useState("");
  const [editBio, setEditBio] = useState("");
  const [copied, setCopied] = useState(false);

  const profile = trpc.social.getMyProfile.useQuery(undefined, { enabled: isAuthenticated });
  const displayId = trpc.social.getMyDisplayId.useQuery(undefined, { enabled: isAuthenticated });
  const bearQuery = trpc.bear.mine.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const bearStatus = trpc.bearMood.getStatus.useQuery(undefined, { enabled: isAuthenticated });
  const myPosts = trpc.blog.myPosts.useQuery({ limit: 3, offset: 0 }, { enabled: isAuthenticated });
  const utils = trpc.useUtils();

  const updateProfile = trpc.social.updateProfile.useMutation({
    onSuccess: () => {
      utils.social.getMyProfile.invalidate();
      setIsEditing(false);
      toast.success("资料已更新");
    },
    onError: () => toast.error("更新失败，请重试"),
  });

  const copyId = useCallback(() => {
    if (displayId.data?.displayId) {
      navigator.clipboard.writeText(displayId.data.displayId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [displayId.data]);

  const startEditing = useCallback(() => {
    setEditEmoji(profile.data?.emoji || "🐻");
    setEditBio(profile.data?.bio || "");
    setIsEditing(true);
  }, [profile.data]);

  const saveProfile = useCallback(() => {
    updateProfile.mutate({ emoji: editEmoji, bio: editBio });
  }, [editEmoji, editBio, updateProfile]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container py-20 text-center text-muted-foreground">
          请先登录后查看个人资料
        </div>
      </div>
    );
  }

  const bear = bearQuery.data;
  const tierIdx = bear ? (TIER_INDEX[bear.tier] ?? 0) : 0;
  const tier = BEAR_TIERS[tierIdx];
  // Mood-based bear image
  const bearMood: BearMoodState = bear?.emotion ? emotionToMood(bear.emotion) : "happy";
  const bearStateImg = bear ? getBearStateImage(bear.bearType, bearMood) : BEAR_IMAGES.grizzly;
  const bearSkin = bear ? getBearSkin(bear.bearType) : null;
  const rarityConfig = bearSkin ? RARITY_CONFIG[bearSkin.rarity] : null;
  const moodInfo = MOOD_LABELS[bearMood];
  const roleInfo = ROLE_LABELS[user?.role || "junior"] || ROLE_LABELS.junior;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container max-w-2xl py-8">
        {/* Back button */}
        <Link href="/square">
          <button className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition mb-6">
            <ArrowLeft className="w-4 h-4" /> 返回广场
          </button>
        </Link>

        {/* Profile Header Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bear-card p-6 mb-6"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-4">
              {/* Avatar */}
              {isEditing ? (
                <div className="w-20 h-20 rounded-2xl bg-[oklch(0.52_0.09_55/0.06)] flex items-center justify-center">
                  <span className="text-4xl">{editEmoji}</span>
                </div>
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-[oklch(0.52_0.09_55/0.06)] flex items-center justify-center">
                  <span className="text-4xl">{profile.data?.emoji || "🐻"}</span>
                </div>
              )}
              <div>
                <h1 className="text-xl font-black" style={{ color: "oklch(0.30 0.06 55)" }}>
                  {user?.name || user?.username || "用户"}
                </h1>
                {/* Display ID */}
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-mono text-muted-foreground bg-secondary/60 px-2 py-0.5 rounded">
                    {displayId.data?.displayId || "加载中..."}
                  </span>
                  <button
                    onClick={copyId}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                    title="复制 ID"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
                {/* Role badge */}
                <span
                  className="inline-block mt-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full"
                  style={{ color: roleInfo.color, background: roleInfo.bg }}
                >
                  {roleInfo.label}
                </span>
              </div>
            </div>
            {/* Edit button */}
            {!isEditing ? (
              <Button variant="outline" size="sm" className="rounded-xl" onClick={startEditing}>
                <Edit3 className="w-3.5 h-3.5 mr-1" /> 编辑
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  className="rounded-xl"
                  style={{ background: "oklch(0.52 0.09 55)" }}
                  onClick={saveProfile}
                  disabled={updateProfile.isPending}
                >
                  <Save className="w-3.5 h-3.5 mr-1" /> 保存
                </Button>
                <Button variant="outline" size="sm" className="rounded-xl" onClick={() => setIsEditing(false)}>
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
            )}
          </div>

          {/* Bio */}
          {isEditing ? (
            <div className="space-y-3">
              {/* Emoji picker */}
              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">选择头像</label>
                <div className="flex flex-wrap gap-2">
                  {EMOJI_OPTIONS.map(emoji => (
                    <button
                      key={emoji}
                      onClick={() => setEditEmoji(emoji)}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl transition-all ${
                        editEmoji === emoji
                          ? "ring-2 ring-[oklch(0.52_0.09_55)] bg-[oklch(0.52_0.09_55/0.1)] scale-110"
                          : "bg-secondary/40 hover:bg-secondary/80"
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
              {/* Bio input */}
              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">个人简介</label>
                <textarea
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  maxLength={200}
                  rows={3}
                  placeholder="介绍一下自己吧..."
                  className="w-full px-3 py-2 text-sm rounded-xl bg-secondary/40 border-none outline-none focus:ring-2 focus:ring-[oklch(0.52_0.09_55/0.3)] resize-none"
                />
                <p className="text-[10px] text-muted-foreground text-right mt-0.5">{editBio.length}/200</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground leading-relaxed">
              {profile.data?.bio || "这个人很懒，还没有写简介~"}
            </p>
          )}

          {/* Social Stats */}
          <div className="flex items-center gap-6 mt-4 pt-4 border-t border-[oklch(0.52_0.09_55/0.06)]">
            <div className="text-center">
              <p className="text-lg font-black" style={{ color: "oklch(0.52 0.09 55)" }}>
                {profile.data?.followerCount || 0}
              </p>
              <p className="text-[10px] text-muted-foreground">粉丝</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-black" style={{ color: "oklch(0.52 0.09 55)" }}>
                {profile.data?.followingCount || 0}
              </p>
              <p className="text-[10px] text-muted-foreground">关注</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-black" style={{ color: "oklch(0.52 0.09 55)" }}>
                {profile.data?.friendCount || 0}
              </p>
              <p className="text-[10px] text-muted-foreground">好友</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-black" style={{ color: "oklch(0.52 0.09 55)" }}>
                {myPosts.data?.length || 0}
              </p>
              <p className="text-[10px] text-muted-foreground">博客</p>
            </div>
          </div>
        </motion.div>

        {/* Bear Info Card */}
        {bear && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bear-card p-6 mb-6"
          >
            <h2 className="font-bold text-sm flex items-center gap-2 mb-4" style={{ color: "oklch(0.30 0.06 55)" }}>
              <PawPrint className="w-4 h-4" style={{ color: "oklch(0.52 0.09 55)" }} /> 我的小熊
            </h2>
            <div className="flex items-center gap-4">
              <div className="relative w-20 h-20 rounded-2xl bg-white shadow-sm flex items-center justify-center p-2" style={{ border: `2px solid ${tier?.color || "#CD7F32"}20` }}>
                <img
                  src={bearStateImg}
                  alt={bear.bearName}
                  className="w-full h-full object-contain"
                />
                {/* Mood indicator */}
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full bg-white shadow-sm text-[9px] whitespace-nowrap border">
                  {moodInfo?.emoji} {moodInfo?.label}
                </div>
                {/* Rarity badge */}
                {rarityConfig && (
                  <div className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full text-[8px] font-bold text-white" style={{ background: rarityConfig.color }}>
                    {rarityConfig.label}
                  </div>
                )}
              </div>
              <div className="flex-1">
                <p className="font-black text-base" style={{ color: "oklch(0.30 0.06 55)" }}>{bear.bearName}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold" style={{ background: tier?.bgColor, color: tier?.color }}>
                    {tier?.rank || "青铜"}
                  </span>
                  <span className="text-xs text-muted-foreground">Lv.{bear.level}</span>
                  {bearSkin && (
                    <span className="text-[10px] text-muted-foreground">· {bearSkin.personality}</span>
                  )}
                </div>
                {/* Experience bar */}
                <div className="mt-2">
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
                    <span>经验值</span>
                    <span>{bear.experience} EXP</span>
                  </div>
                  <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, ((bear.experience % 100) / 100) * 100)}%`,
                        background: tier?.color || "oklch(0.52 0.09 55)",
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Bear mood status */}
            {bearStatus.data && (
              <div className="mt-4 pt-4 border-t border-[oklch(0.52_0.09_55/0.06)]">
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { label: "饱食", value: bearStatus.data.hunger ?? 80, color: "oklch(0.65 0.15 145)" },
                    { label: "精力", value: bearStatus.data.energy ?? 70, color: "oklch(0.60 0.15 250)" },
                    { label: "心情", value: bearStatus.data.happiness ?? 90, color: "oklch(0.65 0.20 15)" },
                    { label: "清洁", value: bearStatus.data.cleanliness ?? 60, color: "oklch(0.55 0.15 200)" },
                  ].map(stat => (
                    <div key={stat.label} className="text-center">
                      <div className="relative w-12 h-12 mx-auto mb-1">
                        <svg className="w-12 h-12 -rotate-90" viewBox="0 0 36 36">
                          <circle cx="18" cy="18" r="15.5" fill="none" stroke="oklch(0.90 0.01 55)" strokeWidth="3" />
                          <circle
                            cx="18" cy="18" r="15.5" fill="none"
                            stroke={stat.color}
                            strokeWidth="3"
                            strokeDasharray={`${stat.value} ${100 - stat.value}`}
                            strokeLinecap="round"
                          />
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold">
                          {stat.value}
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground">{stat.label}</p>
                    </div>
                  ))}
                </div>
                <Link href="/bear-status">
                  <span className="block text-center text-xs font-medium py-2 mt-3 rounded-xl bg-[oklch(0.52_0.09_55/0.06)] hover:bg-[oklch(0.52_0.09_55/0.12)] transition-colors" style={{ color: "oklch(0.52 0.09 55)" }}>
                    照顾小熊 →
                  </span>
                </Link>
              </div>
            )}
          </motion.div>
        )}

        {/* Quick Links */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-3"
        >
          {[
            { label: "好友列表", icon: Users, href: "/friends", color: "oklch(0.50 0.10 155)", desc: `${profile.data?.friendCount || 0} 位好友` },
            { label: "博客记录", icon: BookOpen, href: "/blog", color: "oklch(0.52 0.09 55)", desc: `${myPosts.data?.length || 0} 篇文章` },
            { label: "小熊状态", icon: PawPrint, href: "/bear-status", color: "oklch(0.65 0.20 15)", desc: bear ? bear.bearName : "去领养" },
            { label: "熊熊广场", icon: Sparkles, href: "/square", color: "oklch(0.55 0.15 250)", desc: "社交互动" },
          ].map(item => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href}>
                <motion.div
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="bear-card p-4 text-center cursor-pointer hover:shadow-md transition"
                >
                  <div
                    className="w-10 h-10 mx-auto rounded-xl flex items-center justify-center mb-2"
                    style={{ background: `${item.color} / 0.08)`.replace(")", "") }}
                  >
                    <Icon className="w-5 h-5" style={{ color: item.color }} />
                  </div>
                  <p className="text-xs font-bold" style={{ color: "oklch(0.30 0.06 55)" }}>{item.label}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{item.desc}</p>
                </motion.div>
              </Link>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
}
