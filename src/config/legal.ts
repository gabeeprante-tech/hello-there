/**
 * Company data for the legal pages. Replace every bracketed placeholder
 * before publishing. The legal text should be reviewed by a lawyer.
 */
export const LEGAL_NAME = "[RAZÃO SOCIAL OU NOME]";
export const LEGAL_ID = "[CNPJ OU CPF]";
export const SUPPORT_EMAIL = "[E-MAIL DE SUPORTE]";
export const FORUM_CITY = "[CIDADE/UF]";
export const SITE_DOMAIN = "[DOMÍNIO DO SITE]";
export const LAST_UPDATED = "29/12/2026";

/** Flip to true only after the company data is filled and a lawyer has reviewed the pages. */
const LEGAL_PAGES_REQUESTED = false;

const LEGAL_COMPANY_VALUES = [LEGAL_NAME, LEGAL_ID, SUPPORT_EMAIL, FORUM_CITY, SITE_DOMAIN];

export function legalPlaceholdersRemain(values: readonly string[] = LEGAL_COMPANY_VALUES): boolean {
  return values.some((value) => value.includes("["));
}

/** Default false. Stays false while any company placeholder still contains "[". */
export const LEGAL_PAGES_ENABLED = LEGAL_PAGES_REQUESTED && !legalPlaceholdersRemain();

export const LEGAL_PAGE_PATHS = ["/termos", "/privacidade", "/reembolso", "/contato"] as const;

export const LEGAL_LINKS = [
  { to: "/termos", label: "Termos" },
  { to: "/privacidade", label: "Privacidade" },
  { to: "/reembolso", label: "Reembolso" },
  { to: "/contato", label: "Contato" },
] as const;
