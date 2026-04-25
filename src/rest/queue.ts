// ----------------------------
// REST CONCURRENCY QUEUE
// ----------------------------
//
// Reason: @actual-app/api wraps a single in-memory loot-core instance and is not safe
// for concurrent calls. We use a single-flight queue to serialize all data access from
// the REST server, regardless of which route or handler is calling.

import PQueue from 'p-queue';

const queue = new PQueue({ concurrency: 1 });

/**
 * Run a data-layer operation through the REST single-flight queue.
 */
export function runQueued<T>(fn: () => Promise<T>): Promise<T> {
  return queue.add(fn) as Promise<T>;
}
