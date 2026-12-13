/**
 * @license
 * Visual Blocks Editor
 *
 * Copyright 2012 Google Inc.
 * https://developers.google.com/blockly/
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/**
 * @fileoverview Utility functions for generating executable code from
 * Blockly code.
 * @author fraser@google.com (Neil Fraser)
 */

import goog from './closure.ts';
import Blockly from './blockly_namespace.ts';
import {defineClass} from './closure.ts';
import type {BlockLike, WorkspaceLike} from './types.ts';
import './block.js';
import '../closure-library/closure/goog/asserts/asserts.js';

/**
 * Class for a code generator that translates the blocks into a language.
 * @param {string} name Language name of this generator.
 * @constructor
 */
export interface GeneratorInstance {
  name_: string;
  FUNCTION_NAME_PLACEHOLDER_REGEXP_: RegExp;
  FUNCTION_NAME_PLACEHOLDER_: string;
  INFINITE_LOOP_TRAP: string | null;
  STATEMENT_PREFIX: string | null;
  INDENT: string;
  COMMENT_WRAP: number;
  ORDER_OVERRIDES: number[][];
  RESERVED_WORDS_: string;
  definitions_?: Record<string, string>;
  functionNames_?: Record<string, string>;
  variableDB_?: {getDistinctName(name: string, type: string): string};
  init(workspace: WorkspaceLike): void;
  finish(code: string): string;
  scrubNakedValue(line: string): string;
  scrub_(block: BlockLike, code: string): string;
  workspaceToCode(workspace?: WorkspaceLike | null): string;
  blockToCode(block: BlockLike | null): unknown;
  valueToCode(block: BlockLike, name: string, outerOrder: number): string;
  statementToCode(block: BlockLike, name: string): string;
  prefixLines(text: string, prefix: string): string;
  addLoopTrap(branch: string, id: string): string;
  addReservedWords(words: string): void;
  allNestedComments(block: BlockLike): string;
  provideFunction_(desiredName: string, code: string[]): string;
  [key: string]: unknown;
}

export interface GeneratorConstructor {
  new (name: string): GeneratorInstance;
  prototype: GeneratorInstance;
  NAME_TYPE: string;
  [key: string]: unknown;
}

/**
 * Class for a code generator that translates the blocks into a language.
 */
function Generator(this: GeneratorInstance, name: string): void {
  this.name_ = name;
  this.FUNCTION_NAME_PLACEHOLDER_REGEXP_ =
      new RegExp(this.FUNCTION_NAME_PLACEHOLDER_, 'g');
}

const GeneratorClass = defineClass<GeneratorConstructor>(Generator);
Blockly.Generator = GeneratorClass;

/**
 * Category to separate generated function names from variables and procedures.
 */
GeneratorClass.NAME_TYPE = 'generated_function';

/**
 * Arbitrary code to inject into locations that risk causing infinite loops.
 * Any instances of '%1' will be replaced by the block ID that failed.
 * E.g. '  checkTimeout(%1);\n'
 * @type {?string}
 */
GeneratorClass.prototype.INFINITE_LOOP_TRAP = null;

/**
 * Arbitrary code to inject before every statement.
 * Any instances of '%1' will be replaced by the block ID of the statement.
 * E.g. 'highlight(%1);\n'
 * @type {?string}
 */
GeneratorClass.prototype.STATEMENT_PREFIX = null;

/**
 * The method of indenting.  Defaults to two spaces, but language generators
 * may override this to increase indent or change to tabs.
 * @type {string}
 */
GeneratorClass.prototype.INDENT = '  ';

/**
 * Maximum length for a comment before wrapping.  Does not account for
 * indenting level.
 * @type {number}
 */
GeneratorClass.prototype.COMMENT_WRAP = 60;

/**
 * List of outer-inner pairings that do NOT require parentheses.
 * @type {!Array.<!Array.<number>>}
 */
GeneratorClass.prototype.ORDER_OVERRIDES = [];

/**
 * Generate code for all blocks in the workspace to the specified language.
 * @param {Blockly.Workspace} workspace Workspace to generate code from.
 * @return {string} Generated code.
 */
GeneratorClass.prototype.workspaceToCode = function(this: GeneratorInstance, workspace?: WorkspaceLike | null): string {
  var target = workspace;
  if (!target) {
    // Backwards compatibility from before there could be multiple workspaces.
    console.warn('No workspace specified in workspaceToCode call.  Guessing.');
    target = Blockly.getMainWorkspace();
  }
  var code: string[] = [];
  this.init(target);
  var blocks = target.getTopBlocks(true);
  for (var x = 0, block; block = blocks[x]; x++) {
    var line: unknown = this.blockToCode(block);
    if (goog.isArray(line)) {
      // Value blocks return tuples of code and operator order.
      // Top-level blocks don't care about operator order.
      line = line[0];
    }
    if (line) {
      if (block.outputConnection && this.scrubNakedValue) {
        // This block is a naked value.  Ask the language's code generator if
        // it wants to append a semicolon, or something.
        line = this.scrubNakedValue(String(line));
      }
      code.push(String(line));
    }
  }
  var joined = code.join('\n');  // Blank line between each section.
  code = [];
  var finished = this.finish(joined);
  // Final scrubbing of whitespace.
  finished = finished.replace(/^\s+\n/, '');
  finished = finished.replace(/\n\s+$/, '\n');
  finished = finished.replace(/[ \t]+\n/g, '\n');
  return finished;
};

// The following are some helpful functions which can be used by multiple
// languages.

/**
 * Prepend a common prefix onto each line of code.
 * @param {string} text The lines of code.
 * @param {string} prefix The common prefix.
 * @return {string} The prefixed lines of code.
 */
GeneratorClass.prototype.prefixLines = function(text: string, prefix: string): string {
  return prefix + text.replace(/(?!\n$)\n/g, '\n' + prefix);
};

/**
 * Recursively spider a tree of blocks, returning all their comments.
 * @param {!Blockly.Block} block The block from which to start spidering.
 * @return {string} Concatenated list of comments.
 */
GeneratorClass.prototype.allNestedComments = function(block: BlockLike): string {
  var comments: string[] = [];
  var blocks = block.getDescendants(true);
  for (const childBlock of blocks) {
    var comment = childBlock.getCommentText();
    if (comment) {
      comments.push(comment);
    }
  }
  // Append an empty string to create a trailing line break when joined.
  if (comments.length) {
    comments.push('');
  }
  return comments.join('\n');
};

/**
 * Generate code for the specified block (and attached blocks).
 * @param {Blockly.Block} block The block to generate code for.
 * @return {string|!Array} For statement blocks, the generated code.
 *     For value blocks, an array containing the generated code and an
 *     operator order value.  Returns '' if block is null.
 */
GeneratorClass.prototype.blockToCode = function(this: GeneratorInstance, block: BlockLike | null): unknown {
  if (!block) {
    return '';
  }
  if (block.disabled) {
    // Skip past this block if it is disabled.
    return this.blockToCode(block.getNextBlock());
  }

  var func = this[block.type];
  if (typeof func !== 'function') {
    throw new Error('Language "' + this.name_ +
        '" does not know how to generate code for block type "' + block.type + '".');
  }
  var generatorFunc = func as (this: BlockLike, block: BlockLike) => unknown;
  // First argument to func.call is the value of 'this' in the generator.
  // Prior to 24 September 2013 'this' was the only way to access the block.
  // The current prefered method of accessing the block is through the second
  // argument to func.call, which becomes the first parameter to the generator.
  var code = generatorFunc.call(block, block);
  if (goog.isArray(code)) {
    // Value blocks return tuples of code and operator order.
    goog.asserts.assert(block.outputConnection,
        'Expecting string from statement block "%s".', block.type);
    return [this.scrub_(block, String(code[0])), Number(code[1])];
  } else if (goog.isString(code)) {
    var id = block.id.replace(/\$/g, '$$$$');  // Issue 251.
    var textCode: string = code;
    if (this.STATEMENT_PREFIX) {
      textCode = this.STATEMENT_PREFIX.replace(/%1/g, '\'' + id + '\'') +
          textCode;
    }
    return this.scrub_(block, textCode);
  } else if (code === null) {
    // Block has handled code generation itself.
    return '';
  } else {
    throw new Error('Invalid code generated: ' + String(code));
  }
};

/**
 * Generate code representing the specified value input.
 * @param {!Blockly.Block} block The block containing the input.
 * @param {string} name The name of the input.
 * @param {number} outerOrder The maximum binding strength (minimum order value)
 *     of any operators adjacent to "block".
 * @return {string} Generated code or '' if no blocks are connected or the
 *     specified input does not exist.
 */
GeneratorClass.prototype.valueToCode = function(
    this: GeneratorInstance, block: BlockLike, name: string, outerOrder: number): string {
  if (isNaN(outerOrder)) {
    goog.asserts.fail('Expecting valid order from block "%s".', block.type);
  }
  var targetBlock = block.getInputTargetBlock(name);
  if (!targetBlock) {
    return '';
  }
  var tuple = this.blockToCode(targetBlock);
  if (tuple === '') {
    // Disabled block.
    return '';
  }
  // Value blocks must return code and order of operations info.
  // Statement blocks must only return code.
  if (!Array.isArray(tuple)) {
    throw new Error('Expecting tuple from value block "' + targetBlock.type + '".');
  }
  var code = String(tuple[0]);
  var innerOrder = Number(tuple[1]);
  if (isNaN(innerOrder)) {
    goog.asserts.fail('Expecting valid order from value block "%s".',
        targetBlock.type);
  }
  if (!code) {
    return '';
  }

  // Add parentheses if needed.
  var parensNeeded = false;
  var outerOrderClass = Math.floor(outerOrder);
  var innerOrderClass = Math.floor(innerOrder);
  if (outerOrderClass <= innerOrderClass) {
    if (outerOrderClass == innerOrderClass &&
        (outerOrderClass == 0 || outerOrderClass == 99)) {
      // Don't generate parens around NONE-NONE and ATOMIC-ATOMIC pairs.
      // 0 is the atomic order, 99 is the none order.  No parentheses needed.
      // In all known languages multiple such code blocks are not order
      // sensitive.  In fact in Python ('a' 'b') 'c' would fail.
    } else {
      // The operators outside this code are stronger than the operators
      // inside this code.  To prevent the code from being pulled apart,
      // wrap the code in parentheses.
      parensNeeded = true;
      // Check for special exceptions.
      for (var i = 0; i < this.ORDER_OVERRIDES.length; i++) {
        var override = this.ORDER_OVERRIDES[i];
        if (override && override[0] == outerOrder && override[1] == innerOrder) {
          parensNeeded = false;
          break;
        }
      }
    }
  }
  if (parensNeeded) {
    // Technically, this should be handled on a language-by-language basis.
    // However all known (sane) languages use parentheses for grouping.
    code = '(' + code + ')';
  }
  return code;
};

/**
 * Generate code representing the statement.  Indent the code.
 * @param {!Blockly.Block} block The block containing the input.
 * @param {string} name The name of the input.
 * @return {string} Generated code or '' if no blocks are connected.
 */
GeneratorClass.prototype.statementToCode = function(
    this: GeneratorInstance, block: BlockLike, name: string): string {
  var targetBlock = block.getInputTargetBlock(name);
  var rawCode = this.blockToCode(targetBlock);
  // Value blocks must return code and order of operations info.
  // Statement blocks must only return code.
  if (typeof rawCode !== 'string') {
    throw new Error('Expecting code from statement block "' +
        (targetBlock ? targetBlock.type : '') + '".');
  }
  var code = rawCode;
  if (code) {
    code = this.prefixLines(code, this.INDENT);
  }
  return code;
};

/**
 * Add an infinite loop trap to the contents of a loop.
 * If loop is empty, add a statment prefix for the loop block.
 * @param {string} branch Code for loop contents.
 * @param {string} id ID of enclosing block.
 * @return {string} Loop contents, with infinite loop trap added.
 */
GeneratorClass.prototype.addLoopTrap = function(branch: string, id: string): string {
  id = id.replace(/\$/g, '$$$$');  // Issue 251.
  if (this.INFINITE_LOOP_TRAP) {
    branch = this.INFINITE_LOOP_TRAP.replace(/%1/g, '\'' + id + '\'') + branch;
  }
  if (this.STATEMENT_PREFIX) {
    branch += this.prefixLines(this.STATEMENT_PREFIX.replace(/%1/g,
        '\'' + id + '\''), this.INDENT);
  }
  return branch;
};

/**
 * Comma-separated list of reserved words.
 * @type {string}
 * @private
 */
GeneratorClass.prototype.RESERVED_WORDS_ = '';

/**
 * Add one or more words to the list of reserved words for this language.
 * @param {string} words Comma-separated list of words to add to the list.
 *     No spaces.  Duplicates are ok.
 */
GeneratorClass.prototype.addReservedWords = function(words: string): void {
  this.RESERVED_WORDS_ += words + ',';
};

/**
 * This is used as a placeholder in functions defined using
 * Blockly.Generator.provideFunction_.  It must not be legal code that could
 * legitimately appear in a function definition (or comment), and it must
 * not confuse the regular expression parser.
 * @type {string}
 * @private
 */
GeneratorClass.prototype.FUNCTION_NAME_PLACEHOLDER_ = '{leCUI8hutHZI4480Dc}';

/**
 * Define a function to be included in the generated code.
 * The first time this is called with a given desiredName, the code is
 * saved and an actual name is generated.  Subsequent calls with the
 * same desiredName have no effect but have the same return value.
 *
 * It is up to the caller to make sure the same desiredName is not
 * used for different code values.
 *
 * The code gets output when Blockly.Generator.finish() is called.
 *
 * @param {string} desiredName The desired name of the function (e.g., isPrime).
 * @param {!Array.<string>} code A list of statements.  Use '  ' for indents.
 * @return {string} The actual name of the new function.  This may differ
 *     from desiredName if the former has already been taken by the user.
 * @private
 */
GeneratorClass.prototype.provideFunction_ = function(
    this: GeneratorInstance, desiredName: string, code: string[]): string {
  if (!this.definitions_) {
    this.definitions_ = {};
  }
  if (!this.functionNames_) {
    this.functionNames_ = {};
  }
  if (!this.definitions_[desiredName]) {
    if (!this.variableDB_) {
      throw new Error('Generator variableDB_ is not initialized');
    }
    var functionName = this.variableDB_.getDistinctName(desiredName,
        Blockly.Procedures.NAME_TYPE);
    this.functionNames_[desiredName] = functionName;
    var codeText = code.join('\n').replace(
        this.FUNCTION_NAME_PLACEHOLDER_REGEXP_, functionName);
    // Change all '  ' indents into the desired indent.
    // To avoid an infinite loop of replacements, change all indents to '\0'
    // character first, then replace them all with the indent.
    // We are assuming that no provided functions contain a literal null char.
    var oldCodeText;
    while (oldCodeText != codeText) {
      oldCodeText = codeText;
      codeText = codeText.replace(/^(( {2})*) {2}/gm, '$1\0');
    }
    codeText = codeText.replace(/\0/g, this.INDENT);
    this.definitions_[desiredName] = codeText;
  }
  return this.functionNames_[desiredName] ?? desiredName;
};

/**
 * Hook for code to run before code generation starts.
 * Subclasses may override this, e.g. to initialise the database of variable
 * names.
 * @param {!Blockly.Workspace} _workspace Workspace to generate code from.
 */
GeneratorClass.prototype.init = function(this: GeneratorInstance, _workspace: WorkspaceLike): void {
  // Optionally override
};

/**
 * Common tasks for generating code from blocks.  This is called from
 * blockToCode and is called on every block, not just top level blocks.
 * Subclasses may override this, e.g. to generate code for statements following
 * the block, or to handle comments for the specified block and any connected
 * value blocks.
 * @param {!Blockly.Block} _block The current block.
 * @param {string} code The JavaScript code created for this block.
 * @return {string} JavaScript code with comments and subsequent blocks added.
 * @private
 */
GeneratorClass.prototype.scrub_ = function(
    this: GeneratorInstance, _block: BlockLike, code: string): string {
  // Optionally override
  return code;
};

/**
 * Hook for code to run at end of code generation.
 * Subclasses may override this, e.g. to prepend the generated code with the
 * variable definitions.
 * @param {string} code Generated code.
 * @return {string} Completed code.
 */
GeneratorClass.prototype.finish = function(this: GeneratorInstance, code: string): string {
  // Optionally override
  return code;
};

/**
 * Naked values are top-level blocks with outputs that aren't plugged into
 * anything.
 * Subclasses may override this, e.g. if their language does not allow
 * naked values.
 * @param {string} line Line of generated code.
 * @return {string} Legal line of code.
 */
GeneratorClass.prototype.scrubNakedValue = function(
    this: GeneratorInstance, line: string): string {
  // Optionally override
  return line;
};
