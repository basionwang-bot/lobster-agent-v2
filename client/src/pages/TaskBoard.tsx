/**
 * 学生端 — 任务看板
 * 显示家长布置的任务，支持开始/完成任务，与小熊对话完成任务
 */
import { useState, useMemo } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen, Clock, Star, CheckCircle2, Circle, Timer, AlertCircle,
  ArrowLeft, Loader2, MessageCircle, ChevronRight, Sparkles, X,
  Trophy, Flame, Target
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { getBearAvatar, getBearStateImage } from "@/lib/bearAssets";
import { toast } from "sonner";

// ==================== Constants ====================

const DIFFICULTY_MAP = { easy: "简单", medium: "中等", hard: "困难" };
const DIFFICULTY_COLORS = {
  easy: { bg: "bg-green-50", text: "text-green-600", border: "border-green-200" },
  medium: { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-200" },
  hard: { bg: "bg-red-50", text: "text-red-600", border: "border-red-200" },
};
const TASK_TYPE_MAP = { homework: "作业", reading: "阅读", review: "复习", practice: "练习", custom: "自定义" };
const TASK_TYPE_ICONS = { homework: BookOpen, reading: BookOpen, review: Target, practice: Flame, custom: Star };

// ==================== Main Component ====================

export default function TaskBoard() {
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);

  const tasksQuery = trpc.parentTask.myAssignedTasks.useQuery(undefined, { enabled: isAuthenticated });
  const bearQuery = trpc.bear.mine.useQuery(undefined, { enabled: isAuthenticated });

  const tasks = tasksQuery.data || [];
  const bear = bearQuery.data;

  // Group tasks by status
  const groupedTasks = useMemo(() => {
    const pending = tasks.filter((t: any) => t.status === "pending");
    const inProgress = tasks.filter((t: any) => t.status === "in_progress");
    const completed = tasks.filter((t: any) => t.status === "completed");
    return { pending, inProgress, completed };
  }, [tasks]);

  const totalXpAvailable = tasks
    .filter((t: any) => t.status === "pending" || t.status === "in_progress")
    .reduce((sum: number, t: any) => sum + (t.xpReward || 0), 0);

  return (
    <div className="min-h-screen" style={{ background: "oklch(0.97 0.01 80)" }}>
      {/* Header */}
      <header className="sticky top-0 z-50 border-b backdrop-blur-md" style={{ background: "oklch(1 0 0 / 0.85)", borderColor: "oklch(0.52 0.09 55 / 0.1)" }}>
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <Link href="/chat">
              <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
                <ArrowLeft className="w-5 h-5" style={{ color: "oklch(0.52 0.09 55)" }} />
              </button>
            </Link>
            <h1 className="text-lg font-bold" style={{ color: "oklch(0.35 0.06 55)" }}>
              📋 我的任务
            </h1>
          </div>
          {totalXpAvailable > 0 && (
            <div className="flex items-center gap-1 px-3 py-1 rounded-full" style={{ background: "oklch(0.52 0.09 55 / 0.1)" }}>
              <Star className="w-4 h-4" style={{ color: "oklch(0.52 0.09 55)" }} />
              <span className="text-sm font-semibold" style={{ color: "oklch(0.52 0.09 55)" }}>
                可获得 {totalXpAvailable} XP
              </span>
            </div>
          )}
        </div>
      </header>

      <div className="container py-6 max-w-2xl">
        {/* Bear Encouragement */}
        {bear && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 rounded-2xl flex items-center gap-4"
            style={{ background: "oklch(0.52 0.09 55 / 0.06)", border: "1px solid oklch(0.52 0.09 55 / 0.1)" }}
          >
            <img
              src={getBearStateImage(bear.bearType as any, "happy")}
              alt={bear.bearName}
              className="w-14 h-14 rounded-xl object-cover"
            />
            <div className="flex-1">
              <p className="font-semibold text-sm" style={{ color: "oklch(0.35 0.06 55)" }}>
                {bear.bearName} 说：
              </p>
              <p className="text-sm text-muted-foreground">
                {groupedTasks.pending.length + groupedTasks.inProgress.length > 0
                  ? `你还有 ${groupedTasks.pending.length + groupedTasks.inProgress.length} 个任务等着完成哦！加油！💪`
                  : groupedTasks.completed.length > 0
                    ? "太棒了！所有任务都完成了！🎉"
                    : "今天没有新任务，可以自由学习哦~"}
              </p>
            </div>
          </motion.div>
        )}

        {/* Loading */}
        {tasksQuery.isLoading && (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin" style={{ color: "oklch(0.52 0.09 55)" }} />
          </div>
        )}

        {/* Empty State */}
        {!tasksQuery.isLoading && tasks.length === 0 && (
          <div className="text-center py-12">
            <BookOpen className="w-16 h-16 mx-auto mb-4" style={{ color: "oklch(0.52 0.09 55 / 0.3)" }} />
            <h3 className="text-lg font-semibold mb-2" style={{ color: "oklch(0.35 0.06 55)" }}>暂无任务</h3>
            <p className="text-muted-foreground">家长还没有布置任务，先去和小熊聊天吧~</p>
            <Link href="/chat">
              <Button className="mt-4 bear-btn">
                <MessageCircle className="w-4 h-4 mr-2" />
                去聊天
              </Button>
            </Link>
          </div>
        )}

        {/* In Progress Tasks */}
        {groupedTasks.inProgress.length > 0 && (
          <TaskSection
            title="进行中"
            icon={<Timer className="w-5 h-5 text-blue-500" />}
            tasks={groupedTasks.inProgress}
            onTaskAction={(task) => { setSelectedTask(task); setShowCompleteDialog(true); }}
            actionLabel="完成任务"
            bear={bear}
          />
        )}

        {/* Pending Tasks */}
        {groupedTasks.pending.length > 0 && (
          <TaskSection
            title="待完成"
            icon={<Circle className="w-5 h-5 text-amber-500" />}
            tasks={groupedTasks.pending}
            onTaskAction={(task) => { setSelectedTask(task); }}
            actionLabel="开始任务"
            bear={bear}
          />
        )}

        {/* Completed Tasks */}
        {groupedTasks.completed.length > 0 && (
          <TaskSection
            title="已完成"
            icon={<CheckCircle2 className="w-5 h-5 text-green-500" />}
            tasks={groupedTasks.completed}
            collapsed
            bear={bear}
          />
        )}
      </div>

      {/* Start Task / Complete Task Dialogs */}
      {selectedTask && selectedTask.status === "pending" && (
        <StartTaskDialog
          open={!!selectedTask && selectedTask.status === "pending"}
          task={selectedTask}
          bear={bear}
          onClose={() => setSelectedTask(null)}
          onSuccess={() => { tasksQuery.refetch(); setSelectedTask(null); }}
          onStartChat={(task) => {
            navigate(`/chat?taskId=${task.id}`);
          }}
        />
      )}

      {selectedTask && (selectedTask.status === "in_progress") && showCompleteDialog && (
        <CompleteTaskDialog
          open={showCompleteDialog}
          task={selectedTask}
          bear={bear}
          onClose={() => { setShowCompleteDialog(false); setSelectedTask(null); }}
          onSuccess={() => { tasksQuery.refetch(); bearQuery.refetch(); setShowCompleteDialog(false); setSelectedTask(null); }}
        />
      )}
    </div>
  );
}

// ==================== Task Section ====================

function TaskSection({ title, icon, tasks, onTaskAction, actionLabel, collapsed, bear }: {
  title: string;
  icon: React.ReactNode;
  tasks: any[];
  onTaskAction?: (task: any) => void;
  actionLabel?: string;
  collapsed?: boolean;
  bear?: any;
}) {
  const [isExpanded, setIsExpanded] = useState(!collapsed);

  return (
    <div className="mb-6">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 mb-3 w-full"
      >
        {icon}
        <span className="font-semibold text-sm" style={{ color: "oklch(0.35 0.06 55)" }}>{title}</span>
        <span className="text-xs text-muted-foreground ml-1">({tasks.length})</span>
        <ChevronRight className={`w-4 h-4 ml-auto text-gray-400 transition-transform ${isExpanded ? "rotate-90" : ""}`} />
      </button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-3 overflow-hidden"
          >
            {tasks.map((task: any) => (
              <StudentTaskCard
                key={task.id}
                task={task}
                onAction={onTaskAction ? () => onTaskAction(task) : undefined}
                actionLabel={actionLabel}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ==================== Student Task Card ====================

function StudentTaskCard({ task, onAction, actionLabel }: { task: any; onAction?: () => void; actionLabel?: string }) {
  const diff = DIFFICULTY_COLORS[task.difficulty as keyof typeof DIFFICULTY_COLORS] || DIFFICULTY_COLORS.medium;
  const TaskIcon = TASK_TYPE_ICONS[task.taskType as keyof typeof TASK_TYPE_ICONS] || BookOpen;
  const isCompleted = task.status === "completed";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white rounded-xl p-4 shadow-sm transition-all ${isCompleted ? "opacity-70" : "hover:shadow-md"}`}
      style={{ border: "1px solid oklch(0.52 0.09 55 / 0.08)" }}
    >
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${diff.bg}`}>
          <TaskIcon className={`w-5 h-5 ${diff.text}`} />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className={`font-semibold text-sm mb-1 ${isCompleted ? "line-through text-gray-400" : ""}`} style={isCompleted ? {} : { color: "oklch(0.30 0.06 55)" }}>
            {task.title}
          </h4>
          {task.description && (
            <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{task.description}</p>
          )}
          <div className="flex items-center gap-2 flex-wrap">
            {task.subject && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">{task.subject}</span>
            )}
            <span className={`text-xs px-2 py-0.5 rounded-full ${diff.bg} ${diff.text}`}>
              {DIFFICULTY_MAP[task.difficulty as keyof typeof DIFFICULTY_MAP] || "中等"}
            </span>
            {task.expectedMinutes && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="w-3 h-3" />{task.expectedMinutes}分钟
              </span>
            )}
            <span className="text-xs flex items-center gap-1" style={{ color: "oklch(0.52 0.09 55)" }}>
              <Star className="w-3 h-3" />{task.xpReward} XP
            </span>
          </div>
          {task.deadline && (
            <div className="mt-2 text-xs text-muted-foreground">
              截止：{new Date(task.deadline).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}
            </div>
          )}
          {isCompleted && task.completedAt && (
            <div className="mt-2 text-xs text-green-600 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              完成于 {new Date(task.completedAt).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}
              {task.actualMinutes ? ` · 用时 ${task.actualMinutes} 分钟` : ""}
            </div>
          )}
        </div>
        {onAction && !isCompleted && (
          <Button
            size="sm"
            onClick={onAction}
            className="shrink-0 text-xs"
            style={{ background: "oklch(0.52 0.09 55)", color: "white" }}
          >
            {actionLabel}
          </Button>
        )}
      </div>
    </motion.div>
  );
}

// ==================== Start Task Dialog ====================

function StartTaskDialog({ open, task, bear, onClose, onSuccess, onStartChat }: {
  open: boolean;
  task: any;
  bear: any;
  onClose: () => void;
  onSuccess: () => void;
  onStartChat: (task: any) => void;
}) {
  const startMutation = trpc.parentTask.startTask.useMutation({
    onSuccess: () => {
      toast.success("任务已开始！加油！");
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" style={{ color: "oklch(0.52 0.09 55)" }} />
            开始任务
          </DialogTitle>
        </DialogHeader>
        <div className="py-4">
          {bear && (
            <div className="flex items-center gap-3 mb-4 p-3 rounded-xl" style={{ background: "oklch(0.52 0.09 55 / 0.06)" }}>
              <img src={getBearStateImage(bear.bearType as any, "happy")} alt="" className="w-12 h-12 rounded-xl" />
              <p className="text-sm" style={{ color: "oklch(0.40 0.06 55)" }}>
                "{task.title}" 看起来很有趣！我来陪你一起完成吧！
              </p>
            </div>
          )}
          <div className="space-y-2">
            <h4 className="font-semibold" style={{ color: "oklch(0.30 0.06 55)" }}>{task.title}</h4>
            {task.description && <p className="text-sm text-muted-foreground">{task.description}</p>}
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1"><Clock className="w-4 h-4" />{task.expectedMinutes}分钟</span>
              <span className="flex items-center gap-1"><Star className="w-4 h-4" style={{ color: "oklch(0.52 0.09 55)" }} />{task.xpReward} XP</span>
            </div>
          </div>
        </div>
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button
            className="w-full bear-btn"
            onClick={() => {
              startMutation.mutate({ taskId: task.id });
              onStartChat(task);
            }}
            disabled={startMutation.isPending}
          >
            {startMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <MessageCircle className="w-4 h-4 mr-2" />}
            和小熊一起完成
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => startMutation.mutate({ taskId: task.id })}
            disabled={startMutation.isPending}
          >
            自己完成
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ==================== Complete Task Dialog ====================

function CompleteTaskDialog({ open, task, bear, onClose, onSuccess }: {
  open: boolean;
  task: any;
  bear: any;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [notes, setNotes] = useState("");

  const completeMutation = trpc.parentTask.completeTask.useMutation({
    onSuccess: (data) => {
      toast.success(
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500" />
          <span>任务完成！获得 {data.xpAwarded} XP！</span>
        </div>
      );
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            完成任务
          </DialogTitle>
        </DialogHeader>
        <div className="py-4">
          {bear && (
            <div className="flex items-center gap-3 mb-4 p-3 rounded-xl" style={{ background: "oklch(0.55 0.15 155 / 0.06)" }}>
              <img src={getBearStateImage(bear.bearType as any, "happy")} alt="" className="w-12 h-12 rounded-xl" />
              <p className="text-sm" style={{ color: "oklch(0.40 0.06 55)" }}>
                太棒了！你要完成 "{task.title}" 了吗？我为你骄傲！🎉
              </p>
            </div>
          )}
          <div className="mb-4">
            <label className="text-sm font-medium mb-1.5 block">完成心得（可选）</label>
            <Textarea
              placeholder="写一写你的学习心得..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
            />
          </div>
          <div className="p-3 rounded-xl text-center" style={{ background: "oklch(0.52 0.09 55 / 0.06)" }}>
            <Star className="w-6 h-6 mx-auto mb-1" style={{ color: "oklch(0.52 0.09 55)" }} />
            <p className="text-sm font-semibold" style={{ color: "oklch(0.52 0.09 55)" }}>
              完成后获得 {task.xpReward} XP
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>还没完成</Button>
          <Button
            className="bear-btn"
            onClick={() => completeMutation.mutate({ taskId: task.id, completionNotes: notes || undefined })}
            disabled={completeMutation.isPending}
          >
            {completeMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
            确认完成
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
