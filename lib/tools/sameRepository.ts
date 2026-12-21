import { parseRepository } from "./parseRepository.ts";

/**
 * Tells whether two Git remote addresses point to the same repository, by owner and name, whatever their protocol, case or `.git` suffix.
 */
export function sameRepository(first: string, second: string): boolean {
  const firstName = parseRepository(first)?.toLowerCase();
  return (
    firstName !== undefined &&
    firstName === parseRepository(second)?.toLowerCase()
  );
}
