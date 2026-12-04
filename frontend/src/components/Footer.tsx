export function Footer() {
  return (
    <footer className="border-t border-[#E4E2DC] bg-[#F2F0EA]/60">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-[#112A1F]/65 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <span className="font-serif text-sm font-semibold text-[#112A1F]">
            FreshGuard AI
          </span>
          <span aria-hidden="true">·</span>
          <span>Visual Produce Freshness Classification</span>
        </div>

        <p className="max-w-md leading-relaxed">
          Surface-level visual probability estimates only. Not a food-safety or
          toxicity certification tool.
        </p>
      </div>
    </footer>
  );
}
