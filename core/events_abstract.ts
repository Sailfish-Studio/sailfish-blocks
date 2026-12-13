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
 * @fileoverview Abstract class for events fired as a result of actions in
 *     Blockly's editor.
 * @author fraser@google.com (Neil Fraser)
 */

import Blockly from './blockly_namespace.ts';
import type {WorkspaceLike} from './types.ts';
import './events.js';
import '../closure-library/closure/goog/array/array.js';
import '../closure-library/closure/goog/math/coordinate.js';

/**
 * Abstract class for an event.
 * @constructor
 */
export interface EventAbstractInstance {
  workspaceId: string | undefined;
  group: string;
  recordUndo: boolean;
  type?: string;
  toJson(): Record<string, unknown>;
  fromJson(json: Record<string, unknown>): void;
  isNull(): boolean;
  run(_forward: boolean): void;
  getEventWorkspace_(): WorkspaceLike;
  [key: string]: unknown;
}

export interface EventAbstractConstructor {
  new (): EventAbstractInstance;
  prototype: EventAbstractInstance;
  [key: string]: unknown;
}

function EventAbstract(this: EventAbstractInstance): void {
  /**
   * The workspace identifier for this event.
   * @type {string|undefined}
   */
  this.workspaceId = undefined;

  /**
   * The event group id for the group this event belongs to. Groups define
   * events that should be treated as an single action from the user's
   * perspective, and should be undone together.
   * @type {string}
   */
  this.group = Blockly.Events.group_;

  /**
   * Sets whether the event should be added to the undo stack.
   * @type {boolean}
   */
  this.recordUndo = Blockly.Events.recordUndo;
};

/**
 * Encode the event as JSON.
 * @return {!Object} JSON representation.
 */
EventAbstract.prototype.toJson = function(this: EventAbstractInstance): Record<string, unknown> {
  var json: Record<string, unknown> = {
    'type': this.type
  };
  if (this.group) {
    json['group'] = this.group;
  }
  return json;
};

/**
 * Decode the JSON event.
 * @param {!Object} json JSON representation.
 */
EventAbstract.prototype.fromJson = function(this: EventAbstractInstance, json: Record<string, unknown>): void {
  this.group = String(json['group']);
};

/**
 * Does this event record any change of state?
 * By default we assume events are non-null.  Subclasses may override to
 * indicate that they do not change state.
 * @return {boolean} False if something changed.
 */
EventAbstract.prototype.isNull = function(): boolean {
  return false;
};

/**
 * Run an event.
 * @param {boolean} _forward True if run forward, false if run backward (undo).
 */
EventAbstract.prototype.run = function(_forward: boolean): void {
  // Defined by subclasses.
};

/**
 * Get workspace the event belongs to.
 * @return {Blockly.Workspace} The workspace the event belongs to.
 * @throws {Error} if workspace is null.
 * @protected
 */
EventAbstract.prototype.getEventWorkspace_ = function(this: EventAbstractInstance): WorkspaceLike {
  var workspace = Blockly.Workspace.getById(this.workspaceId);
  if (!workspace) {
    throw Error('Workspace is null. Event must have been generated from real' +
      ' Blockly events.');
  }
  return workspace;
};

const EventAbstractExport = EventAbstract as unknown as EventAbstractConstructor;
Blockly.Events.Abstract = EventAbstractExport;
