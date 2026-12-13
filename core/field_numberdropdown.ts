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
 * @fileoverview Combination number + drop-down field
 * @author tmickel@mit.edu (Tim Mickel)
 */

import Blockly from './blockly_namespace.ts';
import {defineClass, inherits} from './closure.ts';
import type {FieldConstructorBase} from './types.ts';
import type {FieldTextDropdownInstance} from './field_textdropdown.ts';
import './field_textdropdown.ts';
import '../closure-library/closure/goog/useragent/useragent.js';

/**
 * Class for a combination number + drop-down field.
 * @param {number|string} value The initial content of the field.
 * @param {(!Array.<!Array.<string>>|!Function)} menuGenerator An array of
 *     options for a dropdown list, or a function which generates these options.
 * @param {number|string|undefined} opt_min Minimum value.
 * @param {number|string|undefined} opt_max Maximum value.
 * @param {number|string|undefined} opt_precision Precision for value.
 * @param {Function=} opt_validator An optional function that is called
 *     to validate any constraints on what the user entered.  Takes the new
 *     text as an argument and returns the accepted text or null to abort
 *     the change.
 * @extends {Blockly.FieldTextInput}
 * @constructor
 */
export interface FieldNumberDropdownInstance extends FieldTextDropdownInstance {
  setConstraints_(opt_min?: number | string, opt_max?: number | string,
      opt_precision?: number | string): void;
}

interface FieldNumberDropdownConstructor extends FieldConstructorBase {
  new (value: number | string, menuGenerator: unknown,
       opt_min?: number | string, opt_max?: number | string,
       opt_precision?: number | string,
       opt_validator?: (value: unknown) => unknown): FieldNumberDropdownInstance;
  prototype: FieldNumberDropdownInstance;
  fromJson(element: Record<string, unknown>): FieldNumberDropdownInstance;
}

interface FieldTextDropdownPrototype {
  constructor: {
    call(thisArg: unknown, value: number | string, menuGenerator?: unknown,
      opt_validator?: unknown, opt_restrictor?: unknown): void;
  };
}

const TextDropdownProto =
    Blockly.FieldTextDropdown.prototype as unknown as FieldTextDropdownPrototype;

/**
 * Class for a combination number + drop-down field.
 */
function FieldNumberDropdown(this: FieldNumberDropdownInstance,
    value: number | string, menuGenerator: unknown,
    opt_min?: number | string, opt_max?: number | string,
    opt_precision?: number | string,
    opt_validator?: (value: unknown) => unknown): void {
  this.setConstraints_ = Blockly.FieldNumber.prototype.setConstraints_;

  var numRestrictor = Blockly.FieldNumber.prototype.getNumRestrictor.call(
      this, opt_min, opt_max, opt_precision
  );
  TextDropdownProto.constructor.call(
      this, value, menuGenerator, opt_validator, numRestrictor
  );
  this.addArgType('numberdropdown');
}

const FieldNumberDropdownClass =
    defineClass<FieldNumberDropdownConstructor>(FieldNumberDropdown);
inherits(FieldNumberDropdownClass, Blockly.FieldTextDropdown);
Blockly.FieldNumberDropdown = FieldNumberDropdownClass;

/**
 * Construct a FieldTextDropdown from a JSON arg object,
 * dereferencing any string table references.
 * @param {!Object} element A JSON object with options.
 * @returns {!Blockly.FieldNumberDropdown} The new field instance.
 * @package
 * @nocollapse
 */
FieldNumberDropdownClass.fromJson = function(
    element: Record<string, unknown>): FieldNumberDropdownInstance {
  return new FieldNumberDropdownClass(
      element['value'] as number | string, element['options'],
      element['min'] as number | string | undefined,
      element['max'] as number | string | undefined,
      element['precision'] as number | string | undefined
  );
};

Blockly.Field.register('field_numberdropdown', FieldNumberDropdownClass);
