import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Medal, Crown, Flame, Star, Zap, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth-context";
import { getLeaderboard, type LeaderboardEntry } from "@/lib/api";

type LeaderboardType = "xp" | "streak" | "checkins";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.4, ease: [0.25, 0.1, 0.25, 1] as const }
  }
};

const podiumVariants = {
  hidden: { opacity: 0, scale: 0.8, y: 30 },
  visible: { 
    opacity: 1, 
    scale: 1,
    y: 0,
    transition: { duration: 0.5, type: "spring" as const, damping: 15 }
  }
};

const iconBounce = {
  hidden: { scale: 0, rotate: -180 },
  visible: { 
    scale: 1, 
    rotate: 0,
    transition: { type: "spring" as const, damping: 10, delay: 0.2 }
  }
};

const sparkleVariants = {
  animate: {
    scale: [1, 1.2, 1],
    opacity: [0.5, 1, 0.5],
    transition: { duration: 2, repeat: Infinity, ease: "easeInOut" as const }
  }
};

function SparkleEffect({ color }: { color: string }) {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 rounded-full"
          style={{
            backgroundColor: color,
            top: `${20 + Math.random() * 60}%`,
            left: `${10 + Math.random() * 80}%`,
          }}
          variants={sparkleVariants}
          animate="animate"
          initial={{ opacity: 0 }}
          transition={{ delay: i * 0.3 }}
        />
      ))}
    </div>
  );
}

function getMedalColor(rank: number): { bg: string; text: string; border: string; gradient: string } {
  switch (rank) {
    case 1:
      return { 
        bg: "bg-gradient-to-br from-yellow-100 via-yellow-50 to-amber-100", 
        text: "text-yellow-700", 
        border: "border-yellow-400",
        gradient: "from-yellow-400 via-amber-500 to-yellow-600"
      };
    case 2:
      return { 
        bg: "bg-gradient-to-br from-gray-100 via-slate-50 to-gray-200", 
        text: "text-gray-600", 
        border: "border-gray-400",
        gradient: "from-gray-300 via-slate-400 to-gray-500"
      };
    case 3:
      return { 
        bg: "bg-gradient-to-br from-orange-100 via-amber-50 to-orange-200", 
        text: "text-orange-700", 
        border: "border-orange-400",
        gradient: "from-orange-400 via-amber-600 to-orange-700"
      };
    default:
      return { 
        bg: "bg-white", 
        text: "text-slate-700", 
        border: "border-slate-200",
        gradient: "from-slate-400 to-slate-500"
      };
  }
}

function getRankIcon(rank: number) {
  switch (rank) {
    case 1:
      return <Crown className="h-6 w-6 text-yellow-500" />;
    case 2:
      return <Medal className="h-5 w-5 text-gray-400" />;
    case 3:
      return <Medal className="h-5 w-5 text-orange-600" />;
    default:
      return <span className="text-lg font-bold text-slate-500">#{rank}</span>;
  }
}

function sortLeaderboard(entries: LeaderboardEntry[], type: LeaderboardType): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    switch (type) {
      case "xp":
        return b.totalXp - a.totalXp;
      case "streak":
        return b.currentStreak - a.currentStreak;
      case "checkins":
        return b.totalCheckIns - a.totalCheckIns;
      default:
        return 0;
    }
  });
}

function getStatValue(entry: LeaderboardEntry, type: LeaderboardType): number {
  switch (type) {
    case "xp":
      return entry.totalXp;
    case "streak":
      return entry.currentStreak;
    case "checkins":
      return entry.totalCheckIns;
  }
}

function getStatLabel(type: LeaderboardType): string {
  switch (type) {
    case "xp":
      return "ئەزموون (XP)";
    case "streak":
      return "بەردەوامی";
    case "checkins":
      return "سەردانەکان";
  }
}

function getStatIcon(type: LeaderboardType) {
  switch (type) {
    case "xp":
      return <Zap className="h-4 w-4" />;
    case "streak":
      return <Flame className="h-4 w-4" />;
    case "checkins":
      return <Users className="h-4 w-4" />;
  }
}

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<LeaderboardType>("xp");

  const { data: leaderboard, isLoading, error } = useQuery({
    queryKey: ["leaderboard"],
    queryFn: () => getLeaderboard(50),
  });

  const sortedLeaderboard = leaderboard ? sortLeaderboard(leaderboard, activeTab) : [];
  const top3 = sortedLeaderboard.slice(0, 3);
  const rest = sortedLeaderboard.slice(3, 10);

  const userRank = sortedLeaderboard.findIndex(entry => entry.memberId === user?.id) + 1;

  const tabs: { id: LeaderboardType; label: string; icon: React.ReactNode }[] = [
    { id: "xp", label: "بەرزترین XP", icon: <Zap className="h-4 w-4" /> },
    { id: "streak", label: "باشترین بەردەوامی", icon: <Flame className="h-4 w-4" /> },
    { id: "checkins", label: "زۆرترین سەردان", icon: <Users className="h-4 w-4" /> },
  ];

  return (
    <motion.div
      className="min-h-screen bg-slate-50/50 pb-8 space-y-6"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <motion.header variants={itemVariants} className="space-y-4">
        <div className="flex items-center gap-3">
          <motion.div
            variants={iconBounce}
            className="p-3 rounded-2xl bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] shadow-lg"
          >
            <Trophy className="h-8 w-8 text-white" />
          </motion.div>
          <div>
            <h1 
              data-testid="text-leaderboard-title"
              className="text-3xl md:text-4xl font-bold text-slate-800"
            >
              ڕیزبەندی هۆڵ
            </h1>
            <p className="text-slate-500">کێبڕکێ لەگەڵ هاوڕێکانت بکە</p>
          </div>
        </div>

        <div 
          data-testid="tabs-leaderboard-type"
          className="flex gap-2 p-1 bg-white rounded-2xl shadow-sm border border-slate-100"
        >
          {tabs.map((tab) => (
            <Button
              key={tab.id}
              data-testid={`tab-${tab.id}`}
              variant={activeTab === tab.id ? "default" : "ghost"}
              className={`flex-1 gap-2 rounded-xl transition-all ${
                activeTab === tab.id 
                  ? "bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] text-white shadow-md" 
                  : "text-slate-600 hover:text-slate-800"
              }`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}
              <span className="hidden sm:inline">{tab.label}</span>
            </Button>
          ))}
        </div>
      </motion.header>

      {userRank > 0 && userRank <= 50 && (
        <motion.div variants={itemVariants}>
          <Card 
            data-testid="card-user-rank"
            className="rounded-2xl border-2 border-[#8B5CF6]/30 shadow-md bg-gradient-to-r from-purple-50 to-blue-50"
          >
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] flex items-center justify-center">
                  <Star className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">ڕیزبەندی ئێستات</p>
                  <p 
                    data-testid="text-user-rank"
                    className="text-xl font-bold text-slate-800"
                  >
                    #{userRank} لە {sortedLeaderboard.length}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-500">{getStatLabel(activeTab)}</p>
                <p 
                  data-testid="text-user-stat"
                  className="text-xl font-bold text-[#8B5CF6]"
                >
                  {sortedLeaderboard[userRank - 1] ? getStatValue(sortedLeaderboard[userRank - 1], activeTab) : 0}
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-40 rounded-2xl" />
            ))}
          </div>
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <Card 
          data-testid="card-error"
          className="rounded-2xl border-none shadow-md bg-red-50"
        >
          <CardContent className="p-6 text-center text-red-600">
            <p>کێشەیەک ڕوویدا لە بارکردنی ڕیزبەندی. تکایە دووبارە هەوڵ بدەرەوە.</p>
          </CardContent>
        </Card>
      ) : sortedLeaderboard.length === 0 ? (
        <Card 
          data-testid="card-empty"
          className="rounded-2xl border-none shadow-md bg-white"
        >
          <CardContent className="p-12 text-center">
            <Trophy className="h-16 w-16 text-slate-300 mx-auto mb-4" />
            <p className="text-xl font-semibold text-slate-600">هیچ تۆمارێک نییە</p>
            <p className="text-slate-400">ببەرە یەکەم کەس کە ناوی تۆمار بکات و XP بەدەست بهێنێت!</p>
          </CardContent>
        </Card>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial="hidden"
            animate="visible"
            exit="hidden"
            variants={containerVariants}
            className="space-y-4"
          >
            <div 
              data-testid="podium-top3"
              className="grid grid-cols-3 gap-3"
            >
              {[1, 0, 2].map((index, displayIndex) => {
                const entry = top3[index];
                if (!entry) return <div key={displayIndex} />;
                
                const rank = index + 1;
                const colors = getMedalColor(rank);
                const isCurrentUser = entry.memberId === user?.id;
                const statValue = getStatValue(entry, activeTab);

                return (
                  <motion.div
                    key={entry.memberId}
                    variants={podiumVariants}
                    data-testid={`podium-entry-${rank}`}
                    className={`${displayIndex === 1 ? "row-span-1 -mt-4" : ""}`}
                  >
                    <Card 
                      className={`relative rounded-2xl border-2 overflow-hidden floating-card ${colors.bg} ${colors.border} ${
                        isCurrentUser ? "ring-2 ring-[#8B5CF6] ring-offset-2" : ""
                      } ${rank === 1 ? "shadow-xl" : "shadow-lg"}`}
                    >
                      {rank === 1 && <SparkleEffect color="#FFD700" />}
                      
                      <CardContent className={`p-4 text-center ${rank === 1 ? "py-6" : "py-4"}`}>
                        <motion.div 
                          variants={iconBounce}
                          className="flex justify-center mb-2"
                        >
                          {rank === 1 ? (
                            <div className="relative">
                              <div className={`absolute inset-0 bg-gradient-to-r ${colors.gradient} blur-lg opacity-50`} />
                              <Crown className="h-10 w-10 text-yellow-500 relative z-10" />
                            </div>
                          ) : (
                            <Medal className={`h-8 w-8 ${rank === 2 ? "text-gray-400" : "text-orange-600"}`} />
                          )}
                        </motion.div>
                        
                        <p 
                          data-testid={`text-name-${rank}`}
                          className={`font-bold truncate ${rank === 1 ? "text-lg" : "text-base"} ${colors.text}`}
                        >
                          {entry.fullName.split(' ')[0]}
                        </p>
                        
                        <div className={`mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/70 ${colors.text}`}>
                          {getStatIcon(activeTab)}
                          <span 
                            data-testid={`text-stat-${rank}`}
                            className="font-bold"
                          >
                            {statValue}
                          </span>
                        </div>
                        
                        <div className="mt-2 flex items-center justify-center gap-2 text-xs text-slate-500">
                          <span>ئاستی {entry.level}</span>
                          {entry.currentStreak > 0 && (
                            <span className="flex items-center gap-0.5">
                              <Flame className="h-3 w-3 text-orange-500" />
                              {entry.currentStreak}
                            </span>
                          )}
                        </div>
                        
                        {isCurrentUser && (
                          <div className="mt-2">
                            <span className="text-xs bg-[#8B5CF6] text-white px-2 py-0.5 rounded-full">
                              تۆ
                            </span>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>

            <div 
              data-testid="list-remaining"
              className="space-y-2"
            >
              {rest.map((entry, index) => {
                const rank = index + 4;
                const isCurrentUser = entry.memberId === user?.id;
                const statValue = getStatValue(entry, activeTab);

                return (
                  <motion.div
                    key={entry.memberId}
                    variants={itemVariants}
                    data-testid={`list-entry-${rank}`}
                  >
                    <Card 
                      className={`rounded-xl border-none shadow-sm hover:shadow-md transition-shadow ${
                        isCurrentUser 
                          ? "bg-gradient-to-r from-purple-50 to-blue-50 ring-2 ring-[#8B5CF6]/30" 
                          : "bg-white"
                      }`}
                    >
                      <CardContent className="p-4 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-600">
                            {rank}
                          </div>
                          <div>
                            <p 
                              data-testid={`text-name-${rank}`}
                              className="font-semibold text-slate-800"
                            >
                              {entry.fullName}
                              {isCurrentUser && (
                                <span className="ml-2 text-xs bg-[#8B5CF6] text-white px-2 py-0.5 rounded-full">
                                  تۆ
                                </span>
                              )}
                            </p>
                            <div className="flex items-center gap-3 text-sm text-slate-500">
                              <span className="flex items-center gap-1">
                                <Star className="h-3 w-3" />
                                ئاستی {entry.level}
                              </span>
                              {entry.currentStreak > 0 && (
                                <span className="flex items-center gap-1">
                                  <Flame className="h-3 w-3 text-orange-500" />
                                  {entry.currentStreak} بەردەوامی
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2 text-right">
                          <div className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                            {getStatIcon(activeTab)}
                            <span data-testid={`text-stat-${rank}`}>{statValue}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </motion.div>
  );
}
