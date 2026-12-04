import assert from "node:assert/strict";
import { test } from "node:test";
import { evidenceClips } from "./evidenceClips.js";
import { getPageBounds } from "./evidencePagination.js";

const pageSize = 6;

test("empty datasets clamp to page 1 with no items", () => {
  const clips = [];
  const bounds = getPageBounds(clips, 4, pageSize);
  assert.deepEqual(bounds, { totalPages: 1, currentPage: 1, startIdx: 0 });
  assert.deepEqual(clips.slice(bounds.startIdx, bounds.startIdx + pageSize), []);
});

test("clamps both the first page and the last page boundaries", () => {
  assert.deepEqual(getPageBounds(evidenceClips, 0, pageSize), {
    totalPages: 4,
    currentPage: 1,
    startIdx: 0
  });
  assert.deepEqual(getPageBounds(evidenceClips, 5, pageSize), {
    totalPages: 4,
    currentPage: 4,
    startIdx: 18
  });
});

test("a partial final page starts at the last available record", () => {
  const { currentPage, startIdx } = getPageBounds(evidenceClips, 4, pageSize);
  assert.equal(currentPage, 4);
  assert.deepEqual(
    evidenceClips.slice(startIdx, startIdx + pageSize).map((clip) => clip._id),
    ["demo-clip-19"]
  );
});

test("uses the new last page when the dataset shrinks below the requested page", () => {
  const clips = evidenceClips.slice(0, 8);
  assert.deepEqual(getPageBounds(clips, 4, pageSize), {
    totalPages: 2,
    currentPage: 2,
    startIdx: 6
  });
});

test("calculates page boundaries for a custom page size", () => {
  assert.deepEqual(getPageBounds(evidenceClips, 2, 4), {
    totalPages: 5,
    currentPage: 2,
    startIdx: 4
  });
});

test("synthetic fixtures have unique stable IDs and complete card fields", () => {
  const ids = evidenceClips.map((clip) => clip._id);
  assert.ok(ids.length >= 18);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(ids, Array.from({ length: 19 }, (_, index) => (
    `demo-clip-${String(index + 1).padStart(2, "0")}`
  )));

  for (const { player, title, description } of evidenceClips) {
    assert.match(player, /^Demo Player /);
    assert.ok(title.trim());
    assert.ok(description.trim());
  }
});
