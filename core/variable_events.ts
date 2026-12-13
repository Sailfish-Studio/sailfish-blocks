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
 * @fileoverview Classes for all types of variable events.
 * @author fenichel@google.com (Rachel Fenichel)
 */

import Blockly from './blockly_namespace.ts';
import {defineClass, inherits} from './closure.ts';
import type {VariableLike} from './types.ts';
import type {EventConstructorBase, EventInstanceBase} from './blockly_namespace.ts';
import './events.js';
import './events_abstract.ts';
import '../closure-library/closure/goog/array/array.js';
import '../closure-library/closure/goog/math/coordinate.js';

interface AbstractPrototype {
  constructor: {call(thisArg: unknown): void};
  toJson(this: EventInstanceBase): Record<string, unknown>;
  fromJson(this: EventInstanceBase, json: Record<string, unknown>): void;
}

const AbstractProto = Blockly.Events.Abstract.prototype as unknown as AbstractPrototype;

export interface VarBaseInstance extends EventInstanceBase {
  varId: string;
}

interface VarBaseConstructor extends EventConstructorBase<VarBaseInstance> {
  prototype: VarBaseInstance;
}

/**
 * Abstract class for a variable event.
 */
function VarBase(this: VarBaseInstance, variable: VariableLike): void {
  AbstractProto.constructor.call(this);

  /**
   * The variable id for the variable this event pertains to.
   */
  this.varId = variable.getId();
  this.workspaceId = variable.workspace.id;
}

const VarBaseClass = defineClass<VarBaseConstructor>(VarBase);
inherits(VarBaseClass, Blockly.Events.Abstract);
Blockly.Events.VarBase = VarBaseClass;

interface VarBasePrototype {
  constructor: {call(thisArg: unknown, variable: VariableLike): void};
  toJson(this: EventInstanceBase): Record<string, unknown>;
  fromJson(this: EventInstanceBase, json: Record<string, unknown>): void;
}

const VarBaseProto = VarBaseClass.prototype as unknown as VarBasePrototype;

/**
 * Encode the event as JSON.
 * @return {!Object} JSON representation.
 */
VarBaseClass.prototype.toJson = function(this: VarBaseInstance): Record<string, unknown> {
  var json = AbstractProto.toJson.call(this);
  json['varId'] = this.varId;
  return json;
};

/**
 * Decode the JSON event.
 * @param {!Object} json JSON representation.
 */
VarBaseClass.prototype.fromJson = function(this: VarBaseInstance, json: Record<string, unknown>): void {
  AbstractProto.toJson.call(this);
  this.varId = String(json['varId']);
};

/**
 * Class for a variable creation event.
 * @param {Blockly.VariableModel} variable The created variable.
 *     Null for a blank event.
 * @extends {Blockly.Events.VarBase}
 * @constructor
 */
export interface VarCreateInstance extends VarBaseInstance {
  varType: string;
  varName: string;
  isLocal?: boolean;
  isCloud?: boolean;
}

/**
 * Class for a variable creation event.
 */
function VarCreate(this: VarCreateInstance, variable: VariableLike | null): void {
  if (!variable) {
    return;  // Blank event to be populated by fromJson.
  }
  VarBaseProto.constructor.call(this, variable);
  this.varType = variable.type;
  this.varName = variable.name;
  this.isLocal = variable.isLocal;
  this.isCloud = variable.isCloud;
}
const VarCreateClass = defineClass<EventConstructorBase<VarCreateInstance>>(VarCreate);
inherits(VarCreateClass, VarBaseClass);
Blockly.Events.VarCreate = VarCreateClass;

/**
 * Type of this event.
 * @type {string}
 */
VarCreateClass.prototype.type = Blockly.Events.VAR_CREATE;

/**
 * Encode the event as JSON.
 * @return {!Object} JSON representation.
 */
VarCreateClass.prototype.toJson = function(this: VarCreateInstance): Record<string, unknown> {
  var json = VarBaseProto.toJson.call(this);
  json['varType'] = this.varType;
  json['varName'] = this.varName;
  json['isLocal'] = this.isLocal;
  json['isCloud'] = this.isCloud;
  return json;
};

/**
 * Decode the JSON event.
 * @param {!Object} json JSON representation.
 */
VarCreateClass.prototype.fromJson = function(this: VarCreateInstance, json: Record<string, unknown>): void {
  VarBaseProto.fromJson.call(this, json);
  this.varType = String(json['varType']);
  this.varName = String(json['varName']);
  this.isLocal = json['isLocal'] as boolean | undefined;
  this.isCloud = json['isCloud'] as boolean | undefined;
};

/**
 * Run a variable creation event.
 * @param {boolean} forward True if run forward, false if run backward (undo).
 */
VarCreateClass.prototype.run = function(this: VarCreateInstance, forward: boolean): void {
  var workspace = this.getEventWorkspace_();
  if (forward) {
    workspace.createVariable(this.varName, this.varType, this.varId, this.isLocal, this.isCloud);
  } else {
    workspace.deleteVariableById(this.varId);
  }
};

/**
 * Class for a variable deletion event.
 * @param {Blockly.VariableModel} variable The deleted variable.
 *     Null for a blank event.
 * @extends {Blockly.Events.VarBase}
 * @constructor
 */
export interface VarDeleteInstance extends VarBaseInstance {
  varType: string;
  varName: string;
  isLocal?: boolean;
  isCloud?: boolean;
}

/**
 * Class for a variable deletion event.
 */
function VarDelete(this: VarDeleteInstance, variable: VariableLike | null): void {
  if (!variable) {
    return;  // Blank event to be populated by fromJson.
  }
  VarBaseProto.constructor.call(this, variable);
  this.varType = variable.type;
  this.varName = variable.name;
  this.isLocal = variable.isLocal;
  this.isCloud = variable.isCloud;
}
const VarDeleteClass = defineClass<EventConstructorBase<VarDeleteInstance>>(VarDelete);
inherits(VarDeleteClass, VarBaseClass);
Blockly.Events.VarDelete = VarDeleteClass;

/**
 * Type of this event.
 * @type {string}
 */
VarDeleteClass.prototype.type = Blockly.Events.VAR_DELETE;

/**
 * Encode the event as JSON.
 * @return {!Object} JSON representation.
 */
VarDeleteClass.prototype.toJson = function(this: VarDeleteInstance): Record<string, unknown> {
  var json = VarBaseProto.toJson.call(this);
  json['varType'] = this.varType;
  json['varName'] = this.varName;
  json['isLocal'] = this.isLocal;
  json['isCloud'] = this.isCloud;
  return json;
};

/**
 * Decode the JSON event.
 * @param {!Object} json JSON representation.
 */
VarDeleteClass.prototype.fromJson = function(this: VarDeleteInstance, json: Record<string, unknown>): void {
  VarBaseProto.fromJson.call(this, json);
  this.varType = String(json['varType']);
  this.varName = String(json['varName']);
  this.isLocal = json['isLocal'] as boolean | undefined;
  this.isCloud = json['isCloud'] as boolean | undefined;
};

/**
 * Run a variable deletion event.
 * @param {boolean} forward True if run forward, false if run backward (undo).
 */
VarDeleteClass.prototype.run = function(this: VarDeleteInstance, forward: boolean): void {
  var workspace = this.getEventWorkspace_();
  if (forward) {
    workspace.deleteVariableById(this.varId);
  } else {
    workspace.createVariable(this.varName, this.varType, this.varId, this.isLocal, this.isCloud);
  }
};

/**
 * Class for a variable rename event.
 * @param {Blockly.VariableModel} variable The renamed variable.
 *     Null for a blank event.
 * @param {string} newName The new name the variable will be changed to.
 * @extends {Blockly.Events.VarBase}
 * @constructor
 */
export interface VarRenameInstance extends VarBaseInstance {
  oldName: string;
  newName: string;
}

/**
 * Class for a variable rename event.
 */
function VarRename(this: VarRenameInstance, variable: VariableLike | null, newName?: string): void {
  if (!variable) {
    return;  // Blank event to be populated by fromJson.
  }
  VarBaseProto.constructor.call(this, variable);
  this.oldName = variable.name;
  this.newName = newName ?? '';
}
const VarRenameClass = defineClass<EventConstructorBase<VarRenameInstance>>(VarRename);
inherits(VarRenameClass, VarBaseClass);
Blockly.Events.VarRename = VarRenameClass;

/**
 * Type of this event.
 * @type {string}
 */
VarRenameClass.prototype.type = Blockly.Events.VAR_RENAME;

/**
 * Encode the event as JSON.
 * @return {!Object} JSON representation.
 */
VarRenameClass.prototype.toJson = function(this: VarRenameInstance): Record<string, unknown> {
  var json = VarBaseProto.toJson.call(this);
  json['oldName'] = this.oldName;
  json['newName'] = this.newName;
  return json;
};

/**
 * Decode the JSON event.
 * @param {!Object} json JSON representation.
 */
VarRenameClass.prototype.fromJson = function(this: VarRenameInstance, json: Record<string, unknown>): void {
  VarBaseProto.fromJson.call(this, json);
  this.oldName = String(json['oldName']);
  this.newName = String(json['newName']);
};

/**
 * Run a variable rename event.
 * @param {boolean} forward True if run forward, false if run backward (undo).
 */
VarRenameClass.prototype.run = function(this: VarRenameInstance, forward: boolean): void {
  var workspace = this.getEventWorkspace_();
  if (forward) {
    workspace.renameVariableById(this.varId, this.newName);
  } else {
    workspace.renameVariableById(this.varId, this.oldName);
  }
};
