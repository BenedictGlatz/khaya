# 0056. The web app's data lives in IndexedDB, read into memory once

- **Status:** Accepted
- **Date:** 2026-12-24

## Context

The web app kept all data and the sync's shadow copy in localStorage, which browsers limit to about 5 MB. With daily
data, workouts and the record of every eaten meal it fills up over the years, and then saving fails. The backend's
functions read an entry, change it and write it back; with localStorage nothing could come in between.

## Decision

- **IndexedDB holds the same entries** (a text by key) in one store. `entryStore` has the methods of AsyncStorage the
  backend used, so the web backend and the sync only changed their import. The records of the sync stay as they are.
- **Everything is read into memory at the start**, and reading answers from there. A change is made in memory at once and
  then written, so reading, changing and writing back stay undisturbed. Other tabs hear of each change over a
  `BroadcastChannel`.
- **The move:** at the first start, all entries are copied from localStorage in one transaction together with a note that
  it is done. The old copy is removed at the start after that. From then on localStorage is never read for data again.
- **If IndexedDB does not open:** a device that never moved stays with localStorage. One that did shows an error, since
  starting empty would look like a loss. A connection lost in the background (iOS) is opened anew, and what could not be
  written goes along with the next write.
- The app asks the browser not to clear the data (`navigator.storage.persist`).
- Theme, language and the pantry's view stay in localStorage: small, of the device, and read at the very start.

## Consequences

- Room for far more than a lifetime of data; the limit is now a share of the device's disk.
- Jest loads `entryStore.ts`, a mock in memory; the real one is tested on `fake-indexeddb`, and by the browser tests.
- Going back to a version from before finds localStorage empty and takes the data from the cloud.

## Alternatives considered

- **Reading from IndexedDB each time:** two changes at the same moment could undo each other; every function would need
  a transaction of its own.
- **SQLite in the browser:** one backend for all platforms, but a large download and a rewrite of the sync's records.
- **Compressing what is in localStorage:** only puts the limit off.
