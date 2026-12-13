/**
 * @fileoverview The object that everything in Blockly is defined on. Every
 * file imports it instead of using a global Blockly variable.
 *
 * The namespace is typed incrementally as the legacy modules are migrated to
 * TypeScript. Members that are not typed yet fall back to `unknown` through the
 * index signature, so converted modules must narrow them explicitly.
 */

export interface ScratchMsgsApi {
  locales: Record<string, unknown>;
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

export interface ColoursApi {
  motion: ColourCategory;
  looks: ColourCategory;
  sounds: ColourCategory;
  control: ColourCategory;
  event: ColourCategory;
  sensing: ColourCategory;
  pen: ColourCategory;
  operators: ColourCategory;
  data: ColourCategory;
  dataLists: ColourCategory;
  more: ColourCategory;
  math: ColourCategory;
  colour: ColourCategory;
  text: string;
  textField: string;
  textFieldText: string;
  [key: string]: ColourCategory | string;
}

export interface ExtensionsApi {
  register(name: string, extension: unknown): void;
  [key: string]: unknown;
}

export interface ProceduresApi {
  makeEditOption(block: unknown): unknown;
  makeChangeTypeOption(block: unknown): unknown;
  deleteProcedureDefCallback(procCode: string, rootBlock: unknown): boolean;
  USER_CAN_CHANGE_CALL_TYPE: boolean;
  [key: string]: unknown;
}

export interface ScratchBlocksApi {
  [key: string]: unknown;
  VerticalExtensions: Record<string, unknown>;
  ProcedureUtils: Record<string, unknown>;
}

export interface ConstantsApi {
  [key: string]: unknown;
  Data: Record<string, unknown>;
}

export interface FieldIconMenuConstructor {
  new (options: unknown[]): object;
}

export interface BlocklyNamespace {
  [key: string]: unknown;
  FieldIconMenu: FieldIconMenuConstructor;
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
