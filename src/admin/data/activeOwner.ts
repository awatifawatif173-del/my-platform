/**
 * Active workspace owner — read by the data layer to scope `products` and
 * `orders` queries to the currently-logged-in seller. The AuthContext writes
 * to it on login/switch/logout; the rest of the app never reads it directly.
 *
 * Kept in module scope (not React context) so the data functions stay plain
 * async functions instead of hooks — every page already calls them
 * imperatively.
 */
let activeOwner: string | null = null;

export function setActiveOwner(username: string | null): void {
  activeOwner = username && username.trim() ? username.trim().toLowerCase() : null;
}

export function getActiveOwner(): string | null {
  return activeOwner;
}
