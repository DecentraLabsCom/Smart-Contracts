"use strict";

const fs = require("node:fs");

const MINIMUM_LINE_COVERAGE_PERCENT = 80;

function isProductionContractSource(sourceFile) {
  const normalized = sourceFile.replace(/\\/g, "/");
  const segments = normalized.split("/").filter(Boolean).map((segment) => segment.toLowerCase());

  return normalized.toLowerCase().endsWith(".sol")
    && segments.includes("contracts")
    && !segments.some((segment) => segment === "test" || segment === "tests");
}

function summarizeLineCoverage(lcovReport) {
  let coveredLines = 0;
  let totalLines = 0;
  let record = {};

  function finishRecord() {
    if (record.sourceFile && isProductionContractSource(record.sourceFile)) {
      if (!Number.isInteger(record.totalLines) || !Number.isInteger(record.coveredLines)) {
        throw new Error(`LCOV record for ${record.sourceFile} is missing LF or LH counts`);
      }
      if (record.totalLines < 0 || record.coveredLines < 0 || record.coveredLines > record.totalLines) {
        throw new Error(`LCOV record for ${record.sourceFile} has invalid LF or LH counts`);
      }

      totalLines += record.totalLines;
      coveredLines += record.coveredLines;
    }
    record = {};
  }

  for (const line of lcovReport.split(/\r?\n/)) {
    if (line.startsWith("SF:")) {
      record.sourceFile = line.slice(3);
    } else if (line.startsWith("LF:")) {
      record.totalLines = Number(line.slice(3));
    } else if (line.startsWith("LH:")) {
      record.coveredLines = Number(line.slice(3));
    } else if (line === "end_of_record") {
      finishRecord();
    }
  }
  finishRecord();

  if (totalLines === 0) {
    throw new Error("LCOV report contains no Solidity contract lines");
  }

  return {
    coveredLines,
    totalLines,
    percent: (coveredLines / totalLines) * 100,
  };
}

function checkCoverageFile(reportPath) {
  const report = fs.readFileSync(reportPath, "utf8");
  const summary = summarizeLineCoverage(report);
  const percentage = summary.percent.toFixed(2);

  console.log(
    `Contract line coverage: ${percentage}% (${summary.coveredLines}/${summary.totalLines}); required >= ${MINIMUM_LINE_COVERAGE_PERCENT}%.`,
  );

  if (summary.percent < MINIMUM_LINE_COVERAGE_PERCENT) {
    throw new Error("Contract line coverage is below the required threshold");
  }
}

if (require.main === module) {
  const [reportPath, ...extraArguments] = process.argv.slice(2);
  if (!reportPath || extraArguments.length > 0) {
    console.error("Usage: node scripts/check-contract-coverage.cjs <lcov-report>");
    process.exitCode = 2;
  } else {
    try {
      checkCoverageFile(reportPath);
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}

module.exports = {summarizeLineCoverage};
