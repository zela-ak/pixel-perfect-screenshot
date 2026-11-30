/** The role must come from the authenticated has_role check, never browser storage. */
export function accountDestination(isAdmin: boolean): "/admin" | "/" {
  return isAdmin ? "/admin" : "/";
}