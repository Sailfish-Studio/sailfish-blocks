/**
 * @fileoverview Structural types shared by the legacy Blockly modules while
 * they are migrated to TypeScript incrementally.
 *
 * The legacy core uses the `Blockly` namespace object and its own
 * prototype-based class system. Fully typing every internal class is part of
 * the migration; these interfaces describe the surface that block definition
 * modules (blocks_common / blocks_vertical / blocks_horizontal) rely on, so
 * they can be type-checked strictly without `any`.
 */

export interface WorkspaceOptionsLike {
  pathToMedia: string;
  [key: string]: unknown;
}

export interface VariableMapLike {
  getVariableById(id: string): VariableLike | null;
  [key: string]: unknown;
}

export interface VariableLike {
  name: string;
  type: string;
  isLocal?: boolean;
  isCloud?: boolean;
  workspace: WorkspaceLike;
  getId(): string;
  [key: string]: unknown;
}

export interface WorkspaceLike {
  id: string;
  scale: number;
  options: WorkspaceOptionsLike;
  rendered: boolean;
  RTL: boolean;
  getParentSvg(): SVGElement;
  getWidth(): number;
  getBlockById(id: string | null | undefined): BlockLike | null;
  getTopBlocks(ordered: boolean): BlockLike[];
  getCommentById(id: string | null | undefined): CommentLike | null;
  procedureReturnsEnabled?: boolean;
  getVariablesOfType(type: string): VariableLike[];
  deleteVariableById(id: string): void;
  createVariable(
    name: string,
    type?: string,
    id?: string,
    isLocal?: boolean,
    isCloud?: boolean
  ): VariableLike;
  renameVariableById(id: string, newName: string): void;
  [key: string]: unknown;
}

export interface CommentLike {
  id: string;
  blockId?: string;
  workspace: WorkspaceLike;
  getText(): string;
  getXY(): {x: number; y: number};
  getHeightWidth(): {width: number; height: number};
  getBubbleSize(): {width: number; height: number};
  isMinimized(): boolean;
  toXmlWithXY(): Element;
  setMinimized(minimized: boolean): void;
  setSize(width: number, height: number): void;
  setText(text: string): void;
  dispose(healStack?: boolean, opt_disable?: boolean): void;
  moveTo(x: number, y: number): void;
  moveBy(dx: number, dy: number): void;
  [key: string]: unknown;
}

export interface ConnectionLike {
  type: number;
  x_: number;
  y_: number;
  inDB_: boolean;
  getSourceBlock(): BlockLike;
  isConnectionAllowed(other: ConnectionLike, maxRadius?: number): boolean;
  distanceFrom(other: ConnectionLike): number;
  targetBlock(): BlockLike | null;
  isConnected(): boolean;
  connect(other: ConnectionLike): void;
  [key: string]: unknown;
}

export interface InputLike {
  appendField(field: unknown, name?: string): InputLike;
  setShadowDom(dom: Element): InputLike;
  setAlign(align: unknown): InputLike;
  connection: ConnectionLike | null;
  [key: string]: unknown;
}

export interface Size {
  width: number;
  height: number;
}

export interface SvgElementWithTooltip extends SVGElement {
  tooltip?: unknown;
  translateX_?: number;
  translateY_?: number;
  bBox_?: {width: number; height: number};
}

export interface FieldBaseInstance {
  sourceBlock_: BlockLike | null;
  text_: string | null;
  value_: unknown;
  visible_: boolean;
  size_: Size;
  EDITABLE: boolean;
  SERIALIZABLE: boolean;
  name?: string;
  setValue(value: unknown): void;
  getValue(): unknown;
  setTooltip(tip: unknown): void;
  setSourceBlock(block: BlockLike): void;
  init(): void;
  dispose(): void;
  getSvgRoot(): Element;
  render_(): void;
  updateWidth(): void;
  getDisplayText_(): string;
  getSize(): Size;
  addArgType(type: string): void;
  callValidator(value: unknown): unknown;
  fieldGroup_: SvgElementWithTooltip | null;
  className_: string;
  textElement_: SvgElementWithTooltip | null;
  updateTextNode_(): void;
  forceRerender(): void;
  [key: string]: unknown;
}

export interface FieldConstructorBase {
  new (...args: unknown[]): FieldBaseInstance;
  prototype: FieldBaseInstance;
  superClass_?: FieldBaseInstance & {
    constructor: {call(thisArg: unknown, ...args: unknown[]): void};
  };
  register(type: string, fieldClass: unknown): void;
  getCachedWidth(textElement: Element | null): number;
  TYPE_MAP_?: Record<string, {fromJson(options: Record<string, unknown>): FieldBaseInstance}>;
  [key: string]: unknown;
}

export interface FieldLike {
  text_: string | null;
  callValidator(value: unknown): unknown;
  getVariable(): VariableLike;
  setValue(value: unknown): void;
  getValue(): unknown;
  [key: string]: unknown;
}

export interface JsonBlockDefinition {
  [key: string]: unknown;
}

/**
 * The `this` type of the `init` method of a Blockly block definition, i.e. the
 * block instance being initialized.
 */
export interface BlockLike {
  id: string;
  workspace: WorkspaceLike;
  jsonInit(json: JsonBlockDefinition): void;
  appendDummyInput(name?: string): InputLike;
  appendValueInput(name: string): InputLike;
  appendStatementInput(name: string): InputLike;
  setOutput(type: unknown, check?: string | null): void;
  setOutputShape(shape: unknown): void;
  setPreviousStatement(flag: unknown, connectionType?: unknown): void;
  setNextStatement(flag: unknown, connectionType?: unknown): void;
  setInputsInline(inline: boolean): void;
  setColour(...colours: unknown[]): void;
  setTooltip(tooltip: unknown): void;
  setHelpUrl(url: string): void;
  setCategory(category: unknown): void;
  setCheckboxInFlyout(value: boolean): void;
  addArgType(type: string): void;
  setColourFromRawValues_(primary: string, secondary: string, tertiary: string, quaternary: string): void;
  getField(name: string): FieldLike;
  mutationToDom(): Element;
  isCollapsed(): boolean;
  isInFlyout: boolean;
  nextConnection: ConnectionLike | null;
  getInput(name: string): InputLike | null;
  getProcCode(): string;
  getColourSecondary(): string;
  getColour(): string;
  getColourTertiary(): string;
  getColourQuaternary(): string;
  getCategory(): string;
  isShadow(): boolean;
  setShadowColour(colour: string): void;
  clearShadowColour(): void;
  render(): void;
  bumpNeighbours_(): void;
  RTL: boolean;
  rendered: boolean;
  parentBlock_: BlockLike | null;
  getSvgRoot(): Element;
  getRelativeToSurfaceXY(): {x: number; y: number};
  getHeightWidth(): {width: number; height: number};
  setIntersects(visible: boolean): void;
  getParent(): BlockLike | null;
  getDescendants(ordered?: boolean): BlockLike[];
  getCommentText(): string;
  getNextBlock(): BlockLike | null;
  getInputTargetBlock(name: string): BlockLike | null;
  type: string;
  disabled: boolean;
  getInputWithBlock(block: BlockLike): {name: string; [key: string]: unknown} | null;
  dispose(healStack?: boolean, opt_disable?: boolean): void;
  unplug(opt_healStack?: boolean): void;
  moveBy(x: number, y: number): void;
  setCommentText(text: string | null, ...rest: unknown[]): void;
  comment?: {setSize(width: number, height: number): void; [key: string]: unknown};
  setCollapsed(collapsed: boolean): void;
  setDisabled(disabled: unknown): void;
  domToMutation?(xml: Element | null): void;
  mutator?: {setVisible(visible: boolean): void; [key: string]: unknown};
  outputConnection: ConnectionLike | null;
  previousConnection: ConnectionLike | null;
  [key: string]: unknown;
}
