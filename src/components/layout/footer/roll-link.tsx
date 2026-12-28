import { SiteLink } from "../page-turn";

type RollLinkProps = Omit<React.ComponentProps<"a">, "href"> & { label: string; href: string };

/** A text link whose letters roll over one after another on hover. */
export function RollLink({ label, href, className = "", ...props }: RollLinkProps) {
  const Tag = /^[#/]/.test(href) ? SiteLink : "a";

  return (
    <Tag {...props} href={href} className={`group/link relative block w-fit py-[0.14em] whitespace-nowrap ${className}`}>
      <span className="sr-only">{label}</span>
      <span aria-hidden className="block overflow-hidden leading-[1.2]">
        {[...label].map((letter, index) => (
          <span
            key={index}
            style={{ transitionDelay: `${index * 18}ms` }}
            className="relative inline-block whitespace-pre transition-transform duration-500 ease-out-expo group-hover/link:-translate-y-full group-focus-visible/link:-translate-y-full motion-reduce:transition-none"
          >
            {letter}
            <span className="absolute top-full left-0">{letter}</span>
          </span>
        ))}
      </span>
    </Tag>
  );
}
