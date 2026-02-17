import { forwardRef, useState } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

interface PremiumButtonProps extends Omit<HTMLMotionProps<"button">, "size"> {
  isLoading?: boolean;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}

export const PremiumButton = forwardRef<HTMLButtonElement, PremiumButtonProps>(
  ({ className, isLoading, variant = "primary", size = "md", children, onClick, ...props }, ref) => {
    const [ripples, setRipples] = useState<{ x: number; y: number; id: number }[]>([]);

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const id = Date.now();
      
      setRipples(prev => [...prev, { x, y, id }]);
      setTimeout(() => setRipples(prev => prev.filter(r => r.id !== id)), 600);
      
      onClick?.(e);
    };

    const sizeClasses = {
      sm: "h-9 px-4 text-sm",
      md: "h-11 px-6 text-base",
      lg: "h-14 px-8 text-lg",
    };

    const variantClasses = {
      primary: "premium-button-gradient text-white",
      secondary: "bg-white/10 backdrop-blur-sm border border-white/20 text-foreground hover:bg-white/20",
      ghost: "bg-transparent text-foreground hover:bg-white/10",
    };

    return (
      <motion.button
        ref={ref}
        className={cn(
          "relative overflow-hidden rounded-xl font-semibold transition-all duration-300",
          "focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:ring-offset-2",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          sizeClasses[size],
          variantClasses[variant],
          className
        )}
        whileHover={{ y: -2, boxShadow: "0 10px 40px -10px rgba(139, 92, 246, 0.5)" }}
        whileTap={{ scale: 0.98 }}
        onClick={handleClick}
        {...props}
      >
        {/* Animated shine effect */}
        <span className="absolute inset-0 premium-button-shine" />
        
        {/* Ripple effects */}
        {ripples.map(ripple => (
          <span
            key={ripple.id}
            className="absolute rounded-full bg-white/30 animate-ripple"
            style={{
              left: ripple.x - 50,
              top: ripple.y - 50,
              width: 100,
              height: 100,
            }}
          />
        ))}
        
        {/* Content */}
        <span className="relative z-10 flex items-center justify-center gap-2">
          {isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            children
          )}
        </span>
      </motion.button>
    );
  }
);

PremiumButton.displayName = "PremiumButton";
