import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
}

export function Logo({ className }: LogoProps) {
  return (
    <h1 className={cn("logo-text text-6xl md:text-8xl text-white", className)}>
      P<span className="text-red-300">♥</span>KERL<span className="text-blue-300">♦</span>Y
    </h1>
  );
}
