/**
 * @license
 * Visual Blocks Editor
 *
 * Copyright 2017 Massachusetts Institute of Technology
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
 * @fileoverview Vertical separator field. Draws a vertical line.
 * @author ericr@media.mit.edu (Eric Rosenbaum)
 */

import goog from './closure.ts';
import Blockly from './blockly_namespace.ts';
import {defineClass, inherits} from './closure.ts';
import type {
  FieldBaseInstance,
  FieldConstructorBase,
  SvgElementWithTooltip
} from './types.ts';
import './field.js';
import '../closure-library/closure/goog/dom/dom.js';
import '../closure-library/closure/goog/math/size.js';

/**
 * Class for a vertical separator line.
 * @extends {Blockly.Field}
 * @constructor
 */
export interface FieldVerticalSeparatorInstance extends FieldBaseInstance {
  width_: number;
  height_: number;
  lineElement_: SvgElementWithTooltip | null;
  setLineHeight(newHeight: number): void;
  setText(text: string | null): void;
}

interface FieldVerticalSeparatorConstructor extends FieldConstructorBase {
  new (): FieldVerticalSeparatorInstance;
  prototype: FieldVerticalSeparatorInstance;
  fromJson(_element?: Record<string, unknown>): FieldVerticalSeparatorInstance;
}

/**
 * Class for a vertical separator line.
 */
function FieldVerticalSeparator(this: FieldVerticalSeparatorInstance): void {
  this.sourceBlock_ = null;
  this.width_ = 1;
  this.height_ = Number(Blockly.BlockSvg.ICON_SEPARATOR_HEIGHT);
  this.size_ = new goog.math.Size(this.width_, this.height_);
}

const FieldVerticalSeparatorClass =
    defineClass<FieldVerticalSeparatorConstructor>(FieldVerticalSeparator);
inherits(FieldVerticalSeparatorClass, Blockly.Field);
Blockly.FieldVerticalSeparator = FieldVerticalSeparatorClass;

/**
 * Construct a FieldVerticalSeparator from a JSON arg object.
 * @param {!Object} _element A JSON object with options (unused, but passed in
 *     by Field.fromJson).
 * @returns {!Blockly.FieldVerticalSeparator} The new field instance.
 * @package
 * @nocollapse
 */
FieldVerticalSeparatorClass.fromJson = function(_element?: Record<string, unknown>): FieldVerticalSeparatorInstance {
  return new FieldVerticalSeparatorClass();
};
/**
 * Editable fields are saved by the XML renderer, non-editable fields are not.
 */
FieldVerticalSeparatorClass.prototype.EDITABLE = false;

/**
 * Install this field on a block.
 */
FieldVerticalSeparatorClass.prototype.init = function(this: FieldVerticalSeparatorInstance): void {
  if (this.fieldGroup_) {
    // Image has already been initialized once.
    return;
  }
  // Build the DOM.
  /** @type {SVGElement} */
  this.fieldGroup_ = Blockly.utils.createSvgElement('g', {}, null);
  if (!this.visible_) {
    this.fieldGroup_.style.display = 'none';
  }
  /** @type {SVGElement} */
  this.lineElement_ = Blockly.utils.createSvgElement('line',
      {
        'stroke': this.sourceBlock_?.getColourSecondary(),
        'stroke-linecap': 'round',
        'x1': 0,
        'y1': 0,
        'x2': 0,
        'y2': this.height_
      }, this.fieldGroup_);

  this.sourceBlock_?.getSvgRoot().appendChild(this.fieldGroup_);
};

/**
 * Set the height of the line element, without adjusting the field's height.
 * This allows the line's height to be changed without causing it to be
 * centered with the new height (needed for correct rendering of hat blocks).
 * @param {number} newHeight the new height for the line.
 * @package
 */
FieldVerticalSeparatorClass.prototype.setLineHeight = function(
    this: FieldVerticalSeparatorInstance, newHeight: number): void {
  this.lineElement_?.setAttribute('y2', String(newHeight));
};

/**
 * Dispose of all DOM objects belonging to this text.
 */
FieldVerticalSeparatorClass.prototype.dispose = function(this: FieldVerticalSeparatorInstance): void {
  goog.dom.removeNode(this.fieldGroup_);
  this.fieldGroup_ = null;
  this.lineElement_ = null;
};

/**
 * Get the value of this field. A no-op in this case.
 * @return {string} null.
 * @override
 */
FieldVerticalSeparatorClass.prototype.getValue = function(this: FieldVerticalSeparatorInstance): null {
  return null;
};

/**
 * Set the value of this field. A no-op in this case.
 * @param {?string} src New value.
 * @override
 */
FieldVerticalSeparatorClass.prototype.setValue = function(
    this: FieldVerticalSeparatorInstance, _src: string | null): void {
  // No-op: the separator has no value.
};

/**
 * Set the text of this field. A no-op in this case.
 * @param {?string} alt New text.
 * @override
 */
FieldVerticalSeparatorClass.prototype.setText = function(
    this: FieldVerticalSeparatorInstance, _alt: string | null): void {
  // No-op: the separator has no text.
};

/**
 * Separator lines are fixed width, no need to render.
 * @private
 */
FieldVerticalSeparatorClass.prototype.render_ = function(this: FieldVerticalSeparatorInstance): void {
  // NOP
};

/**
 * Separator lines are fixed width, no need to update.
 * @private
 */
FieldVerticalSeparatorClass.prototype.updateWidth = function(this: FieldVerticalSeparatorInstance): void {
  // NOP
};

Blockly.Field.register(
    'field_vertical_separator', FieldVerticalSeparatorClass);
