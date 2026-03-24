/**
 * ChatGlowRing — Apple AI 风格聊天窗口炫彩光环
 * TTS 播放时在聊天窗口四周亮起旋转彩色光环
 * 使用 CSS conic-gradient + 动画实现，无需 Canvas
 */
import { useEffect, useRef } from "react";

interface ChatGlowRingProps {
  isPlaying: boolean;
}

export default function ChatGlowRing({ isPlaying }: ChatGlowRingProps) {
  const ringRef = useRef<HTMLDivElement>(null);
  const opacityRef = useRef(0);
  const animRef = useRef<number>(0);
  const angleRef = useRef(0);

  useEffect(() => {
    const el = ringRef.current;
    if (!el) return;

    const tick = () => {
      // 淡入淡出
      const target = isPlaying ? 1 : 0;
      const step = target > opacityRef.current ? 0.05 : 0.03;
      if (Math.abs(opacityRef.current - target) < step) {
        opacityRef.current = target;
      } else {
        opacityRef.current += target > opacityRef.current ? step : -step;
      }

      // 旋转角度
      angleRef.current = (angleRef.current + (isPlaying ? 1.2 : 0.4)) % 360;

      const op = opacityRef.current;
      el.style.opacity = String(op);

      if (op > 0.01) {
        el.style.background = `conic-gradient(
          from ${angleRef.current}deg,
          #FF6B6B,
          #FFA94D,
          #FFD43B,
          #69DB7C,
          #4DABF7,
          #748FFC,
          #9775FA,
          #F783AC,
          #FF6B6B
        )`;
      }

      if (op > 0.01 || isPlaying) {
        animRef.current = requestAnimationFrame(tick);
      } else {
        el.style.opacity = "0";
      }
    };

    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, [isPlaying]);

  return (
    <>
      {/* 旋转彩色光环层（在聊天区域边框外） */}
      <div
        ref={ringRef}
        className="absolute inset-0 rounded-none pointer-events-none z-0"
        style={{
          opacity: 0,
          padding: "3px",
          // 用伪元素技巧：外层彩色，内层遮住中间只留边框
          WebkitMask:
            "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMaskComposite: "xor",
          maskComposite: "exclude",
          filter: "blur(2px) brightness(1.3)",
        }}
      />
      {/* 外层柔和光晕（向外扩散） */}
      <div
        className="absolute pointer-events-none z-0"
        style={{
          inset: "-6px",
          opacity: 0,
          background: `conic-gradient(
            from ${angleRef.current}deg,
            #FF6B6B40,
            #4DABF740,
            #9775FA40,
            #FF6B6B40
          )`,
          filter: "blur(12px)",
          transition: "opacity 0.4s ease",
        }}
      />
    </>
  );
}
