/**
 * Prints what `create` does, and the warnings.
 */
export interface Reporter {
  info(line: string): void;
  warn(line: string): void;
}
