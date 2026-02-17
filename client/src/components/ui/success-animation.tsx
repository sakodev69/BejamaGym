import { cn } from "@/lib/utils";

interface SuccessAnimationProps {
  size?: number;
  className?: string;
  strokeWidth?: number;
}

export function SuccessAnimation({ 
  size = 48, 
  className,
  strokeWidth = 3 
}: SuccessAnimationProps) {
  return (
    <div className={cn("inline-flex items-center justify-center success-burst", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          cx="12"
          cy="12"
          r="10"
          stroke="rgb(34, 197, 94)"
          strokeWidth={strokeWidth}
          fill="rgba(34, 197, 94, 0.1)"
        />
        <path
          d="M8 12l3 3 5-6"
          stroke="rgb(34, 197, 94)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="checkmark-animated"
        />
      </svg>
    </div>
  );
}
