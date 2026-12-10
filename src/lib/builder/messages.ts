// The messages between the admin's Visual builder field and the builder frame (both same-origin).
export const BUILDER_MESSAGES = {
  ready: 'pe-builder:ready', // frame -> admin: listening, send the layout
  init: 'pe-builder:init', // admin -> frame: the layout to edit
  apply: 'pe-builder:apply', // frame -> admin: the edited layout
  cancel: 'pe-builder:cancel', // frame -> admin: close without changes
} as const

export type BuilderMessage =
  | { type: typeof BUILDER_MESSAGES.ready }
  | { type: typeof BUILDER_MESSAGES.init; data: unknown; title?: string }
  | { type: typeof BUILDER_MESSAGES.apply; data: unknown }
  | { type: typeof BUILDER_MESSAGES.cancel }
