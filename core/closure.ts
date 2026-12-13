/**
 * @fileoverview Typed facade for the vendored Closure Library.
 *
 * The closure-library directory stays vendored JavaScript (it is third-party
 * code consumed as-is), so converted TypeScript modules go through this module
 * instead of importing the untyped `goog` object directly. The facade only
 * declares the members that Scratch Blocks actually uses.
 */

import googRuntime from '../closure-library/closure/goog/base.js';

export interface GoogGlobal extends Record<string, unknown> {
  console?: Console;
}

export interface GoogStyle {
  getSize(element: Element): {width: number; height: number};
  [key: string]: unknown;
}

export interface GoogApi {
  global: GoogGlobal;
  inherits(childCtor: Function, parentCtor: Function): void;
  isObject(value: unknown): boolean;
  getMsg(str: string, values?: Record<string, string>): string;
  getMsgOrig(str: string, values?: Record<string, string>): string;
  style: GoogStyle;
  [key: string]: unknown;
}

const goog = googRuntime as unknown as GoogApi;

export default goog;

/**
 * Declare a legacy prototype-based class with TypeScript types. The cast lives
 * in this one helper instead of being repeated in every migrated module.
 */
export function defineClass<Ctor>(ctor: unknown): Ctor {
  return ctor as Ctor;
}

/**
 * `goog.inherits` with a constructor-friendly signature.
 */
export function inherits(child: object, parent: object): void {
  goog.inherits(child as Function, parent as Function);
}
