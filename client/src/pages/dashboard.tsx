import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/lib/auth-context";
import { Member, MemberStats, Announcement } from "@/lib/api";
import * as api from "@/lib/api";
import { formatDistanceToNow } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useToast } from "@/hooks/use-toast";
import { 
  Calendar, 
  CreditCard, 
  CheckCircle2, 
  ChevronDown,
  Megaphone
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

function useCountUp(target: number, duration: number = 1000) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (target === 0) { setCount(0); return; }
    const steps = 30;
    const increment = target / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, duration / steps);
    return () => clearInterval(timer);
  }, [target, duration]);
  return count;
}

const MOTIVATIONAL_QUOTES = [
  "The only bad workout is the one that didn't happen.",
  "Your body can stand almost anything. It's your mind that you have to convince.",
  "Success starts with self-discipline.",
  "Don't stop when you're tired. Stop when you're done.",
  "The pain you feel today will be the strength you feel tomorrow.",
  "Push yourself because no one else is going to do it for you.",
  "Train insane or remain the same.",
  "Sweat is just fat crying.",
  "Your only limit is you.",
  "Be stronger than your excuses.",
  "The harder you work, the luckier you get.",
  "Champions train, losers complain."
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] as const }
  }
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: { 
    opacity: 1, 
    scale: 1,
    transition: { duration: 0.4, ease: "easeOut" as const }
  }
};

const confettiParticles = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  color: ['#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#EC4899'][i % 5],
  angle: (i * 30) * (Math.PI / 180),
}));

export default function MemberDashboard() {
  const { user, refreshMember } = useAuth();
  const { toast } = useToast();
  const [isRenewing, setIsRenewing] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState("30");
  const [stats, setStats] = useState<MemberStats | null>(null);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  const member = user as Member;
  
  const daysRemainingCount = useCountUp(Math.max(0, member?.daysRemaining || 0), 1200);
  const streakCount = useCountUp(stats?.currentStreak || 0, 800);
  const totalCheckInsCount = useCountUp(stats?.totalCheckIns || 0, 1000);
  const levelCount = useCountUp(stats?.level || 1, 600);
  
  useEffect(() => {
    if (member?.id) {
      fetchStats();
      fetchAnnouncements();
    }
  }, [member?.id]);

  const fetchStats = async () => {
    if (!member?.id) return;
    setIsLoadingStats(true);
    try {
      const memberStats = await api.getMemberStats(member.id);
      setStats(memberStats);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setIsLoadingStats(false);
    }
  };

  const fetchAnnouncements = async () => {
    try {
      const data = await api.getAnnouncements();
      setAnnouncements(data);
    } catch (error) {
      console.error('Failed to fetch announcements');
    }
  };

  if (!member) return null;

  const isExpired = (member.daysRemaining || 0) <= 0;
  const isWarning = (member.daysRemaining || 0) > 0 && (member.daysRemaining || 0) <= 5;
  const showRenewProminent = (member.daysRemaining || 0) < 10;

  const dailyQuote = useMemo(() => {
    const index = new Date().getDate() % MOTIVATIONAL_QUOTES.length;
    return MOTIVATIONAL_QUOTES[index];
  }, []);

  const currentDate = new Date();
  const formattedDate = currentDate.toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  const handleCheckIn = async () => {
    if (isCheckingIn || isExpired) return;
    
    setIsCheckingIn(true);
    try {
      const result = await api.checkIn(member.id);
      setStats(result.stats);
      setShowSuccess(true);
      
      toast({
        title: "Check-in Successful! 🎉",
        description: "Great job showing up today!",
        className: "bg-green-600 text-white border-none",
      });

      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error: any) {
      if (error.message?.includes('Already checked in')) {
        toast({
          title: "Already Checked In",
          description: "You've already checked in today! Come back tomorrow.",
          className: "bg-blue-600 text-white border-none",
        });
      } else {
        toast({
          variant: "destructive",
          title: "Check-in Failed",
          description: "Unable to check in. Please try again.",
        });
      }
    } finally {
      setIsCheckingIn(false);
    }
  };

  const handleRenew = async () => {
    setIsRenewing(true);
    try {
      await api.addDaysToMember(member.id, parseInt(selectedPlan));
      await refreshMember();
      
      toast({
        title: "Payment Successful",
        description: `Your membership has been extended by ${selectedPlan} days.`,
        className: "bg-green-600 text-white border-none",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Payment Failed",
        description: "Unable to process renewal. Please try again.",
      });
    } finally {
      setIsRenewing(false);
    }
  };

  const getStatusColor = () => {
    if (isExpired) return "text-red-500";
    if (isWarning) return "text-amber-500";
    return "text-emerald-600";
  };

  const getStatusBg = () => {
    if (isExpired) return "bg-red-50 border-red-200 text-red-700";
    if (isWarning) return "bg-amber-50 border-amber-200 text-amber-700";
    return "bg-emerald-50 border-emerald-200 text-emerald-700";
  };

  const getProgressColor = () => {
    if (isExpired) return "bg-red-500";
    if (isWarning) return "bg-amber-500";
    return "bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6]";
  };

  const formatLastCheckIn = () => {
    if (!stats?.lastCheckInDate) return "No check-ins yet";
    const date = new Date(stats.lastCheckInDate);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  };

  return (
    <motion.div 
      className="min-h-screen bg-slate-50/50 pb-8 space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* 1. Header Section */}
      <motion.header variants={cardVariants} className="space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 
              data-testid="text-greeting"
              className="text-3xl md:text-4xl font-bold text-slate-800"
            >
              سڵاو، {member.fullName.split(' ')[0]}
            </h1>
            <p 
              data-testid="text-current-date"
              className="text-slate-500 mt-1"
            >
              {formattedDate}
            </p>
          </div>
          <div 
            data-testid="badge-membership-status"
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border font-semibold text-sm ${getStatusBg()}`}
          >
            <span className={`h-2 w-2 rounded-full ${isExpired ? 'bg-red-500 status-expired' : isWarning ? 'bg-amber-500 status-warning' : 'bg-emerald-500 status-active'}`}></span>
            {isExpired ? "بەسەرچووە" : isWarning ? "بەرەو بەسەرچوون" : "چالاکە"}
          </div>
        </div>
      </motion.header>

      {/* 2. Main Stats Card (Hero) */}
      <motion.div variants={scaleIn}>
        <Card 
          data-testid="card-hero-stats"
          className="rounded-3xl border-none shadow-lg bg-white overflow-hidden floating-card animated-border"
        >
          <CardContent className="p-8 text-center">
            <p className="text-slate-500 uppercase tracking-wide text-sm font-medium mb-2">ڕۆژە ماوەکان</p>
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.5, type: "spring" }}
            >
              <span 
                data-testid="text-days-remaining"
                className={`text-7xl md:text-8xl font-bold count-up ${getStatusColor()}`}
              >
                {daysRemainingCount}
              </span>
            </motion.div>
            <p 
              data-testid="text-membership-type"
              className="text-slate-600 mt-2 font-medium"
            >
              ئەندامێتی {member.membershipType || 'Standard'}
            </p>
            <div className="mt-6 max-w-xs mx-auto">
              <div className="relative">
                <Progress 
                  data-testid="progress-days"
                  value={Math.min(100, Math.max(0, ((member.daysRemaining || 0) / 30) * 100))} 
                  className="h-3 bg-slate-100 rounded-full" 
                  indicatorClassName={`${getProgressColor()} overflow-hidden`} 
                />
                <div className="absolute inset-0 rounded-full overflow-hidden pointer-events-none">
                  <div className="progress-flow h-full w-full"></div>
                </div>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                {Math.round(Math.min(100, Math.max(0, ((member.daysRemaining || 0) / 30) * 100)))}% ی خولی ٣٠ ڕۆژە
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* 3. Check-In Section (Most Important) */}
      <motion.div variants={cardVariants}>
        <Card 
          data-testid="card-checkin"
          className="rounded-3xl border-none shadow-lg bg-white overflow-hidden floating-card animated-border"
        >
          <CardContent className="p-6 space-y-4">
            <div className="relative">
              <AnimatePresence>
                {showSuccess && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 flex items-center justify-center z-10"
                  >
                    {confettiParticles.map((particle) => (
                      <motion.div
                        key={particle.id}
                        initial={{ x: 0, y: 0, opacity: 1 }}
                        animate={{ 
                          x: Math.cos(particle.angle) * 100,
                          y: Math.sin(particle.angle) * 100,
                          opacity: 0
                        }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className="absolute w-3 h-3 rounded-full"
                        style={{ backgroundColor: particle.color }}
                      />
                    ))}
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", damping: 10 }}
                      className="bg-emerald-500 rounded-full p-4"
                    >
                      <CheckCircle2 className="h-12 w-12 text-white" />
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              <Button 
                data-testid="button-checkin"
                onClick={handleCheckIn}
                disabled={isCheckingIn || isExpired || showSuccess}
                className={`w-full h-16 text-xl font-bold rounded-2xl border-none shadow-lg transition-all ${
                  showSuccess 
                    ? 'bg-emerald-500 hover:bg-emerald-500' 
                    : 'bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:shadow-xl hover:scale-[1.02]'
                } ${isExpired ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {isCheckingIn ? (
                  <span className="flex items-center gap-2">
                    <motion.span
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                      className="inline-block w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                    />
                    ناونووس دەکرێت...
                  </span>
                ) : showSuccess ? (
                  "تۆمارکرا! ✓"
                ) : isExpired ? (
                  "ئەندامێتی بەسەرچووە"
                ) : (
                  "ناونووسکردن"
                )}
              </Button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-slate-600">
              <p data-testid="text-last-checkin" className="text-sm">
                <span className="text-slate-400">دواین ناونووسکردن:</span> {formatLastCheckIn()}
              </p>
              {(stats?.currentStreak || 0) > 0 && (
                <p 
                  data-testid="text-streak-display"
                  className="text-sm font-semibold text-orange-500"
                >
                  🔥 {stats?.currentStreak} ڕۆژ بەردەوامی
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* 4. Stats Row (3 small cards) */}
      <motion.div variants={cardVariants} className="grid grid-cols-3 gap-3">
        <Card 
          data-testid="card-stat-streak"
          className="rounded-2xl border-none shadow-md bg-white floating-card"
        >
          <CardContent className="p-4 text-center">
            <span className="text-2xl mb-1 block">🔥</span>
            <span 
              data-testid="text-current-streak"
              className="text-2xl md:text-3xl font-bold text-slate-800 block count-up"
            >
              {isLoadingStats ? '-' : streakCount}
            </span>
            <span className="text-xs text-slate-500 block mt-1">بەردەوامی</span>
          </CardContent>
        </Card>

        <Card 
          data-testid="card-stat-checkins"
          className="rounded-2xl border-none shadow-md bg-white floating-card"
        >
          <CardContent className="p-4 text-center">
            <span className="text-2xl mb-1 block">📍</span>
            <span 
              data-testid="text-total-checkins"
              className="text-2xl md:text-3xl font-bold text-slate-800 block count-up"
            >
              {isLoadingStats ? '-' : totalCheckInsCount}
            </span>
            <span className="text-xs text-slate-500 block mt-1">کۆی سەردانەکان</span>
          </CardContent>
        </Card>

        <Card 
          data-testid="card-stat-xp"
          className="rounded-2xl border-none shadow-md bg-white floating-card"
        >
          <CardContent className="p-4 text-center">
            <span className="text-2xl mb-1 block">⭐</span>
            <span 
              data-testid="text-xp-level"
              className="text-2xl md:text-3xl font-bold text-slate-800 block count-up"
            >
              {isLoadingStats ? '-' : levelCount}
            </span>
            <span className="text-xs text-slate-500 block mt-1">ئاستی XP</span>
          </CardContent>
        </Card>
      </motion.div>

      {/* 5. Daily Motivation Quote */}
      <motion.div variants={cardVariants}>
        <Card 
          data-testid="card-quote"
          className="rounded-2xl border-none shadow-md bg-gradient-to-br from-purple-50 to-blue-50"
        >
          <CardContent className="p-6">
            <p 
              data-testid="text-motivation-quote"
              className="text-lg text-slate-700 italic text-center font-medium"
            >
              "{dailyQuote}"
            </p>
          </CardContent>
        </Card>
      </motion.div>

      {/* 6. Announcements Section */}
      <motion.div variants={cardVariants}>
        <Card 
          data-testid="card-announcements"
          className="rounded-2xl border-none shadow-md bg-white"
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
              <Megaphone className="h-5 w-5 text-[#8B5CF6]" />
              ئاگادارییەکانی هۆڵ
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {announcements.length === 0 ? (
              <p data-testid="text-no-announcements" className="text-slate-500 text-center py-4">
                هیچ ئاگادارییەک نییە
              </p>
            ) : (
              announcements
                .sort((a, b) => {
                  if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
                  return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                })
                .slice(0, 3)
                .map((announcement) => (
                  <div 
                    key={announcement.id}
                    data-testid={`announcement-item-${announcement.id}`}
                    className="p-4 bg-slate-50 rounded-xl border border-slate-100"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-slate-700">{announcement.title}</p>
                      {announcement.isPinned && (
                        <span 
                          data-testid={`badge-pinned-${announcement.id}`}
                          className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium"
                        >
                          پێوەکراو
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 mt-1">{announcement.content}</p>
                    <p className="text-xs text-slate-400 mt-2">
                      {formatDistanceToNow(new Date(announcement.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                ))
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* 7. Membership Details (Collapsible) */}
      <motion.div variants={cardVariants}>
        <Card 
          data-testid="card-membership-details"
          className="rounded-2xl border-none shadow-md bg-white"
        >
          <Collapsible open={detailsOpen} onOpenChange={setDetailsOpen}>
            <CollapsibleTrigger asChild>
              <CardHeader 
                data-testid="button-toggle-details"
                className="cursor-pointer hover:bg-slate-50 transition-colors rounded-t-2xl"
              >
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
                    <Calendar className="h-5 w-5 text-[#8B5CF6]" />
                    زانیاری ئەندامێتی
                  </CardTitle>
                  <motion.div
                    animate={{ rotate: detailsOpen ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ChevronDown className="h-5 w-5 text-slate-400" />
                  </motion.div>
                </div>
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="pt-0 space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-slate-100">
                  <span className="text-sm text-slate-500">بەرواری بەشداریکردن</span>
                  <span data-testid="text-join-date" className="font-medium text-slate-700">{member.joinDate || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-100">
                  <span className="text-sm text-slate-500">دواین پارەدان</span>
                  <span data-testid="text-last-payment" className="font-medium text-slate-700">{member.lastPaymentDate || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-sm text-slate-500">ژمارەی تەلەفۆن</span>
                  <span data-testid="text-phone" className="font-medium text-slate-700">{member.phone || 'N/A'}</span>
                </div>
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>
      </motion.div>

      {/* 8. Renew Button */}
      <motion.div variants={cardVariants}>
        <Dialog>
          <DialogTrigger asChild>
            <Button 
              data-testid="button-renew"
              className={`w-full h-14 text-lg font-bold rounded-2xl border-none shadow-lg transition-all ${
                showRenewProminent 
                  ? 'bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] animate-pulse'
                  : 'bg-slate-800 hover:bg-slate-700'
              }`}
            >
              <CreditCard className="h-5 w-5 mr-2" />
              {showRenewProminent ? 'نوێکردنەوە - ڕۆژەکانت کەم ماون!' : 'نوێکردنەوەی ئەندامێتی'}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">پلانی نوێکردنەوە هەڵبژێرە</DialogTitle>
              <DialogDescription>
                بۆ درێژکردنەوەی ئەندامێتیەکەت پلانێک هەڵبژێرە.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              <RadioGroup value={selectedPlan} onValueChange={setSelectedPlan} className="grid grid-cols-3 gap-3">
                <div className="relative">
                  <RadioGroupItem value="30" id="30" className="peer sr-only" />
                  <Label
                    htmlFor="30"
                    data-testid="plan-30"
                    className="flex flex-col items-center justify-between rounded-xl border-2 border-slate-200 bg-white p-4 hover:bg-slate-50 peer-data-[state=checked]:border-[#8B5CF6] peer-data-[state=checked]:bg-purple-50 cursor-pointer transition-all"
                  >
                    <span className="text-xl font-bold">1 M</span>
                    <span className="text-xs text-slate-500 mt-1">Month</span>
                    <span className="mt-2 text-sm font-bold text-[#8B5CF6]">$50</span>
                  </Label>
                </div>
                <div className="relative">
                  <RadioGroupItem value="90" id="90" className="peer sr-only" />
                  <Label
                    htmlFor="90"
                    data-testid="plan-90"
                    className="flex flex-col items-center justify-between rounded-xl border-2 border-slate-200 bg-white p-4 hover:bg-slate-50 peer-data-[state=checked]:border-[#8B5CF6] peer-data-[state=checked]:bg-purple-50 cursor-pointer transition-all"
                  >
                    <span className="text-xl font-bold">3 M</span>
                    <span className="text-xs text-slate-500 mt-1">Months</span>
                    <span className="mt-2 text-sm font-bold text-[#8B5CF6]">$130</span>
                    <div className="absolute -top-2 right-1/2 translate-x-1/2 bg-emerald-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">SAVE</div>
                  </Label>
                </div>
                <div className="relative">
                  <RadioGroupItem value="180" id="180" className="peer sr-only" />
                  <Label
                    htmlFor="180"
                    data-testid="plan-180"
                    className="flex flex-col items-center justify-between rounded-xl border-2 border-slate-200 bg-white p-4 hover:bg-slate-50 peer-data-[state=checked]:border-[#8B5CF6] peer-data-[state=checked]:bg-purple-50 cursor-pointer transition-all"
                  >
                    <span className="text-xl font-bold">6 M</span>
                    <span className="text-xs text-slate-500 mt-1">Months</span>
                    <span className="mt-2 text-sm font-bold text-[#8B5CF6]">$240</span>
                  </Label>
                </div>
              </RadioGroup>

              <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-white p-2 rounded-lg border border-slate-200">
                    <CreditCard className="h-4 w-4 text-slate-600" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-slate-700">FIB Bank</span>
                    <span className="text-xs text-slate-500">FastPay Integration</span>
                  </div>
                </div>
                <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Secure
                </span>
              </div>
            </div>

            <DialogFooter>
              <Button 
                data-testid="button-confirm-payment"
                className="w-full h-12 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] border-none font-bold"
                onClick={handleRenew}
                disabled={isRenewing}
              >
                {isRenewing ? 'Processing...' : 'Confirm Payment'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </motion.div>
    </motion.div>
  );
}
