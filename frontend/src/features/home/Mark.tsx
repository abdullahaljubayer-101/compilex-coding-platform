import { cn } from "@/lib/utils";

const stroke = "[stroke-dasharray:1] transition-[stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none";
const drawn = "[stroke-dashoffset:0] delay-150";
const gone = "[stroke-dashoffset:1]";

/** The X of the name, as the sign of a failed test. It turns into a check mark when the bug is fixed. */
export const Mark = ({ isFixed }: { isFixed: boolean }) => (
  <svg viewBox="0 0 100 100" fill="none" strokeWidth="19" aria-hidden className="ml-[0.12em] inline-block size-[0.72em]">
    <path d="M12 12 88 88" pathLength="1" className={cn("stroke-compilex-red", stroke, isFixed ? gone : drawn)} />
    <path d="M88 12 12 88" pathLength="1" className={cn("stroke-compilex-red", stroke, isFixed ? gone : drawn)} />
    <path d="M6 54 38 84 94 16" pathLength="1" className={cn("stroke-emerald-400", stroke, isFixed ? drawn : gone)} />
  </svg>
);
