import { owner } from "./owner";

const link = "rounded-sm font-medium text-white underline decoration-compilex-red-light underline-offset-4 hover:text-compilex-red-light focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden";

export const OutsideLink = ({ to, children }: { to: string; children: string }) => (
  <a href={to} className={link}>
    {children}
  </a>
);

export const OwnerEmail = () => <OutsideLink to={`mailto:${owner.email}`}>{owner.email}</OutsideLink>;

export const OwnerLinks = () => (
  <ul className="flex flex-wrap gap-x-6 gap-y-2">
    {owner.links.map(({ label, url }) => (
      <li key={url}>
        <OutsideLink to={url}>{label}</OutsideLink>
      </li>
    ))}
  </ul>
);
