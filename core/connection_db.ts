/**
 * @license
 * Visual Blocks Editor
 *
 * Copyright 2011 Google Inc.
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
 * @fileoverview Components for managing connections between blocks.
 * @author fraser@google.com (Neil Fraser)
 */

import Blockly from './blockly_namespace.ts';
import {defineClass} from './closure.ts';
import type {ConnectionLike} from './types.ts';
import type {GoogCoordinate} from './closure.ts';
import './connection.js';

/**
 * Database of connections.
 * Connections are stored in order of their vertical component.  This way
 * connections in an area may be looked up quickly using a binary search.
 * @constructor
 */
export interface ConnectionDBInstance {
  connections_: ConnectionLike[];
  addConnection(connection: ConnectionLike): void;
  findConnection(conn: ConnectionLike): number;
  findPositionForConnection_(connection: ConnectionLike): number;
  removeConnection_(connection: ConnectionLike): void;
  getNeighbours(connection: ConnectionLike, maxRadius: number): ConnectionLike[];
  isInYRange_(index: number, baseY: number, maxRadius: number): boolean;
  searchForClosest(conn: ConnectionLike, maxRadius: number,
      dxy: GoogCoordinate): {connection: ConnectionLike | null; radius: number};
}

export interface ConnectionDBConstructor {
  new (): ConnectionDBInstance;
  prototype: ConnectionDBInstance;
  init(workspace: import('./types.ts').WorkspaceLike): void;
  [key: string]: unknown;
}

/**
 * Database of connections.
 */
function ConnectionDB(this: ConnectionDBInstance): void {
  /**
   * Array of connections sorted by y coordinate.
   * @type {!Array.<!Blockly.Connection>}
   * @private
   */
  this.connections_ = [];
}

const ConnectionDBClass = defineClass<ConnectionDBConstructor>(ConnectionDB);
Blockly.ConnectionDB = ConnectionDBClass;

/**
 * Add a connection to the database.  Must not already exist in DB.
 * @param {!Blockly.Connection} connection The connection to be added.
 */
ConnectionDBClass.prototype.addConnection = function(
    this: ConnectionDBInstance, connection: ConnectionLike): void {
  if (connection.inDB_) {
    throw Error('Connection already in database.');
  }
  if (connection.getSourceBlock().isInFlyout) {
    // Don't bother maintaining a database of connections in a flyout.
    return;
  }
  var position = this.findPositionForConnection_(connection);
  this.connections_.splice(position, 0, connection);
  connection.inDB_ = true;
};

/**
 * Find the given connection.
 * Starts by doing a binary search to find the approximate location, then
 *     linearly searches nearby for the exact connection.
 * @param {!Blockly.Connection} conn The connection to find.
 * @return {number} The index of the connection, or -1 if the connection was
 *     not found.
 */
ConnectionDBClass.prototype.findConnection = function(
    this: ConnectionDBInstance, conn: ConnectionLike): number {
  if (!this.connections_.length) {
    return -1;
  }

  var bestGuess = this.findPositionForConnection_(conn);
  if (bestGuess >= this.connections_.length) {
    // Not in list
    return -1;
  }

  var yPos = conn.y_;
  // Walk forward and back on the y axis looking for the connection.
  var pointerMin = bestGuess;
  var pointerMax = bestGuess;
  while (pointerMin >= 0 && this.connections_[pointerMin]?.y_ == yPos) {
    if (this.connections_[pointerMin] == conn) {
      return pointerMin;
    }
    pointerMin--;
  }

  while (pointerMax < this.connections_.length &&
         this.connections_[pointerMax]?.y_ == yPos) {
    if (this.connections_[pointerMax] == conn) {
      return pointerMax;
    }
    pointerMax++;
  }
  return -1;
};

/**
 * Finds a candidate position for inserting this connection into the list.
 * This will be in the correct y order but makes no guarantees about ordering in
 *     the x axis.
 * @param {!Blockly.Connection} connection The connection to insert.
 * @return {number} The candidate index.
 * @private
 */
ConnectionDBClass.prototype.findPositionForConnection_ = function(
    this: ConnectionDBInstance, connection: ConnectionLike): number {
  if (!this.connections_.length) {
    return 0;
  }
  var pointerMin = 0;
  var pointerMax = this.connections_.length;
  while (pointerMin < pointerMax) {
    var pointerMid = Math.floor((pointerMin + pointerMax) / 2);
    var midConnection = this.connections_[pointerMid];
    if (!midConnection) {
      break;
    }
    if (midConnection.y_ < connection.y_) {
      pointerMin = pointerMid + 1;
    } else if (midConnection.y_ > connection.y_) {
      pointerMax = pointerMid;
    } else {
      pointerMin = pointerMid;
      break;
    }
  }
  return pointerMin;
};

/**
 * Remove a connection from the database.  Must already exist in DB.
 * @param {!Blockly.Connection} connection The connection to be removed.
 * @private
 */
ConnectionDBClass.prototype.removeConnection_ = function(
    this: ConnectionDBInstance, connection: ConnectionLike): void {
  if (!connection.inDB_) {
    throw Error('Connection not in database.');
  }
  var removalIndex = this.findConnection(connection);
  if (removalIndex == -1) {
    throw Error('Unable to find connection in connectionDB.');
  }
  connection.inDB_ = false;
  this.connections_.splice(removalIndex, 1);
};

/**
 * Find all nearby connections to the given connection.
 * Type checking does not apply, since this function is used for bumping.
 * @param {!Blockly.Connection} connection The connection whose neighbours
 *     should be returned.
 * @param {number} maxRadius The maximum radius to another connection.
 * @return {!Array.<Blockly.Connection>} List of connections.
 */
ConnectionDBClass.prototype.getNeighbours = function(
    this: ConnectionDBInstance, connection: ConnectionLike,
    maxRadius: number): ConnectionLike[] {
  var db = this.connections_;
  var currentX = connection.x_;
  var currentY = connection.y_;

  // Binary search to find the closest y location.
  var pointerMin = 0;
  var pointerMax = db.length - 2;
  var pointerMid = pointerMax;
  while (pointerMin < pointerMid) {
    var midConnection = db[pointerMid];
    if (midConnection && midConnection.y_ < currentY) {
      pointerMin = pointerMid;
    } else {
      pointerMax = pointerMid;
    }
    pointerMid = Math.floor((pointerMin + pointerMax) / 2);
  }

  var neighbours: ConnectionLike[] = [];
  /**
   * Computes if the current connection is within the allowed radius of another
   * connection.
   * This function is a closure and has access to outside variables.
   * @param {number} yIndex The other connection's index in the database.
   * @return {boolean} True if the current connection's vertical distance from
   *     the other connection is less than the allowed radius.
   */
  function checkConnection_(yIndex: number): boolean {
    var candidate = db[yIndex];
    if (!candidate) {
      return false;
    }
    var dx = currentX - candidate.x_;
    var dy = currentY - candidate.y_;
    var r = Math.sqrt(dx * dx + dy * dy);
    if (r <= maxRadius) {
      neighbours.push(candidate);
    }
    return dy < maxRadius;
  }

  // Walk forward and back on the y axis looking for the closest x,y point.
  pointerMin = pointerMid;
  pointerMax = pointerMid;
  if (db.length) {
    while (pointerMin >= 0 && checkConnection_(pointerMin)) {
      pointerMin--;
    }
    do {
      pointerMax++;
    } while (pointerMax < db.length && checkConnection_(pointerMax));
  }

  return neighbours;
};


/**
 * Is the candidate connection close to the reference connection.
 * Extremely fast; only looks at Y distance.
 * @param {number} index Index in database of candidate connection.
 * @param {number} baseY Reference connection's Y value.
 * @param {number} maxRadius The maximum radius to another connection.
 * @return {boolean} True if connection is in range.
 * @private
 */
ConnectionDBClass.prototype.isInYRange_ = function(
    this: ConnectionDBInstance, index: number, baseY: number,
    maxRadius: number): boolean {
  var connection = this.connections_[index];
  return !!connection && Math.abs(connection.y_ - baseY) <= maxRadius;
};

/**
 * Find the closest compatible connection to this connection.
 * @param {!Blockly.Connection} conn The connection searching for a compatible
 *     mate.
 * @param {number} maxRadius The maximum radius to another connection.
 * @param {!goog.math.Coordinate} dxy Offset between this connection's location
 *     in the database and the current location (as a result of dragging).
 * @return {!{connection: ?Blockly.Connection, radius: number}} Contains two
 *     properties:' connection' which is either another connection or null,
 *     and 'radius' which is the distance.
 */
ConnectionDBClass.prototype.searchForClosest = function(
    this: ConnectionDBInstance, conn: ConnectionLike, maxRadius: number,
    dxy: GoogCoordinate): {connection: ConnectionLike | null; radius: number} {
  // Don't bother.
  if (!this.connections_.length) {
    return {connection: null, radius: maxRadius};
  }

  // Stash the values of x and y from before the drag.
  var baseY = conn.y_;
  var baseX = conn.x_;

  conn.x_ = baseX + dxy.x;
  conn.y_ = baseY + dxy.y;

  // findPositionForConnection finds an index for insertion, which is always
  // after any block with the same y index.  We want to search both forward
  // and back, so search on both sides of the index.
  var closestIndex = this.findPositionForConnection_(conn);

  var bestConnection: ConnectionLike | null = null;
  var bestRadius = maxRadius;

  // Walk forward and back on the y axis looking for the closest x,y point.
  var pointerMin = closestIndex - 1;
  while (pointerMin >= 0 && this.isInYRange_(pointerMin, conn.y_, maxRadius)) {
    var minCandidate = this.connections_[pointerMin];
    if (minCandidate && conn.isConnectionAllowed(minCandidate, bestRadius)) {
      bestConnection = minCandidate;
      bestRadius = minCandidate.distanceFrom(conn);
    }
    pointerMin--;
  }

  var pointerMax = closestIndex;
  while (pointerMax < this.connections_.length &&
      this.isInYRange_(pointerMax, conn.y_, maxRadius)) {
    var maxCandidate = this.connections_[pointerMax];
    if (maxCandidate && conn.isConnectionAllowed(maxCandidate, bestRadius)) {
      bestConnection = maxCandidate;
      bestRadius = maxCandidate.distanceFrom(conn);
    }
    pointerMax++;
  }

  // Reset the values of x and y.
  conn.x_ = baseX;
  conn.y_ = baseY;

  // If there were no valid connections, bestConnection will be null.
  return {connection: bestConnection, radius: bestRadius};
};

/**
 * Initialize a set of connection DBs for a specified workspace.
 * @param {!Blockly.Workspace} workspace The workspace this DB is for.
 */
ConnectionDBClass.init = function(workspace: import('./types.ts').WorkspaceLike): void {
  // Create four databases, one for each connection type.
  var dbList: unknown[] = [];
  dbList[Number(Blockly.INPUT_VALUE)] = new ConnectionDBClass();
  dbList[Number(Blockly.OUTPUT_VALUE)] = new ConnectionDBClass();
  dbList[Number(Blockly.NEXT_STATEMENT)] = new ConnectionDBClass();
  dbList[Number(Blockly.PREVIOUS_STATEMENT)] = new ConnectionDBClass();
  workspace.connectionDBList = dbList;
};
