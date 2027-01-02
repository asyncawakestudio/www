import { describe, expect, it } from "vitest";

import type { Part } from "./Zettel";
import {
  assemble,
  collectParts,
  deserialize,
  fitsQr,
  parsePart,
  serialize,
  toShareHashes,
} from "./Zettel";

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

describe("zk multi-part sharing", () => {
  const isPart = (p: Part | null): p is Part => p !== null;

  it("keeps a single hash for content that fits one link", () => {
    const hashes = toShareHashes({ content: "hello" });
    expect(hashes).toHaveLength(1);
    expect(deserialize(hashes[0])).toBe("hello");
  });

  it("splits oversized content into parts that reassemble, order-independent", () => {
    const content = "# Big note\n\n" + "lorem ipsum dolor ".repeat(500);
    const hashes = toShareHashes({ content }, 200);
    expect(hashes.length).toBeGreaterThan(1);
    const parts = hashes.map(parsePart).filter(isPart);
    expect(parts).toHaveLength(hashes.length);
    const shuffled = [...parts].reverse();
    const result = assemble(shuffled);
    expect(result.have).toBe(result.total);
    expect(result.content).toBe(content);
  });

  it("reports incomplete (null) until every part is present", () => {
    const content = "lorem ipsum dolor sit amet ".repeat(400);
    const hashes = toShareHashes({ content }, 200);
    expect(hashes.length).toBeGreaterThan(1);
    const parts = hashes.map(parsePart).filter(isPart);
    expect(assemble(parts.slice(0, -1)).content).toBeNull();
    expect(assemble(parts).content).toBe(content);
  });

  it("collects parts from pasted full links", () => {
    const content = "lorem ipsum dolor sit amet ".repeat(300);
    const hashes = toShareHashes({ content }, 200);
    expect(hashes.length).toBeGreaterThan(1);
    const pasted = hashes
      .map((h) => `https://asyncawake.studio/#/service/zk/${h}`)
      .join("\n");
    const parts = collectParts(pasted);
    expect(parts).toHaveLength(hashes.length);
    expect(assemble(parts).content).toBe(content);
  });

  it("rejects malformed parts", () => {
    expect(parsePart("not-a-part")).toBeNull();
    expect(parsePart("m.id.2.5.chunk")).toBeNull(); // index > total
    expect(parsePart("m.id.x.1.chunk")).toBeNull(); // non-numeric total
  });

  it("flags URLs too long to encode as a QR", () => {
    expect(fitsQr("https://asyncawake.studio/#/service/zk/abc")).toBe(true);
    expect(fitsQr("x".repeat(5000))).toBe(false);
  });
});
