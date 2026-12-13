/**
 * @license
 * Visual Blocks Editor
 *
 * Copyright 2018 Google Inc.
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
 * @fileoverview Events fired as a result of UI actions in a Scratch-Blocks
 * editor that are not fired in Blockly.
 * @author fenichel@google.com (Rachel Fenichel)
 */

import Blockly from './blockly_namespace.ts';
import {defineClass, inherits} from './closure.ts';
import type {BlockLike} from './types.ts';
import type {EventConstructorBase, EventInstanceBase} from './blockly_namespace.ts';
import './events.js';
import './block_events.js';
import '../closure-library/closure/goog/array/array.js';
import '../closure-library/closure/goog/math/coordinate.js';

interface BlockBasePrototype {
  constructor: {call(thisArg: unknown, block?: BlockLike): void};
  toJson(this: EventInstanceBase): Record<string, unknown>;
  fromJson(this: EventInstanceBase, json: Record<string, unknown>): void;
}

const BlockBaseProto = Blockly.Events.BlockBase.prototype as unknown as BlockBasePrototype;

export interface DragBlockOutsideInstance extends EventInstanceBase {
  isOutside?: boolean;
}

interface DragBlockOutsideConstructor extends EventConstructorBase<DragBlockOutsideInstance> {
  prototype: DragBlockOutsideInstance;
}

/**
 * Class for a block drag event. Fired when block dragged into or out of
 * the blocks UI.
 */
function DragBlockOutside(this: DragBlockOutsideInstance, block?: BlockLike): void {
  if (!block) {
    return;  // Blank event to be populated by fromJson.
  }
  BlockBaseProto.constructor.call(this, block);
  this.recordUndo = false;
}
const DragBlockOutsideClass = defineClass<DragBlockOutsideConstructor>(DragBlockOutside);
inherits(DragBlockOutsideClass, Blockly.Events.BlockBase);

/**
 * Type of this event.
 */
DragBlockOutsideClass.prototype.type = Blockly.Events.DRAG_OUTSIDE;

/**
 * Encode the event as JSON.
 */
DragBlockOutsideClass.prototype.toJson = function(this: DragBlockOutsideInstance): Record<string, unknown> {
  var json = BlockBaseProto.toJson.call(this);
  if (this.isOutside) {
    json['isOutside'] = this.isOutside;
  }
  return json;
};

/**
 * Decode the JSON event.
 */
DragBlockOutsideClass.prototype.fromJson = function(this: DragBlockOutsideInstance, json: Record<string, unknown>): void {
  BlockBaseProto.fromJson.call(this, json);
  this.isOutside = json['isOutside'] as boolean | undefined;
};

Blockly.Events.DragBlockOutside = DragBlockOutsideClass;

export interface EndBlockDragInstance extends EventInstanceBase {
  isOutside: boolean;
  xml?: Element | string;
}

interface EndBlockDragConstructor extends EventConstructorBase<EndBlockDragInstance> {
  prototype: EndBlockDragInstance;
}

/**
 * Class for a block end drag event.
 */
function EndBlockDrag(this: EndBlockDragInstance, block?: BlockLike, isOutside?: boolean): void {
  if (!block) {
    return;  // Blank event to be populated by fromJson.
  }
  BlockBaseProto.constructor.call(this, block);
  this.isOutside = !!isOutside;
  // If drag ends outside the blocks workspace, send the block XML
  if (isOutside) {
    this.xml = Blockly.Xml.blockToDom(block, true /* opt_noId */);
  }
  this.recordUndo = false;
}
const EndBlockDragClass = defineClass<EndBlockDragConstructor>(EndBlockDrag);
inherits(EndBlockDragClass, Blockly.Events.BlockBase);

/**
 * Type of this event.
 */
EndBlockDragClass.prototype.type = Blockly.Events.END_DRAG;

/**
 * Encode the event as JSON.
 */
EndBlockDragClass.prototype.toJson = function(this: EndBlockDragInstance): Record<string, unknown> {
  var json = BlockBaseProto.toJson.call(this);
  if (this.isOutside) {
    json['isOutside'] = this.isOutside;
  }
  if (this.xml) {
    json['xml'] = this.xml;
  }
  return json;
};

/**
 * Decode the JSON event.
 */
EndBlockDragClass.prototype.fromJson = function(this: EndBlockDragInstance, json: Record<string, unknown>): void {
  BlockBaseProto.fromJson.call(this, json);
  this.isOutside = !!json['isOutside'];
  this.xml = json['xml'] as Element | string | undefined;
};

Blockly.Events.EndBlockDrag = EndBlockDragClass;
