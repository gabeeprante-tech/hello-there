import { Link } from "@tanstack/react-router";

import { LEGAL_LINKS } from "@/config/legal";

export function LegalLinks({ className }: { className?: string }) {
  return (
    <nav className={className} aria-label="Informações legais">
      {/* Lawyer review: the legal copy is a draft until counsel signs off. */}
      {LEGAL_LINKS.map((link, index) => (
        <span key={link.to}>
          {index > 0 && <span aria-hidden="true"> · </span>}
          <Link to={link.to} className="hover:text-fg">
            {link.label}
          </Link>
        </span>
      ))}
    </nav>
  );
}
