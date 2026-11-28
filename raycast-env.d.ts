/// <reference types="@raycast/api">

/* 🚧 🚧 🚧
 * This file is auto-generated from the extension's manifest.
 * Do not modify manually. Instead, update the `package.json` file.
 * 🚧 🚧 🚧 */

/* eslint-disable @typescript-eslint/ban-types */

type ExtensionPreferences = {
  /** Deadbolt binary path - Path to the deadbolt binary. Leave empty to use `deadbolt` from PATH. */
  "deadboltPath": string
}

/** Preferences accessible in all the extension's commands */
declare type Preferences = ExtensionPreferences

declare namespace Preferences {
  /** Preferences accessible in the `lock-deadbolt` command */
  export type LockDeadbolt = ExtensionPreferences & {}
  /** Preferences accessible in the `search` command */
  export type Search = ExtensionPreferences & {}
}

declare namespace Arguments {
  /** Arguments passed to the `lock-deadbolt` command */
  export type LockDeadbolt = {}
  /** Arguments passed to the `search` command */
  export type Search = {}
}

