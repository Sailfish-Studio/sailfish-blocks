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

export interface WorkspaceLike {
  options: WorkspaceOptionsLike;
  [key: string]: unknown;
}

export interface InputLike {
  appendField(field: unknown, name?: string): InputLike;
  setShadowDom(dom: Element): InputLike;
  setAlign(align: unknown): InputLike;
  connection: unknown;
  [key: string]: unknown;
}

export interface FieldLike {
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
  getField(name: string): FieldLike | null;
  getInput(name: string): InputLike | null;
  [key: string]: unknown;
}
