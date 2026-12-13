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
 * @fileoverview Classes for all comment events.
 * @author fenichel@google.com (Rachel Fenichel)
 */

import goog from './closure.ts';
import Blockly from './blockly_namespace.ts';
import {defineClass, inherits} from './closure.ts';
import type {CommentLike} from './types.ts';
import type {EventConstructorBase, EventInstanceBase} from './blockly_namespace.ts';
import type {GoogCoordinate} from './closure.ts';
import './events.js';
import './events_abstract.ts';
import '../closure-library/closure/goog/math/coordinate.js';

/**
 * Abstract class for a comment event.
 * @param {Blockly.WorkspaceComment | Blockly.ScratchBlockComment} comment
 *    The comment this event corresponds to.
 * @extends {Blockly.Events.Abstract}
 * @constructor
 */
export interface CommentBaseInstance extends EventInstanceBase {
  commentId: string;
  blockId: string | null;
  getComment_(): CommentLike | null;
}

interface CommentBaseConstructor extends EventConstructorBase<CommentBaseInstance> {
  new (comment: CommentLike): CommentBaseInstance;
  prototype: CommentBaseInstance;
}

/**
 * Abstract class for a comment event.
 */
function CommentBase(this: CommentBaseInstance, comment: CommentLike): void {
  /**
   * The ID of the comment this event pertains to.
   * @type {string}
   */
  this.commentId = comment.id;

  /**
   * The workspace identifier for this event.
   * @type {string}
   */
  this.workspaceId = comment.workspace.id;

  /**
   * The ID of the block this comment belongs to or null if it is not a block
   * comment.
   * @type {string}
   */
  this.blockId = comment.blockId || null;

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
}

const CommentBaseClass = defineClass<CommentBaseConstructor>(CommentBase);
inherits(CommentBaseClass, Blockly.Events.Abstract);
Blockly.Events.CommentBase = CommentBaseClass;

interface CommentBasePrototype {
  constructor: {call(thisArg: unknown, comment?: CommentLike): void};
  toJson(this: CommentBaseInstance): Record<string, unknown>;
  fromJson(this: CommentBaseInstance, json: Record<string, unknown>): void;
  getComment_(this: CommentBaseInstance): CommentLike | null;
}

const CommentBaseProto = CommentBaseClass.prototype as unknown as CommentBasePrototype;

/**
 * Encode the event as JSON.
 * @return {!Object} JSON representation.
 */
CommentBaseClass.prototype.toJson = function(this: CommentBaseInstance): Record<string, unknown> {
  var json: Record<string, unknown> = {
    'type': this.type
  };
  if (this.group) {
    json['group'] = this.group;
  }
  if (this.commentId) {
    json['commentId'] = this.commentId;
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
CommentBaseClass.prototype.fromJson = function(this: CommentBaseInstance, json: Record<string, unknown>): void {
  this.commentId = String(json['commentId']);
  this.group = String(json['group']);
  this.blockId = json['blockId'] as string | null;
};

/**
 * Helper function for finding the comment this event pertains to.
 * @return {?(Blockly.WorkspaceComment | Blockly.ScratchBlockComment)}
 *     The comment this event pertains to, or null if it no longer exists.
 * @private
 */
CommentBaseClass.prototype.getComment_ = function(this: CommentBaseInstance): CommentLike | null {
  var workspace = this.getEventWorkspace_();
  return workspace.getCommentById(this.commentId);
};

/**
 * Class for a comment change event.
 * @param {Blockly.WorkspaceComment | Blockly.ScratchBlockComment} comment
 *     The comment that is being changed. Null for a blank event.
 * @param {!object} oldContents Object containing previous state of a comment's
 *     properties. The possible properties can be: 'minimized', 'text', or
 *     'width' and 'height' together. Must contain the same property (or in the
 *     case of 'width' and 'height' properties) as the 'newContents' param.
 * @param {!object} newContents Object containing the new state of a comment's
 *     properties. The possible properties can be: 'minimized', 'text', or
 *     'width' and 'height' together. Must contain the same property (or in the
 *     case of 'width' and 'height' properties) as the 'oldContents' param.
 * @extends {Blockly.Events.CommentBase}
 * @constructor
 */
export interface CommentChangeInstance extends CommentBaseInstance {
  oldContents_: Record<string, unknown>;
  newContents_: Record<string, unknown>;
}

interface CommentChangeConstructor extends EventConstructorBase<CommentChangeInstance> {
  new (comment: CommentLike | null, oldContents: Record<string, unknown>,
       newContents: Record<string, unknown>): CommentChangeInstance;
  prototype: CommentChangeInstance;
}

/**
 * Class for a comment change event.
 */
function CommentChange(this: CommentChangeInstance, comment: CommentLike | null,
    oldContents: Record<string, unknown>, newContents: Record<string, unknown>): void {
  if (!comment) {
    return;  // Blank event to be populated by fromJson.
  }
  CommentBaseProto.constructor.call(this, comment);
  this.oldContents_ = oldContents;
  this.newContents_ = newContents;
}

const CommentChangeClass = defineClass<CommentChangeConstructor>(CommentChange);
inherits(CommentChangeClass, CommentBaseClass);
Blockly.Events.CommentChange = CommentChangeClass;

/**
 * Type of this event.
 * @type {string}
 */
CommentChangeClass.prototype.type = Blockly.Events.COMMENT_CHANGE;

/**
 * Encode the event as JSON.
 * @return {!Object} JSON representation.
 */
CommentChangeClass.prototype.toJson = function(this: CommentChangeInstance): Record<string, unknown> {
  var json = CommentBaseProto.toJson.call(this);
  json['newContents'] = this.newContents_;
  return json;
};

/**
 * Decode the JSON event.
 * @param {!Object} json JSON representation.
 */
CommentChangeClass.prototype.fromJson = function(this: CommentChangeInstance, json: Record<string, unknown>): void {
  CommentBaseProto.fromJson.call(this, json);
  this.newContents_ = (json['newValue'] ?? {}) as Record<string, unknown>;
};

/**
 * Does this event record any change of state?
 * @return {boolean} False if something changed.
 */
CommentChangeClass.prototype.isNull = function(this: CommentChangeInstance): boolean {
  return this.oldContents_ == this.newContents_;
};

/**
 * Run a change event.
 * @param {boolean} forward True if run forward, false if run backward (undo).
 */
CommentChangeClass.prototype.run = function(this: CommentChangeInstance, forward: boolean): void {
  var comment = this.getComment_();
  if (!comment) {
    console.warn('Can\'t change non-existent comment: ' + this.commentId);
    return;
  }
  var contents = forward ? this.newContents_ : this.oldContents_;

  if (Object.prototype.hasOwnProperty.call(contents, 'minimized')) {
    comment.setMinimized(!!contents['minimized']);
  }
  if (Object.prototype.hasOwnProperty.call(contents, 'width') &&
      Object.prototype.hasOwnProperty.call(contents, 'height')) {
    comment.setSize(Number(contents['width']), Number(contents['height']));
  }
  if (Object.prototype.hasOwnProperty.call(contents, 'text')) {
    comment.setText(String(contents['text']));
  }
};

/**
 * Class for a comment creation event.
 * @param {Blockly.WorkspaceComment | Blockly.ScratchBlockComment} comment
 *     The created comment. Null for a blank event.
 * @param {string=} opt_blockId Optional id for the block this comment belongs
 *     to, if it is a block comment.
 * @extends {Blockly.Events.CommentBase}
 * @constructor
 */
export interface CommentCreateInstance extends CommentBaseInstance {
  text: string;
  xy: GoogCoordinate;
  width: number;
  height: number;
  minimized: boolean;
  xml: Element;
}

interface CommentCreateConstructor extends EventConstructorBase<CommentCreateInstance> {
  new (comment: CommentLike | null): CommentCreateInstance;
  prototype: CommentCreateInstance;
}

/**
 * Class for a comment creation event.
 */
function CommentCreate(this: CommentCreateInstance, comment: CommentLike | null): void {
  if (!comment) {
    return;  // Blank event to be populated by fromJson.
  }
  CommentBaseProto.constructor.call(this, comment);

  /**
   * The text content of this comment.
   * @type {string}
   */
  this.text = comment.getText();

  /**
   * The XY position of this comment on the workspace.
   * @type {goog.math.Coordinate}
   */
  this.xy = comment.getXY();

  var hw = comment.getHeightWidth();

  /**
   * The width of this comment when it is full size.
   * @type {number}
   */
  this.width = hw.width;

  /**
   * The height of this comment when it is full size.
   * @type {number}
   */
  this.height = hw.height;

  /**
   * Whether or not this comment is minimized.
   * @type {boolean}
   */
  this.minimized = comment.isMinimized() || false;

  this.xml = comment.toXmlWithXY();
}

const CommentCreateClass = defineClass<CommentCreateConstructor>(CommentCreate);
inherits(CommentCreateClass, CommentBaseClass);
Blockly.Events.CommentCreate = CommentCreateClass;

/**
 * Type of this event.
 * @type {string}
 */
CommentCreateClass.prototype.type = Blockly.Events.COMMENT_CREATE;

/**
 * Encode the event as JSON.
 * TODO (github.com/google/blockly/issues/1266): "Full" and "minimal"
 * serialization.
 * @return {!Object} JSON representation.
 */
CommentCreateClass.prototype.toJson = function(this: CommentCreateInstance): Record<string, unknown> {
  var json = CommentBaseProto.toJson.call(this);
  json['xml'] = Blockly.Xml.domToText(this.xml);
  return json;
};

/**
 * Decode the JSON event.
 * @param {!Object} json JSON representation.
 */
CommentCreateClass.prototype.fromJson = function(this: CommentCreateInstance, json: Record<string, unknown>): void {
  CommentBaseProto.fromJson.call(this, json);
  var dom = Blockly.Xml.textToDom('<xml>' + String(json['xml']) + '</xml>');
  this.xml = dom.firstElementChild as Element;
};

/**
 * Run a creation event.
 * @param {boolean} forward True if run forward, false if run backward (undo).
 */
CommentCreateClass.prototype.run = function(this: CommentCreateInstance, forward: boolean): void {
  if (forward) {
    var workspace = this.getEventWorkspace_();
    if (this.blockId) {
      var block = workspace.getBlockById(this.blockId);
      if (block) {
        block.setCommentText('', this.commentId, this.xy.x, this.xy.y, this.minimized);
      }
    } else {
      var xml = goog.dom.createDom('xml');
      xml.appendChild(this.xml);
      Blockly.Xml.domToWorkspace(xml, workspace);
    }
  } else {
    var comment = this.getComment_();
    if (comment) {
      comment.dispose(false, false);
    } else {
      // Only complain about root-level block.
      console.warn("Can't uncreate non-existent comment: " + this.commentId);
    }
  }
};

/**
 * Class for a comment deletion event.
 * @param {Blockly.WorkspaceComment | Blockly.ScratchBlockComment} comment
 *     The deleted comment. Null for a blank event.
 * @extends {Blockly.Events.CommentBase}
 * @constructor
 */
export interface CommentDeleteInstance extends CommentBaseInstance {
  text: string;
  xy: GoogCoordinate;
  width: number;
  height: number;
  minimized: boolean;
  xml: Element;
}

interface CommentDeleteConstructor extends EventConstructorBase<CommentDeleteInstance> {
  new (comment: CommentLike | null): CommentDeleteInstance;
  prototype: CommentDeleteInstance;
}

/**
 * Class for a comment deletion event.
 */
function CommentDelete(this: CommentDeleteInstance, comment: CommentLike | null): void {
  if (!comment) {
    return;  // Blank event to be populated by fromJson.
  }
  CommentBaseProto.constructor.call(this, comment);
  this.xy = comment.getXY();
  this.minimized = comment.isMinimized() || false;
  this.text = comment.getText();
  var hw = comment.getHeightWidth();
  this.height = hw.height;
  this.width = hw.width;

  this.xml = comment.toXmlWithXY();
}

const CommentDeleteClass = defineClass<CommentDeleteConstructor>(CommentDelete);
inherits(CommentDeleteClass, CommentBaseClass);
Blockly.Events.CommentDelete = CommentDeleteClass;

/**
 * Type of this event.
 * @type {string}
 */
CommentDeleteClass.prototype.type = Blockly.Events.COMMENT_DELETE;

/**
 * Encode the event as JSON.
 * TODO (github.com/google/blockly/issues/1266): "Full" and "minimal"
 * serialization.
 * @return {!Object} JSON representation.
 */
CommentDeleteClass.prototype.toJson = function(this: CommentDeleteInstance): Record<string, unknown> {
  var json = CommentBaseProto.toJson.call(this);
  return json;
};

/**
 * Decode the JSON event.
 * @param {!Object} json JSON representation.
 */
CommentDeleteClass.prototype.fromJson = function(this: CommentDeleteInstance, json: Record<string, unknown>): void {
  CommentBaseProto.fromJson.call(this, json);
};

/**
 * Run a creation event.
 * @param {boolean} forward True if run forward, false if run backward (undo).
 */
CommentDeleteClass.prototype.run = function(this: CommentDeleteInstance, forward: boolean): void {
  if (forward) {
    var comment = this.getComment_();
    if (comment) {
      comment.dispose(false, false);
    } else {
      // Only complain about root-level block.
      console.warn("Can't delete non-existent comment: " + this.commentId);
    }
  } else {
    var workspace = this.getEventWorkspace_();
    if (this.blockId) {
      var block = workspace.getBlockById(this.blockId);
      if (block) {
        block.setCommentText(this.text, this.commentId, this.xy.x, this.xy.y, this.minimized);
        block.comment?.setSize(this.width, this.height);
      }
    } else {
      var xml = goog.dom.createDom('xml');
      xml.appendChild(this.xml);
      Blockly.Xml.domToWorkspace(xml, workspace);
    }
  }
};

/**
 * Class for a comment move event.  Created before the move.
 * @param {Blockly.WorkspaceComment | Blockly.ScratchBlockComment} comment
 *     The comment that is being moved. Null for a blank event.
 * @extends {Blockly.Events.CommentBase}
 * @constructor
 */
export interface CommentMoveInstance extends CommentBaseInstance {
  comment_: CommentLike | null;
  workspaceWidth_: number;
  oldCoordinate_: GoogCoordinate;
  newCoordinate_: GoogCoordinate | null;
  currentLocation_(): GoogCoordinate;
  recordNew(): void;
  setOldCoordinate(xy: GoogCoordinate): void;
}

interface CommentMoveConstructor extends EventConstructorBase<CommentMoveInstance> {
  new (comment: CommentLike | null): CommentMoveInstance;
  prototype: CommentMoveInstance;
}

/**
 * Class for a comment move event.  Created before the move.
 */
function CommentMove(this: CommentMoveInstance, comment: CommentLike | null): void {
  if (!comment) {
    return;  // Blank event to be populated by fromJson.
  }
  CommentBaseProto.constructor.call(this, comment);

  /**
   * The comment that is being moved.  Will be cleared after recording the new
   * location.
   * @type {?Blockly.WorkspaceComment | Blockly.ScratchBlockComment}
   */
  this.comment_ = comment;

  this.workspaceWidth_ = comment.workspace.getWidth();
  /**
   * The location before the move, in workspace coordinates.
   * @type {!goog.math.Coordinate}
   */
  this.oldCoordinate_ = this.currentLocation_();

  /**
   * The location after the move, in workspace coordinates.
   * @type {!goog.math.Coordinate}
   */
  this.newCoordinate_ = null;
}

const CommentMoveClass = defineClass<CommentMoveConstructor>(CommentMove);
inherits(CommentMoveClass, CommentBaseClass);
Blockly.Events.CommentMove = CommentMoveClass;

/**
 * Calculate the current, language agnostic location of the comment.
 * This value should not report different numbers in LTR vs. RTL.
 * @return {goog.math.Coordinate} The location of the comment.
 * @private
 */
CommentMoveClass.prototype.currentLocation_ = function(this: CommentMoveInstance): GoogCoordinate {
  var comment = this.comment_!;
  var xy = comment.getXY();
  if (!comment.workspace.RTL) {
    return new goog.math.Coordinate(xy.x, xy.y);
  }

  var rtlAwareX;
  if (comment instanceof Blockly.ScratchBlockComment) {
    var scratchComment = comment as CommentLike;
    var commentWidth = scratchComment.getBubbleSize().width;
    rtlAwareX = this.workspaceWidth_ - xy.x - commentWidth;
  } else {
    rtlAwareX = this.workspaceWidth_ - xy.x;
  }
  return new goog.math.Coordinate(rtlAwareX, xy.y);
};

/**
 * Record the comment's new location.  Called after the move.  Can only be
 * called once.
 */
CommentMoveClass.prototype.recordNew = function(this: CommentMoveInstance): void {
  if (!this.comment_) {
    throw new Error('Tried to record the new position of a comment on the ' +
        'same event twice.');
  }
  this.newCoordinate_ = this.currentLocation_();
  this.comment_ = null;
};

/**
 * Type of this event.
 * @type {string}
 */
CommentMoveClass.prototype.type = Blockly.Events.COMMENT_MOVE;

/**
 * Override the location before the move.  Use this if you don't create the
 * event until the end of the move, but you know the original location.
 * @param {!goog.math.Coordinate} xy The location before the move, in workspace
 *     coordinates.
 */
CommentMoveClass.prototype.setOldCoordinate = function(
    this: CommentMoveInstance, xy: GoogCoordinate): void {
  var comment = this.comment_!;
  this.oldCoordinate_ = new goog.math.Coordinate(comment.workspace.RTL ?
      this.workspaceWidth_ - xy.x : xy.x, xy.y);
};

/**
 * Encode the event as JSON.
 * TODO (github.com/google/blockly/issues/1266): "Full" and "minimal"
 * serialization.
 * @return {!Object} JSON representation.
 */
CommentMoveClass.prototype.toJson = function(this: CommentMoveInstance): Record<string, unknown> {
  var json = CommentBaseProto.toJson.call(this);
  if (this.newCoordinate_) {
    json['newCoordinate'] = Math.round(this.newCoordinate_.x) + ',' +
        Math.round(this.newCoordinate_.y);
  }
  return json;
};

/**
 * Decode the JSON event.
 * @param {!Object} json JSON representation.
 */
CommentMoveClass.prototype.fromJson = function(this: CommentMoveInstance, json: Record<string, unknown>): void {
  CommentBaseProto.fromJson.call(this, json);

  if (json['newCoordinate']) {
    var xy = String(json['newCoordinate']).split(',');
    this.newCoordinate_ = new goog.math.Coordinate(
        parseFloat(xy[0] ?? '0'), parseFloat(xy[1] ?? '0'));
  }
};

/**
 * Does this event record any change of state?
 * @return {boolean} False if something changed.
 */
CommentMoveClass.prototype.isNull = function(this: CommentMoveInstance): boolean {
  return goog.math.Coordinate.equals(this.oldCoordinate_, this.newCoordinate_);
};

/**
 * Run a move event.
 * @param {boolean} forward True if run forward, false if run backward (undo).
 */
CommentMoveClass.prototype.run = function(this: CommentMoveInstance, forward: boolean): void {
  var comment = this.getComment_();
  if (!comment) {
    console.warn('Can\'t move non-existent comment: ' + this.commentId);
    return;
  }

  var target = (forward ? this.newCoordinate_ : this.oldCoordinate_)!;

  if (comment instanceof Blockly.ScratchBlockComment) {
    var scratchComment = comment as CommentLike;
    if (scratchComment.workspace.RTL) {
      scratchComment.moveTo(this.workspaceWidth_ - target.x, target.y);
    } else {
      scratchComment.moveTo(target.x, target.y);
    }
  } else {
    // TODO: Check if the comment is being dragged, and give up if so.
    var current = comment.getXY();
    if (comment.workspace.RTL) {
      var deltaX = target.x - (this.workspaceWidth_ - current.x);
      comment.moveBy(-deltaX, target.y - current.y);
    } else {
      comment.moveBy(target.x - current.x, target.y - current.y);
    }

  }
};
