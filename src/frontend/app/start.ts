import { createSerializationAdapter } from "@tanstack/react-router";
import { createStart } from "@tanstack/react-start";
import { createError, EvlogError, parseError } from "evlog";

/** Preserves structured evlog errors (why/fix/link) across Server Function calls. */
const evlogErrorAdapter = createSerializationAdapter({
  key: "evlog-error",
  test: EvlogError.isEvlogError,
  toSerializable: (error) => {
    const { message, status, code, why, fix, link } = parseError(error);
    return { message, status, code, why, fix, link };
  },
  fromSerializable: (fields) => createError(fields),
});

export const startInstance = createStart(() => ({
  serializationAdapters: [evlogErrorAdapter],
}));
