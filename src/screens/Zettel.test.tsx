import { describe, expect, it } from "vitest";

import { deserialize, serialize } from "./Zettel";

describe("zk url serialization", () => {
  it("round-trips content through compressed, URL-safe encoding", () => {
    const content = "# Note\n\nSome **markdown** with spaces & symbols /?#=.";
    const encoded = serialize({ content });
    /* compressToEncodedURIComponent's alphabet: A-Za-z0-9 and + - $ */
    expect(encoded).toMatch(/^[A-Za-z0-9+\-$]+$/);
    expect(deserialize(encoded)).toBe(content);
  });

  it("returns empty content for a missing or invalid hash", () => {
    expect(deserialize(undefined)).toBe("");
    expect(deserialize("!!!not-valid!!!")).toBe("");
  });

  it("compresses repetitive content below raw base64 of the JSON", () => {
    const content = "lorem ipsum dolor ".repeat(200);
    const encoded = serialize({ content });
    const rawBase64 = window.btoa(JSON.stringify({ content }));
    expect(encoded.length).toBeLessThan(rawBase64.length);
  });

  it("still opens links stored in the old base64 format", () => {
    const legacy = window.btoa(JSON.stringify({ content: "legacy note" }));
    expect(deserialize(legacy)).toBe("legacy note");
  });
});
