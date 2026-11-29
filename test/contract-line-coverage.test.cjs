"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { summarizeLineCoverage } = require("../scripts/check-contract-coverage.cjs");

test("sums executable lines across Solidity contracts and ignores test files", () => {
  const report = [
    "SF:contracts/facets/ReservationFacet.sol",
    "LF:4",
    "LH:3",
    "end_of_record",
    "SF:test/ReservationFacet.t.sol",
    "LF:100",
    "LH:0",
    "end_of_record",
    "SF:/workspace/contracts/libraries/LibCredits.sol",
    "LF:6",
    "LH:5",
    "end_of_record",
  ].join("\n");

  assert.deepEqual(summarizeLineCoverage(report), {
    coveredLines: 8,
    totalLines: 10,
    percent: 80,
  });
});

test("rejects reports that have no executable contract source", () => {
  assert.throws(() => summarizeLineCoverage("SF:test/OnlyTest.t.sol\nLF:2\nLH:2\nend_of_record"), /no Solidity contract lines/);
});

test("rejects contract records without line totals", () => {
  assert.throws(() => summarizeLineCoverage("SF:contracts/Empty.sol\nend_of_record"), /missing LF or LH counts/);
});
