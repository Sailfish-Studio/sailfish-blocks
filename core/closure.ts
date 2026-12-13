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

export interface GoogSize {
  width: number;
  height: number;
}

export interface GoogCoordinate {
  x: number;
  y: number;
}

export interface GoogMath {
  Size: new (width: number, height: number) => GoogSize;
  Coordinate: {
    new (x: number, y: number): GoogCoordinate;
    equals(a: GoogCoordinate | null | undefined, b: GoogCoordinate | null | undefined): boolean;
  };
  [key: string]: unknown;
}

export interface GoogDom {
  removeNode(node: Node | null): void;
  createDom(tagName: string): Element;
  removeChildren(node: Node): void;
  [key: string]: unknown;
}

export interface GoogStyle {
  getSize(element: Element): GoogSize;
  [key: string]: unknown;
}

export interface GoogMenu {
  setRightToLeft(rightToLeft: boolean): void;
  render(container: Element): void;
  getElement(): HTMLElement;
  addChild(child: unknown, opt_render?: boolean): void;
  setAllowAutoFocus(allow: boolean): void;
  [key: string]: unknown;
}

export interface GoogMenuItem {
  setRightToLeft(rightToLeft: boolean): void;
  setValue(value: unknown): void;
  setCheckable(checkable: boolean): void;
  setChecked(checked: boolean): void;
  getValue(): unknown;
  [key: string]: unknown;
}

export interface GoogComponent {
  EventType: {ACTION: string; [key: string]: unknown};
  [key: string]: unknown;
}

export interface GoogEvents {
  listen(target: unknown, type: string, listener: Function): void;
  [key: string]: unknown;
}

export interface GoogUi {
  Menu: new () => GoogMenu;
  MenuItem: new (content: unknown) => GoogMenuItem;
  Component: GoogComponent;
  [key: string]: unknown;
}

export interface GoogAsserts {
  assert(value: unknown, message: string, ...args: unknown[]): void;
  assertFunction(value: unknown, message: string, ...args: unknown[]): void;
  assertArray(value: unknown, message: string, ...args: unknown[]): void;
  assertString(value: unknown, message: string, ...args: unknown[]): void;
  fail(message: string, ...args: unknown[]): never;
  [key: string]: unknown;
}

export interface GoogApi {
  global: GoogGlobal;
  inherits(childCtor: Function, parentCtor: Function): void;
  isObject(value: unknown): boolean;
  getMsg(str: string, values?: Record<string, string>): string;
  getMsgOrig(str: string, values?: Record<string, string>): string;
  style: GoogStyle;
  math: GoogMath;
  ui: GoogUi;
  events: GoogEvents;
  isArray(value: unknown): value is unknown[];
  isFunction(value: unknown): boolean;
  isString(value: unknown): value is string;
  asserts: GoogAsserts;
  dom: GoogDom;
  userAgent: Record<string, unknown>;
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
