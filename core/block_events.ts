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
 * @fileoverview Classes for all types of block events.
 * @author fenichel@google.com (Rachel Fenichel)
 */

import goog from './closure.ts';
import Blockly from './blockly_namespace.ts';
import {defineClass, inherits} from './closure.ts';
import type {BlockLike, ConnectionLike} from './types.ts';
import type {EventConstructorBase, EventInstanceBase} from './blockly_namespace.ts';
import type {GoogCoordinate} from './closure.ts';
import './events.js';
import './events_abstract.ts';
import '../closure-library/closure/goog/array/array.js';
import '../closure-library/closure/goog/math/coordinate.js';

/**
 * Abstract class for a block event.
 * @param {Blockly.Block} block The block this event corresponds to.
 * @extends {Blockly.Events.Abstract}
 * @constructor
 */
interface AbstractPrototype {
  constructor: {call(thisArg: unknown): void};
  toJson(this: EventInstanceBase): Record<string, unknown>;
  fromJson(this: EventInstanceBase, json: Record<string, unknown>): void;
}

const AbstractProto = Blockly.Events.Abstract.prototype as unknown as AbstractPrototype;

export interface BlockBaseInstance extends EventInstanceBase {
  blockId: string;
}

interface BlockBaseConstructor extends EventConstructorBase<BlockBaseInstance> {
  prototype: BlockBaseInstance;
}

/**
 * Abstract class for a block event.
 */
function BlockBase(this: BlockBaseInstance, block: BlockLike): void {
  AbstractProto.constructor.call(this);

  /**
   * The block id for the block this event pertains to
   */
  this.blockId = block.id;
  this.workspaceId = block.workspace.id;
}

const BlockBaseClass = defineClass<BlockBaseConstructor>(BlockBase);
inherits(BlockBaseClass, Blockly.Events.Abstract);
Blockly.Events.BlockBase = BlockBaseClass;

interface BlockBasePrototype {
  constructor: {call(thisArg: unknown, block?: BlockLike): void};
  toJson(this: EventInstanceBase): Record<string, unknown>;
  fromJson(this: EventInstanceBase, json: Record<string, unknown>): void;
}

const BlockBaseProto = BlockBaseClass.prototype as unknown as BlockBasePrototype;

/**
 * Encode the event as JSON.
 * @return {!Object} JSON representation.
 */
BlockBaseClass.prototype.toJson = function(this: BlockBaseInstance): Record<string, unknown> {
  var json = AbstractProto.toJson.call(this);
  json['blockId'] = this.blockId;
  return json;
};

/**
 * Decode the JSON event.
 * @param {!Object} json JSON representation.
 */
BlockBaseClass.prototype.fromJson = function(this: BlockBaseInstance, json: Record<string, unknown>): void {
  AbstractProto.toJson.call(this);
  this.blockId = String(json['blockId']);
};

/**
 * Class for a block change event.
 * @param {Blockly.Block} block The changed block.  Null for a blank event.
 * @param {string} element One of 'field', 'comment', 'disabled', etc.
 * @param {?string} name Name of input or field affected, or null.
 * @param {*} oldValue Previous value of element.
 * @param {*} newValue New value of element.
 * @extends {Blockly.Events.BlockBase}
 * @constructor
 */
export interface ChangeInstance extends BlockBaseInstance {
  element: string;
  name: string | null;
  oldValue: unknown;
  newValue: unknown;
}

interface ChangeConstructor extends EventConstructorBase<ChangeInstance> {
  new (block: BlockLike | null, element: string, name: string | null,
       oldValue: unknown, newValue: unknown): ChangeInstance;
  prototype: ChangeInstance;
}

/**
 * Class for a block change event.
 */
function Change(this: ChangeInstance, block: BlockLike | null, element: string,
    name: string | null, oldValue: unknown, newValue: unknown): void {
  if (!block) {
    return;  // Blank event to be populated by fromJson.
  }
  BlockBaseProto.constructor.call(this, block);
  this.element = element;
  this.name = name;
  this.oldValue = oldValue;
  this.newValue = newValue;
}

const ChangeClass = defineClass<ChangeConstructor>(Change);
inherits(ChangeClass, BlockBaseClass);
Blockly.Events.Change = ChangeClass;

/**
 * Class for a block change event.
 * @param {Blockly.Block} block The changed block.  Null for a blank event.
 * @param {string} element One of 'field', 'comment', 'disabled', etc.
 * @param {?string} name Name of input or field affected, or null.
 * @param {*} oldValue Previous value of element.
 * @param {*} newValue New value of element.
 * @extends {Blockly.Events.BlockBase}
 * @constructor
 */
Blockly.Events.BlockChange = ChangeClass;

/**
 * Type of this event.
 * @type {string}
 */
ChangeClass.prototype.type = Blockly.Events.CHANGE;

/**
 * Encode the event as JSON.
 * @return {!Object} JSON representation.
 */
ChangeClass.prototype.toJson = function(this: ChangeInstance): Record<string, unknown> {
  var json = BlockBaseProto.toJson.call(this);
  json['element'] = this.element;
  if (this.name) {
    json['name'] = this.name;
  }
  json['newValue'] = this.newValue;
  return json;
};

/**
 * Decode the JSON event.
 * @param {!Object} json JSON representation.
 */
ChangeClass.prototype.fromJson = function(this: ChangeInstance, json: Record<string, unknown>): void {
  BlockBaseProto.fromJson.call(this, json);
  this.element = String(json['element']);
  this.name = json['name'] as string | null;
  this.newValue = json['newValue'];
};

/**
 * Does this event record any change of state?
 * @return {boolean} False if something changed.
 */
ChangeClass.prototype.isNull = function(this: ChangeInstance): boolean {
  return this.oldValue == this.newValue;
};

/**
 * Run a change event.
 * @param {boolean} forward True if run forward, false if run backward (undo).
 */
ChangeClass.prototype.run = function(this: ChangeInstance, forward: boolean): void {
  var workspace = this.getEventWorkspace_();
  var block = workspace.getBlockById(this.blockId);
  if (!block) {
    console.warn("Can't change non-existent block: " + this.blockId);
    return;
  }
  if (block.mutator) {
    // Close the mutator (if open) since we don't want to update it.
    block.mutator.setVisible(false);
  }
  var value = forward ? this.newValue : this.oldValue;
  switch (this.element) {
    case 'field': {
      var field = block.getField(this.name ?? '');
      if (field) {
        // Run the validator for any side-effects it may have.
        // The validator's opinion on validity is ignored.
        field.callValidator(value);
        field.setValue(value);
      } else {
        console.warn("Can't set non-existent field: " + this.name);
      }
      break;
    }
    case 'comment':
      block.setCommentText(value ? String(value) : null);
      break;
    case 'collapsed':
      block.setCollapsed(!!value);
      break;
    case 'disabled':
      block.setDisabled(value);
      break;
    case 'inline':
      block.setInputsInline(!!value);
      break;
    case 'mutation': {
      var oldMutation = '';
      if (block.mutationToDom) {
        var oldMutationDom = block.mutationToDom();
        oldMutation = oldMutationDom ? Blockly.Xml.domToText(oldMutationDom) : '';
      }
      if (block.domToMutation) {
        var mutationValue = value || '<mutation></mutation>';
        var dom = Blockly.Xml.textToDom('<xml>' + mutationValue + '</xml>');
        block.domToMutation(dom.firstElementChild);
      }
      Blockly.Events.fire(new ChangeClass(
          block, 'mutation', null, oldMutation, value));
      break;
    }
    default:
      console.warn('Unknown change type: ' + this.element);
  }
};

/**
 * Class for a block creation event.
 * @param {Blockly.Block} block The created block.  Null for a blank event.
 * @extends {Blockly.Events.BlockBase}
 * @constructor
 */
export interface CreateInstance extends BlockBaseInstance {
  xml: Element;
  ids: string[];
}

interface CreateConstructor extends EventConstructorBase<CreateInstance> {
  new (block: BlockLike | null): CreateInstance;
  prototype: CreateInstance;
}

/**
 * Class for a block creation event.
 */
function Create(this: CreateInstance, block: BlockLike | null): void {
  if (!block) {
    return;  // Blank event to be populated by fromJson.
  }
  BlockBaseProto.constructor.call(this, block);

  if (block.workspace.rendered) {
    this.xml = Blockly.Xml.blockToDomWithXY(block);
  } else {
    this.xml = Blockly.Xml.blockToDom(block);
  }
  this.ids = Blockly.Events.getDescendantIds_(block);
}

const CreateClass = defineClass<CreateConstructor>(Create);
inherits(CreateClass, BlockBaseClass);
Blockly.Events.Create = CreateClass;

/**
 * Class for a block creation event.
 * @param {Blockly.Block} block The created block. Null for a blank event.
 * @extends {Blockly.Events.BlockBase}
 * @constructor
 */
Blockly.Events.BlockCreate = CreateClass;

/**
 * Type of this event.
 * @type {string}
 */
CreateClass.prototype.type = Blockly.Events.CREATE;

/**
 * Encode the event as JSON.
 * @return {!Object} JSON representation.
 */
CreateClass.prototype.toJson = function(this: CreateInstance): Record<string, unknown> {
  var json = BlockBaseProto.toJson.call(this);
  json['xml'] = Blockly.Xml.domToText(this.xml);
  json['ids'] = this.ids;
  return json;
};

/**
 * Decode the JSON event.
 * @param {!Object} json JSON representation.
 */
CreateClass.prototype.fromJson = function(this: CreateInstance, json: Record<string, unknown>): void {
  BlockBaseProto.fromJson.call(this, json);
  var dom = Blockly.Xml.textToDom('<xml>' + String(json['xml']) + '</xml>');
  this.xml = dom.firstElementChild as Element;
  this.ids = json['ids'] as string[];
};

/**
 * Run a creation event.
 * @param {boolean} forward True if run forward, false if run backward (undo).
 */
CreateClass.prototype.run = function(this: CreateInstance, forward: boolean): void {
  var workspace = this.getEventWorkspace_();
  if (forward) {
    var xml = goog.dom.createDom('xml');
    xml.appendChild(this.xml);
    Blockly.Xml.domToWorkspace(xml, workspace);
  } else {
    for (const id of this.ids) {
      var block = workspace.getBlockById(id);
      if (block) {
        block.dispose(false, false);
      } else if (id == this.blockId) {
        // Only complain about root-level block.
        console.warn("Can't uncreate non-existent block: " + id);
      }
    }
  }
};

/**
 * Class for a block deletion event.
 * @param {Blockly.Block} block The deleted block.  Null for a blank event.
 * @extends {Blockly.Events.BlockBase}
 * @constructor
 */
export interface DeleteInstance extends BlockBaseInstance {
  oldXml: Element;
  ids: string[];
}

interface DeleteConstructor extends EventConstructorBase<DeleteInstance> {
  new (block: BlockLike | null): DeleteInstance;
  prototype: DeleteInstance;
}

/**
 * Class for a block deletion event.
 */
function Delete(this: DeleteInstance, block: BlockLike | null): void {
  if (!block) {
    return;  // Blank event to be populated by fromJson.
  }
  if (block.getParent()) {
    throw 'Connected blocks cannot be deleted.';
  }
  BlockBaseProto.constructor.call(this, block);

  if (block.workspace.rendered) {
    this.oldXml = Blockly.Xml.blockToDomWithXY(block);
  } else {
    this.oldXml = Blockly.Xml.blockToDom(block);
  }
  this.ids = Blockly.Events.getDescendantIds_(block);
}

const DeleteClass = defineClass<DeleteConstructor>(Delete);
inherits(DeleteClass, BlockBaseClass);
Blockly.Events.Delete = DeleteClass;

/**
 * Class for a block deletion event.
 * @param {Blockly.Block} block The deleted block.  Null for a blank event.
 * @extends {Blockly.Events.BlockBase}
 * @constructor
 */
Blockly.Events.BlockDelete = DeleteClass;

/**
 * Type of this event.
 * @type {string}
 */
DeleteClass.prototype.type = Blockly.Events.DELETE;

/**
 * Encode the event as JSON.
 * @return {!Object} JSON representation.
 */
DeleteClass.prototype.toJson = function(this: DeleteInstance): Record<string, unknown> {
  var json = BlockBaseProto.toJson.call(this);
  json['ids'] = this.ids;
  return json;
};

/**
 * Decode the JSON event.
 * @param {!Object} json JSON representation.
 */
DeleteClass.prototype.fromJson = function(this: DeleteInstance, json: Record<string, unknown>): void {
  BlockBaseProto.fromJson.call(this, json);
  this.ids = json['ids'] as string[];
};

/**
 * Run a deletion event.
 * @param {boolean} forward True if run forward, false if run backward (undo).
 */
DeleteClass.prototype.run = function(this: DeleteInstance, forward: boolean): void {
  var workspace = this.getEventWorkspace_();
  if (forward) {
    for (const id of this.ids) {
      var block = workspace.getBlockById(id);
      if (block) {
        block.dispose(false, false);
      } else if (id == this.blockId) {
        // Only complain about root-level block.
        console.warn("Can't delete non-existent block: " + id);
      }
    }
  } else {
    var xml = goog.dom.createDom('xml');
    xml.appendChild(this.oldXml);
    Blockly.Xml.domToWorkspace(xml, workspace);
  }
};

/**
 * Class for a block move event.  Created before the move.
 * @param {Blockly.Block} block The moved block.  Null for a blank event.
 * @extends {Blockly.Events.BlockBase}
 * @constructor
 */
export interface BlockLocation {
  parentId?: string;
  inputName?: string;
  coordinate?: GoogCoordinate;
}

export interface MoveInstance extends BlockBaseInstance {
  oldParentId?: string;
  oldInputName?: string;
  oldCoordinate?: GoogCoordinate;
  newParentId?: string;
  newInputName?: string;
  newCoordinate?: GoogCoordinate;
  recordNew(): void;
  currentLocation_(): BlockLocation;
}

interface MoveConstructor extends EventConstructorBase<MoveInstance> {
  new (block: BlockLike | null): MoveInstance;
  prototype: MoveInstance;
}

/**
 * Class for a block move event.  Created before the move.
 */
function Move(this: MoveInstance, block: BlockLike | null): void {
  if (!block) {
    return;  // Blank event to be populated by fromJson.
  }
  BlockBaseProto.constructor.call(this, block);
  var location = this.currentLocation_();
  this.oldParentId = location.parentId;
  this.oldInputName = location.inputName;
  this.oldCoordinate = location.coordinate;
}

const MoveClass = defineClass<MoveConstructor>(Move);
inherits(MoveClass, BlockBaseClass);
Blockly.Events.Move = MoveClass;

/**
 * Class for a block move event.  Created before the move.
 * @param {Blockly.Block} block The moved block.  Null for a blank event.
 * @extends {Blockly.Events.BlockBase}
 * @constructor
 */
Blockly.Events.BlockMove = MoveClass;

/**
 * Type of this event.
 * @type {string}
 */
MoveClass.prototype.type = Blockly.Events.MOVE;

/**
 * Encode the event as JSON.
 * @return {!Object} JSON representation.
 */
MoveClass.prototype.toJson = function(this: MoveInstance): Record<string, unknown> {
  var json = BlockBaseProto.toJson.call(this);
  if (this.newParentId) {
    json['newParentId'] = this.newParentId;
  }
  if (this.newInputName) {
    json['newInputName'] = this.newInputName;
  }
  if (this.newCoordinate) {
    json['newCoordinate'] = Math.round(this.newCoordinate.x) + ',' +
        Math.round(this.newCoordinate.y);
  }
  return json;
};

/**
 * Decode the JSON event.
 * @param {!Object} json JSON representation.
 */
MoveClass.prototype.fromJson = function(this: MoveInstance, json: Record<string, unknown>): void {
  BlockBaseProto.fromJson.call(this, json);
  this.newParentId = json['newParentId'] as string | undefined;
  this.newInputName = json['newInputName'] as string | undefined;
  if (json['newCoordinate']) {
    var xy = String(json['newCoordinate']).split(',');
    this.newCoordinate = new goog.math.Coordinate(
        parseFloat(xy[0] ?? '0'), parseFloat(xy[1] ?? '0'));
  }
};

/**
 * Record the block's new location.  Called after the move.
 */
MoveClass.prototype.recordNew = function(this: MoveInstance): void {
  var location = this.currentLocation_();
  this.newParentId = location.parentId;
  this.newInputName = location.inputName;
  this.newCoordinate = location.coordinate;
};

/**
 * Returns the parentId and input if the block is connected,
 *   or the XY location if disconnected.
 * @return {!Object} Collection of location info.
 * @private
 */
MoveClass.prototype.currentLocation_ = function(this: MoveInstance): BlockLocation {
  var workspace = Blockly.Workspace.getById(this.workspaceId);
  if (!workspace) {
    return {};
  }
  var block = workspace.getBlockById(this.blockId);
  if (!block) {
    return {};
  }
  var location: BlockLocation = {};
  var parent = block.getParent();
  if (parent) {
    location.parentId = parent.id;
    var input = parent.getInputWithBlock(block);
    if (input) {
      location.inputName = String(input.name);
    }
  } else {
    var blockXY = block.getRelativeToSurfaceXY();
    // The X position in the block move event should be the language agnostic
    // position of the block. I.e. it should not be different in LTR vs. RTL.
    var rtlAwareX = workspace.RTL ? workspace.getWidth() - blockXY.x : blockXY.x;
    location.coordinate = new goog.math.Coordinate(rtlAwareX, blockXY.y);
  }
  return location;
};

/**
 * Does this event record any change of state?
 * @return {boolean} False if something changed.
 */
MoveClass.prototype.isNull = function(this: MoveInstance): boolean {
  return this.oldParentId == this.newParentId &&
      this.oldInputName == this.newInputName &&
      goog.math.Coordinate.equals(this.oldCoordinate, this.newCoordinate);
};

/**
 * Run a move event.
 * @param {boolean} forward True if run forward, false if run backward (undo).
 */
MoveClass.prototype.run = function(this: MoveInstance, forward: boolean): void {
  var workspace = this.getEventWorkspace_();
  var block = workspace.getBlockById(this.blockId);
  if (!block) {
    console.warn("Can't move non-existent block: " + this.blockId);
    return;
  }
  var parentId = forward ? this.newParentId : this.oldParentId;
  var inputName = forward ? this.newInputName : this.oldInputName;
  var coordinate = forward ? this.newCoordinate : this.oldCoordinate;
  var parentBlock: BlockLike | null = null;
  if (parentId) {
    parentBlock = workspace.getBlockById(parentId);
    if (!parentBlock) {
      console.warn("Can't connect to non-existent block: " + parentId);
      return;
    }
  }
  if (block.getParent()) {
    block.unplug();
  }
  if (coordinate) {
    var xy = block.getRelativeToSurfaceXY();
    var rtlAwareX = workspace.RTL ? workspace.getWidth() - coordinate.x : coordinate.x;
    block.moveBy(rtlAwareX - xy.x, coordinate.y - xy.y);
  } else if (parentBlock) {
    var blockConnection = block.outputConnection || block.previousConnection;
    var parentConnection: ConnectionLike | null = null;
    if (inputName) {
      var input = parentBlock.getInput(inputName ?? '');
      if (input) {
        parentConnection = input.connection;
      }
    } else if (blockConnection && blockConnection.type == Blockly.PREVIOUS_STATEMENT) {
      parentConnection = parentBlock.nextConnection;
    }
    if (blockConnection && parentConnection) {
      blockConnection.connect(parentConnection);
    } else {
      console.warn("Can't connect to non-existent input: " + inputName);
    }
  }
};
