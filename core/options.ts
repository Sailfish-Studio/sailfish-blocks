/**
 * @license
 * Visual Blocks Editor
 *
 * Copyright 2016 Google Inc.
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
 * @fileoverview Object that controls settings for the workspace.
 * @author fenichel@google.com (Rachel Fenichel)
 */

import Blockly from './blockly_namespace.ts';
import './colours.ts';

export interface GridOptions {
  spacing: number;
  colour: string;
  length: number;
  snap: boolean;
}

export interface ZoomOptions {
  controls: boolean;
  wheel: boolean;
  startScale: number;
  maxScale: number;
  minScale: number;
  scaleSpeed: number;
}

export interface OptionsInstance {
  RTL: boolean;
  oneBasedIndex: boolean;
  collapse: boolean;
  comments: boolean;
  disable: boolean;
  readOnly: boolean;
  pathToMedia: string;
  hasCategories: boolean;
  hasScrollbars: boolean;
  hasTrashcan: boolean;
  hasSounds: boolean;
  hasCss: boolean;
  horizontalLayout: boolean;
  languageTree: Element | null;
  gridOptions: GridOptions;
  zoomOptions: ZoomOptions;
  toolboxPosition: number;
  parentWorkspace: unknown;
  setMetrics: unknown;
  getMetrics: unknown;
  [key: string]: unknown;
}

export interface OptionsConstructor {
  new (options: Record<string, unknown>): OptionsInstance;
  prototype: OptionsInstance;
  parseToolboxTree(tree: unknown): Element | null;
  parseZoomOptions_(options: Record<string, unknown>): ZoomOptions;
  parseGridOptions_(options: Record<string, unknown>): GridOptions;
  [key: string]: unknown;
}

/**
 * Parse the user-specified options, using reasonable defaults where behaviour
 * is unspecified.
 * @param {!Object} options Dictionary of options.  Specification:
 *   https://developers.google.com/blockly/guides/get-started/web#configuration
 * @constructor
 */
function Options(this: OptionsInstance, options: Record<string, unknown>): void {
  var readOnly = !!options['readOnly'];
  var languageTree: Element | null;
  var hasCategories: boolean;
  var hasTrashcan: boolean;
  var hasCollapse: boolean;
  var hasComments: boolean;
  var hasDisable: boolean;
  var hasSounds: boolean;
  var oneBasedIndex: boolean;
  if (readOnly) {
    languageTree = null;
    hasCategories = false;
    hasTrashcan = false;
    hasCollapse = false;
    hasComments = false;
    hasDisable = false;
    hasSounds = false;
  } else {
    if (!options['toolbox'] && Blockly.Blocks.defaultToolbox) {
      var oParser = new DOMParser();
      var dom = oParser.parseFromString(String(Blockly.Blocks.defaultToolbox), 'text/xml');
      options['toolbox'] = dom.documentElement;
    }
    languageTree = Options.parseToolboxTree(options['toolbox']);
    hasCategories = Boolean(languageTree &&
        languageTree.getElementsByTagName('category').length);
    hasTrashcan = options['trashcan'] === undefined ?
        false : !!options['trashcan'];
    hasCollapse = options['collapse'] === undefined ?
        hasCategories : !!options['collapse'];
    hasComments = options['comments'] === undefined ?
        hasCategories : !!options['comments'];
    hasDisable = options['disable'] === undefined ?
        hasCategories : !!options['disable'];
    hasSounds = options['sounds'] === undefined ?
        true : !!options['sounds'];
  }
  var rtl = !!options['rtl'];
  var horizontalLayout = options['horizontalLayout'] as boolean | undefined;
  if (horizontalLayout === undefined) {
    horizontalLayout = false;
  }
  var toolboxAtStart: unknown = options['toolboxPosition'];
  if (toolboxAtStart === 'end') {
    toolboxAtStart = false;
  } else {
    toolboxAtStart = true;
  }

  var toolboxPosition: number;
  if (horizontalLayout) {
    toolboxPosition = toolboxAtStart ?
        Number(Blockly.TOOLBOX_AT_TOP) : Number(Blockly.TOOLBOX_AT_BOTTOM);
  } else {
    toolboxPosition = (toolboxAtStart == rtl) ?
        Number(Blockly.TOOLBOX_AT_RIGHT) : Number(Blockly.TOOLBOX_AT_LEFT);
  }

  var hasScrollbars = options['scrollbars'] === undefined ?
      hasCategories : !!options['scrollbars'];
  var hasCss = options['css'] === undefined ? true : !!options['css'];
  var pathToMedia = 'https://blockly-demo.appspot.com/static/media/';
  if (options['media']) {
    pathToMedia = String(options['media']);
  } else if (options['path']) {
    // 'path' is a deprecated option which has been replaced by 'media'.
    pathToMedia = String(options['path']) + 'media/';
  }
  if (options['oneBasedIndex'] === undefined) {
    oneBasedIndex = true;
  } else {
    oneBasedIndex = !!options['oneBasedIndex'];
  }

  Blockly.Colours.overrideColours?.(options['colours']);

  this.RTL = rtl;
  this.oneBasedIndex = oneBasedIndex;
  this.collapse = hasCollapse;
  this.comments = hasComments;
  this.disable = hasDisable;
  this.readOnly = readOnly;
  this.pathToMedia = pathToMedia;
  this.hasCategories = hasCategories;
  this.hasScrollbars = hasScrollbars;
  this.hasTrashcan = hasTrashcan;
  this.hasSounds = hasSounds;
  this.hasCss = hasCss;
  this.horizontalLayout = horizontalLayout;
  this.languageTree = languageTree;
  this.gridOptions = Options.parseGridOptions_(options);
  this.zoomOptions = Options.parseZoomOptions_(options);
  this.toolboxPosition = toolboxPosition;
};

/**
 * The parent of the current workspace, or null if there is no parent workspace.
 * @type {Blockly.Workspace}
 **/
Options.prototype.parentWorkspace = null;

/**
 * If set, sets the translation of the workspace to match the scrollbars.
 */
Options.prototype.setMetrics = null;

/**
 * Return an object with the metrics required to size the workspace.
 * @return {Object} Contains size and position metrics, or null.
 */
Options.prototype.getMetrics = null;

/**
 * Parse the user-specified zoom options, using reasonable defaults where
 * behaviour is unspecified.  See zoom documentation:
 *   https://developers.google.com/blockly/guides/configure/web/zoom
 * @param {!Object} options Dictionary of options.
 * @return {!Object} A dictionary of normalized options.
 * @private
 */
Options.parseZoomOptions_ = function(options: Record<string, unknown>): ZoomOptions {
  var zoom = (options['zoom'] || {}) as Record<string, unknown>;
  var zoomOptions = {} as ZoomOptions;
  if (zoom['controls'] === undefined) {
    zoomOptions.controls = false;
  } else {
    zoomOptions.controls = !!zoom['controls'];
  }
  if (zoom['wheel'] === undefined) {
    zoomOptions.wheel = false;
  } else {
    zoomOptions.wheel = !!zoom['wheel'];
  }
  if (zoom['startScale'] === undefined) {
    zoomOptions.startScale = 1;
  } else {
    zoomOptions.startScale = parseFloat(String(zoom['startScale']));
  }
  if (zoom['maxScale'] === undefined) {
    zoomOptions.maxScale = 3;
  } else {
    zoomOptions.maxScale = parseFloat(String(zoom['maxScale']));
  }
  if (zoom['minScale'] === undefined) {
    zoomOptions.minScale = 0.3;
  } else {
    zoomOptions.minScale = parseFloat(String(zoom['minScale']));
  }
  if (zoom['scaleSpeed'] === undefined) {
    zoomOptions.scaleSpeed = 1.2;
  } else {
    zoomOptions.scaleSpeed = parseFloat(String(zoom['scaleSpeed']));
  }
  return zoomOptions;
};

/**
 * Parse the user-specified grid options, using reasonable defaults where
 * behaviour is unspecified. See grid documentation:
 *   https://developers.google.com/blockly/guides/configure/web/grid
 * @param {!Object} options Dictionary of options.
 * @return {!Object} A dictionary of normalized options.
 * @private
 */
Options.parseGridOptions_ = function(options: Record<string, unknown>): GridOptions {
  var grid = (options['grid'] || {}) as Record<string, unknown>;
  var gridOptions = {} as GridOptions;
  gridOptions.spacing = parseFloat(String(grid['spacing'])) || 0;
  gridOptions.colour = String(grid['colour'] || '#888');
  gridOptions.length = parseFloat(String(grid['length'])) || 1;
  gridOptions.snap = gridOptions.spacing > 0 && !!grid['snap'];
  return gridOptions;
};

/**
 * Parse the provided toolbox tree into a consistent DOM format.
 * @param {Node|string} tree DOM tree of blocks, or text representation of same.
 * @return {Node} DOM tree of blocks, or null.
 */
Options.parseToolboxTree = function(tree: unknown): Element | null {
  var parsed: Element | null = null;
  if (tree) {
    if (typeof tree == 'string') {
      parsed = Blockly.Xml.textToDom(tree);
    } else if (tree instanceof Element) {
      parsed = tree;
    }
  }
  return parsed;
};

const OptionsExport = Options as unknown as OptionsConstructor;
Blockly.Options = OptionsExport;
