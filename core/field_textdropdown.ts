/**
 * @license
 * Visual Blocks Editor
 *
 * Copyright 2013 Google Inc.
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
 * @fileoverview Combination text + drop-down field
 * @author tmickel@mit.edu (Tim Mickel)
 */

import Blockly from './blockly_namespace.ts';
import {defineClass, inherits} from './closure.ts';
import type {FieldConstructorBase, SvgElementWithTooltip} from './types.ts';
import type {
  FieldDropdownPrototype,
  FieldTextInputPrototype
} from './blockly_namespace.ts';
import './dropdowndiv.js';
import './field_dropdown.ts';
import './field_textinput.js';
import '../closure-library/closure/goog/useragent/useragent.js';

/**
 * Class for a combination text + drop-down field.
 * @param {string} text The initial content of the text field.
 * @param {(!Array.<!Array.<string>>|!Function)} menuGenerator An array of
 *     options for a dropdown list, or a function which generates these options.
 * @param {Function=} opt_validator An optional function that is called
 *     to validate any constraints on what the user entered.  Takes the new
 *     text as an argument and returns the accepted text or null to abort
 *     the change.
 * @param {RegExp=} opt_restrictor An optional regular expression to restrict
 *     typed text to. Text that doesn't match the restrictor will never show
 *     in the text field.
 * @extends {Blockly.FieldTextInput}
 * @constructor
 */
export interface FieldTextDropdownInstance extends FieldTextInputPrototype {
  menuGenerator_: unknown;
  arrow_: SvgElementWithTooltip | null;
  arrowSize_: number;
  arrowX_: number;
  arrowY_: number;
  mouseUpWrapper_: unknown[] | null;
  dropDownOpen_: boolean;
  disableColourChange_: boolean;
  prefixField: string | null;
  suffixField: string | null;
  showDropdown_(): void;
  onHide(): void;
  positionArrow(x: number): number;
  getOptions_?: () => unknown[][];
}

interface FieldTextDropdownConstructor extends FieldConstructorBase {
  new (text: string, menuGenerator: unknown,
       opt_validator?: (value: unknown) => unknown,
       opt_restrictor?: RegExp): FieldTextDropdownInstance;
  prototype: FieldTextDropdownInstance;
  fromJson(element: Record<string, unknown>): FieldTextDropdownInstance;
}

const TextInputProto =
    Blockly.FieldTextInput.prototype as unknown as FieldTextInputPrototype & {
      constructor: {call(thisArg: unknown, text: string, validator?: unknown, restrictor?: unknown): void};
      dispose(this: FieldTextInputPrototype): void;
      showEditor_(this: FieldTextInputPrototype, ...args: unknown[]): void;
    };
const DropdownProto =
    Blockly.FieldDropdown.prototype as unknown as FieldDropdownPrototype;

/**
 * Class for a combination text + drop-down field.
 */
function FieldTextDropdown(this: FieldTextDropdownInstance, text: string,
    menuGenerator: unknown, opt_validator?: (value: unknown) => unknown,
    opt_restrictor?: RegExp): void {
  this.menuGenerator_ = menuGenerator;
  DropdownProto.trimOptions_.call(this);
  TextInputProto.constructor.call(this, text, opt_validator, opt_restrictor);
  this.addArgType('textdropdown');
}

const FieldTextDropdownClass =
    defineClass<FieldTextDropdownConstructor>(FieldTextDropdown);
inherits(FieldTextDropdownClass, Blockly.FieldTextInput);
Blockly.FieldTextDropdown = FieldTextDropdownClass;

/**
 * Construct a FieldTextDropdown from a JSON arg object,
 * dereferencing any string table references.
 * @param {!Object} element A JSON object with options.
 * @returns {!Blockly.FieldTextDropdown} The new field instance.
 * @package
 * @nocollapse
 */
FieldTextDropdownClass.fromJson = function(
    element: Record<string, unknown>): FieldTextDropdownInstance {
  var field = new FieldTextDropdownClass(
      String(element['text'] ?? ''), element['options']);
  if (typeof element['spellcheck'] == 'boolean') {
    field.setSpellcheck(element['spellcheck']);
  }
  return field;
};

/**
 * Install this text drop-down field on a block.
 */
FieldTextDropdownClass.prototype.init = function(this: FieldTextDropdownInstance): void {
  if (this.fieldGroup_) {
    // Text input + dropdown has already been initialized once.
    return;
  }
  TextInputProto.init.call(this);
  // Add dropdown arrow: "option ▾" (LTR) or "▾ אופציה" (RTL)
  // Positioned on render, after text size is calculated.
  if (!this.arrow_) {
    /** @type {Number} */
    this.arrowSize_ = 12;
    /** @type {Number} */
    this.arrowX_ = 0;
    /** @type {Number} */
    this.arrowY_ = 11;
    this.arrow_ = Blockly.utils.createSvgElement('image',
        {
          'height': this.arrowSize_ + 'px',
          'width': this.arrowSize_ + 'px'
        });
    this.arrow_.setAttributeNS('http://www.w3.org/1999/xlink',
        'xlink:href',
        (Blockly.mainWorkspace?.options.pathToMedia ?? '') + 'dropdown-arrow-dark.svg');
    this.arrow_.style.cursor = 'pointer';
    (this.fieldGroup_ as SvgElementWithTooltip | null)?.appendChild(this.arrow_);
    this.mouseUpWrapper_ =
        Blockly.bindEvent_(this.arrow_, 'mouseup', this, this.showDropdown_);
  }
  // Prevent the drop-down handler from changing the field colour on open.
  this.disableColourChange_ = true;
};

/**
 * Close the input widget if this input is being deleted.
 */
FieldTextDropdownClass.prototype.dispose = function(
    this: FieldTextDropdownInstance): void {
  if (this.mouseUpWrapper_) {
    Blockly.unbindEvent_(this.mouseUpWrapper_);
    this.mouseUpWrapper_ = null;
    Blockly.Touch.clearTouchIdentifier();
  }
  TextInputProto.dispose.call(this);
};

/**
 * If the drop-down isn't open, show the text editor.
 */
FieldTextDropdownClass.prototype.showEditor_ = function(
    this: FieldTextDropdownInstance): void {
  if (!this.dropDownOpen_) {
    TextInputProto.showEditor_.call(this, null, null,
        true, function(this: FieldTextDropdownInstance) {
          // When the drop-down arrow is clicked, hide text editor and show drop-down.
          Blockly.WidgetDiv.hide();
          this.showDropdown_();
          Blockly.Touch.clearTouchIdentifier();
        });
  }
};

/**
 * Return a list of the options for this dropdown.
 * See: Blockly.FieldDropDown.prototype.getOptions_.
 * @return {!Array.<!Array.<string>>} Array of option tuples:
 *     (human-readable text, language-neutral name).
 * @private
 */
FieldTextDropdownClass.prototype.getOptions_ = DropdownProto.getOptions_;

/**
 * Position a drop-down arrow at the appropriate location at render-time.
 * See: Blockly.FieldDropDown.prototype.positionArrow.
 * @param {number} x X position the arrow is being rendered at, in px.
 * @return {number} Amount of space the arrow is taking up, in px.
 */
FieldTextDropdownClass.prototype.positionArrow = DropdownProto.positionArrow;

/**
 * Create the dropdown menu.
 * @private
 */
FieldTextDropdownClass.prototype.showDropdown_ = DropdownProto.showEditor_;

/**
 * Callback when the drop-down menu is hidden.
 */
FieldTextDropdownClass.prototype.onHide = DropdownProto.onHide;

Blockly.Field.register('field_textdropdown', FieldTextDropdownClass);
