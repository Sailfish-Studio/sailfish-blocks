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
 * @fileoverview Non-editable text field.  Used for titles, labels, etc.
 * @author fraser@google.com (Neil Fraser)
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
import './tooltip.js';
import '../closure-library/closure/goog/dom/dom.js';
import '../closure-library/closure/goog/math/size.js';
import '../closure-library/closure/goog/useragent/useragent.js';

/**
 * Class for a non-editable field.
 * @param {string} text The initial content of the field.
 * @param {string=} opt_class Optional CSS class for the field's text.
 * @extends {Blockly.Field}
 * @constructor
 */
export interface FieldLabelInstance extends FieldBaseInstance {
  class_?: string;
  textElement_: SvgElementWithTooltip | null;
}

interface FieldLabelConstructor extends FieldConstructorBase {
  new (text: string, opt_class?: string): FieldLabelInstance;
  prototype: FieldLabelInstance;
  fromJson(options: Record<string, unknown>): FieldLabelInstance;
}

/**
 * Class for a non-editable field.
 */
function FieldLabel(this: FieldLabelInstance, text: string, opt_class?: string): void {
  this.size_ = new goog.math.Size(0, 0);
  this.class_ = opt_class;
  this.setValue(text);
}

const FieldLabelClass = defineClass<FieldLabelConstructor>(FieldLabel);
inherits(FieldLabelClass, Blockly.Field);
Blockly.FieldLabel = FieldLabelClass;

/**
 * Construct a FieldLabel from a JSON arg object,
 * dereferencing any string table references.
 * @param {!Object} options A JSON object with options (text, and class).
 * @returns {!Blockly.FieldLabel} The new field instance.
 * @package
 * @nocollapse
 */
FieldLabelClass.fromJson = function(options: Record<string, unknown>): FieldLabelInstance {
  var text = Blockly.utils.replaceMessageReferences(options['text']);
  return new FieldLabelClass(text, options['class'] as string | undefined);
};

/**
 * Editable fields usually show some sort of UI for the user to change them.
 * @type {boolean}
 * @public
 */
FieldLabelClass.prototype.EDITABLE = false;

/**
 * Serializable fields are saved by the XML renderer, non-serializable fields
 * are not.  Editable fields should be serialized.
 * @type {boolean}
 * @public
 */
FieldLabelClass.prototype.SERIALIZABLE = false;

/**
 * Install this text on a block.
 */
FieldLabelClass.prototype.init = function(this: FieldLabelInstance): void {
  if (this.textElement_) {
    // Text has already been initialized once.
    return;
  }
  // Build the DOM.
  this.textElement_ = Blockly.utils.createSvgElement('text',
      {
        'class': 'blocklyText',
        'y': Blockly.BlockSvg.FIELD_TOP_PADDING,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'dy': goog.userAgent.EDGE_OR_IE ? Blockly.Field.IE_TEXT_OFFSET : '0'
      }, null);
  if (this.class_) {
    Blockly.utils.addClass(this.textElement_, this.class_);
  }
  if (!this.visible_) {
    this.textElement_.style.display = 'none';
  }
  this.sourceBlock_?.getSvgRoot().appendChild(this.textElement_);

  // Configure the field to be transparent with respect to tooltips.
  this.textElement_.tooltip = this.sourceBlock_;
  Blockly.Tooltip.bindMouseEvents(this.textElement_);
  // Force a render.
  this.render_();
};

/**
 * Dispose of all DOM objects belonging to this text.
 */
FieldLabelClass.prototype.dispose = function(this: FieldLabelInstance): void {
  goog.dom.removeNode(this.textElement_);
  this.textElement_ = null;
};

/**
 * Gets the group element for this field.
 * Used for measuring the size and for positioning.
 * @return {!Element} The group element.
 */
FieldLabelClass.prototype.getSvgRoot = function(this: FieldLabelInstance): Element {
  return this.textElement_ as Element;
};

/**
 * Change the tooltip text for this field.
 * @param {string|!Element} newTip Text for tooltip or a parent element to
 *     link to for its tooltip.
 */
FieldLabelClass.prototype.setTooltip = function(this: FieldLabelInstance, newTip: unknown): void {
  if (this.textElement_) {
    this.textElement_.tooltip = newTip;
  }
};

Blockly.Field.register('field_label', FieldLabelClass);
