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
 * @fileoverview Image field.  Used for pictures, icons, etc.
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
import '../closure-library/closure/goog/dom/dom.js';
import '../closure-library/closure/goog/math/size.js';
import '../closure-library/closure/goog/useragent/useragent.js';

/**
 * Class for an image on a block.
 * @param {string} src The URL of the image.
 * @param {number} width Width of the image.
 * @param {number} height Height of the image.
 * @param {string=} opt_alt Optional alt text for when block is collapsed.
 * @param {boolean} flip_rtl Whether to flip the icon in RTL
 * @extends {Blockly.Field}
 * @constructor
 */
export interface FieldImageInstance extends FieldBaseInstance {
  src_: string;
  flipRTL_: boolean;
  width_: number;
  height_: number;
  imageElement_: SvgElementWithTooltip | null;
  getFlipRTL(): boolean;
  setText(alt: string | null): void;
}

interface FieldImageConstructor extends FieldConstructorBase {
  new (src: string, width: number | string, height: number | string,
       opt_alt?: string, flip_rtl?: boolean): FieldImageInstance;
  prototype: FieldImageInstance;
  fromJson(options: Record<string, unknown>): FieldImageInstance;
}

/**
 * Class for an image on a block.
 */
function FieldImage(this: FieldImageInstance, src: string,
    width: number | string, height: number | string, opt_alt?: string,
    flip_rtl?: boolean): void {
  this.sourceBlock_ = null;

  // Ensure height and width are numbers.  Strings are bad at math.
  this.height_ = Number(height);
  this.width_ = Number(width);
  this.size_ = new goog.math.Size(this.width_, this.height_);
  this.text_ = opt_alt || '';
  this.flipRTL_ = !!flip_rtl;
  this.setValue(src);
}

const FieldImageClass = defineClass<FieldImageConstructor>(FieldImage);
inherits(FieldImageClass, Blockly.Field);
Blockly.FieldImage = FieldImageClass;

/**
 * Construct a FieldImage from a JSON arg object,
 * dereferencing any string table references.
 * @param {!Object} options A JSON object with options (src, width, height, alt,
 *     and flipRtl/flip_rtl).
 * @returns {!Blockly.FieldImage} The new field instance.
 * @package
 * @nocollapse
 */
FieldImageClass.fromJson = function(options: Record<string, unknown>): FieldImageInstance {
  var src = Blockly.utils.replaceMessageReferences(options['src']);
  var width = Number(Blockly.utils.replaceMessageReferences(options['width']));
  var height =
      Number(Blockly.utils.replaceMessageReferences(options['height']));
  var alt = Blockly.utils.replaceMessageReferences(options['alt']);
  var flip_rtl = !!options['flip_rtl'] || !!options['flipRtl'];
  return new FieldImageClass(src, width, height, alt, flip_rtl);
};

/**
 * Editable fields are saved by the XML renderer, non-editable fields are not.
 */
FieldImageClass.prototype.EDITABLE = false;

/**
 * Install this image on a block.
 */
FieldImageClass.prototype.init = function(this: FieldImageInstance): void {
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
  this.imageElement_ = Blockly.utils.createSvgElement(
      'image',
      {
        'height': this.height_ + 'px',
        'width': this.width_ + 'px'
      },
      this.fieldGroup_);
  this.setValue(this.src_);
  this.sourceBlock_?.getSvgRoot().appendChild(this.fieldGroup_);

  // Configure the field to be transparent with respect to tooltips.
  this.setTooltip(this.sourceBlock_);
  Blockly.Tooltip.bindMouseEvents(this.imageElement_);
};

/**
 * Dispose of all DOM objects belonging to this text.
 */
FieldImageClass.prototype.dispose = function(this: FieldImageInstance): void {
  goog.dom.removeNode(this.fieldGroup_);
  this.fieldGroup_ = null;
  this.imageElement_ = null;
};

/**
 * Change the tooltip text for this field.
 * @param {string|!Element} newTip Text for tooltip or a parent element to
 *     link to for its tooltip.
 */
FieldImageClass.prototype.setTooltip = function(this: FieldImageInstance, newTip: unknown): void {
  if (this.imageElement_) {
    this.imageElement_.tooltip = newTip;
  }
};

/**
 * Get the source URL of this image.
 * @return {string} Current text.
 * @override
 */
FieldImageClass.prototype.getValue = function(this: FieldImageInstance): string {
  return this.src_;
};

/**
 * Set the source URL of this image.
 * @param {?string} src New source.
 * @override
 */
FieldImageClass.prototype.setValue = function(this: FieldImageInstance, src: string | null): void {
  if (src === null) {
    // No change if null.
    return;
  }
  this.src_ = src;
  if (this.imageElement_) {
    // Extension blocks can't rely on having access to pathToMedia, so we allow this fake URL
    // protocol instead.
    var mediaPrefix = 'media://';
    if (src.startsWith(mediaPrefix)) {
      var workspace = (this.sourceBlock_ && this.sourceBlock_.workspace) ||
          Blockly.mainWorkspace;
      var pathToMedia = workspace && workspace.options &&
          workspace.options.pathToMedia;
      if (!pathToMedia) {
        throw new Error('Cannot resolve media:// URL: no workspace media path');
      }
      src = pathToMedia + src.substring(mediaPrefix.length);
    }
    // SVG 2 replaced xlink:href with plain href. Set both so modern browsers
    // (and DOM inspection) see a non-empty source while older engines keep
    // working through the deprecated xlink attribute.
    this.imageElement_.setAttribute('href', src || '');
    this.imageElement_.setAttributeNS('http://www.w3.org/1999/xlink',
        'xlink:href', src || '');
  }
};

/**
 * Get whether to flip this image in RTL
 * @return {boolean} True if we should flip in RTL.
 */
FieldImageClass.prototype.getFlipRTL = function(this: FieldImageInstance): boolean {
  return this.flipRTL_;
};

/**
 * Set the alt text of this image.
 * @param {?string} alt New alt text.
 * @override
 */
FieldImageClass.prototype.setText = function(this: FieldImageInstance, alt: string | null): void {
  if (alt === null) {
    // No change if null.
    return;
  }
  this.text_ = alt;
};

/**
 * Images are fixed width, no need to render.
 * @private
 */
FieldImageClass.prototype.render_ = function(this: FieldImageInstance): void {
  // NOP
};

/**
 * Images are fixed width, no need to update.
 * @private
 */
FieldImageClass.prototype.updateWidth = function(this: FieldImageInstance): void {
  // NOP
};

Blockly.Field.register('field_image', FieldImageClass);
