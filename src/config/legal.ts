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

export const LEGAL_LINKS = [
  { to: "/termos", label: "Termos" },
  { to: "/privacidade", label: "Privacidade" },
  { to: "/reembolso", label: "Reembolso" },
  { to: "/contato", label: "Contato" },
] as const;
