/**
 * QuotaIndicator — 今日剩余使用次数提示组件
 * 显示用户当前功能的每日配额使用情况
 */
import { trpc } from "@/lib/trpc";
import { Zap, Infinity, AlertCircle } from "lucide-react";

type FeatureType = "classroom" | "exam" | "chat" | "course";

const FEATURE_LABELS: Record<FeatureType, string> = {
  classroom: "课堂创建",
  exam: "试卷诊断",
  chat: "AI 对话",
  course: "课程生成",
};

interface QuotaIndicatorProps {
  feature: FeatureType;
  /** compact mode: inline badge style; default: card style */
  compact?: boolean;
  className?: string;
}

export default function QuotaIndicator({ feature, compact = false, className = "" }: QuotaIndicatorProps) {
  const { data, isLoading } = trpc.usage.myQuota.useQuery(undefined, {
    staleTime: 30_000, // cache for 30s to avoid excessive requests
    refetchOnWindowFocus: true,
  });

  if (isLoading || !data) return null;

  const quota = data.quotas[feature];
  if (!quota) return null;

  const { used, limit, remaining } = quota;
  const isUnlimited = limit === -1;
  const isDisabled = limit === 0;
  const isLow = !isUnlimited && !isDisabled && remaining <= Math.ceil(limit * 0.2); // <=20% remaining
  const isExhausted = !isUnlimited && remaining === 0;

  // Don't show indicator for unlimited users (clean UI)
  if (isUnlimited) return null;

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full transition-colors ${className}`}
        style={{
          color: isExhausted || isDisabled
            ? "oklch(0.60 0.20 25)"
            : isLow
            ? "oklch(0.65 0.15 70)"
            : "oklch(0.50 0.10 155)",
          background: isExhausted || isDisabled
            ? "oklch(0.60 0.20 25 / 0.08)"
            : isLow
            ? "oklch(0.65 0.15 70 / 0.08)"
            : "oklch(0.50 0.10 155 / 0.08)",
        }}
      >
        {isDisabled ? (
          <>
            <AlertCircle className="w-3 h-3" />
            功能未开放
          </>
        ) : isExhausted ? (
          <>
            <AlertCircle className="w-3 h-3" />
            今日次数已用完
          </>
        ) : (
          <>
            <Zap className="w-3 h-3" />
            今日剩余 {remaining}/{limit}
          </>
        )}
      </span>
    );
  }

  // Card style
  const percentage = isDisabled ? 0 : limit > 0 ? Math.round((used / limit) * 100) : 0;

  return (
    <div
      className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl border transition-colors ${className}`}
      style={{
        borderColor: isExhausted || isDisabled
          ? "oklch(0.60 0.20 25 / 0.2)"
          : isLow
          ? "oklch(0.65 0.15 70 / 0.2)"
          : "oklch(0.50 0.10 155 / 0.15)",
        background: isExhausted || isDisabled
          ? "oklch(0.60 0.20 25 / 0.04)"
          : isLow
          ? "oklch(0.65 0.15 70 / 0.04)"
          : "oklch(0.50 0.10 155 / 0.03)",
      }}
    >
      {/* Icon */}
      <div
        className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
        style={{
          background: isExhausted || isDisabled
            ? "oklch(0.60 0.20 25 / 0.1)"
            : isLow
            ? "oklch(0.65 0.15 70 / 0.1)"
            : "oklch(0.50 0.10 155 / 0.08)",
        }}
      >
        {isExhausted || isDisabled ? (
          <AlertCircle
            className="w-4 h-4"
            style={{ color: "oklch(0.60 0.20 25)" }}
          />
        ) : (
          <Zap
            className="w-4 h-4"
            style={{
              color: isLow ? "oklch(0.65 0.15 70)" : "oklch(0.50 0.10 155)",
            }}
          />
        )}
      </div>

      {/* Text */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            今日{FEATURE_LABELS[feature]}
          </span>
          <span
            className="text-xs font-semibold"
            style={{
              color: isExhausted || isDisabled
                ? "oklch(0.60 0.20 25)"
                : isLow
                ? "oklch(0.65 0.15 70)"
                : "oklch(0.45 0.08 155)",
            }}
          >
            {isDisabled
              ? "未开放"
              : `${used} / ${limit}`}
          </span>
        </div>

        {/* Progress bar */}
        {!isDisabled && (
          <div className="w-full h-1.5 rounded-full mt-1.5 overflow-hidden"
            style={{ background: "oklch(0.90 0.01 0)" }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(percentage, 100)}%`,
                background: isExhausted
                  ? "oklch(0.60 0.20 25)"
                  : isLow
                  ? "oklch(0.65 0.15 70)"
                  : "oklch(0.50 0.10 155)",
              }}
            />
          </div>
        )}

        {/* Status text */}
        {isDisabled && (
          <p className="text-[10px] mt-1" style={{ color: "oklch(0.60 0.20 25 / 0.8)" }}>
            当前角色暂无此功能权限，请联系管理员升级
          </p>
        )}
        {isExhausted && !isDisabled && (
          <p className="text-[10px] mt-1" style={{ color: "oklch(0.60 0.20 25 / 0.8)" }}>
            今日次数已用完，明天将自动重置
          </p>
        )}
        {isLow && !isExhausted && (
          <p className="text-[10px] mt-1" style={{ color: "oklch(0.65 0.15 70 / 0.8)" }}>
            剩余 {remaining} 次，请合理使用
          </p>
        )}
      </div>
    </div>
  );
}
