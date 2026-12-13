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
  options: WorkspaceOptionsLike;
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

export interface ConnectionLike {
  targetBlock(): BlockLike | null;
  isConnected(): boolean;
  [key: string]: unknown;
}

export interface InputLike {
  appendField(field: unknown, name?: string): InputLike;
  setShadowDom(dom: Element): InputLike;
  setAlign(align: unknown): InputLike;
  connection: ConnectionLike | null;
  [key: string]: unknown;
}

export interface FieldLike {
  text_: string;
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
  [key: string]: unknown;
}
