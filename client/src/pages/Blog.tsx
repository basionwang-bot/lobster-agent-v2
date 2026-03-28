/*
 * 博客记录模块
 * 功能：写笔记/日常/小熊故事/学习心得，浏览博客 feed
 */
import { useState, useMemo } from "react";
import { useLocation, useRoute } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen, PenTool, Heart, Eye, MessageCircle, Clock,
  ArrowLeft, Send, Trash2, Edit3, Globe, Lock
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { BEAR_IMAGES } from "@/lib/bearAssets";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Streamdown } from "streamdown";

type Category = "all" | "note" | "daily" | "bear_story" | "study_tips";

const categoryConfig: { key: Category; label: string; emoji: string }[] = [
  { key: "all", label: "全部", emoji: "📋" },
  { key: "note", label: "笔记", emoji: "📝" },
  { key: "daily", label: "日常", emoji: "📅" },
  { key: "bear_story", label: "小熊故事", emoji: "🐻" },
  { key: "study_tips", label: "学习心得", emoji: "💡" },
];

export default function Blog() {
  const [matchDetail, params] = useRoute("/blog/:id");
  const [matchNew] = useRoute("/blog/new");

  if (matchNew) return <BlogEditor />;
  if (matchDetail && params?.id) return <BlogDetail id={parseInt(params.id)} />;
  return <BlogFeed />;
}

function BlogFeed() {
  const [, navigate] = useLocation();
  const [category, setCategory] = useState<Category>("all");
  const { isAuthenticated } = useAuth();

  const feed = trpc.blog.feed.useQuery({
    limit: 20,
    offset: 0,
    category,
  });

  const posts = feed.data || [];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container max-w-2xl py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-black" style={{ color: "oklch(0.30 0.06 55)" }}>博客广场</h1>
            <p className="text-xs text-muted-foreground">分享笔记、日常和小熊故事</p>
          </div>
          {isAuthenticated && (
            <Button
              onClick={() => navigate("/blog/new")}
              className="text-white"
              style={{ background: "oklch(0.52 0.09 55)" }}
            >
              <PenTool className="w-4 h-4 mr-1" />
              写博客
            </Button>
          )}
        </div>

        {/* Category filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-4 scrollbar-hide">
          {categoryConfig.map(cat => (
            <button
              key={cat.key}
              onClick={() => setCategory(cat.key)}
              className={`shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                category === cat.key
                  ? "text-white shadow-sm"
                  : "bg-secondary/50 text-muted-foreground hover:bg-secondary"
              }`}
              style={category === cat.key ? { background: "oklch(0.52 0.09 55)" } : {}}
            >
              {cat.emoji} {cat.label}
            </button>
          ))}
        </div>

        {/* Posts */}
        {feed.isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="p-4 rounded-2xl bg-white animate-pulse">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 rounded-full bg-secondary" />
                  <div className="h-3 w-20 bg-secondary rounded" />
                </div>
                <div className="h-4 w-3/4 bg-secondary rounded mb-2" />
                <div className="h-3 w-full bg-secondary rounded mb-1" />
                <div className="h-3 w-2/3 bg-secondary rounded" />
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-16">
            <BookOpen className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
            <p className="text-sm font-semibold text-muted-foreground">还没有博客</p>
            <p className="text-xs text-muted-foreground mt-1">成为第一个分享的人吧</p>
          </div>
        ) : (
          <div className="space-y-3">
            {posts.map((post: any) => (
              <PostCard key={post.id} post={post} onClick={() => navigate(`/blog/${post.id}`)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PostCard({ post, onClick }: { post: any; onClick: () => void }) {
  const catLabels: Record<string, string> = {
    note: "📝 笔记", daily: "📅 日常", bear_story: "🐻 小熊故事", study_tips: "💡 学习心得",
  };

  return (
    <motion.button
      whileHover={{ scale: 1.005 }}
      whileTap={{ scale: 0.995 }}
      onClick={onClick}
      className="w-full text-left p-4 rounded-2xl bg-white border border-[oklch(0.52_0.09_55/0.04)] hover:border-[oklch(0.52_0.09_55/0.12)] hover:shadow-md transition-all"
    >
      {/* Author */}
      <div className="flex items-center gap-2 mb-2.5">
        <div className="w-7 h-7 rounded-full bg-[oklch(0.52_0.09_55/0.08)] flex items-center justify-center overflow-hidden">
          {post.bearType ? (
            <img
              src={BEAR_IMAGES[post.bearType as keyof typeof BEAR_IMAGES] || BEAR_IMAGES.grizzly}
              alt=""
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-[10px] font-bold" style={{ color: "oklch(0.52 0.09 55)" }}>
              {(post.author?.name || "U").charAt(0)}
            </span>
          )}
        </div>
        <span className="text-xs font-semibold" style={{ color: "oklch(0.40 0.05 55)" }}>
          {post.author?.name || "匿名"}
        </span>
        <span className="text-[10px] text-muted-foreground">·</span>
        <span className="text-[10px] text-muted-foreground">
          {new Date(post.createdAt).toLocaleDateString("zh-CN", { month: "short", day: "numeric" })}
        </span>
        <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded-full bg-secondary/60 text-muted-foreground">
          {catLabels[post.category] || "📝"}
        </span>
      </div>

      {/* Title & Summary */}
      <h3 className="text-sm font-bold mb-1 line-clamp-1" style={{ color: "oklch(0.30 0.06 55)" }}>
        {post.title}
      </h3>
      {post.summary && (
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mb-2.5">
          {post.summary}
        </p>
      )}

      {/* Stats */}
      <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
        <span className="flex items-center gap-0.5">
          <Eye className="w-3 h-3" /> {post.viewCount || 0}
        </span>
        <span className="flex items-center gap-0.5">
          <Heart className="w-3 h-3" /> {post.likeCount || 0}
        </span>
      </div>
    </motion.button>
  );
}

function BlogDetail({ id }: { id: number }) {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const post = trpc.blog.getById.useQuery({ id });
  const like = trpc.blog.toggleLike.useMutation({
    onSuccess: () => post.refetch(),
  });
  const deletePost = trpc.blog.delete.useMutation({
    onSuccess: () => {
      toast.success("已删除");
      navigate("/blog");
    },
  });

  if (post.isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container max-w-2xl py-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 w-3/4 bg-secondary rounded" />
            <div className="h-4 w-1/2 bg-secondary rounded" />
            <div className="space-y-2 mt-6">
              {[1, 2, 3, 4].map(i => <div key={i} className="h-3 bg-secondary rounded" />)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!post.data) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container max-w-2xl py-16 text-center">
          <p className="text-muted-foreground">博客不存在</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate("/blog")}>
            返回博客列表
          </Button>
        </div>
      </div>
    );
  }

  const p = post.data;
  const isOwner = user?.id === p.userId;
  const catLabels: Record<string, string> = {
    note: "📝 笔记", daily: "📅 日常", bear_story: "🐻 小熊故事", study_tips: "💡 学习心得",
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container max-w-2xl py-6">
        {/* Back */}
        <button
          onClick={() => navigate("/blog")}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mb-4 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> 返回博客
        </button>

        {/* Article */}
        <article className="bg-white rounded-2xl border border-[oklch(0.52_0.09_55/0.04)] p-6">
          {/* Category & date */}
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs px-2 py-0.5 rounded-full bg-[oklch(0.52_0.09_55/0.06)]" style={{ color: "oklch(0.52 0.09 55)" }}>
              {catLabels[p.category] || "📝"}
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {new Date(p.createdAt).toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric" })}
            </span>
            {p.status === "draft" && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 flex items-center gap-1">
                <Lock className="w-3 h-3" /> 草稿
              </span>
            )}
          </div>

          {/* Title */}
          <h1 className="text-2xl font-black mb-4 leading-tight" style={{ color: "oklch(0.30 0.06 55)" }}>
            {p.title}
          </h1>

          {/* Author */}
          <div className="flex items-center gap-2 mb-6 pb-4 border-b border-[oklch(0.52_0.09_55/0.06)]">
            <div className="w-8 h-8 rounded-full bg-[oklch(0.52_0.09_55/0.08)] flex items-center justify-center overflow-hidden">
              {p.bearType ? (
                <img
                  src={BEAR_IMAGES[p.bearType as keyof typeof BEAR_IMAGES] || BEAR_IMAGES.grizzly}
                  alt=""
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs font-bold" style={{ color: "oklch(0.52 0.09 55)" }}>
                  {(p.author?.name || "U").charAt(0)}
                </span>
              )}
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: "oklch(0.35 0.06 55)" }}>
                {p.author?.name || "匿名"}
              </p>
            </div>
          </div>

          {/* Content */}
          <div className="prose prose-sm max-w-none text-foreground/85 leading-relaxed">
            <Streamdown>{p.content}</Streamdown>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 mt-6 pt-4 border-t border-[oklch(0.52_0.09_55/0.06)]">
            <Button
              variant="outline"
              size="sm"
              onClick={() => like.mutate({ postId: id })}
              disabled={like.isPending}
              className="flex items-center gap-1"
            >
              <Heart className={`w-4 h-4 ${p.isLiked ? "fill-red-400 text-red-400" : ""}`} />
              {p.likeCount || 0}
            </Button>
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Eye className="w-3.5 h-3.5" /> {p.viewCount || 0} 阅读
            </span>
            {isOwner && (
              <div className="ml-auto flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/blog/edit/${id}`)}
                >
                  <Edit3 className="w-3.5 h-3.5 mr-1" /> 编辑
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-red-500 hover:text-red-600"
                  onClick={() => {
                    if (confirm("确定删除这篇博客吗？")) {
                      deletePost.mutate({ id });
                    }
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}

function BlogEditor() {
  const [, navigate] = useLocation();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [summary, setSummary] = useState("");
  const [category, setCategory] = useState<"note" | "daily" | "bear_story" | "study_tips">("note");
  const [status, setStatus] = useState<"published" | "draft">("published");

  const create = trpc.blog.create.useMutation({
    onSuccess: (data) => {
      toast.success(status === "draft" ? "草稿已保存" : "博客已发布！");
      navigate(`/blog/${data.id}`);
    },
    onError: (err) => toast.error(err.message),
  });

  const handleSubmit = () => {
    if (!title.trim()) {
      toast.error("请输入标题");
      return;
    }
    if (!content.trim()) {
      toast.error("请输入内容");
      return;
    }
    create.mutate({
      title: title.trim(),
      content: content.trim(),
      summary: summary.trim() || undefined,
      category,
      status,
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container max-w-2xl py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/blog")} className="p-1.5 rounded-lg hover:bg-secondary transition">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h1 className="text-lg font-black" style={{ color: "oklch(0.30 0.06 55)" }}>写博客</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => { setStatus("draft"); handleSubmit(); }}
              disabled={create.isPending}
            >
              <Lock className="w-3.5 h-3.5 mr-1" />
              存草稿
            </Button>
            <Button
              size="sm"
              className="text-white"
              style={{ background: "oklch(0.52 0.09 55)" }}
              onClick={() => { setStatus("published"); handleSubmit(); }}
              disabled={create.isPending}
            >
              <Send className="w-3.5 h-3.5 mr-1" />
              {create.isPending ? "发布中..." : "发布"}
            </Button>
          </div>
        </div>

        {/* Editor */}
        <div className="bg-white rounded-2xl border border-[oklch(0.52_0.09_55/0.04)] p-6 space-y-4">
          {/* Category */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">分类</label>
            <div className="flex items-center gap-1.5">
              {categoryConfig.filter(c => c.key !== "all").map(cat => (
                <button
                  key={cat.key}
                  onClick={() => setCategory(cat.key as any)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    category === cat.key
                      ? "text-white shadow-sm"
                      : "bg-secondary/50 text-muted-foreground hover:bg-secondary"
                  }`}
                  style={category === cat.key ? { background: "oklch(0.52 0.09 55)" } : {}}
                >
                  {cat.emoji} {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">标题</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="给你的博客起个标题..."
              className="text-lg font-bold border-[oklch(0.52_0.09_55/0.1)]"
              maxLength={256}
            />
          </div>

          {/* Summary */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">摘要（可选）</label>
            <Input
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="简短描述你的博客内容..."
              className="border-[oklch(0.52_0.09_55/0.1)]"
              maxLength={512}
            />
          </div>

          {/* Content */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">
              内容（支持 Markdown）
            </label>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="开始写你的博客...&#10;&#10;支持 Markdown 语法：&#10;# 标题&#10;**加粗** *斜体*&#10;- 列表项&#10;> 引用"
              className="min-h-[300px] border-[oklch(0.52_0.09_55/0.1)] font-mono text-sm leading-relaxed resize-y"
            />
          </div>

          {/* Preview */}
          {content.trim() && (
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">预览</label>
              <div className="p-4 rounded-xl bg-secondary/30 prose prose-sm max-w-none">
                <Streamdown>{content}</Streamdown>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
