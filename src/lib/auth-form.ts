export function passwordLongEnough(password: string): boolean {
  return password.length >= 6;
}

export function passwordsMatch(password: string, confirm: string): boolean {
  return password.length > 0 && password === confirm;
}

export function recoveryRedirectUrl(origin: string): string {
  return `${origin.replace(/\/$/, "")}/auth?mode=recovery`;
}
