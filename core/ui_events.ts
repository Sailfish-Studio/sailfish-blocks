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
 * @fileoverview Events fired as a result of UI actions in Blockly's editor.
 * @author fraser@google.com (Neil Fraser)
 */

import Blockly from './blockly_namespace.ts';
import {defineClass, inherits} from './closure.ts';
import type {BlockLike} from './types.ts';
import type {EventConstructorBase, EventInstanceBase} from './blockly_namespace.ts';
import './events.js';
import './events_abstract.ts';
import '../closure-library/closure/goog/array/array.js';
import '../closure-library/closure/goog/math/coordinate.js';

/**
 * Class for a UI event.
 * UI events are events that don't need to be sent over the wire for multi-user
 * editing to work (e.g. scrolling the workspace, zooming, opening toolbox
 * categories).
 * UI events do not undo or redo.
 * @param {Blockly.Block} block The affected block.
 * @param {string} element One of 'selected', 'comment', 'mutator', etc.
 * @param {*} oldValue Previous value of element.
 * @param {*} newValue New value of element.
 * @extends {Blockly.Events.Abstract}
 * @constructor
 */
interface AbstractPrototype {
  constructor: {call(thisArg: unknown): void};
  toJson(this: EventInstanceBase): Record<string, unknown>;
  fromJson(this: EventInstanceBase, json: Record<string, unknown>): void;
}

const AbstractProto = Blockly.Events.Abstract.prototype as unknown as AbstractPrototype;

export interface UiEventInstance extends EventInstanceBase {
  blockId: string | null;
  element: string;
  oldValue: unknown;
  newValue: unknown;
}

interface UiEventConstructor extends EventConstructorBase<UiEventInstance> {
  prototype: UiEventInstance;
  superClass_: UiEventInstance & {
    constructor: {call(thisArg: unknown, ...args: unknown[]): void};
  };
}

function Ui(this: UiEventInstance, block: BlockLike | null, element: string,
    oldValue: unknown, newValue: unknown): void {
  AbstractProto.constructor.call(this);
  this.blockId = block ? block.id : null;
  this.workspaceId = block ? block.workspace.id : null;
  this.element = element;
  this.oldValue = oldValue;
  this.newValue = newValue;
  // UI events do not undo or redo.
  this.recordUndo = false;
};
inherits(Ui, Blockly.Events.Abstract);

/**
 * Type of this event.
 * @type {string}
 */
const UiClass = defineClass<UiEventConstructor>(Ui);
UiClass.prototype.type = Blockly.Events.UI;

/**
 * Encode the event as JSON.
 * @return {!Object} JSON representation.
 */
UiClass.prototype.toJson = function(this: UiEventInstance): Record<string, unknown> {
  var json = AbstractProto.toJson.call(this);
  json['element'] = this.element;
  if (this.newValue !== undefined) {
    json['newValue'] = this.newValue;
  }
  if (this.blockId) {
    json['blockId'] = this.blockId;
  }
  return json;
};

/**
 * Decode the JSON event.
 * @param {!Object} json JSON representation.
 */
UiClass.prototype.fromJson = function(this: UiEventInstance, json: Record<string, unknown>): void {
  AbstractProto.fromJson.call(this, json);
  this.element = String(json['element']);
  this.newValue = json['newValue'];
  this.blockId = json['blockId'] as string | null;
};
