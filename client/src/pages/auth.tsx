import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dumbbell, Lock, User, Loader2, Phone, Mail, Clock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const AnimatedBackground = () => {
  return (
    <div className="fixed inset-0 overflow-hidden bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900">
      <div className="absolute inset-0 bg-grid-pattern opacity-[0.02]" />
      
      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="orb orb-3" />
      
      <div className="pulse-ring pulse-ring-1" />
      <div className="pulse-ring pulse-ring-2" />
      <div className="pulse-ring pulse-ring-3" />
      
      <div className="floating-line floating-line-1" />
      <div className="floating-line floating-line-2" />
      <div className="floating-line floating-line-3" />
      
      <div className="glow-spot glow-spot-1" />
      <div className="glow-spot glow-spot-2" />
    </div>
  );
};

const LogoAnimation = () => {
  return (
    <motion.div 
      className="flex flex-col items-center gap-5"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        className="p-5 rounded-2xl relative logo-glow-pulse"
        style={{ 
          background: "linear-gradient(135deg, #8B5CF6 0%, #3B82F6 100%)",
        }}
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ 
          type: "spring",
          stiffness: 200,
          damping: 15,
          delay: 0.2 
        }}
      >
        <Dumbbell className="h-12 w-12 text-white" />
      </motion.div>
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.5 }}
      >
        <h1 className="font-display font-bold text-4xl md:text-5xl tracking-tight text-white text-center">
          BEJAMA <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400">GYM</span>
        </h1>
      </motion.div>
      
      <motion.p
        className="text-white/60 text-center max-w-md text-sm md:text-base"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.5 }}
      >
        پۆرتێڵی ئەندامان — چاودێری بەرەوپێشچوونەکانت بکە، ناوت تۆمار بکە و بەردەوام بە
      </motion.p>
    </motion.div>
  );
};

export default function AuthPage() {
  const { login, isLoading } = useAuth();
  const { toast } = useToast();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [hasError, setHasError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasError(false);
    try {
      await login(username, password);
    } catch (error: any) {
      setHasError(true);
      toast({
        variant: "destructive",
        title: "چوونەژوورەوە سەرکەوتوو نەبوو",
        description: error?.message || "زانیارییەکان هەڵەن. تکایە دووبارە هەوڵ بدەرەوە.",
      });
      setTimeout(() => setHasError(false), 600);
    }
  };

  const handleDemoLogin = (role: 'admin' | 'member') => {
    if (role === 'admin') {
      setUsername('admin');
      setPassword('1234');
    } else {
      setUsername('john_doe');
      setPassword('password');
    }
  };

  const shakeAnimation = {
    x: hasError ? [0, -10, 10, -10, 10, -5, 5, 0] : 0,
    transition: { duration: 0.5 }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-start relative overflow-hidden">
      <AnimatedBackground />
      
      <div className="relative z-20 w-full max-w-md px-4 py-8 md:py-12 flex flex-col items-center gap-8 md:gap-10">
        <div className="pt-4 md:pt-8">
          <LogoAnimation />
        </div>
        
        <motion.div
          className="w-full"
          initial={{ opacity: 0, y: 60, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            type: "spring",
            stiffness: 100,
            damping: 20,
            delay: 0.6,
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div animate={shakeAnimation}>
              <div className="login-card rounded-2xl overflow-hidden">
                <div className="p-6 md:p-8">
                  <h2 className="text-xl font-display font-semibold text-white mb-6 text-center">
                    بچۆ ناو هەژمارەکەت
                  </h2>
                  
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="username" className="text-white/70 text-sm">ناوی بەکارهێنەر</Label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-3 h-4 w-4 text-white/40" />
                        <Input
                          id="username"
                          data-testid="input-username"
                          placeholder="ناوی بەکارهێنەرەکەت بنووسە"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          className="pl-10 h-11 bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-purple-500/50 focus:ring-purple-500/20 rounded-xl transition-all"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="password" className="text-white/70 text-sm">وشەی تێپەڕ</Label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-3 h-4 w-4 text-white/40" />
                        <Input
                          id="password"
                          data-testid="input-password"
                          type="password"
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="pl-10 h-11 bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-purple-500/50 focus:ring-purple-500/20 rounded-xl transition-all"
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      data-testid="button-sign-in"
                      className="w-full h-11 text-sm font-semibold text-white border-0 rounded-xl transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-purple-500/25 signin-button"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <span className="flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          دەچێتە ژوورەوە...
                        </span>
                      ) : (
                        "چوونەژوورەوە"
                      )}
                    </Button>
                  </form>

                  <div className="mt-6 pt-5 border-t border-white/10">
                    <p className="text-[10px] text-center text-white/40 mb-3 uppercase tracking-wider font-medium">
                      چوونەژوورەوەی خێرا (دیمۆ)
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        data-testid="button-demo-member"
                        className="w-full text-xs h-9 bg-white/5 border-white/10 text-white/70 hover:bg-white/10 hover:text-white hover:border-white/20 rounded-lg transition-all"
                        onClick={() => handleDemoLogin('member')}
                      >
                        ئەندام
                      </Button>
                      <Button
                        variant="outline"
                        data-testid="button-demo-admin"
                        className="w-full text-xs h-9 bg-white/5 border-white/10 text-white/70 hover:bg-white/10 hover:text-white hover:border-white/20 rounded-lg transition-all"
                        onClick={() => handleDemoLogin('admin')}
                      >
                        ئەدمین
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </motion.div>

        <motion.div
          className="w-full"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 0.5 }}
        >
          <div className="info-card rounded-xl p-4">
            <h3 className="font-display font-medium text-white text-sm mb-2 flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-purple-400" />
              زانیاری ئەندامێتی
            </h3>
            <ul className="text-[11px] text-white/50 space-y-1">
              <li>• کاتەکانی هۆڵ: ٥:٠٠ بەیانی – ١١:٠٠ شەو ڕۆژانە</li>
              <li>• ناونووسکردن لە پێشوازی پێویستە لە کاتی هەر سەردانێکدا</li>
              <li>• نوێکردنەوە لە ڕێگەی ئۆنلاینەوە بەردەستە دوای چوونەژوورەوە</li>
            </ul>
          </div>
        </motion.div>

        <motion.div
          className="text-center pb-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2, duration: 0.5 }}
        >
          <p className="text-[10px] text-white/40 mb-1.5">پێویستت بە یارمەتییە؟ پەیوەندی بە پشتیوانی بکە</p>
          <div className="flex items-center justify-center gap-3 text-[10px] text-white/50">
            <a
              href="tel:+9647701234567"
              data-testid="link-phone"
              className="flex items-center gap-1 hover:text-purple-400 transition-colors"
            >
              <Phone className="h-3 w-3" />
              +964 770 123 4567
            </a>
            <span className="text-white/20">|</span>
            <a
              href="mailto:support@bejamagym.com"
              data-testid="link-email"
              className="flex items-center gap-1 hover:text-cyan-400 transition-colors"
            >
              <Mail className="h-3 w-3" />
              support@bejamagym.com
            </a>
          </div>
          <p className="text-[9px] text-white/25 mt-3">
            © ٢٠٢٤ BEJAMA GYM. هەموو مافەکان پارێزراوە.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
