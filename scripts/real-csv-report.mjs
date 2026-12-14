// Runs the type detection and the chart ranking on the real open-data CSVs in tests/real-csv/ and prints, per
// data type, how often the detected type matches the type an analyst expects (precision and recall), the misses,
// and the first chart with its reasons per file.
// Run: node scripts/real-csv-report.mjs [--misses] [--charts]
import "./test-alias.mjs"

const { realCsvReport } = await import("../tests/real-csv/report.ts")

const report = realCsvReport()
const pct = (value) => (Number.isNaN(value) ? "  -  " : `${(value * 100).toFixed(0).padStart(3)} %`)

console.log(`${report.files} files, ${report.columns} columns, ${report.correct} typed as expected (${pct(report.correct / report.columns)})\n`)
console.log("type          precision  recall  detected  expected")
for (const row of report.perType) {
  console.log(`${row.type.padEnd(13)} ${pct(row.precision).padStart(9)}  ${pct(row.recall).padStart(6)}  ${String(row.detected).padStart(8)}  ${String(row.expected).padStart(8)}`)
}
if (process.argv.includes("--misses")) {
  console.log("\nmisses (file: column expected -> detected)")
  for (const miss of report.misses) console.log(`  ${miss.file}: ${miss.column} ${miss.expected} -> ${miss.detected}`)
}
if (process.argv.includes("--charts")) {
  console.log("\nfirst chart per file")
  for (const file of report.charts) console.log(`  ${file.file}: ${file.chart ?? "none"} ${JSON.stringify(file.props ?? {})}\n    ${file.summary ?? file.issues.join("; ")}`)
}
