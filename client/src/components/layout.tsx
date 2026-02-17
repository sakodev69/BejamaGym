import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { Link, useLocation } from "wouter";
import { Dumbbell, LogOut, LayoutDashboard, Shield, Menu, Sun, Moon, Trophy, Target, Scale, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // If no user, show a simple centering layout for auth
  if (!user) {
    return <main className="min-h-screen w-full bg-background text-foreground">{children}</main>;
  }

  const NavButton = ({ href, isActive, children }: { href: string; isActive: boolean; children: React.ReactNode }) => (
    <Link href={href}>
      <motion.div
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.98 }}
        transition={{ type: "spring", stiffness: 400, damping: 17 }}
      >
        <Button 
          variant={isActive ? 'secondary' : 'ghost'} 
          className={`justify-start md:justify-center font-display nav-item-glow ${isActive ? 'nav-active' : ''}`}
        >
          {children}
        </Button>
      </motion.div>
    </Link>
  );

  const NavContent = () => (
    <>
      <div className="flex flex-col md:flex-row gap-1 md:items-center">
        {user.role === 'admin' ? (
          <>
            <NavButton href="/admin" isActive={location === '/admin'}>
              <Shield className="h-4 w-4 mr-2" />
              Admin Console
            </NavButton>
          </>
        ) : (
          <>
            <NavButton href="/dashboard" isActive={location === '/dashboard'}>
              <LayoutDashboard className="h-4 w-4 mr-2" />
              سەرەتا
            </NavButton>
            <NavButton href="/workouts" isActive={location === '/workouts'}>
              <ClipboardList className="h-4 w-4 mr-2" />
              ڕاهێنانەکان
            </NavButton>
            <NavButton href="/records" isActive={location === '/records'}>
              <Target className="h-4 w-4 mr-2" />
              تۆمارەکان
            </NavButton>
            <NavButton href="/progress" isActive={location === '/progress'}>
              <Scale className="h-4 w-4 mr-2" />
              بەرەوپێشچوون
            </NavButton>
            <NavButton href="/leaderboard" isActive={location === '/leaderboard'}>
              <Trophy className="h-4 w-4 mr-2" />
              ڕیزبەندی
            </NavButton>
          </>
        )}
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 w-full border-b premium-header">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <motion.div 
            className="flex items-center gap-2 cursor-pointer"
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 400, damping: 17 }}
          >
            <div className="bg-primary text-white p-1.5 rounded-lg logo-pulse">
              <motion.div
                whileHover={{ rotate: 15 }}
                transition={{ type: "spring", stiffness: 300, damping: 10 }}
              >
                <Dumbbell className="h-5 w-5" />
              </motion.div>
            </div>
            <span className="font-display font-bold text-xl tracking-tight text-foreground logo-glow">
              BEJAMA <span className="text-primary">GYM</span>
            </span>
          </motion.div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6">
            <NavContent />
          </nav>

          {/* User Profile & Actions */}
          <div className="hidden md:flex items-center gap-4">
            <Button 
              variant="outline" 
              size="icon" 
              onClick={toggleTheme} 
              title={theme === 'dark' ? 'گۆڕین بۆ مۆدی ڕووناک' : 'گۆڕین بۆ مۆدی تاریک'}
              className="transition-all duration-300"
              data-testid="button-theme-toggle"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 transition-transform duration-300" />
              ) : (
                <Moon className="h-4 w-4 transition-transform duration-300" />
              )}
            </Button>
            <div className="flex items-center gap-3 px-3 py-1.5 rounded-full bg-secondary/50 border border-border">
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                {user.fullName.charAt(0)}
              </div>
              <div className="flex flex-col text-sm">
                <span className="font-semibold leading-none">{user.fullName}</span>
                <span className="text-xs text-muted-foreground capitalize">{user.role === 'admin' ? 'بەڕێوەبەر' : 'ئەندام'}</span>
              </div>
            </div>
            <Button variant="outline" size="icon" onClick={logout} title="دەرچوون">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>

          {/* Mobile Menu Toggle */}
          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] sm:w-[400px]">
              <div className="flex flex-col h-full mt-6 space-y-6">
                <div className="flex items-center gap-3 px-2">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">
                    {user.fullName.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold">{user.fullName}</p>
                    <p className="text-sm text-muted-foreground capitalize">{user.role === 'admin' ? 'بەڕێوەبەر' : 'ئەندام'}</p>
                  </div>
                </div>
                
                <div className="flex flex-col space-y-2">
                  <NavContent />
                </div>

                <div className="mt-auto border-t pt-6 space-y-3">
                  <Button 
                    variant="outline" 
                    className="w-full justify-start transition-all duration-300" 
                    onClick={toggleTheme}
                    data-testid="button-theme-toggle-mobile"
                  >
                    {theme === 'dark' ? (
                      <Sun className="h-4 w-4 mr-2" />
                    ) : (
                      <Moon className="h-4 w-4 mr-2" />
                    )}
                    {theme === 'dark' ? 'مۆدی ڕووناک' : 'مۆدی تاریک'}
                  </Button>
                  <Button variant="destructive" className="w-full justify-start" onClick={logout}>
                    <LogOut className="h-4 w-4 mr-2" />
                    دەرچوون
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {/* Main Content */}
      <AnimatePresence mode="wait">
        <motion.main 
          key={location}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          className="flex-1 container mx-auto px-4 py-8 max-w-7xl"
        >
          {children}
        </motion.main>
      </AnimatePresence>
      
      <footer className="border-t bg-background py-6 mt-auto">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} BEJAMA GYM. هەموو مافەکان پارێزراوە. • بەڕێوەبردنی وەرزشی پرۆفیشناڵ
        </div>
      </footer>
    </div>
  );
}
