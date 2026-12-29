import { owner } from "./owner";

const link = "rounded-sm font-medium text-white underline decoration-compilex-red-light underline-offset-4 hover:text-compilex-red-light focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden";

export const OutsideLink = ({ to, children }: { to: string; children: string }) => (
  <a href={to} className={link}>
    {children}
  </a>
);

/** The ways to reach the owner that are filled in, or nothing. */
export function OwnerLines() {
  const { name, email, links } = owner;
  if (!name && !email && links.length === 0) return null;
  return (
    <ul className="space-y-1">
      {name && <li>{name}</li>}
      {email && (
        <li>
          <OutsideLink to={`mailto:${email}`}>{email}</OutsideLink>
        </li>
      )}
      {links.map(({ label, url }) => (
        <li key={url}>
          <OutsideLink to={url}>{label}</OutsideLink>
        </li>
      ))}
    </ul>
  );
}
