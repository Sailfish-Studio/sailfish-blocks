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
 * @fileoverview Dropdown input field.  Used for editable titles and variables.
 * In the interests of a consistent UI, the toolbox shares some functions and
 * properties with the context menu.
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
import type {GoogMenu, GoogMenuItem} from './closure.ts';
import './field.js';
import './dropdowndiv.js';
import '../closure-library/closure/goog/dom/dom.js';
import '../closure-library/closure/goog/events/events.js';
import '../closure-library/closure/goog/style/style.js';
import '../closure-library/closure/goog/ui/menu.js';
import '../closure-library/closure/goog/ui/menuitem.js';
import '../closure-library/closure/goog/useragent/useragent.js';

/**
 * Class for an editable dropdown field.
 * @param {(!Array.<!Array>|!Function)} menuGenerator An array of options
 *     for a dropdown list, or a function which generates these options.
 * @param {Function=} opt_validator A function that is executed when a new
 *     option is selected, with the newly selected value as its sole argument.
 *     If it returns a value, that value (which must be one of the options) will
 *     become selected in place of the newly selected option, unless the return
 *     value is null, in which case the change is aborted.
 * @extends {Blockly.Field}
 * @constructor
 */
export interface FieldDropdownInstance extends FieldBaseInstance {
  menuGenerator_: unknown;
  selectedItem: GoogMenuItem | null;
  value_: unknown;
  imageElement_: SvgElementWithTooltip | null;
  imageJson_: Record<string, unknown> | null;
  arrowSize_: number;
  arrowX_: number;
  arrowY_: number;
  arrow_: SvgElementWithTooltip | null;
  box_: SvgElementWithTooltip | null;
  dropDownOpen_: boolean;
  disableColourChange_: boolean;
  prefixField: string | null;
  suffixField: string | null;
  CURSOR: string;
  init(): void;
  showEditor_(): void;
  onHide(): void;
  onItemSelected(menu: GoogMenu, menuItem: unknown): void;
  trimOptions_(): void;
  isOptionListDynamic(): boolean;
  getOptions(): unknown[][];
  getValue(): unknown;
  setValue(newValue: unknown): void;
  setText(text: string | null): void;
  positionArrow(x: number): number;
}

interface FieldDropdownConstructor extends FieldConstructorBase {
  new (menuGenerator: unknown, opt_validator?: (value: unknown) => unknown): FieldDropdownInstance;
  prototype: FieldDropdownInstance;
  fromJson(element: Record<string, unknown>): FieldDropdownInstance;
  CHECKMARK_OVERHANG: number;
}

interface FieldBasePrototype {
  constructor: {call(thisArg: unknown, value?: unknown, validator?: unknown): void};
  init(this: FieldBaseInstance): void;
  dispose(this: FieldBaseInstance): void;
}

const FieldBaseProto = Blockly.Field.prototype as unknown as FieldBasePrototype;

/**
 * Class for an editable dropdown field.
 */
function FieldDropdown(this: FieldDropdownInstance, menuGenerator: unknown,
    opt_validator?: (value: unknown) => unknown): void {
  this.menuGenerator_ = menuGenerator;
  this.trimOptions_();
  var firstTuple = this.getOptions()[0];

  // Call parent's constructor.
  FieldBaseProto.constructor.call(this, firstTuple ? firstTuple[1] : '', opt_validator);
  this.addArgType('dropdown');
}

const FieldDropdownClass = defineClass<FieldDropdownConstructor>(FieldDropdown);
inherits(FieldDropdownClass, Blockly.Field);
Blockly.FieldDropdown = FieldDropdownClass;

/**
 * Construct a FieldDropdown from a JSON arg object.
 * @param {!Object} element A JSON object with options.
 * @returns {!Blockly.FieldDropdown} The new field instance.
 * @package
 * @nocollapse
 */
FieldDropdownClass.fromJson = function(element: Record<string, unknown>): FieldDropdownInstance {
  return new FieldDropdownClass(element['options']);
};

/**
 * Horizontal distance that a checkmark overhangs the dropdown.
 */
FieldDropdownClass.CHECKMARK_OVERHANG = 25;

/**
 * Mouse cursor style when over the hotspot that initiates the editor.
 */
FieldDropdownClass.prototype.CURSOR = 'default';

/**
 * Closure menu item currently selected.
 * @type {?goog.ui.MenuItem}
 */
FieldDropdownClass.prototype.selectedItem = null;

/**
 * Language-neutral currently selected string or image object.
 * @type {string|!Object}
 * @private
 */
FieldDropdownClass.prototype.value_ = '';

/**
 * SVG image element if currently selected option is an image, or null.
 * @type {SVGElement}
 * @private
 */
FieldDropdownClass.prototype.imageElement_ = null;

/**
 * Object with src, height, width, and alt attributes if currently selected
 * option is an image, or null.
 * @type {Object}
 * @private
 */
FieldDropdownClass.prototype.imageJson_ = null;

/**
 * Install this dropdown on a block.
 */
FieldDropdownClass.prototype.init = function(this: FieldDropdownInstance): void {
  if (this.fieldGroup_) {
    // Dropdown has already been initialized once.
    return;
  }
  // Add dropdown arrow: "option ▾" (LTR) or "▾ אופציה" (RTL)
  // Positioned on render, after text size is calculated.
  /** @type {Number} */
  this.arrowSize_ = 12;
  /** @type {Number} */
  this.arrowX_ = 0;
  /** @type {Number} */
  this.arrowY_ = 11;
  this.arrow_ = Blockly.utils.createSvgElement('image', {
    'height': this.arrowSize_ + 'px',
    'width': this.arrowSize_ + 'px'
  });
  this.arrow_?.setAttributeNS('http://www.w3.org/1999/xlink',
      'xlink:href', (Blockly.mainWorkspace?.options.pathToMedia ?? '') + 'dropdown-arrow.svg');
  this.className_ += ' blocklyDropdownText';

  FieldBaseProto.init.call(this);
  // If not in a shadow block, draw a box.
  if (!this.sourceBlock_?.isShadow()) {
    this.box_ = Blockly.utils.createSvgElement('rect', {
      'rx': Blockly.BlockSvg.CORNER_RADIUS,
      'ry': Blockly.BlockSvg.CORNER_RADIUS,
      'x': 0,
      'y': 0,
      'width': this.size_.width,
      'height': this.size_.height,
      'stroke': this.sourceBlock_?.getColourTertiary(),
      'fill': this.sourceBlock_?.getColour(),
      'class': 'blocklyBlockBackground',
      'fill-opacity': 1
    }, null);
    (this.fieldGroup_ as SvgElementWithTooltip | null)?.insertBefore(this.box_, this.textElement_);
  }
  // Force a reset of the text to add the arrow.
  var text = this.text_;
  this.text_ = null;
  this.setText(text);
};

/**
 * Create a dropdown menu under the text.
 * @private
 */
FieldDropdownClass.prototype.showEditor_ = function(this: FieldDropdownInstance): void {
  var options = this.getOptions();
  if (options.length == 0) return;

  this.dropDownOpen_ = true;
  // If there is an existing drop-down someone else owns, hide it immediately and clear it.
  Blockly.DropDownDiv.hideWithoutAnimation();
  Blockly.DropDownDiv.clearContent();

  var contentDiv = Blockly.DropDownDiv.getContentDiv();

  const onItemSelected = this.onItemSelected.bind(this);

  function callback(this: GoogMenu, e: {target: unknown}): void {
    var menuItem = e.target;
    if (menuItem) {
      onItemSelected(this, menuItem);
    }
    Blockly.DropDownDiv.hide();
    Blockly.Events.setGroup(false);
  }

  var menu = new goog.ui.Menu();
  menu.setRightToLeft(this.sourceBlock_?.RTL ?? false);
  for (var i = 0; i < options.length; i++) {
    var tuple = options[i];
    if (!tuple) {
      continue;
    }
    var content: unknown = tuple[0]; // Human-readable text or image.
    var value = tuple[1];            // Language-neutral value.
    if (content && typeof content == 'object') {
      // An image, not text.
      var imageJson = content as Record<string, unknown>;
      var image = new Image(Number(imageJson['width']), Number(imageJson['height']));
      image.src = String(imageJson['src'] ?? '');
      image.alt = String(imageJson['alt'] || '');
      content = image;
    }
    var menuItem = new goog.ui.MenuItem(content);
    menuItem.setRightToLeft(this.sourceBlock_?.RTL ?? false);
    menuItem.setValue(value);
    menuItem.setCheckable(true);
    menu.addChild(menuItem, true);
    var checked = (value == this.value_);
    menuItem.setChecked(checked);
    if (checked) {
      this.selectedItem = menuItem;
    }
  }
  // Listen for mouse/keyboard events.
  goog.events.listen(menu, goog.ui.Component.EventType.ACTION, callback);

  // Record windowSize and scrollOffset before adding menu.
  menu.render(contentDiv);
  var menuDom = menu.getElement();
  Blockly.utils.addClass(menuDom, 'blocklyDropdownMenu');
  // Record menuSize after adding menu.
  var menuSize: {width: number; height: number} = goog.style.getSize(menuDom);
  // Recalculate height for the total content, not only box height.
  menuSize.height = menuDom.scrollHeight;

  var primaryColour = (this.sourceBlock_?.isShadow()) ?
    this.sourceBlock_.parentBlock_?.getColour() : this.sourceBlock_?.getColour();
  var tertiaryColour = (this.sourceBlock_?.isShadow()) ?
    this.sourceBlock_.parentBlock_?.getColourTertiary() : this.sourceBlock_?.getColourTertiary();

  Blockly.DropDownDiv.setColour(primaryColour ?? '', tertiaryColour ?? '');

  var category = (this.sourceBlock_?.isShadow()) ?
    this.sourceBlock_.parentBlock_?.getCategory() : this.sourceBlock_?.getCategory();
  Blockly.DropDownDiv.setCategory(category);

  // Calculate positioning based on the field position.
  var scale = this.sourceBlock_?.workspace.scale ?? 1;
  var bBox = {width: this.size_.width, height: this.size_.height};
  bBox.width *= scale;
  bBox.height *= scale;
  var position = this.fieldGroup_?.getBoundingClientRect() ??
      {left: 0, top: 0, width: 0, height: 0};
  var primaryX = position.left + bBox.width / 2;
  var primaryY = position.top + bBox.height;
  var secondaryX = primaryX;
  var secondaryY = position.top;
  // Set bounds to workspace; show the drop-down.
  Blockly.DropDownDiv.setBoundsElement(
      this.sourceBlock_?.workspace.getParentSvg().parentNode);
  Blockly.DropDownDiv.show(
      this, primaryX, primaryY, secondaryX, secondaryY, this.onHide.bind(this));

  menu.setAllowAutoFocus(true);
  menuDom.focus();

  // Update colour to look selected.
  if (!this.disableColourChange_) {
    if (this.sourceBlock_?.isShadow()) {
      this.sourceBlock_?.setShadowColour(this.sourceBlock_?.getColourQuaternary() ?? '');
    } else if (this.box_) {
      this.box_.setAttribute('fill', this.sourceBlock_?.getColourQuaternary() ?? '');
    }
  }
};

/**
 * Callback for when the drop-down is hidden.
 */
FieldDropdownClass.prototype.onHide = function(this: FieldDropdownInstance): void {
  this.dropDownOpen_ = false;
  // Update colour to look selected.
  if (!this.disableColourChange_ && this.sourceBlock_) {
    if (this.sourceBlock_.isShadow()) {
      this.sourceBlock_.clearShadowColour();
    } else if (this.box_) {
      this.box_.setAttribute('fill', this.sourceBlock_.getColour());
    }
  }
};

/**
 * Handle the selection of an item in the dropdown menu.
 * @param {!goog.ui.Menu} menu The Menu component clicked.
 * @param {!goog.ui.MenuItem} menuItem The MenuItem selected within menu.
 */
FieldDropdownClass.prototype.onItemSelected = function(
    this: FieldDropdownInstance, _menu: GoogMenu, menuItem: unknown): void {
  if (!menuItem || typeof (menuItem as GoogMenuItem).getValue !== 'function') {
    return;
  }
  var value = (menuItem as GoogMenuItem).getValue();
  if (this.sourceBlock_) {
    // Call any validation function, and allow it to override.
    value = this.callValidator(value);
  }
  // If the value of the menu item is a function, call it and do not select it.
  if (typeof value == 'function') {
    (value as () => void)();
    return;
  }
  if (value !== null) {
    this.setValue(value);
  }
};

/**
 * @private
 */
FieldDropdownClass.prototype.trimOptions_ = function(this: FieldDropdownInstance): void {
  this.prefixField = null;
  this.suffixField = null;
  var options = this.menuGenerator_;
  if (!goog.isArray(options)) {
    return;
  }
  var tuples = options as unknown[][];

  // Localize label text and image alt text.
  for (var i = 0; i < tuples.length; i++) {
    var tuple = tuples[i];
    var label: unknown = tuple ? tuple[0] : undefined;
    if (tuple && typeof label == 'string') {
      tuple[0] = Blockly.utils.replaceMessageReferences(label);
    } else if (tuple && label && typeof label == 'object') {
      var imageLabel = label as Record<string, unknown>;
      if (imageLabel['alt'] != null) {
        imageLabel['alt'] = Blockly.utils.replaceMessageReferences(imageLabel['alt']);
      }
    }
  }
};

/**
 * @return {boolean} True if the option list is generated by a function.
 *     Otherwise false.
 */
FieldDropdownClass.prototype.isOptionListDynamic = function(this: FieldDropdownInstance): boolean {
  return goog.isFunction(this.menuGenerator_);
};

/**
 * Return a list of the options for this dropdown.
 * @return {!Array.<!Array>} Array of option tuples:
 *     (human-readable text or image, language-neutral name).
 */
FieldDropdownClass.prototype.getOptions = function(this: FieldDropdownInstance): unknown[][] {
  if (goog.isFunction(this.menuGenerator_)) {
    var generator = this.menuGenerator_ as (this: FieldDropdownInstance) => unknown[][];
    return generator.call(this);
  }
  return this.menuGenerator_ as unknown[][];
};

/**
 * Get the language-neutral value from this dropdown menu.
 * @return {string} Current text.
 */
FieldDropdownClass.prototype.getValue = function(this: FieldDropdownInstance): unknown {
  return this.value_;
};

/**
 * Set the language-neutral value for this dropdown menu.
 * @param {string} newValue New value to set.
 */
FieldDropdownClass.prototype.setValue = function(
    this: FieldDropdownInstance, newValue: unknown): void {
  if (newValue === null || newValue === this.value_) {
    return;  // No change if null.
  }
  if (this.sourceBlock_ && Blockly.Events.isEnabled()) {
    Blockly.Events.fire(new Blockly.Events.BlockChange(
        this.sourceBlock_, 'field', this.name, this.value_, newValue));
  }
  // Clear menu item for old value.
  if (this.selectedItem) {
    this.selectedItem.setChecked(false);
    this.selectedItem = null;
  }
  this.value_ = newValue;
  // Look up and display the human-readable text.
  var options = this.getOptions();
  for (var i = 0; i < options.length; i++) {
    // Options are tuples of human-readable text and language-neutral values.
    var tuple = options[i];
    if (tuple && tuple[1] == newValue) {
      var content: unknown = tuple[0];
      if (content && typeof content == 'object') {
        this.imageJson_ = content as Record<string, unknown>;
        this.text_ = String((content as Record<string, unknown>)['alt'] ?? '');
      } else {
        this.imageJson_ = null;
        this.text_ = String(content ?? '');
      }
      // Always rerender if either the value or the text has changed.
      this.forceRerender();
      return;
    }
  }
  // Value not found.  Add it, maybe it will become valid once set
  // (like variable names).
  this.text_ = String(newValue ?? '');
  this.forceRerender();
};

/**
 * Sets the text in this field.  Trigger a rerender of the source block.
 * @param {?string} text New text.
 */
FieldDropdownClass.prototype.setText = function(
    this: FieldDropdownInstance, text: string | null): void {
  if (text === null || text === this.text_) {
    // No change if null.
    return;
  }
  this.text_ = text;
  this.updateTextNode_();

  if (this.textElement_ && this.arrow_) {
    this.textElement_.parentNode?.appendChild(this.arrow_);
  }
  if (this.sourceBlock_ && this.sourceBlock_.rendered) {
    this.sourceBlock_.render();
    this.sourceBlock_.bumpNeighbours_();
  }
};

/**
 * Position a drop-down arrow at the appropriate location at render-time.
 * @param {number} x X position the arrow is being rendered at, in px.
 * @return {number} Amount of space the arrow is taking up, in px.
 */
FieldDropdownClass.prototype.positionArrow = function(this: FieldDropdownInstance, x: number): number {
  if (!this.arrow_) {
    return 0;
  }

  var addedWidth = 0;
  var arrowPadding = Number(Blockly.BlockSvg.DROPDOWN_ARROW_PADDING);
  if (this.sourceBlock_?.RTL) {
    this.arrowX_ = this.arrowSize_ - arrowPadding;
    addedWidth = this.arrowSize_ + arrowPadding;
  } else {
    this.arrowX_ = x + arrowPadding / 2;
    addedWidth = this.arrowSize_ + arrowPadding;
  }
  if (this.box_) {
    // Bump positioning to the right for a box-type drop-down.
    this.arrowX_ += Number(Blockly.BlockSvg.BOX_FIELD_PADDING);
  }
  this.arrow_?.setAttribute('transform',
      'translate(' + this.arrowX_ + ',' + this.arrowY_ + ')');
  return addedWidth;
};

/**
 * Close the dropdown menu if this input is being deleted.
 */
FieldDropdownClass.prototype.dispose = function(this: FieldDropdownInstance): void {
  this.selectedItem = null;
  Blockly.WidgetDiv.hideIfOwner(this);
  FieldBaseProto.dispose.call(this);
};

Blockly.Field.register('field_dropdown', FieldDropdownClass);
