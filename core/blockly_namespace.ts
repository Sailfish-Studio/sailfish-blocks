/**
 * @fileoverview The object that everything in Blockly is defined on. Every
 * file imports it instead of using a global Blockly variable.
 */

export interface ScratchMsgsApi {
  locales: Record<string, unknown>;
  [key: string]: unknown;
}

export type BlocksApi = Record<string, unknown>;

export interface BlocklyNamespace {
  [key: string]: unknown;
  Msg: Record<string, unknown>;
  Blocks: BlocksApi;
  ScratchMsgs: ScratchMsgsApi;
}

const Blockly: BlocklyNamespace = {
  Msg: {},
  Blocks: {},
  ScratchMsgs: {locales: {}}
};

export default Blockly;
