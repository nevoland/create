/**
 * A placeholder or marker left in a file once it's set up, which the template doesn't declare.
 */
export interface Leftover {
  /**
   * Number of its line, from 1.
   */
  line: number;
  /**
   * The placeholder, such as `{{titel}}`, or the whole line of the marker.
   */
  text: string;
}
