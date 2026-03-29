/*
 * 熊 Agent — 成长看板
 * 温暖治愈系风格，展示小熊真实成长数据 + 知识点梳理
 */
import { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, Zap, Shield, MessageCircle, Award, Loader2, BookOpen, Sparkles, RefreshCw, ChevronRight, GraduationCap, BarChart3, Share2, Copy, Link2, Trash2, Eye, Clock, Timer, CalendarCheck, Heart, Utensils, Bath, Moon, Gamepad2, CheckCircle2, Gift, Flame, ClipboardList, Star, Circle, Target, Trophy, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import Navbar from "@/components/Navbar";
import { BEAR_IMAGES, BEAR_TIERS, getBearAvatar, getBearStateImage } from "@/lib/bearAssets";
import { toast } from "sonner";

const TIER_INDEX: Record<string, number> = {
  bronze: 0, silver: 1, gold: 2, platinum: 3, diamond: 4, starlight: 5, king: 6,
};

// Use getBearAvatar() for all 8 bear types

const achievements = [
  { name: "初次对话", desc: "和小熊完成第一次对话", icon: MessageCircle, minChats: 1 },
  { name: "学习新手", desc: "累计对话 10 次", icon: MessageCircle, minChats: 10 },
  { name: "好奇宝宝", desc: "累计对话 50 次", icon: Brain, minChats: 50 },
  { name: "知识猎人", desc: "累计对话 100 次", icon: Zap, minChats: 100 },
  { name: "学习达人", desc: "累计对话 200 次", icon: Award, minChats: 200 },
];

// Subject color mapping
const SUBJECT_COLORS: Record<string, { color: string; bg: string }> = {
  "数学": { color: "oklch(0.52 0.15 250)", bg: "oklch(0.52 0.15 250 / 0.08)" },
  "语文": { color: "oklch(0.55 0.15 30)", bg: "oklch(0.55 0.15 30 / 0.08)" },
  "英语": { color: "oklch(0.50 0.15 155)", bg: "oklch(0.50 0.15 155 / 0.08)" },
  "物理": { color: "oklch(0.55 0.12 280)", bg: "oklch(0.55 0.12 280 / 0.08)" },
  "化学": { color: "oklch(0.55 0.15 140)", bg: "oklch(0.55 0.15 140 / 0.08)" },
  "生物": { color: "oklch(0.50 0.15 155)", bg: "oklch(0.50 0.15 155 / 0.08)" },
  "历史": { color: "oklch(0.52 0.09 55)", bg: "oklch(0.52 0.09 55 / 0.08)" },
  "地理": { color: "oklch(0.55 0.12 200)", bg: "oklch(0.55 0.12 200 / 0.08)" },
  "信息技术": { color: "oklch(0.50 0.15 260)", bg: "oklch(0.50 0.15 260 / 0.08)" },
};

const getSubjectStyle = (subject: string) => {
  return SUBJECT_COLORS[subject] || { color: "oklch(0.52 0.09 55)", bg: "oklch(0.52 0.09 55 / 0.08)" };
};

const getDifficultyLabel = (d: string) => {
  switch (d) {
    case "easy": return { text: "基础", color: "oklch(0.50 0.15 155)", bg: "oklch(0.50 0.15 155 / 0.1)" };
    case "medium": return { text: "中等", color: "oklch(0.55 0.15 85)", bg: "oklch(0.55 0.15 85 / 0.1)" };
    case "hard": return { text: "困难", color: "oklch(0.55 0.15 25)", bg: "oklch(0.55 0.15 25 / 0.1)" };
    default: return { text: "中等", color: "oklch(0.55 0.15 85)", bg: "oklch(0.55 0.15 85 / 0.1)" };
  }
};

const getMasteryLabel = (m: number) => {
  if (m >= 80) return { text: "掌握", color: "oklch(0.50 0.15 155)" };
  if (m >= 50) return { text: "熟悉", color: "oklch(0.55 0.15 85)" };
  if (m >= 30) return { text: "了解", color: "oklch(0.52 0.09 55)" };
  return { text: "初学", color: "oklch(0.55 0.15 25)" };
};

export default function Dashboard() {
  const [, navigate] = useLocation();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<"overview" | "knowledge" | "tasks">("overview");
  const [extracting, setExtracting] = useState(false);

  const bearQuery = trpc.bear.mine.useQuery(undefined, {
    enabled: isAuthenticated,
    retry: false,
  });

  const knowledgeQuery = trpc.knowledge.list.useQuery(undefined, {
    enabled: isAuthenticated,
    retry: false,
  });

  const knowledgeStatsQuery = trpc.knowledge.stats.useQuery(undefined, {
    enabled: isAuthenticated,
    retry: false,
  });

  const learningTimeQuery = trpc.learningTime.stats.useQuery(undefined, {
    enabled: isAuthenticated,
    retry: false,
  });

  const reportLimitQuery = trpc.learningTime.canGenerateReport.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  // Parent-assigned tasks
  const parentTasksQuery = trpc.parentTask.myAssignedTasks.useQuery(undefined, {
    enabled: isAuthenticated,
    retry: false,
  });
  const [showTaskNotification, setShowTaskNotification] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [completionNotes, setCompletionNotes] = useState("");

  const startTaskMutation = trpc.parentTask.startTask.useMutation({
    onSuccess: () => {
      toast.success("任务已开始！加油！");
      parentTasksQuery.refetch();
      setSelectedTask(null);
    },
    onError: (err) => toast.error(err.message),
  });
  const completeTaskMutation = trpc.parentTask.completeTask.useMutation({
    onSuccess: (data) => {
      toast.success(`任务完成！获得 ${data.xpAwarded} XP！🎉`);
      parentTasksQuery.refetch();
      bearQuery.refetch();
      setShowCompleteDialog(false);
      setSelectedTask(null);
      setCompletionNotes("");
    },
    onError: (err) => toast.error(err.message),
  });

  // Daily tasks
  const dailyTasksQuery = trpc.dailyTasks.status.useQuery(undefined, {
    enabled: isAuthenticated,
    retry: false,
  });
  const checkinMutation = trpc.dailyTasks.checkin.useMutation({
    onSuccess: (data) => {
      toast.success(`签到成功！获得 ${data.expAwarded} 经验值${data.tierChanged ? "，段位提升了！" : ""}`);
      dailyTasksQuery.refetch();
      bearQuery.refetch();
    },
    onError: (err) => toast.error(err.message),
  });
  const careActionMutation = trpc.dailyTasks.careAction.useMutation({
    onSuccess: (data) => {
      const actionNames: Record<string, string> = { feed: "喂食", play: "玩耍", sleep: "休息", clean: "清洁" };
      toast.success(`照顾成功！获得 ${data.expAwarded} 经验值（今日剩余 ${data.remainingToday} 次）`);
      dailyTasksQuery.refetch();
      bearQuery.refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  // Share link management
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareLabel, setShareLabel] = useState("");
  const shareLinksQuery = trpc.parent.myShareLinks.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const createShareLinkMutation = trpc.parent.createShareLink.useMutation({
    onSuccess: () => {
      toast.success("分享链接已生成！");
      shareLinksQuery.refetch();
      reportLimitQuery.refetch();
      setShareLabel("");
    },
    onError: (err) => toast.error(err.message),
  });
  const deactivateLinkMutation = trpc.parent.deactivateLink.useMutation({
    onSuccess: () => {
      toast.success("链接已停用");
      shareLinksQuery.refetch();
    },
    onError: (err) => toast.error("操作失败：" + err.message),
  });

  const handleCreateShareLink = () => {
    createShareLinkMutation.mutate({ label: shareLabel || undefined });
  };

  const copyShareLink = (token: string) => {
    const url = `${window.location.origin}/parent/${token}`;
    navigator.clipboard.writeText(url).then(() => {
      toast.success("链接已复制到剪贴板");
    }).catch(() => {
      toast.error("复制失败，请手动复制");
    });
  };

  const extractAllMutation = trpc.knowledge.extractAll.useMutation({
    onSuccess: (data) => {
      toast.success(`分析完成！发现 ${data.added} 个新知识点，更新 ${data.updated} 个已有知识点`);
      knowledgeQuery.refetch();
      knowledgeStatsQuery.refetch();
    },
    onError: (err) => {
      toast.error("分析失败：" + err.message);
    },
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/auth");
    }
  }, [authLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!authLoading && isAuthenticated && bearQuery.isFetched && !bearQuery.data) {
      toast.info("请先领养一只小熊");
      navigate("/adopt");
    }
  }, [authLoading, isAuthenticated, bearQuery.isFetched, bearQuery.data, navigate]);

  // Show task notification when student has pending tasks
  useEffect(() => {
    if (parentTasksQuery.data) {
      const pendingTasks = parentTasksQuery.data.filter((t: any) => t.status === "pending" || t.status === "in_progress");
      if (pendingTasks.length > 0) {
        setShowTaskNotification(true);
      }
    }
  }, [parentTasksQuery.data]);

  const handleExtractAll = async () => {
    setExtracting(true);
    try {
      await extractAllMutation.mutateAsync();
    } finally {
      setExtracting(false);
    }
  };

  // Group knowledge points by subject
  const groupedBySubject = useMemo(() => {
    const points = knowledgeQuery.data || [];
    const groups: Record<string, typeof points> = {};
    for (const p of points) {
      if (!groups[p.subject]) groups[p.subject] = [];
      groups[p.subject].push(p);
    }
    return groups;
  }, [knowledgeQuery.data]);

  if (authLoading || bearQuery.isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: "oklch(0.52 0.09 55)" }} />
      </div>
    );
  }

  const bear = bearQuery.data;
  if (!bear) return null;

  const tierIdx = TIER_INDEX[bear.tier] ?? 0;
  const currentTier = BEAR_TIERS[tierIdx];
  const nextTier = BEAR_TIERS[tierIdx + 1];
  const bearImage = getBearAvatar(bear.bearType);
  const nextTierExp = nextTier?.minExp ?? currentTier.minExp + 500;
  const expProgress = ((bear.experience - currentTier.minExp) / (nextTierExp - currentTier.minExp)) * 100;

  const stats = knowledgeStatsQuery.data;
  const knowledgePoints = knowledgeQuery.data || [];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container py-8">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <h1 className="text-3xl font-black" style={{ color: "oklch(0.30 0.06 55)" }}>成长看板</h1>
          <p className="text-muted-foreground mt-1">追踪你和{bear.bearName}的学习旅程</p>
        </motion.div>

        {/* Tab Switch */}
        <div className="flex gap-2 mb-6 flex-wrap">
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-5 py-2.5 rounded-full text-sm font-bold transition-all ${activeTab === "overview" ? "text-white shadow-md" : "text-muted-foreground hover:bg-muted"}`}
            style={activeTab === "overview" ? { background: "oklch(0.52 0.09 55)" } : {}}
          >
            <BarChart3 className="w-4 h-4 inline-block mr-1.5 -mt-0.5" />
            成长总览
          </button>
          <button
            onClick={() => setActiveTab("knowledge")}
            className={`px-5 py-2.5 rounded-full text-sm font-bold transition-all ${activeTab === "knowledge" ? "text-white shadow-md" : "text-muted-foreground hover:bg-muted"}`}
            style={activeTab === "knowledge" ? { background: "oklch(0.50 0.10 155)" } : {}}
          >
            <BookOpen className="w-4 h-4 inline-block mr-1.5 -mt-0.5" />
            知识点梳理
            {stats && stats.total > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] bg-white/20">{stats.total}</span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("tasks")}
            className={`px-5 py-2.5 rounded-full text-sm font-bold transition-all relative ${activeTab === "tasks" ? "text-white shadow-md" : "text-muted-foreground hover:bg-muted"}`}
            style={activeTab === "tasks" ? { background: "oklch(0.55 0.15 30)" } : {}}
          >
            <ClipboardList className="w-4 h-4 inline-block mr-1.5 -mt-0.5" />
            任务看板
            {parentTasksQuery.data && parentTasksQuery.data.filter((t: any) => t.status === "pending" || t.status === "in_progress").length > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center text-white" style={{ background: "oklch(0.55 0.15 30)" }}>
                {parentTasksQuery.data.filter((t: any) => t.status === "pending" || t.status === "in_progress").length}
              </span>
            )}
          </button>
          <button
            onClick={() => setShowShareModal(true)}
            className="px-5 py-2.5 rounded-full text-sm font-bold transition-all ml-auto text-muted-foreground hover:bg-muted flex items-center gap-1.5"
          >
            <Share2 className="w-4 h-4" />
            分享给家长
          </button>
        </div>

        {/* Share Modal */}
        <AnimatePresence>
          {showShareModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
              onClick={() => setShowShareModal(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[80vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-6 border-b border-border">
                  <h2 className="text-xl font-black flex items-center gap-2" style={{ color: "oklch(0.30 0.06 55)" }}>
                    <Share2 className="w-5 h-5" style={{ color: "oklch(0.52 0.09 55)" }} />
                    分享学习报告给家长
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    生成一个专属链接，家长无需登录即可查看学习报告
                  </p>
                </div>

                <div className="p-6 space-y-4">
                  {/* Report limit notice */}
                  {reportLimitQuery.data && !reportLimitQuery.data.canGenerate && (
                    <div className="p-3 rounded-xl text-sm" style={{ background: "oklch(0.55 0.15 25 / 0.08)", color: "oklch(0.45 0.15 25)" }}>
                      <Clock className="w-4 h-4 inline-block mr-1.5 -mt-0.5" />
                      今日报告生成次数已用完（每天限 1 次），请明天再试
                    </div>
                  )}

                  {/* Create new link */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={shareLabel}
                      onChange={(e) => setShareLabel(e.target.value)}
                      placeholder="链接备注（可选，如“爸爸的链接”）"
                      className="flex-1 px-4 py-2.5 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-[oklch(0.52_0.09_55/0.3)]"
                    />
                    <button
                      onClick={handleCreateShareLink}
                      disabled={createShareLinkMutation.isPending || (reportLimitQuery.data ? !reportLimitQuery.data.canGenerate : false)}
                      className="px-5 py-2.5 rounded-xl text-white text-sm font-bold disabled:opacity-50 shrink-0"
                      style={{ background: "oklch(0.52 0.09 55)" }}
                    >
                      {createShareLinkMutation.isPending ? "生成中..." : "生成链接"}
                    </button>
                  </div>

                  {/* Existing links */}
                  {shareLinksQuery.data && shareLinksQuery.data.length > 0 ? (
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-muted-foreground">已生成的链接</h3>
                      {shareLinksQuery.data.map((link) => (
                        <div
                          key={link.id}
                          className={`p-4 rounded-xl border transition-all ${link.isActive ? "border-border hover:shadow-sm" : "border-border/50 opacity-50"}`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <Link2 className="w-4 h-4 shrink-0" style={{ color: link.isActive ? "oklch(0.52 0.09 55)" : "oklch(0.70 0.01 85)" }} />
                                <span className="text-sm font-semibold truncate" style={{ color: "oklch(0.30 0.06 55)" }}>
                                  {link.label || "分享链接"}
                                </span>
                                {!link.isActive && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-50 text-red-500">已停用</span>
                                )}
                              </div>
                              <div className="text-xs text-muted-foreground space-y-0.5">
                                <p className="truncate font-mono">{window.location.origin}/parent/{link.token}</p>
                                <div className="flex items-center gap-3">
                                  <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {link.viewCount} 次查看</span>
                                  <span>创建于 {new Date(link.createdAt).toLocaleDateString("zh-CN")}</span>
                                </div>
                              </div>
                            </div>
                            {link.isActive && (
                              <div className="flex gap-1.5 shrink-0">
                                <button
                                  onClick={() => copyShareLink(link.token)}
                                  className="p-2 rounded-lg hover:bg-muted transition-colors"
                                  title="复制链接"
                                >
                                  <Copy className="w-4 h-4" style={{ color: "oklch(0.52 0.09 55)" }} />
                                </button>
                                <button
                                  onClick={() => deactivateLinkMutation.mutate({ id: link.id })}
                                  className="p-2 rounded-lg hover:bg-red-50 transition-colors"
                                  title="停用链接"
                                >
                                  <Trash2 className="w-4 h-4 text-red-400" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <Share2 className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                      <p className="text-sm text-muted-foreground">还没有分享链接，点击上方按钮生成一个吧</p>
                    </div>
                  )}
                </div>

                <div className="p-4 border-t border-border text-center">
                  <button
                    onClick={() => setShowShareModal(false)}
                    className="px-6 py-2 rounded-full text-sm font-bold text-muted-foreground hover:bg-muted transition-colors"
                  >
                    关闭
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {activeTab === "overview" && (
            <motion.div key="overview" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
              {/* Top: Bear Profile + Stats */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                {/* Bear Profile */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bear-card p-6 text-center">
                  <motion.img
                    src={bearImage}
                    alt={bear.bearName}
                    className="w-36 h-36 mx-auto mb-4 object-contain"
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 3, repeat: Infinity }}
                  />
                  <h2 className="text-xl font-black" style={{ color: "oklch(0.30 0.06 55)" }}>{bear.bearName}</h2>
                  <div className="flex items-center justify-center gap-2 mt-2">
                    <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ background: currentTier.bgColor, color: currentTier.color }}>
                      {currentTier.rank} · {currentTier.name}
                    </span>
                    <span className="text-sm text-muted-foreground">Lv.{bear.level}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">{currentTier.description}</p>

                  <div className="mt-5 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">经验值</span>
                      <span className="font-mono font-bold" style={{ color: currentTier.color }}>{bear.experience}</span>
                    </div>
                    <div className="h-3 rounded-full overflow-hidden bg-[oklch(0.52_0.09_55/0.1)]">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, expProgress)}%` }}
                        transition={{ duration: 1.5 }}
                        className="h-full rounded-full"
                        style={{ background: `linear-gradient(90deg, ${currentTier.color}, oklch(0.75 0.12 65))` }}
                      />
                    </div>
                    {nextTier && (
                      <p className="text-[10px] text-muted-foreground">距离{nextTier.rank}段位还需 {nextTierExp - bear.experience} 经验</p>
                    )}
                  </div>
                </motion.div>

                {/* Stats Grid */}
                <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {/* Learning Time Card */}
                  <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.25 }} className="bear-card p-5 col-span-2 sm:col-span-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Clock className="w-5 h-5" style={{ color: "oklch(0.55 0.12 280)" }} />
                      <h3 className="font-bold text-sm" style={{ color: "oklch(0.30 0.06 55)" }}>学习时长</h3>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="text-center">
                        <p className="text-2xl font-black" style={{ color: "oklch(0.55 0.12 280)" }}>
                          {learningTimeQuery.data?.todayMinutes ?? 0}
                        </p>
                        <p className="text-xs text-muted-foreground">今日/分钟</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-black" style={{ color: "oklch(0.50 0.15 250)" }}>
                          {learningTimeQuery.data?.weekMinutes ?? 0}
                        </p>
                        <p className="text-xs text-muted-foreground">本周/分钟</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-black" style={{ color: "oklch(0.52 0.09 55)" }}>
                          {learningTimeQuery.data?.totalMinutes ?? 0}
                        </p>
                        <p className="text-xs text-muted-foreground">累计/分钟</p>
                      </div>
                    </div>
                  </motion.div>
                  {[
                    { icon: Brain, label: "智慧值", value: bear.wisdom.toString(), color: "oklch(0.52 0.09 55)", bg: "oklch(0.52 0.09 55 / 0.08)" },
                    { icon: Zap, label: "技术值", value: bear.tech.toString(), color: "oklch(0.50 0.10 155)", bg: "oklch(0.50 0.10 155 / 0.08)" },
                    { icon: Shield, label: "社交值", value: bear.social.toString(), color: "oklch(0.75 0.12 65)", bg: "oklch(0.75 0.12 65 / 0.08)" },
                    { icon: MessageCircle, label: "对话次数", value: bear.totalChats.toString(), color: "oklch(0.65 0.20 15)", bg: "oklch(0.65 0.20 15 / 0.08)" },
                  ].map((stat, i) => {
                    const Icon = stat.icon;
                    return (
                      <motion.div key={stat.label} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + i * 0.1 }} className="bear-card p-5 text-center">
                        <div className="w-11 h-11 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: stat.bg }}>
                          <Icon className="w-5 h-5" style={{ color: stat.color }} />
                        </div>
                        <p className="text-2xl font-black" style={{ color: stat.color }}>{stat.value}</p>
                        <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* Daily Tasks Panel */}
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="bear-card p-6 mb-8">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="font-bold text-lg flex items-center gap-2" style={{ color: "oklch(0.30 0.06 55)" }}>
                    <CalendarCheck className="w-5 h-5" style={{ color: "oklch(0.55 0.15 30)" }} />
                    每日任务
                  </h3>
                  {dailyTasksQuery.data && (
                    <span className="text-xs text-muted-foreground">
                      今日可获取经验值上限：{(dailyTasksQuery.data.checkin.done ? 0 : dailyTasksQuery.data.checkin.expReward) + dailyTasksQuery.data.care.maxTotal * dailyTasksQuery.data.care.expPerAction + dailyTasksQuery.data.chat.dailyCap} EXP
                    </span>
                  )}
                </div>

                {dailyTasksQuery.isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : dailyTasksQuery.data ? (
                  <div className="space-y-4">
                    {/* Check-in Task */}
                    <div className={`flex items-center gap-4 p-4 rounded-xl transition-all ${
                      dailyTasksQuery.data.checkin.done
                        ? "bg-[oklch(0.50_0.15_155/0.06)]"
                        : "bg-[oklch(0.55_0.15_30/0.06)] hover:bg-[oklch(0.55_0.15_30/0.1)] cursor-pointer"
                    }`} onClick={() => !dailyTasksQuery.data!.checkin.done && !checkinMutation.isPending && checkinMutation.mutate()}>
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                        dailyTasksQuery.data.checkin.done ? "" : "animate-pulse"
                      }`} style={{ background: dailyTasksQuery.data.checkin.done ? "oklch(0.50 0.15 155 / 0.12)" : "oklch(0.55 0.15 30 / 0.15)" }}>
                        {dailyTasksQuery.data.checkin.done ? (
                          <CheckCircle2 className="w-6 h-6" style={{ color: "oklch(0.50 0.15 155)" }} />
                        ) : (
                          <Gift className="w-6 h-6" style={{ color: "oklch(0.55 0.15 30)" }} />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-sm" style={{ color: "oklch(0.30 0.06 55)" }}>
                            {dailyTasksQuery.data.checkin.done ? "✅ 已签到" : "🌟 点击签到"}
                          </h4>
                          {dailyTasksQuery.data.checkin.streak > 0 && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-0.5" style={{ background: "oklch(0.55 0.15 25 / 0.1)", color: "oklch(0.45 0.15 25)" }}>
                              <Flame className="w-3 h-3" /> 连续 {dailyTasksQuery.data.checkin.streak} 天
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {dailyTasksQuery.data.checkin.done
                            ? "明天继续签到可获得更多奖励"
                            : `签到可获得 ${dailyTasksQuery.data.checkin.expReward} 经验值，连续签到奖励更多`}
                        </p>
                      </div>
                      {!dailyTasksQuery.data.checkin.done && (
                        <span className="text-sm font-bold px-4 py-2 rounded-full text-white shrink-0" style={{ background: "oklch(0.55 0.15 30)" }}>
                          {checkinMutation.isPending ? "签到中..." : `+${dailyTasksQuery.data.checkin.expReward} EXP`}
                        </span>
                      )}
                    </div>

                    {/* Care Actions */}
                    <div className="p-4 rounded-xl" style={{ background: "oklch(0.52 0.09 55 / 0.04)" }}>
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-bold text-sm flex items-center gap-1.5" style={{ color: "oklch(0.30 0.06 55)" }}>
                          <Heart className="w-4 h-4" style={{ color: "oklch(0.65 0.20 15)" }} />
                          照顾小熊
                        </h4>
                        <span className="text-[10px] text-muted-foreground">
                          每类每日 3 次 · 每次 +3 EXP
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-3">
                        {[
                          { type: "feed" as const, icon: Utensils, label: "喂食", color: "oklch(0.55 0.15 30)" },
                          { type: "play" as const, icon: Gamepad2, label: "玩耆", color: "oklch(0.50 0.15 155)" },
                          { type: "sleep" as const, icon: Moon, label: "休息", color: "oklch(0.52 0.15 250)" },
                          { type: "clean" as const, icon: Bath, label: "清洁", color: "oklch(0.55 0.12 200)" },
                        ].map((action) => {
                          const Icon = action.icon;
                          const usedCount = dailyTasksQuery.data!.care.actions[action.type] || 0;
                          const remaining = 3 - usedCount;
                          const isMaxed = remaining <= 0;
                          return (
                            <button
                              key={action.type}
                              onClick={() => !isMaxed && !careActionMutation.isPending && careActionMutation.mutate({ actionType: action.type })}
                              disabled={isMaxed || careActionMutation.isPending}
                              className={`p-3 rounded-xl text-center transition-all ${
                                isMaxed ? "opacity-40 cursor-not-allowed" : "hover:shadow-md hover:scale-[1.02] active:scale-95"
                              }`}
                              style={{ background: isMaxed ? "oklch(0.95 0.01 85)" : `${action.color}10` }}
                            >
                              <div className="w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-1.5" style={{ background: `${action.color}18` }}>
                                <Icon className="w-5 h-5" style={{ color: action.color }} />
                              </div>
                              <p className="text-xs font-bold" style={{ color: isMaxed ? "oklch(0.70 0.01 85)" : action.color }}>{action.label}</p>
                              <p className="text-[10px] text-muted-foreground mt-0.5">
                                {isMaxed ? "已完成" : `剩余 ${remaining} 次`}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Chat XP Progress */}
                    <div className="p-4 rounded-xl" style={{ background: "oklch(0.50 0.15 250 / 0.04)" }}>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-bold text-sm flex items-center gap-1.5" style={{ color: "oklch(0.30 0.06 55)" }}>
                          <MessageCircle className="w-4 h-4" style={{ color: "oklch(0.50 0.15 250)" }} />
                          对话经验值
                        </h4>
                        <span className="text-xs font-mono font-bold" style={{ color: dailyTasksQuery.data.chat.capped ? "oklch(0.70 0.01 85)" : "oklch(0.50 0.15 250)" }}>
                          {dailyTasksQuery.data.chat.expToday}/{dailyTasksQuery.data.chat.dailyCap} EXP
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full overflow-hidden bg-[oklch(0.50_0.15_250/0.1)]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(100, (dailyTasksQuery.data.chat.expToday / dailyTasksQuery.data.chat.dailyCap) * 100)}%` }}
                          transition={{ duration: 1 }}
                          className="h-full rounded-full"
                          style={{ background: dailyTasksQuery.data.chat.capped ? "oklch(0.70 0.01 85)" : "oklch(0.50 0.15 250)" }}
                        />
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-1.5">
                        {dailyTasksQuery.data.chat.capped
                          ? "今日对话经验值已达上限，明天再来吧"
                          : "和小熊对话可获得经验值，每次 +2 EXP（每日上限 30）"}
                      </p>
                    </div>
                  </div>
                ) : null}
              </motion.div>

              {/* Attributes + Achievements */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="bear-card p-6">
                  <h3 className="font-bold text-lg mb-5 flex items-center gap-2" style={{ color: "oklch(0.30 0.06 55)" }}>
                    <Brain className="w-5 h-5" style={{ color: "oklch(0.52 0.09 55)" }} /> 能力属性
                  </h3>
                  <div className="space-y-5">
                    {[
                      { label: "智慧", value: bear.wisdom, color: "oklch(0.52 0.09 55)", icon: Brain },
                      { label: "技术", value: bear.tech, color: "oklch(0.50 0.10 155)", icon: Zap },
                      { label: "社交", value: bear.social, color: "oklch(0.75 0.12 65)", icon: Shield },
                    ].map((attr) => {
                      const Icon = attr.icon;
                      return (
                        <div key={attr.label} className="space-y-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <span className="flex items-center gap-1.5 text-muted-foreground">
                              <Icon className="w-4 h-4" style={{ color: attr.color }} /> {attr.label}
                            </span>
                            <span className="font-mono font-bold" style={{ color: attr.color }}>{attr.value}/100</span>
                          </div>
                          <div className="h-2.5 rounded-full overflow-hidden bg-[oklch(0.52_0.09_55/0.08)]">
                            <motion.div
                              initial={{ width: 0 }}
                              whileInView={{ width: `${Math.min(100, attr.value)}%` }}
                              viewport={{ once: true }}
                              transition={{ duration: 1.2 }}
                              className="h-full rounded-full"
                              style={{ background: attr.color }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>

                {/* Achievements */}
                <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="bear-card p-6">
                  <h3 className="font-bold text-lg mb-5 flex items-center gap-2" style={{ color: "oklch(0.30 0.06 55)" }}>
                    <Award className="w-5 h-5" style={{ color: "oklch(0.65 0.15 85)" }} /> 成就系统
                  </h3>
                  <div className="space-y-3">
                    {achievements.map((ach) => {
                      const Icon = ach.icon;
                      const unlocked = bear.totalChats >= ach.minChats;
                      return (
                        <div
                          key={ach.name}
                          className={`flex items-center gap-3 p-3 rounded-xl transition-all ${!unlocked ? "opacity-40" : ""}`}
                          style={unlocked ? { background: "oklch(0.80 0.15 85 / 0.08)" } : {}}
                        >
                          <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                            style={{ background: unlocked ? "oklch(0.80 0.15 85 / 0.15)" : "oklch(0.90 0.01 85)" }}
                          >
                            <Icon className="w-5 h-5" style={{ color: unlocked ? "oklch(0.65 0.15 85)" : "oklch(0.70 0.01 85)" }} />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-bold text-sm" style={{ color: "oklch(0.30 0.06 55)" }}>{ach.name}</h4>
                            <p className="text-xs text-muted-foreground">{ach.desc}</p>
                          </div>
                          {unlocked && (
                            <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "oklch(0.50 0.10 155 / 0.1)", color: "oklch(0.40 0.10 155)" }}>
                              已解锁
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              </div>

              {/* Tier Roadmap */}
              <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mt-8">
                <h2 className="text-xl font-black mb-4" style={{ color: "oklch(0.30 0.06 55)" }}>段位进化之路</h2>
                <div className="flex items-center gap-2 overflow-x-auto pb-4">
                  {BEAR_TIERS.map((tier, i) => {
                    const isCurrent = i === tierIdx;
                    const isPast = i < tierIdx;
                    return (
                      <div key={tier.rank} className="flex items-center shrink-0">
                        <motion.div
                          whileHover={{ scale: 1.05 }}
                          className={`bear-card p-3 text-center w-28 ${isCurrent ? "ring-2" : ""}`}
                          style={isCurrent ? { borderColor: tier.color, boxShadow: `0 0 12px ${tier.color}30` } : {}}
                        >
                          <img src={tier.image} alt={tier.name} className="w-14 h-14 mx-auto mb-1 object-contain" />
                          <p className="text-xs font-bold" style={{ color: isPast || isCurrent ? tier.color : "oklch(0.70 0.01 85)" }}>{tier.name}</p>
                          <p className="text-[10px] text-muted-foreground">{tier.rank}</p>
                        </motion.div>
                        {i < BEAR_TIERS.length - 1 && (
                          <div className="w-6 h-0.5 mx-1" style={{ background: isPast ? "oklch(0.52 0.09 55)" : "oklch(0.90 0.01 85)" }} />
                        )}
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            </motion.div>
          )}
          {activeTab === "knowledge" && (
            <motion.div key="knowledge" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              {/* Knowledge Points Section */}

              {/* Stats Overview Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="bear-card p-5 text-center">
                  <div className="w-11 h-11 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: "oklch(0.50 0.15 155 / 0.08)" }}>
                    <BookOpen className="w-5 h-5" style={{ color: "oklch(0.50 0.15 155)" }} />
                  </div>
                  <p className="text-2xl font-black" style={{ color: "oklch(0.50 0.15 155)" }}>{stats?.total || 0}</p>
                  <p className="text-xs text-muted-foreground mt-1">已学知识点</p>
                </motion.div>
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="bear-card p-5 text-center">
                  <div className="w-11 h-11 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: "oklch(0.52 0.15 250 / 0.08)" }}>
                    <GraduationCap className="w-5 h-5" style={{ color: "oklch(0.52 0.15 250)" }} />
                  </div>
                  <p className="text-2xl font-black" style={{ color: "oklch(0.52 0.15 250)" }}>{Object.keys(stats?.subjects || {}).length}</p>
                  <p className="text-xs text-muted-foreground mt-1">涉及学科</p>
                </motion.div>
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} className="bear-card p-5 text-center">
                  <div className="w-11 h-11 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: "oklch(0.55 0.15 85 / 0.08)" }}>
                    <Sparkles className="w-5 h-5" style={{ color: "oklch(0.55 0.15 85)" }} />
                  </div>
                  <p className="text-2xl font-black" style={{ color: "oklch(0.55 0.15 85)" }}>{stats?.avgMastery || 0}%</p>
                  <p className="text-xs text-muted-foreground mt-1">平均掌握度</p>
                </motion.div>
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }} className="bear-card p-5 text-center">
                  <button
                    onClick={handleExtractAll}
                    disabled={extracting}
                    className="w-full h-full flex flex-col items-center justify-center gap-2 hover:opacity-80 transition-opacity disabled:opacity-50"
                  >
                    <div className="w-11 h-11 rounded-2xl flex items-center justify-center mx-auto" style={{ background: "oklch(0.52 0.09 55 / 0.08)" }}>
                      <RefreshCw className={`w-5 h-5 ${extracting ? "animate-spin" : ""}`} style={{ color: "oklch(0.52 0.09 55)" }} />
                    </div>
                    <p className="text-xs font-bold" style={{ color: "oklch(0.52 0.09 55)" }}>
                      {extracting ? "分析中..." : "分析对话"}
                    </p>
                    <p className="text-[10px] text-muted-foreground">提取知识点</p>
                  </button>
                </motion.div>
              </div>

              {/* Subject Distribution */}
              {stats && Object.keys(stats.subjects).length > 0 && (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bear-card p-6 mb-6">
                  <h3 className="font-bold text-lg mb-4 flex items-center gap-2" style={{ color: "oklch(0.30 0.06 55)" }}>
                    <BarChart3 className="w-5 h-5" style={{ color: "oklch(0.52 0.09 55)" }} /> 学科分布
                  </h3>
                  <div className="space-y-3">
                    {Object.entries(stats.subjects)
                      .sort(([, a], [, b]) => b - a)
                      .map(([subject, count]) => {
                        const style = getSubjectStyle(subject);
                        const percentage = Math.round((count / stats.total) * 100);
                        return (
                          <div key={subject} className="space-y-1.5">
                            <div className="flex items-center justify-between text-sm">
                              <span className="flex items-center gap-2">
                                <span className="w-3 h-3 rounded-full" style={{ background: style.color }} />
                                <span className="font-medium" style={{ color: "oklch(0.30 0.06 55)" }}>{subject}</span>
                              </span>
                              <span className="text-xs text-muted-foreground">{count} 个知识点 · {percentage}%</span>
                            </div>
                            <div className="h-2 rounded-full overflow-hidden bg-[oklch(0.52_0.09_55/0.06)]">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${percentage}%` }}
                                transition={{ duration: 1 }}
                                className="h-full rounded-full"
                                style={{ background: style.color }}
                              />
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </motion.div>
              )}

              {/* Knowledge Points by Subject */}
              {Object.keys(groupedBySubject).length > 0 ? (
                <div className="space-y-4">
                  {Object.entries(groupedBySubject).map(([subject, points]) => {
                    const style = getSubjectStyle(subject);
                    return (
                      <motion.div
                        key={subject}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bear-card overflow-hidden"
                      >
                        {/* Subject Header */}
                        <div className="px-6 py-4 flex items-center justify-between" style={{ background: style.bg }}>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${style.color}20` }}>
                              <BookOpen className="w-4 h-4" style={{ color: style.color }} />
                            </div>
                            <div>
                              <h3 className="font-bold" style={{ color: style.color }}>{subject}</h3>
                              <p className="text-xs text-muted-foreground">{points.length} 个知识点</p>
                            </div>
                          </div>
                        </div>

                        {/* Knowledge Points List */}
                        <div className="divide-y divide-[oklch(0.52_0.09_55/0.06)]">
                          {points.map((point) => {
                            const diff = getDifficultyLabel(point.difficulty);
                            const mastery = getMasteryLabel(point.mastery);
                            return (
                              <div key={point.id} className="px-6 py-4 hover:bg-muted/30 transition-colors">
                                <div className="flex items-start justify-between gap-4">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                      <h4 className="font-bold text-sm" style={{ color: "oklch(0.30 0.06 55)" }}>{point.name}</h4>
                                      <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium" style={{ background: diff.bg, color: diff.color }}>
                                        {diff.text}
                                      </span>
                                    </div>
                                    {point.description && (
                                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{point.description}</p>
                                    )}
                                    <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground">
                                      <span>提及 {point.mentionCount} 次</span>
                                      <span>·</span>
                                      <span>最近学习：{new Date(point.lastMentionedAt).toLocaleDateString("zh-CN")}</span>
                                    </div>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <div className="text-sm font-bold" style={{ color: mastery.color }}>{point.mastery}%</div>
                                    <div className="text-[10px]" style={{ color: mastery.color }}>{mastery.text}</div>
                                    <div className="w-16 h-1.5 rounded-full overflow-hidden mt-1.5 bg-[oklch(0.52_0.09_55/0.06)]">
                                      <div className="h-full rounded-full" style={{ width: `${point.mastery}%`, background: mastery.color }} />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bear-card p-12 text-center">
                  <img src={getBearStateImage(bear.bearType, 'studying')} alt="学习中" className="w-24 h-24 mx-auto mb-4 object-contain opacity-60" />
                  <h3 className="text-lg font-bold mb-2" style={{ color: "oklch(0.30 0.06 55)" }}>还没有知识点记录</h3>
                  <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                    和小熊聊天学习后，点击"分析对话"按钮，AI 会自动梳理你学过的知识点
                  </p>
                  <button
                    onClick={handleExtractAll}
                    disabled={extracting}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-white font-bold text-sm disabled:opacity-50"
                    style={{ background: "oklch(0.50 0.10 155)" }}
                  >
                    <RefreshCw className={`w-4 h-4 ${extracting ? "animate-spin" : ""}`} />
                    {extracting ? "分析中..." : "分析我的对话"}
                  </button>
                </motion.div>
              )}
            </motion.div>
          )}
          {activeTab === "tasks" && (
            <motion.div key="tasks" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <TaskBoardSection
                tasks={parentTasksQuery.data || []}
                bear={bear}
                isLoading={parentTasksQuery.isLoading}
                onStartTask={(task) => {
                  setSelectedTask(task);
                  startTaskMutation.mutate({ taskId: task.id });
                }}
                onCompleteTask={(task) => {
                  setSelectedTask(task);
                  setShowCompleteDialog(true);
                }}
                onChatWithBear={(task) => {
                  navigate(`/chat?taskId=${task.id}`);
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Task Notification Popup */}
        <AnimatePresence>
          {showTaskNotification && parentTasksQuery.data && (() => {
            const pendingTasks = parentTasksQuery.data.filter((t: any) => t.status === "pending" || t.status === "in_progress");
            if (pendingTasks.length === 0) return null;
            return (
              <motion.div
                initial={{ opacity: 0, y: 50, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 50, scale: 0.9 }}
                className="fixed bottom-6 right-6 z-50 max-w-sm"
              >
                <div className="bear-card p-5 shadow-2xl border-l-4" style={{ borderLeftColor: "oklch(0.55 0.15 30)" }}>
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "oklch(0.55 0.15 30 / 0.12)" }}>
                      <AlertCircle className="w-5 h-5" style={{ color: "oklch(0.55 0.15 30)" }} />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-sm mb-1" style={{ color: "oklch(0.30 0.06 55)" }}>
                        📝 你有 {pendingTasks.length} 个任务待完成
                      </h4>
                      <p className="text-xs text-muted-foreground mb-3">
                        {pendingTasks[0].title}{pendingTasks.length > 1 ? ` 等 ${pendingTasks.length} 个任务` : ""}
                      </p>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="text-xs bear-btn"
                          onClick={() => {
                            setActiveTab("tasks");
                            setShowTaskNotification(false);
                          }}
                        >
                          查看任务
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs"
                          onClick={() => setShowTaskNotification(false)}
                        >
                          稍后再说
                        </Button>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowTaskNotification(false)}
                      className="text-muted-foreground hover:text-foreground transition-colors"
                    >
                      ×
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })()}
        </AnimatePresence>

        {/* Complete Task Dialog */}
        <Dialog open={showCompleteDialog} onOpenChange={(open) => { if (!open) { setShowCompleteDialog(false); setSelectedTask(null); setCompletionNotes(""); } }}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                完成任务
              </DialogTitle>
            </DialogHeader>
            {selectedTask && (
              <div className="py-4">
                {bear && (
                  <div className="flex items-center gap-3 mb-4 p-3 rounded-xl" style={{ background: "oklch(0.55 0.15 155 / 0.06)" }}>
                    <img src={getBearStateImage(bear.bearType as any, "happy")} alt="" className="w-12 h-12 rounded-xl" />
                    <p className="text-sm" style={{ color: "oklch(0.40 0.06 55)" }}>
                      太棒了！你要完成 "{selectedTask.title}" 了吗？我为你骄傲！🎉
                    </p>
                  </div>
                )}
                <div className="mb-4">
                  <label className="text-sm font-medium mb-1.5 block">完成心得（可选）</label>
                  <Textarea
                    placeholder="写一写你的学习心得..."
                    value={completionNotes}
                    onChange={e => setCompletionNotes(e.target.value)}
                    rows={3}
                  />
                </div>
                <div className="p-3 rounded-xl text-center" style={{ background: "oklch(0.52 0.09 55 / 0.06)" }}>
                  <Star className="w-6 h-6 mx-auto mb-1" style={{ color: "oklch(0.52 0.09 55)" }} />
                  <p className="text-sm font-semibold" style={{ color: "oklch(0.52 0.09 55)" }}>
                    完成后获得 {selectedTask.xpReward} XP
                  </p>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => { setShowCompleteDialog(false); setSelectedTask(null); }}>还没完成</Button>
              <Button
                className="bear-btn"
                onClick={() => selectedTask && completeTaskMutation.mutate({ taskId: selectedTask.id, completionNotes: completionNotes || undefined })}
                disabled={completeTaskMutation.isPending}
              >
                {completeTaskMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                确认完成
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

// ==================== Task Board Section ====================

const DIFFICULTY_COLORS: Record<string, { bg: string; text: string }> = {
  easy: { bg: "bg-green-50", text: "text-green-600" },
  medium: { bg: "bg-amber-50", text: "text-amber-600" },
  hard: { bg: "bg-red-50", text: "text-red-600" },
};
const DIFFICULTY_LABELS: Record<string, string> = { easy: "简单", medium: "中等", hard: "困难" };
const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: any }> = {
  pending: { label: "待开始", color: "oklch(0.55 0.15 30)", bg: "oklch(0.55 0.15 30 / 0.08)", icon: Circle },
  in_progress: { label: "进行中", color: "oklch(0.50 0.15 250)", bg: "oklch(0.50 0.15 250 / 0.08)", icon: Target },
  completed: { label: "已完成", color: "oklch(0.50 0.15 155)", bg: "oklch(0.50 0.15 155 / 0.08)", icon: CheckCircle2 },
  overdue: { label: "已过期", color: "oklch(0.55 0.15 15)", bg: "oklch(0.55 0.15 15 / 0.08)", icon: AlertCircle },
};

function TaskBoardSection({ tasks, bear, isLoading, onStartTask, onCompleteTask, onChatWithBear }: {
  tasks: any[];
  bear: any;
  isLoading: boolean;
  onStartTask: (task: any) => void;
  onCompleteTask: (task: any) => void;
  onChatWithBear: (task: any) => void;
}) {
  const pendingTasks = tasks.filter(t => t.status === "pending");
  const inProgressTasks = tasks.filter(t => t.status === "in_progress");
  const completedTasks = tasks.filter(t => t.status === "completed");
  const overdueTasks = tasks.filter(t => t.status === "overdue");
  const activeTasks = [...inProgressTasks, ...pendingTasks, ...overdueTasks];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bear-card p-12 text-center">
        <ClipboardList className="w-16 h-16 mx-auto mb-4" style={{ color: "oklch(0.80 0.03 55)" }} />
        <h3 className="text-lg font-bold mb-2" style={{ color: "oklch(0.30 0.06 55)" }}>还没有任务</h3>
        <p className="text-sm text-muted-foreground">家长还没有给你布置任务，先去和小熊聊聊天吧！</p>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "待开始", count: pendingTasks.length, color: "oklch(0.55 0.15 30)", bg: "oklch(0.55 0.15 30 / 0.08)", icon: Circle },
          { label: "进行中", count: inProgressTasks.length, color: "oklch(0.50 0.15 250)", bg: "oklch(0.50 0.15 250 / 0.08)", icon: Target },
          { label: "已完成", count: completedTasks.length, color: "oklch(0.50 0.15 155)", bg: "oklch(0.50 0.15 155 / 0.08)", icon: CheckCircle2 },
          { label: "总任务", count: tasks.length, color: "oklch(0.52 0.09 55)", bg: "oklch(0.52 0.09 55 / 0.08)", icon: ClipboardList },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <motion.div key={stat.label} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="bear-card p-4 text-center">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2" style={{ background: stat.bg }}>
                <Icon className="w-5 h-5" style={{ color: stat.color }} />
              </div>
              <p className="text-2xl font-black" style={{ color: stat.color }}>{stat.count}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Active Tasks */}
      {activeTasks.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bear-card p-6">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2" style={{ color: "oklch(0.30 0.06 55)" }}>
            <Target className="w-5 h-5" style={{ color: "oklch(0.55 0.15 30)" }} />
            待完成任务
          </h3>
          <div className="space-y-3">
            {activeTasks.map((task, i) => {
              const statusCfg = STATUS_CONFIG[task.status] || STATUS_CONFIG.pending;
              const diffCfg = DIFFICULTY_COLORS[task.difficulty] || DIFFICULTY_COLORS.medium;
              const StatusIcon = statusCfg.icon;
              return (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="p-4 rounded-xl border border-border/50 hover:shadow-md transition-all"
                  style={{ background: statusCfg.bg }}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5" style={{ background: `${statusCfg.color}20` }}>
                      <StatusIcon className="w-4 h-4" style={{ color: statusCfg.color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-sm mb-1" style={{ color: "oklch(0.30 0.06 55)" }}>{task.title}</h4>
                      {task.description && (
                        <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{task.description}</p>
                      )}
                      <div className="flex items-center gap-2 flex-wrap">
                        {task.subject && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">{task.subject}</span>
                        )}
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${diffCfg.bg} ${diffCfg.text}`}>
                          {DIFFICULTY_LABELS[task.difficulty] || "中等"}
                        </span>
                        {task.expectedMinutes && (
                          <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                            <Clock className="w-3 h-3" />{task.expectedMinutes}分钟
                          </span>
                        )}
                        <span className="text-[10px] flex items-center gap-0.5" style={{ color: "oklch(0.52 0.09 55)" }}>
                          <Star className="w-3 h-3" />{task.xpReward} XP
                        </span>
                        {task.deadline && (
                          <span className="text-[10px] text-muted-foreground">
                            截止：{new Date(task.deadline).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      {task.status === "pending" && (
                        <Button size="sm" className="text-xs bear-btn" onClick={() => onStartTask(task)}>
                          开始
                        </Button>
                      )}
                      {task.status === "in_progress" && (
                        <>
                          <Button size="sm" variant="outline" className="text-xs" onClick={() => onChatWithBear(task)}>
                            <MessageCircle className="w-3 h-3 mr-1" />和小熊学
                          </Button>
                          <Button size="sm" className="text-xs bear-btn" onClick={() => onCompleteTask(task)}>
                            完成
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Completed Tasks */}
      {completedTasks.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bear-card p-6">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2" style={{ color: "oklch(0.30 0.06 55)" }}>
            <CheckCircle2 className="w-5 h-5" style={{ color: "oklch(0.50 0.15 155)" }} />
            已完成任务
          </h3>
          <div className="space-y-3">
            {completedTasks.map((task, i) => (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="p-4 rounded-xl" style={{ background: "oklch(0.50 0.15 155 / 0.04)" }}
              >
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: "oklch(0.50 0.15 155)" }} />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-sm line-through opacity-60" style={{ color: "oklch(0.30 0.06 55)" }}>{task.title}</h4>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] flex items-center gap-0.5" style={{ color: "oklch(0.50 0.15 155)" }}>
                        <Star className="w-3 h-3" />+{task.xpReward} XP
                      </span>
                      {task.completedAt && (
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(task.completedAt).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
