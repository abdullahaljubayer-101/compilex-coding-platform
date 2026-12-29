import type { Picture } from "@compilex/shared";
import { CircleCheck, CircleX } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Small pages next to each other, mostly a bad and a good one. */
export const Pictures = ({ pictures }: { pictures: Picture[] }) => (
  <div className={cn("grid items-start gap-4", pictures.length > 1 && "sm:grid-cols-2")}>
    {pictures.map((picture) => (
      <Frame key={picture.caption} picture={picture} />
    ))}
  </div>
);

const verdicts = {
  good: { Icon: CircleCheck, text: "Better", color: "text-emerald-300" },
  bad: { Icon: CircleX, text: "Not good", color: "text-[#ff9aab]" },
};

function Frame({ picture: { verdict, caption, description, html, css, isLive } }: { picture: Picture }) {
  const { Icon, text, color } = verdict ? verdicts[verdict] : {};
  return (
    <figure className="min-w-0 space-y-2">
      {isLive ? (
        <SmallPage html={html} css={css} />
      ) : (
        <>
          <p className="sr-only">Picture: {description}</p>
          {/* Nobody can click here, and a screen reader gets the text above in its place. */}
          <div aria-hidden inert>
            <SmallPage html={html} css={css} />
          </div>
        </>
      )}
      <figcaption className="text-sm leading-6 text-gray-300">
        {Icon && (
          <span className={cn("mr-2 inline-flex items-center gap-1.5 font-medium", color)}>
            <Icon className="size-4" aria-hidden /> {text}:
          </span>
        )}
        {caption}
      </figcaption>
    </figure>
  );
}

/**
 * The page lives in a shadow root, so its styles and ours do not touch each other. The security headers allow styles
 * there, because they come as an object and not as a tag. The HTML is our own, from the files of the lessons.
 */
function SmallPage({ html, css }: { html: string; css: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = host.current!.shadowRoot ?? host.current!.attachShadow({ mode: "open" });
    const styles = new CSSStyleSheet();
    styles.replaceSync(css);
    root.adoptedStyleSheets = [styles];
    root.innerHTML = `<div class="page">${html}</div>`;
  }, [html, css]);
  return <div ref={host} className="overflow-hidden rounded-md border border-compilex-gray-light" />;
}
