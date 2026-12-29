/** Where the logo, 404, and error actions should send the visitor. */
export function signedInHome(signedIn: boolean): "/app" | "/" {
  return signedIn ? "/app" : "/";
}
