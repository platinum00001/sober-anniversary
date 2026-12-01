const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const dates = require("../dates.js");

const root = path.join(__dirname, "..");

test("parses real dates and rejects impossible ones", () => {
  assert.ok(dates.parseISO("2024-02-29"));
  assert.equal(dates.parseISO("2023-02-29"), null);
  assert.equal(dates.parseISO("2024-13-01"), null);
  assert.equal(dates.parseISO("nope"), null);
});

test("month addition clamps to the end of the month", () => {
  assert.equal(dates.formatISO(dates.addMonths(dates.parseISO("2024-01-31"), 1)), "2024-02-29");
  assert.equal(dates.formatISO(dates.addMonths(dates.parseISO("2025-01-31"), 1)), "2025-02-28");
  assert.equal(dates.formatISO(dates.addMonths(dates.parseISO("2024-02-29"), 12)), "2025-02-28");
  assert.equal(dates.formatISO(dates.addMonths(dates.parseISO("2020-01-15"), 10)), "2020-11-15");
});

test("day counts ignore clock time", () => {
  assert.equal(dates.daysBetween(dates.parseISO("2024-01-01"), dates.parseISO("2024-01-01")), 0);
  assert.equal(dates.daysBetween(dates.parseISO("2024-01-01"), dates.parseISO("2024-03-01")), 60);
  assert.equal(dates.daysBetween(dates.parseISO("2026-03-07"), dates.parseISO("2026-03-09")), 2);
  const independent = Math.round(
    (Date.UTC(2026, 11, 1) - Date.UTC(2026, 0, 1)) / 86400000
  );
  assert.equal(dates.daysBetween(dates.parseISO("2026-01-01"), dates.parseISO("2026-12-01")), independent);
});

test("calendar span matches clamped month anniversaries", () => {
  assert.deepEqual(dates.calendarDiff(dates.parseISO("2024-01-31"), dates.parseISO("2024-03-01")), {
    years: 0,
    months: 1,
    days: 1,
  });
  assert.deepEqual(dates.calendarDiff(dates.parseISO("2024-02-29"), dates.parseISO("2025-02-28")), {
    years: 1,
    months: 0,
    days: 0,
  });
  assert.deepEqual(dates.calendarDiff(dates.parseISO("2020-01-15"), dates.parseISO("2026-12-01")), {
    years: 6,
    months: 10,
    days: 16,
  });
  assert.equal(dates.formatSpan({ years: 1, months: 0, days: 0 }), "1 year");
  assert.equal(dates.formatSpan({ years: 1, months: 2, days: 4 }), "1 year, 2 months, 4 days");
  assert.equal(dates.formatSpan({ years: 0, months: 0, days: 0 }), "0 days");
});

test("milestones follow the recovery ladder and then yearly", () => {
  const progress = dates.getProgress("2026-01-01", "2026-12-01");
  const labels = progress.milestones.map((milestone) => milestone.label);
  assert.deepEqual(labels.slice(0, 9), [
    "24 hours",
    "7 days",
    "30 days",
    "60 days",
    "90 days",
    "6 months",
    "9 months",
    "1 year",
    "18 months",
  ]);
  assert.ok(labels.includes("2 years"));
  assert.ok(labels.includes("5 years"));
  assert.equal(progress.milestones.find((milestone) => milestone.label === "90 days").dateISO, "2026-04-01");
  assert.equal(progress.milestones.find((milestone) => milestone.label === "6 months").dateISO, "2026-07-01");
  assert.equal(progress.latest.label, "9 months");
  assert.equal(progress.next.label, "1 year");
  assert.equal(progress.next.dateISO, "2027-01-01");
  assert.equal(progress.todayMilestones.length, 0);
  assert.equal(dates.countdownPhrase(31), "In 31 days");
});

test("a milestone day is today and the following milestone is next", () => {
  const ninety = dates.getProgress("2026-09-02", "2026-12-01");
  assert.equal(ninety.totalDays, 90);
  assert.deepEqual(
    ninety.todayMilestones.map((milestone) => milestone.label),
    ["90 days"]
  );
  assert.equal(ninety.next.label, "6 months");

  const firstDay = dates.getProgress("2026-11-30", "2026-12-01");
  assert.equal(firstDay.totalDays, 1);
  assert.equal(firstDay.todayMilestones[0].label, "24 hours");
  assert.equal(firstDay.next.label, "7 days");
  assert.equal(dates.countdownPhrase(1), "Tomorrow");

  const start = dates.getProgress("2026-12-01", "2026-12-01");
  assert.equal(start.totalDays, 0);
  assert.equal(start.unlocked.length, 0);
  assert.equal(start.next.label, "24 hours");
  assert.equal(start.next.dateISO, "2026-12-02");

  const years = dates.getProgress("2020-12-01", "2026-12-01");
  assert.equal(years.diff.years, 6);
  assert.equal(years.todayMilestones[0].label, "6 years");
  assert.equal(years.next.label, "7 years");
  assert.equal(dates.joinLabels(["6 years"]), "6 years");
});

test("leap-day anniversaries land on the last day of February", () => {
  const progress = dates.getProgress("2024-02-29", "2025-02-28");
  assert.equal(progress.todayMilestones[0].label, "1 year");
  assert.equal(progress.diff.years, 1);
  assert.equal(progress.diff.days, 0);
});

test("names, headlines, and date checks", () => {
  assert.equal(dates.cleanName("  Sam   "), "Sam");
  assert.equal(dates.cleanName("x".repeat(50)).length, 40);
  assert.equal(dates.cleanName("Ada\nLovelace"), "AdaLovelace");
  assert.equal(dates.cardHeadline("Sam", "90 days"), "Sam - 90 days");
  assert.equal(dates.cardHeadline("   ", "90 days"), "Anonymous - 90 days");
  assert.equal(dates.dayLabel(1), "1 day");
  assert.equal(dates.dayLabel(0), "0 days");
  assert.equal(dates.validateSoberDate("2026-12-02", "2026-12-01"), "Choose today or a past date.");
  assert.equal(dates.validateSoberDate("1899-12-31", "2026-12-01"), "Enter a date in 1900 or later.");
  assert.equal(dates.validateSoberDate("2026-02-31", "2026-12-01"), "Enter a real date.");
  assert.equal(dates.validateSoberDate("2026-12-01", "2026-12-01"), "");
  assert.equal(dates.formatLong(dates.parseISO("2026-12-01")), "December 1, 2026");
});

test("calendar file describes the next milestone without folding away the text", () => {
  const ics = dates.buildIcs(
    { id: "d90", label: "90 days", dateISO: "2027-03-02" },
    new Date(Date.UTC(2026, 11, 1, 15, 4, 5))
  );
  const unfolded = ics.replace(/\r\n[ \t]/g, "");
  assert.match(ics, /BEGIN:VCALENDAR\r\n/);
  assert.match(unfolded, /DTSTART;VALUE=DATE:20270302/);
  assert.match(unfolded, /DTEND;VALUE=DATE:20270303/);
  assert.match(unfolded, /SUMMARY:Root to Rise milestone: 90 days/);
  assert.match(unfolded, /All pathways welcome/);
  assert.match(unfolded, /BEGIN:VALARM/);
  assert.match(unfolded, /TRIGGER:-P1D/);
  assert.match(unfolded, /UID:rtr-d90-2027-03-02@sober-anniversary/);
  assert.match(unfolded, /DTSTAMP:20261201T150405Z/);
  assert.equal(ics.endsWith("\r\n"), true);
});

test("the café offer lives only in config and the footer copy is present", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const config = fs.readFileSync(path.join(root, "config.js"), "utf8");
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
  const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  assert.match(html, /If you are in crisis, call or text <a href="tel:988">988<\/a>/);
  assert.match(html, /https:\/\/linktr\.ee\/roottorisema/);
  assert.match(html, /Your data never leaves this device\./);
  assert.match(config, /cafeCoffeeOffer:\s*true/);
  assert.match(config, /Cape Island Café/);
  assert.doesNotMatch(html, /Cape Island/);
  assert.doesNotMatch(app, /Cape Island/);
  assert.match(app, /cafeCoffeeOffer/);
  assert.match(css, /min-height:\s*3\.25rem/);
});
