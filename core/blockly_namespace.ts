/**
 * @fileoverview The object that everything in Blockly is defined on. Every
 * file imports it instead of using a global Blockly variable.
 *
 * The namespace is typed incrementally as the legacy modules are migrated to
 * TypeScript. Members that are not typed yet fall back to `unknown` through the
 * index signature, so converted modules must narrow them explicitly.
 */

export interface ScratchMsgsApi {
  locales: Record<string, Record<string, string>>;
  currentLocale_: string;
  setLocale(locale: string): void;
  /** Load the message catalog for a locale on demand (English is always loaded). */
  loadLocale(locale: string): Promise<boolean>;
  translate(msgId: string, defaultMsg: string, useLocale?: string): string;
  [key: string]: unknown;
}

export type BlocksApi = Record<string, unknown>;

export interface ColourCategory {
  primary: string;
  secondary: string;
  tertiary: string;
  quaternary: string;
  [key: string]: string;
}

export type ColourValue =
  | ColourCategory
  | string
  | number
  | ((colours: unknown) => void)
  | undefined;

export interface ColoursApi {
  overrideColours?(colours: unknown): void;
  motion: ColourCategory;
  looks: ColourCategory;
  sounds: ColourCategory;
  control: ColourCategory;
  event: ColourCategory;
  sensing: ColourCategory;
  pen: ColourCategory;
  operators: ColourCategory;
  data: ColourCategory;
  dataLists?: ColourCategory;
  more: ColourCategory;
  math?: ColourCategory;
  colour?: ColourCategory;
  text: string;
  textField: string;
  textFieldText: string;
  [key: string]: ColourValue;
}

import type {BlockLike, FieldBaseInstance, SvgElementWithTooltip, WorkspaceLike} from './types.ts';

export interface FieldTextInputPrototype extends FieldBaseInstance {
  showEditor_(...args: unknown[]): void;
  resizeEditor_(): void;
  validate_(): void;
  getAbsoluteXY_(): {x: number; y: number};
  useTouchInteraction_: boolean;
  setSpellcheck(value: boolean): void;
}

export interface FieldTextInputConstructor {
  new (...args: unknown[]): FieldTextInputPrototype;
  prototype: FieldTextInputPrototype;
  htmlInput_: HTMLInputElement | null;
  superClass_?: FieldBaseInstance & {
    constructor: {call(thisArg: unknown, ...args: unknown[]): void};
  };
  register(type: string, fieldClass: unknown): void;
  [key: string]: unknown;
}

export interface FieldDropdownThis {
  sourceBlock_: BlockLike;
  setValue(value: unknown): void;
  [key: string]: unknown;
}

export interface FieldDropdownPrototype extends FieldBaseInstance {
  trimOptions_(): void;
  getOptions(): unknown[][];
  positionArrow(x: number): number;
  showEditor_(): void;
  onHide(): void;
  getOptions_?: () => unknown[][];
  [key: string]: unknown;
}

export interface FieldDropdownConstructor {
  new (
    menuGenerator: (this: FieldDropdownThis) => unknown,
    validator?: (this: FieldDropdownThis, option: unknown) => unknown
  ): FieldDropdownPrototype;
}

export interface EventInstanceBase {
  type: string;
  group: string;
  workspaceId: string | null | undefined;
  recordUndo: boolean;
  toJson(): Record<string, unknown>;
  fromJson(json: Record<string, unknown>): void;
  run(forward: boolean): void;
  isNull(): boolean;
  getEventWorkspace_(): WorkspaceLike;
  [key: string]: unknown;
}

export interface EventConstructorBase<TInstance extends EventInstanceBase = EventInstanceBase> {
  new (...args: unknown[]): TInstance;
  prototype: TInstance;
  superClass_?: TInstance & {
    constructor: {call(thisArg: unknown, ...args: unknown[]): void};
  };
  [key: string]: unknown;
}

export interface EventsApi {
  setGroup(group: boolean): void;
  fire(event: unknown): void;
  recordUndo: boolean;
  group_: string;
  VarCreate: new (variable: unknown) => unknown;
  BlockBase: EventConstructorBase;
  Abstract: EventConstructorBase;
  UI: string;
  DRAG_OUTSIDE: string;
  END_DRAG: string;
  VAR_CREATE: string;
  VAR_DELETE: string;
  VAR_RENAME: string;
  CHANGE: string;
  CREATE: string;
  DELETE: string;
  MOVE: string;
  COMMENT_CHANGE: string;
  COMMENT_CREATE: string;
  COMMENT_DELETE: string;
  COMMENT_MOVE: string;
  getDescendantIds_(block: BlockLike): string[];
  isEnabled(): boolean;
  BlockChange: new (
    block: unknown,
    type: string,
    name: string | null | undefined,
    oldValue: unknown,
    newValue: unknown
  ) => unknown;
  [key: string]: unknown;
}

export interface XmlApi {
  domToText(dom: Node): string;
  textToDom(text: string): Element;
  blockToDom(block: unknown, opt_noId?: boolean): Element;
  blockToDomWithXY(block: unknown): Element;
  domToWorkspace(xml: Element, workspace: unknown): string[];
  [key: string]: unknown;
}

export interface WorkspaceConstructor {
  new (...args: unknown[]): import('./types.ts').WorkspaceLike;
  prototype: import('./types.ts').WorkspaceLike;
  getById(id: string | null | undefined): import('./types.ts').WorkspaceLike | null;
  [key: string]: unknown;
}

export interface UtilsApi {
  genUid(): string;
  replaceMessageReferences(text: unknown): string;
  createSvgElement(
    name: string,
    attrs: Record<string, unknown>,
    parent?: Element | null
  ): SvgElementWithTooltip;
  addClass(element: Element, className: string): void;
  removeClass(element: Element, className: string): void;
  hasClass(element: Element, className: string): boolean;
  getRelativeXY(element: Element): {x: number; y: number};
  [key: string]: unknown;
}

export interface TooltipApi {
  bindMouseEvents(element: Element): void;
  [key: string]: unknown;
}

export interface VariablesApi {
  NAME_TYPE: string;
  renameVariable(workspace: unknown, variable: unknown): void;
  [key: string]: unknown;
}

export interface DataConstantsApi {
  VARIABLE_OPTION_CALLBACK_FACTORY(block: BlockLike, id: string, fieldName: string): () => void;
  RENAME_OPTION_CALLBACK_FACTORY(block: BlockLike, fieldName: string): () => void;
  DELETE_OPTION_CALLBACK_FACTORY(block: BlockLike, fieldName: string): () => void;
  [key: string]: unknown;
}

export interface ExtensionsApi {
  register(name: string, extension: unknown): void;
  registerMixin(name: string, mixin: unknown): void;
  [key: string]: unknown;
}

export interface ContextMenuOption {
  text?: string;
  callback?: () => void;
  [key: string]: unknown;
}

export interface ProceduresApi {
  NAME_TYPE: string;
  makeEditOption(block: unknown): ContextMenuOption;
  makeChangeTypeOption(block: unknown): ContextMenuOption;
  deleteProcedureDefCallback(procCode: string, rootBlock: unknown): boolean;
  USER_CAN_CHANGE_CALL_TYPE: boolean;
  [key: string]: unknown;
}

export interface VerticalExtensionsApi {
  [key: string]: unknown;
  colourHelper(category: string): unknown;
  registerAll(): void;
}

export interface ScratchBlocksApi {
  [key: string]: unknown;
  VerticalExtensions: VerticalExtensionsApi;
  ProcedureUtils: Record<string, unknown>;
}

export interface ConstantsApi {
  [key: string]: unknown;
  Data: DataConstantsApi;
}

export interface FieldIconMenuConstructor {
  new (options: unknown[]): object;
}

export interface BlocklyNamespace {
  [key: string]: unknown;
  FieldIconMenu: FieldIconMenuConstructor;
  FieldDropdown: FieldDropdownConstructor;
  Events: EventsApi;
  Xml: XmlApi;
  Variables: VariablesApi;
  Workspace: WorkspaceConstructor;
  ScratchBlockComment: new (...args: unknown[]) => object;
  PREVIOUS_STATEMENT: number;
  utils: UtilsApi;
  Tooltip: TooltipApi;
  Field: import('./types.ts').FieldConstructorBase;
  FieldTextInput: FieldTextInputConstructor;
  FieldLabel: {prototype: FieldBaseInstance; [key: string]: unknown};
  FieldTextDropdown: {prototype: FieldBaseInstance; [key: string]: unknown};
  FieldNumber: {
    prototype: {
      getNumRestrictor(opt_min?: number | string, opt_max?: number | string,
          opt_precision?: number | string): RegExp;
      setConstraints_(opt_min?: number | string, opt_max?: number | string,
          opt_precision?: number | string): void;
    };
    [key: string]: unknown;
  };
  BlockSvg: Record<string, unknown>;
  mainWorkspace: import('./types.ts').WorkspaceLike | null;
  getMainWorkspace(): import('./types.ts').WorkspaceLike;
  bindEvent_(
    node: EventTarget,
    eventName: string,
    thisObject: unknown,
    func: Function
  ): unknown[];
  unbindEvent_(bindData: unknown[]): void;
  WidgetDiv: {
    hide(opt_initialized?: boolean): void;
    hideIfOwner(owner: unknown): void;
    [key: string]: unknown;
  };
  DropDownDiv: {
    hide(opt_owner?: unknown): void;
    hideWithoutAnimation(): void;
    clearContent(): void;
    getContentDiv(): HTMLElement;
    setColour(primary: string, tertiary: string): void;
    setCategory(category: unknown): void;
    setBoundsElement(bounds: unknown): void;
    content_: HTMLElement;
    show(
      owner: unknown,
      primaryX: number,
      primaryY: number,
      secondaryX: number,
      secondaryY: number,
      onHide: () => void
    ): void;
    [key: string]: unknown;
  };
  Touch: {clearTouchIdentifier(): void; [key: string]: unknown};
  scratchBlocksUtils: {compareStrings(a: string, b: string): number; [key: string]: unknown};
  Msg: Record<string, string>;
  Blocks: BlocksApi;
  ScratchMsgs: ScratchMsgsApi;
  Colours: ColoursApi;
  Categories: Record<string, string>;
  Extensions: ExtensionsApi;
  Procedures: ProceduresApi;
  ScratchBlocks: ScratchBlocksApi;
  Constants: ConstantsApi;
}

// The namespace starts empty at runtime; the legacy core modules populate it as
// they are imported (exactly like the original JS did). The cast is a
// declaration of intent, not a value assertion: no member is read before the
// module that installs it has run.
const Blockly = {} as BlocklyNamespace;

export default Blockly;
