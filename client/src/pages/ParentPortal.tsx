/**
 * 家长端 — 任务管理门户
 * 功能：绑定孩子、拍照生成任务、手动创建任务、查看任务状态
 */
import { useState, useRef, useCallback } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { getLoginUrl } from "@/const";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera, Plus, ArrowLeft, Trash2, Edit3, Check, X, Clock, BookOpen,
  Users, Loader2, Upload, Image as ImageIcon, ChevronRight, AlertCircle,
  CheckCircle2, Circle, Timer, Star, Sparkles, Home
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getBearAvatar } from "@/lib/bearAssets";
import { toast } from "sonner";

// ==================== Types ====================

type ParsedTask = {
  title: string;
  description: string;
  subject: string;
  difficulty: "easy" | "medium" | "hard";
  taskType: "homework" | "reading" | "review" | "practice" | "custom";
  expectedMinutes: number;
};

// ==================== Constants ====================

const SUBJECTS = ["数学", "语文", "英语", "物理", "化学", "生物", "历史", "地理", "政治", "其他"];
const DIFFICULTY_MAP = { easy: "简单", medium: "中等", hard: "困难" };
const DIFFICULTY_COLORS = {
  easy: "bg-green-100 text-green-700",
  medium: "bg-amber-100 text-amber-700",
  hard: "bg-red-100 text-red-700",
};
const TASK_TYPE_MAP = { homework: "作业", reading: "阅读", review: "复习", practice: "练习", custom: "自定义" };
const STATUS_MAP = {
  pending: { label: "待完成", color: "text-amber-600", bg: "bg-amber-50", icon: Circle },
  in_progress: { label: "进行中", color: "text-blue-600", bg: "bg-blue-50", icon: Timer },
  completed: { label: "已完成", color: "text-green-600", bg: "bg-green-50", icon: CheckCircle2 },
  overdue: { label: "已超时", color: "text-red-600", bg: "bg-red-50", icon: AlertCircle },
  cancelled: { label: "已取消", color: "text-gray-400", bg: "bg-gray-50", icon: X },
};

// ==================== Main Component ====================

export default function ParentPortal() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);
  const [showBindDialog, setShowBindDialog] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showPhotoDialog, setShowPhotoDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);

  // Queries
  const childrenQuery = trpc.parentTask.myChildren.useQuery(undefined, { enabled: isAuthenticated });
  const tasksQuery = trpc.parentTask.myTasks.useQuery(
    selectedChildId ? { childId: selectedChildId } : undefined,
    { enabled: isAuthenticated }
  );

  const children = childrenQuery.data || [];
  const tasks = tasksQuery.data || [];
  const selectedChild = children.find(c => c.childId === selectedChildId);

  // Auto-select first child
  if (!selectedChildId && children.length > 0) {
    setSelectedChildId(children[0].childId);
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "oklch(0.97 0.01 80)" }}>
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: "oklch(0.52 0.09 55)" }} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "oklch(0.97 0.01 80)" }}>
        <div className="text-center p-8">
          <h2 className="text-2xl font-bold mb-4" style={{ color: "oklch(0.35 0.06 55)" }}>请先登录</h2>
          <p className="text-muted-foreground mb-6">家长端需要登录后使用</p>
          <a href={getLoginUrl()}>
            <Button className="bear-btn">登录 / 注册</Button>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: "oklch(0.97 0.01 80)" }}>
      {/* Header */}
      <header className="sticky top-0 z-50 border-b backdrop-blur-md" style={{ background: "oklch(1 0 0 / 0.85)", borderColor: "oklch(0.52 0.09 55 / 0.1)" }}>
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <Link href="/">
              <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
                <Home className="w-5 h-5" style={{ color: "oklch(0.52 0.09 55)" }} />
              </button>
            </Link>
            <h1 className="text-lg font-bold" style={{ color: "oklch(0.35 0.06 55)" }}>
              🐻 家长端
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">{user?.name || user?.username}</span>
          </div>
        </div>
      </header>

      <div className="container py-6 max-w-5xl">
        {/* Children Selector */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold" style={{ color: "oklch(0.35 0.06 55)" }}>我的孩子</h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowBindDialog(true)}
              className="text-xs gap-1"
              style={{ borderColor: "oklch(0.52 0.09 55 / 0.3)", color: "oklch(0.52 0.09 55)" }}
            >
              <Plus className="w-3.5 h-3.5" />
              绑定孩子
            </Button>
          </div>

          {children.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl p-8 text-center shadow-sm"
              style={{ border: "1px solid oklch(0.52 0.09 55 / 0.1)" }}
            >
              <Users className="w-12 h-12 mx-auto mb-3" style={{ color: "oklch(0.52 0.09 55 / 0.3)" }} />
              <p className="text-muted-foreground mb-4">还没有绑定孩子</p>
              <p className="text-sm text-muted-foreground mb-4">请输入孩子的学生ID进行绑定</p>
              <Button onClick={() => setShowBindDialog(true)} className="bear-btn">
                <Plus className="w-4 h-4 mr-2" />
                绑定孩子
              </Button>
            </motion.div>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {children.map((child) => (
                <motion.button
                  key={child.childId}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedChildId(child.childId)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all shrink-0 ${
                    selectedChildId === child.childId
                      ? "shadow-md ring-2"
                      : "bg-white shadow-sm hover:shadow-md"
                  }`}
                  style={{
                    ...(selectedChildId === child.childId
                      ? { background: "oklch(0.52 0.09 55 / 0.08)", ringColor: "oklch(0.52 0.09 55 / 0.4)", border: "1px solid oklch(0.52 0.09 55 / 0.2)" }
                      : { border: "1px solid oklch(0.52 0.09 55 / 0.08)" }),
                  }}
                >
                  {child.bearType ? (
                    <img src={getBearAvatar(child.bearType as any)} alt="" className="w-10 h-10 rounded-full" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-lg">🐻</div>
                  )}
                  <div className="text-left">
                    <div className="font-semibold text-sm" style={{ color: "oklch(0.35 0.06 55)" }}>
                      {child.childName}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {child.bearName ? `${child.bearName} · ${child.bearTier || "bronze"}` : "未领养小熊"}
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </div>

        {/* Task Management */}
        {selectedChildId && (
          <>
            {/* Action Buttons */}
            <div className="flex gap-3 mb-6">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowPhotoDialog(true)}
                className="flex-1 flex items-center justify-center gap-2 py-4 rounded-xl bg-white shadow-sm hover:shadow-md transition-all"
                style={{ border: "1px solid oklch(0.52 0.09 55 / 0.15)" }}
              >
                <Camera className="w-5 h-5" style={{ color: "oklch(0.52 0.09 55)" }} />
                <span className="font-medium text-sm" style={{ color: "oklch(0.35 0.06 55)" }}>拍照生成任务</span>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowCreateDialog(true)}
                className="flex-1 flex items-center justify-center gap-2 py-4 rounded-xl bg-white shadow-sm hover:shadow-md transition-all"
                style={{ border: "1px solid oklch(0.52 0.09 55 / 0.15)" }}
              >
                <Plus className="w-5 h-5" style={{ color: "oklch(0.50 0.10 155)" }} />
                <span className="font-medium text-sm" style={{ color: "oklch(0.35 0.06 55)" }}>手动创建任务</span>
              </motion.button>
            </div>

            {/* Task Stats */}
            <TaskStats tasks={tasks} />

            {/* Task List */}
            <div className="mt-6">
              <h3 className="text-base font-semibold mb-3" style={{ color: "oklch(0.35 0.06 55)" }}>
                任务列表
              </h3>
              {tasksQuery.isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin" style={{ color: "oklch(0.52 0.09 55)" }} />
                </div>
              ) : tasks.length === 0 ? (
                <div className="bg-white rounded-xl p-8 text-center shadow-sm" style={{ border: "1px solid oklch(0.52 0.09 55 / 0.08)" }}>
                  <BookOpen className="w-10 h-10 mx-auto mb-3" style={{ color: "oklch(0.52 0.09 55 / 0.3)" }} />
                  <p className="text-muted-foreground">还没有任务</p>
                  <p className="text-sm text-muted-foreground mt-1">拍照或手动创建第一个任务吧</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {tasks.map((task: any) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onEdit={() => { setEditingTask(task); setShowEditDialog(true); }}
                      onDelete={() => {}}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Dialogs */}
      <BindChildDialog open={showBindDialog} onClose={() => setShowBindDialog(false)} onSuccess={() => childrenQuery.refetch()} />
      <CreateTaskDialog open={showCreateDialog} onClose={() => setShowCreateDialog(false)} childId={selectedChildId!} onSuccess={() => tasksQuery.refetch()} />
      <PhotoTaskDialog open={showPhotoDialog} onClose={() => setShowPhotoDialog(false)} childId={selectedChildId!} onSuccess={() => tasksQuery.refetch()} />
      {editingTask && (
        <EditTaskDialog open={showEditDialog} onClose={() => { setShowEditDialog(false); setEditingTask(null); }} task={editingTask} onSuccess={() => tasksQuery.refetch()} />
      )}
    </div>
  );
}

// ==================== Task Stats ====================

function TaskStats({ tasks }: { tasks: any[] }) {
  const pending = tasks.filter(t => t.status === "pending").length;
  const inProgress = tasks.filter(t => t.status === "in_progress").length;
  const completed = tasks.filter(t => t.status === "completed").length;

  return (
    <div className="grid grid-cols-3 gap-3">
      {[
        { label: "待完成", count: pending, color: "oklch(0.75 0.15 70)", bg: "oklch(0.75 0.15 70 / 0.08)" },
        { label: "进行中", count: inProgress, color: "oklch(0.55 0.15 250)", bg: "oklch(0.55 0.15 250 / 0.08)" },
        { label: "已完成", count: completed, color: "oklch(0.55 0.15 155)", bg: "oklch(0.55 0.15 155 / 0.08)" },
      ].map(s => (
        <div key={s.label} className="rounded-xl p-4 text-center" style={{ background: s.bg }}>
          <div className="text-2xl font-bold" style={{ color: s.color }}>{s.count}</div>
          <div className="text-xs mt-1" style={{ color: s.color }}>{s.label}</div>
        </div>
      ))}
    </div>
  );
}

// ==================== Task Card ====================

function TaskCard({ task, onEdit, onDelete }: { task: any; onEdit: () => void; onDelete: () => void }) {
  const statusInfo = STATUS_MAP[task.status as keyof typeof STATUS_MAP] || STATUS_MAP.pending;
  const StatusIcon = statusInfo.icon;
  const deleteMutation = trpc.parentTask.deleteTask.useMutation({
    onSuccess: () => { toast.success("任务已取消"); onDelete(); },
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all"
      style={{ border: "1px solid oklch(0.52 0.09 55 / 0.08)" }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <StatusIcon className={`w-4 h-4 shrink-0 ${statusInfo.color}`} />
            <h4 className="font-semibold text-sm truncate" style={{ color: "oklch(0.30 0.06 55)" }}>
              {task.title}
            </h4>
          </div>
          {task.description && (
            <p className="text-xs text-muted-foreground line-clamp-2 mb-2 ml-6">{task.description}</p>
          )}
          <div className="flex items-center gap-2 ml-6 flex-wrap">
            {task.subject && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">{task.subject}</span>
            )}
            <span className={`text-xs px-2 py-0.5 rounded-full ${DIFFICULTY_COLORS[task.difficulty as keyof typeof DIFFICULTY_COLORS] || DIFFICULTY_COLORS.medium}`}>
              {DIFFICULTY_MAP[task.difficulty as keyof typeof DIFFICULTY_MAP] || "中等"}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${statusInfo.bg} ${statusInfo.color}`}>
              {statusInfo.label}
            </span>
            {task.expectedMinutes && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="w-3 h-3" />{task.expectedMinutes}分钟
              </span>
            )}
            {task.xpReward > 0 && (
              <span className="text-xs flex items-center gap-1" style={{ color: "oklch(0.52 0.09 55)" }}>
                <Star className="w-3 h-3" />{task.xpReward} XP
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
            <Edit3 className="w-4 h-4 text-gray-400" />
          </button>
          {task.status !== "completed" && task.status !== "cancelled" && (
            <button
              onClick={() => deleteMutation.mutate({ taskId: task.id })}
              className="p-1.5 rounded-lg hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-4 h-4 text-gray-400 hover:text-red-500" />
            </button>
          )}
        </div>
      </div>
      {task.deadline && (
        <div className="mt-2 ml-6 text-xs text-muted-foreground">
          截止：{new Date(task.deadline).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}
        </div>
      )}
    </motion.div>
  );
}

// ==================== Bind Child Dialog ====================

function BindChildDialog({ open, onClose, onSuccess }: { open: boolean; onClose: () => void; onSuccess: () => void }) {
  const [displayId, setDisplayId] = useState("");
  const [label, setLabel] = useState("");
  const bindMutation = trpc.parentTask.bindChild.useMutation({
    onSuccess: (data) => {
      toast.success(`已绑定 ${data.childName}`);
      setDisplayId("");
      setLabel("");
      onClose();
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>绑定孩子</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <label className="text-sm font-medium mb-1.5 block">学生ID</label>
            <Input
              placeholder="输入孩子的学生ID（如 BEAR60055）"
              value={displayId}
              onChange={e => setDisplayId(e.target.value)}
            />
            <p className="text-xs text-muted-foreground mt-1">可在孩子的个人资料页面找到</p>
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">备注（可选）</label>
            <Input
              placeholder="如：女儿、儿子"
              value={label}
              onChange={e => setLabel(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>取消</Button>
          <Button
            className="bear-btn"
            onClick={() => bindMutation.mutate({ childDisplayId: displayId, label: label || undefined })}
            disabled={!displayId || bindMutation.isPending}
          >
            {bindMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            绑定
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ==================== Create Task Dialog ====================

function CreateTaskDialog({ open, onClose, childId, onSuccess }: { open: boolean; onClose: () => void; childId: number; onSuccess: () => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState("数学");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [taskType, setTaskType] = useState<"homework" | "reading" | "review" | "practice" | "custom">("homework");
  const [expectedMinutes, setExpectedMinutes] = useState(60);
  const [xpReward, setXpReward] = useState(50);

  const createMutation = trpc.parentTask.createTask.useMutation({
    onSuccess: () => {
      toast.success("任务创建成功！小熊会提醒孩子完成");
      resetForm();
      onClose();
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  const resetForm = () => {
    setTitle(""); setDescription(""); setSubject("数学"); setDifficulty("medium");
    setTaskType("homework"); setExpectedMinutes(60); setXpReward(50);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>创建任务</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <label className="text-sm font-medium mb-1.5 block">任务标题 *</label>
            <Input placeholder="如：完成数学练习册第3页" value={title} onChange={e => setTitle(e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">详细描述</label>
            <Textarea placeholder="详细说明任务要求..." value={description} onChange={e => setDescription(e.target.value)} rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium mb-1.5 block">学科</label>
              <Select value={subject} onValueChange={setSubject}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SUBJECTS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">难度</label>
              <Select value={difficulty} onValueChange={v => setDifficulty(v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">简单</SelectItem>
                  <SelectItem value="medium">中等</SelectItem>
                  <SelectItem value="hard">困难</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium mb-1.5 block">任务类型</label>
              <Select value={taskType} onValueChange={v => setTaskType(v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="homework">作业</SelectItem>
                  <SelectItem value="reading">阅读</SelectItem>
                  <SelectItem value="review">复习</SelectItem>
                  <SelectItem value="practice">练习</SelectItem>
                  <SelectItem value="custom">自定义</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">预计时间（分钟）</label>
              <Input type="number" value={expectedMinutes} onChange={e => setExpectedMinutes(Number(e.target.value))} min={5} max={480} />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">完成奖励 XP</label>
            <Input type="number" value={xpReward} onChange={e => setXpReward(Number(e.target.value))} min={10} max={500} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>取消</Button>
          <Button
            className="bear-btn"
            onClick={() => createMutation.mutate({ childId, title, description, subject, difficulty, taskType, expectedMinutes, xpReward })}
            disabled={!title || createMutation.isPending}
          >
            {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
            创建任务
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ==================== Photo Task Dialog ====================

function PhotoTaskDialog({ open, onClose, childId, onSuccess }: { open: boolean; onClose: () => void; childId: number; onSuccess: () => void }) {
  const [step, setStep] = useState<"upload" | "parsing" | "review">("upload");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageType, setImageType] = useState("image/jpeg");
  const [parsedTasks, setParsedTasks] = useState<ParsedTask[]>([]);
  const [ocrText, setOcrText] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parseMutation = trpc.parentTask.parsePhotoTasks.useMutation({
    onSuccess: (data) => {
      setParsedTasks(data.tasks);
      setOcrText(data.ocrText);
      setImageUrl(data.imageUrl);
      setStep("review");
    },
    onError: (err) => {
      toast.error("解析失败：" + err.message);
      setStep("upload");
    },
  });

  const batchCreateMutation = trpc.parentTask.batchCreateTasks.useMutation({
    onSuccess: (data) => {
      toast.success(`成功创建 ${data.createdCount} 个任务！`);
      resetAndClose();
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  const resetAndClose = () => {
    setStep("upload");
    setImagePreview(null);
    setImageBase64(null);
    setParsedTasks([]);
    setOcrText("");
    setImageUrl("");
    onClose();
  };

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageType(file.type || "image/jpeg");
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setImagePreview(result);
      // Extract base64 part
      const base64 = result.split(",")[1];
      setImageBase64(base64);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleParse = () => {
    if (!imageBase64) return;
    setStep("parsing");
    parseMutation.mutate({ childId, imageBase64, imageType });
  };

  const handleConfirm = () => {
    if (parsedTasks.length === 0) return;
    batchCreateMutation.mutate({
      childId,
      imageUrl,
      ocrText,
      tasks: parsedTasks,
    });
  };

  const removeTask = (index: number) => {
    setParsedTasks(prev => prev.filter((_, i) => i !== index));
  };

  const updateTask = (index: number, field: string, value: any) => {
    setParsedTasks(prev => prev.map((t, i) => i === index ? { ...t, [field]: value } : t));
  };

  return (
    <Dialog open={open} onOpenChange={resetAndClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {step === "upload" && "📸 拍照生成任务"}
            {step === "parsing" && "🔍 AI 正在识别..."}
            {step === "review" && "📋 确认任务列表"}
          </DialogTitle>
        </DialogHeader>

        {/* Step 1: Upload */}
        {step === "upload" && (
          <div className="py-4">
            {!imagePreview ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed rounded-xl p-12 text-center cursor-pointer hover:border-amber-400 transition-colors"
                style={{ borderColor: "oklch(0.52 0.09 55 / 0.3)" }}
              >
                <Camera className="w-12 h-12 mx-auto mb-3" style={{ color: "oklch(0.52 0.09 55 / 0.4)" }} />
                <p className="font-medium" style={{ color: "oklch(0.40 0.06 55)" }}>点击上传作业照片</p>
                <p className="text-sm text-muted-foreground mt-1">支持拍照或从相册选择</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative rounded-xl overflow-hidden">
                  <img src={imagePreview} alt="预览" className="w-full max-h-64 object-contain bg-gray-50" />
                  <button
                    onClick={() => { setImagePreview(null); setImageBase64(null); }}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-black/50 text-white hover:bg-black/70"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <Button className="w-full bear-btn" onClick={handleParse}>
                  <Sparkles className="w-4 h-4 mr-2" />
                  AI 识别并生成任务
                </Button>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleFileSelect}
            />
          </div>
        )}

        {/* Step 2: Parsing */}
        {step === "parsing" && (
          <div className="py-12 text-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center"
              style={{ background: "oklch(0.52 0.09 55 / 0.1)" }}
            >
              <Sparkles className="w-8 h-8" style={{ color: "oklch(0.52 0.09 55)" }} />
            </motion.div>
            <p className="font-medium" style={{ color: "oklch(0.35 0.06 55)" }}>AI 正在识别作业内容...</p>
            <p className="text-sm text-muted-foreground mt-1">请稍候，通常需要 5-10 秒</p>
          </div>
        )}

        {/* Step 3: Review */}
        {step === "review" && (
          <div className="py-2 space-y-4">
            {ocrText && (
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs font-medium text-muted-foreground mb-1">📝 识别原文</p>
                <p className="text-sm text-gray-700 whitespace-pre-wrap line-clamp-4">{ocrText}</p>
              </div>
            )}

            {parsedTasks.length === 0 ? (
              <div className="text-center py-6">
                <AlertCircle className="w-10 h-10 mx-auto mb-2 text-amber-500" />
                <p className="text-muted-foreground">未能识别出任务，请重新拍照或手动创建</p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm font-medium" style={{ color: "oklch(0.35 0.06 55)" }}>
                  识别到 {parsedTasks.length} 个任务，请确认或修改：
                </p>
                {parsedTasks.map((task, i) => (
                  <div key={i} className="bg-white border rounded-lg p-3 space-y-2" style={{ borderColor: "oklch(0.52 0.09 55 / 0.1)" }}>
                    <div className="flex items-center justify-between">
                      <Input
                        value={task.title}
                        onChange={e => updateTask(i, "title", e.target.value)}
                        className="font-medium text-sm border-none p-0 h-auto"
                        style={{ color: "oklch(0.30 0.06 55)" }}
                      />
                      <button onClick={() => removeTask(i)} className="p-1 rounded hover:bg-red-50">
                        <X className="w-4 h-4 text-gray-400 hover:text-red-500" />
                      </button>
                    </div>
                    <Textarea
                      value={task.description}
                      onChange={e => updateTask(i, "description", e.target.value)}
                      className="text-xs border-none p-0 min-h-0 resize-none"
                      rows={2}
                    />
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">{task.subject}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${DIFFICULTY_COLORS[task.difficulty]}`}>
                        {DIFFICULTY_MAP[task.difficulty]}
                      </span>
                      <span className="text-xs text-muted-foreground">{task.expectedMinutes}分钟</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setStep("upload")}>重新拍照</Button>
              <Button
                className="bear-btn"
                onClick={handleConfirm}
                disabled={parsedTasks.length === 0 || batchCreateMutation.isPending}
              >
                {batchCreateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />}
                确认创建 {parsedTasks.length} 个任务
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ==================== Edit Task Dialog ====================

function EditTaskDialog({ open, onClose, task, onSuccess }: { open: boolean; onClose: () => void; task: any; onSuccess: () => void }) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || "");
  const [subject, setSubject] = useState(task.subject || "数学");
  const [difficulty, setDifficulty] = useState(task.difficulty || "medium");
  const [expectedMinutes, setExpectedMinutes] = useState(task.expectedMinutes || 60);
  const [xpReward, setXpReward] = useState(task.xpReward || 50);

  const updateMutation = trpc.parentTask.updateTask.useMutation({
    onSuccess: () => {
      toast.success("任务已更新");
      onClose();
      onSuccess();
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>编辑任务</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <label className="text-sm font-medium mb-1.5 block">任务标题</label>
            <Input value={title} onChange={e => setTitle(e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">详细描述</label>
            <Textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium mb-1.5 block">学科</label>
              <Select value={subject} onValueChange={setSubject}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SUBJECTS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">难度</label>
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">简单</SelectItem>
                  <SelectItem value="medium">中等</SelectItem>
                  <SelectItem value="hard">困难</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium mb-1.5 block">预计时间（分钟）</label>
              <Input type="number" value={expectedMinutes} onChange={e => setExpectedMinutes(Number(e.target.value))} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">XP 奖励</label>
              <Input type="number" value={xpReward} onChange={e => setXpReward(Number(e.target.value))} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>取消</Button>
          <Button
            className="bear-btn"
            onClick={() => updateMutation.mutate({ taskId: task.id, title, description, subject, difficulty, expectedMinutes, xpReward })}
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            保存修改
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
