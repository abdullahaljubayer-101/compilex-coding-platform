import { lazy, Suspense } from "react";
import { Fallback } from "@/components/Fallback";
import { useToast } from "@/hooks/use-toast";

const Toaster = lazy(() => import("@/components/ui/toaster").then(({ Toaster }) => ({ default: Toaster })));

/** Short messages at the edge of the screen. They are rare, so their code comes with the first one. */
export function Toasts() {
  const { toasts } = useToast();
  if (toasts.length === 0) return null;
  return (
    <Fallback instead={null}>
      <Suspense>
        <Toaster />
      </Suspense>
    </Fallback>
  );
}
