/*
 * 熊 Agent — 熊熊图鉴（增强版）
 * 展示所有可用的熊段位、8种角色（含稀有度/技能）和情绪状态
 */
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Crown, Heart, Star, Zap, X, ChevronRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import {
  BEAR_TIERS, BEAR_SKINS, BEAR_EMOTIONS, BEAR_IMAGES,
  RARITY_CONFIG, type BearSkin,
} from "@/lib/bearAssets";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.96 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4 } },
};

/* ────────────────────────────────────────────────────────────────────────── */
/*  Rarity Stars                                                              */
/* ────────────────────────────────────────────────────────────────────────── */

function RarityStars({ rarity }: { rarity: keyof typeof RARITY_CONFIG }) {
  const config = RARITY_CONFIG[rarity];
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: config.stars }).map((_, i) => (
        <Star key={i} className="w-3 h-3 fill-current" style={{ color: config.color }} />
      ))}
      {Array.from({ length: 4 - config.stars }).map((_, i) => (
        <Star key={`e-${i}`} className="w-3 h-3" style={{ color: config.color + "30" }} />
      ))}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  Bear Detail Modal                                                         */
/* ────────────────────────────────────────────────────────────────────────── */

function BearDetailModal({ bear, onClose }: { bear: BearSkin; onClose: () => void }) {
  const rConfig = RARITY_CONFIG[bear.rarity];
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden"
        style={{ border: `2px solid ${rConfig.borderColor}` }}
      >
        {/* Header gradient */}
        <div
          className="relative h-48 flex items-center justify-center overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${bear.themeColor}15, ${bear.themeColor}08)`,
          }}
        >
          {/* Decorative circles */}
          <div className="absolute top-4 left-4 w-20 h-20 rounded-full opacity-10" style={{ background: bear.themeColor }} />
          <div className="absolute bottom-4 right-4 w-16 h-16 rounded-full opacity-10" style={{ background: bear.themeColor }} />

          <motion.img
            src={bear.image}
            alt={bear.name}
            className="w-36 h-36 object-contain relative z-10 drop-shadow-lg"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 3, repeat: Infinity }}
          />

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-3 right-3 p-2 rounded-full bg-white/80 backdrop-blur-sm hover:bg-white transition shadow-sm z-20"
          >
            <X className="w-4 h-4 text-muted-foreground" />
          </button>

          {/* Rarity badge */}
          <div
            className="absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm z-20"
            style={{ background: rConfig.color }}
          >
            {rConfig.label}
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-2xl font-black" style={{ color: "oklch(0.30 0.06 55)" }}>{bear.name}</h2>
            <RarityStars rarity={bear.rarity} />
          </div>

          <div className="flex items-center gap-2 mb-4">
            <span
              className="px-3 py-1 rounded-full text-xs font-bold"
              style={{ background: bear.themeColor + "15", color: bear.themeColor }}
            >
              {bear.personality}
            </span>
            <span className="text-xs text-muted-foreground">
              {bear.type}
            </span>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed mb-5">
            {bear.description}
          </p>

          {/* Skill card */}
          <div
            className="rounded-2xl p-4 flex items-start gap-3"
            style={{ background: `linear-gradient(135deg, ${bear.themeColor}08, ${bear.themeColor}04)` }}
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: bear.themeColor + "15" }}
            >
              <Zap className="w-4 h-4" style={{ color: bear.themeColor }} />
            </div>
            <div>
              <p className="text-xs font-bold mb-0.5" style={{ color: bear.themeColor }}>特殊技能</p>
              <p className="text-sm text-muted-foreground">{bear.skill}</p>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  Bear Card (in grid)                                                       */
/* ────────────────────────────────────────────────────────────────────────── */

function BearCard({ bear, index, onClick }: { bear: BearSkin; index: number; onClick: () => void }) {
  const rConfig = RARITY_CONFIG[bear.rarity];
  const isLegendary = bear.rarity === "legendary";
  const isEpic = bear.rarity === "epic";

  return (
    <motion.div variants={itemVariants}>
      <motion.div
        whileHover={{ scale: 1.03, y: -6 }}
        whileTap={{ scale: 0.98 }}
        onClick={onClick}
        className="bear-card p-5 text-center cursor-pointer relative overflow-hidden group"
        style={{
          border: `2px solid ${rConfig.borderColor}40`,
        }}
      >
        {/* Legendary / Epic glow effect */}
        {(isLegendary || isEpic) && (
          <div
            className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
            style={{
              background: `radial-gradient(circle at 50% 30%, ${rConfig.color}15, transparent 70%)`,
            }}
          />
        )}

        {/* Rarity badge */}
        <div className="absolute top-3 right-3 flex items-center gap-1">
          <span
            className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
            style={{ background: rConfig.color }}
          >
            {rConfig.label}
          </span>
        </div>

        {/* Bear image */}
        <motion.img
          src={bear.image}
          alt={bear.name}
          className="w-28 h-28 mx-auto object-contain mb-4 drop-shadow-md"
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 2.5 + index * 0.3, repeat: Infinity }}
        />

        {/* Stars */}
        <div className="flex justify-center mb-2">
          <RarityStars rarity={bear.rarity} />
        </div>

        {/* Name */}
        <h3 className="font-black text-lg" style={{ color: "oklch(0.30 0.06 55)" }}>{bear.name}</h3>

        {/* Personality tag */}
        <span
          className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold"
          style={{ background: bear.themeColor + "12", color: bear.themeColor }}
        >
          {bear.personality}
        </span>

        {/* Short description */}
        <p className="text-xs text-muted-foreground mt-2 line-clamp-2 leading-relaxed">
          {bear.description}
        </p>

        {/* View detail hint */}
        <div className="mt-3 flex items-center justify-center gap-1 text-[10px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: bear.themeColor }}>
          查看详情 <ChevronRight className="w-3 h-3" />
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  Main Gallery Page                                                         */
/* ────────────────────────────────────────────────────────────────────────── */

export default function BearGallery() {
  const [selectedBear, setSelectedBear] = useState<BearSkin | null>(null);
  const [rarityFilter, setRarityFilter] = useState<string>("all");

  const filteredBears = rarityFilter === "all"
    ? BEAR_SKINS
    : BEAR_SKINS.filter((b) => b.rarity === rarityFilter);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container py-8">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
          <h1 className="text-3xl font-black" style={{ color: "oklch(0.30 0.06 55)" }}>
            熊熊图鉴
          </h1>
          <p className="text-muted-foreground mt-2">
            探索 {BEAR_SKINS.length} 种独特角色、{BEAR_TIERS.length} 个段位和 {BEAR_EMOTIONS.length} 种情绪状态
          </p>
        </motion.div>

        <Tabs defaultValue="bears" className="w-full max-w-5xl mx-auto">
          <TabsList className="grid w-full grid-cols-3 mb-8">
            <TabsTrigger value="bears" className="flex items-center gap-1.5">
              <Heart className="w-4 h-4" /> 角色图鉴
            </TabsTrigger>
            <TabsTrigger value="tiers" className="flex items-center gap-1.5">
              <Crown className="w-4 h-4" /> 段位
            </TabsTrigger>
            <TabsTrigger value="emotions" className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> 情绪
            </TabsTrigger>
          </TabsList>

          {/* Bears — Enhanced */}
          <TabsContent value="bears">
            {/* Rarity filter */}
            <div className="flex items-center gap-2 mb-6 flex-wrap justify-center">
              {[
                { key: "all", label: "全部", color: "oklch(0.52 0.09 55)" },
                { key: "common", label: "普通", color: RARITY_CONFIG.common.color },
                { key: "rare", label: "稀有", color: RARITY_CONFIG.rare.color },
                { key: "epic", label: "史诗", color: RARITY_CONFIG.epic.color },
                { key: "legendary", label: "传说", color: RARITY_CONFIG.legendary.color },
              ].map((f) => (
                <button
                  key={f.key}
                  onClick={() => setRarityFilter(f.key)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                    rarityFilter === f.key
                      ? "text-white shadow-md scale-105"
                      : "bg-secondary text-muted-foreground hover:bg-secondary/80"
                  }`}
                  style={rarityFilter === f.key ? { background: f.color } : {}}
                >
                  {f.label}
                  {f.key !== "all" && (
                    <span className="ml-1 opacity-70">
                      ({BEAR_SKINS.filter(b => f.key === "all" || b.rarity === f.key).length})
                    </span>
                  )}
                </button>
              ))}
            </div>

            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              key={rarityFilter}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
            >
              {filteredBears.map((bear, i) => (
                <BearCard
                  key={bear.type}
                  bear={bear}
                  index={i}
                  onClick={() => setSelectedBear(bear)}
                />
              ))}
            </motion.div>

            {filteredBears.length === 0 && (
              <div className="text-center py-16 text-muted-foreground">
                <p className="text-sm">该稀有度暂无角色</p>
              </div>
            )}
          </TabsContent>

          {/* Tiers */}
          <TabsContent value="tiers">
            <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {BEAR_TIERS.map((tier, i) => (
                <motion.div key={tier.rank} variants={itemVariants}>
                  <motion.div
                    whileHover={{ scale: 1.04, y: -4 }}
                    className="bear-card p-6 text-center h-full flex flex-col items-center"
                  >
                    <motion.img
                      src={tier.image}
                      alt={tier.name}
                      className="w-28 h-28 object-contain mb-4"
                      animate={{ y: [0, -6, 0] }}
                      transition={{ duration: 2.5 + i * 0.3, repeat: Infinity }}
                    />
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold" style={{ background: tier.bgColor, color: tier.color }}>
                        {tier.rank}
                      </span>
                    </div>
                    <h3 className="font-bold text-lg" style={{ color: "oklch(0.30 0.06 55)" }}>{tier.name}</h3>
                    <p className="text-xs text-muted-foreground mt-1 flex-1">{tier.description}</p>
                    <div className="mt-3 text-[10px] font-mono text-muted-foreground">
                      {tier.minExp} EXP 起
                    </div>
                  </motion.div>
                </motion.div>
              ))}
            </motion.div>
          </TabsContent>

          {/* Emotions */}
          <TabsContent value="emotions">
            <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl mx-auto">
              {BEAR_EMOTIONS.map((emotion, i) => (
                <motion.div key={emotion.name} variants={itemVariants}>
                  <motion.div
                    whileHover={{ scale: 1.04, y: -4 }}
                    className="bear-card p-6 flex items-center gap-5"
                  >
                    <motion.img
                      src={emotion.image}
                      alt={emotion.name}
                      className="w-24 h-24 object-contain shrink-0"
                      animate={{ y: [0, -5, 0] }}
                      transition={{ duration: 2 + i * 0.5, repeat: Infinity }}
                    />
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-2xl">{emotion.emoji}</span>
                        <h3 className="font-bold text-lg" style={{ color: "oklch(0.30 0.06 55)" }}>{emotion.name}</h3>
                      </div>
                      <p className="text-sm text-muted-foreground">{emotion.trigger}</p>
                    </div>
                  </motion.div>
                </motion.div>
              ))}
            </motion.div>
          </TabsContent>
        </Tabs>

        {/* Footer hint */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="text-center text-sm text-muted-foreground mt-12"
        >
          通过不断学习和对话，你的小熊将不断进化和成长
        </motion.p>
      </div>

      {/* Bear Detail Modal */}
      <AnimatePresence>
        {selectedBear && (
          <BearDetailModal bear={selectedBear} onClose={() => setSelectedBear(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
