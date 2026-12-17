import { Sparkles } from "lucide-react";

export default function BrandLogo({ subtitle }: { subtitle?: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-bg shadow-[0_0_16px_rgba(77,216,246,0.4)]">
        <Sparkles size={20} />
      </div>
      <div className="leading-tight">
        <h1 className="text-2xl font-bold text-heading">BiarPinter</h1>
        {subtitle && <p className="text-[10px] tracking-widest text-muted">{subtitle}</p>}
      </div>
    </div>
  );
}