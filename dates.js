// Calendar math for the sobriety counter.
// Month milestones use calendar months (Jan 31 + 1 month lands on the
// last day of February), not a fixed 30-day length.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.RTRDates = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function parseISO(iso) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }
    return date;
  }

  function formatISO(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  }

  function formatLong(date) {
    return date.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }

  function todayISO(now) {
    return formatISO(now || new Date());
  }

  function daysBetween(start, end) {
    const utcStart = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
    const utcEnd = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
    return Math.round((utcEnd - utcStart) / 86400000);
  }

  function addDays(date, days) {
    const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    next.setDate(next.getDate() + days);
    return next;
  }

  function addMonths(date, months) {
    const day = date.getDate();
    const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
    const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    target.setDate(Math.min(day, last));
    return target;
  }

  function calendarDiff(start, end) {
    if (daysBetween(start, end) < 0) {
      return { years: 0, months: 0, days: 0 };
    }
    let months =
      (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
    if (addMonths(start, months) > end) months -= 1;
    if (months < 0) months = 0;
    const anchor = addMonths(start, months);
    return {
      years: Math.floor(months / 12),
      months: months % 12,
      days: daysBetween(anchor, end),
    };
  }

  function formatSpan(diff) {
    const parts = [];
    if (diff.years) parts.push(`${diff.years} ${diff.years === 1 ? "year" : "years"}`);
    if (diff.months) parts.push(`${diff.months} ${diff.months === 1 ? "month" : "months"}`);
    if (diff.days || parts.length === 0) {
      parts.push(`${diff.days} ${diff.days === 1 ? "day" : "days"}`);
    }
    return parts.join(", ");
  }

  function dayLabel(days) {
    return days === 1 ? "1 day" : `${days} days`;
  }

  function countdownPhrase(days) {
    if (days <= 0) return "Today";
    if (days === 1) return "Tomorrow";
    return `In ${days} days`;
  }

  function joinLabels(labels) {
    if (labels.length <= 1) return labels[0] || "";
    if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
    return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
  }

  function cleanName(value) {
    return String(value || "")
      .replace(/[\u0000-\u001F\u007F]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 40);
  }

  function validateSoberDate(iso, today) {
    if (!parseISO(iso)) return "Enter a real date.";
    if (iso < "1900-01-01") return "Enter a date in 1900 or later.";
    if (iso > today) return "Choose today or a past date.";
    return "";
  }

  function cardHeadline(displayName, label) {
    const who = cleanName(displayName) || "Anonymous";
    return `${who} - ${label}`;
  }

  function buildMilestones(start, elapsedYears) {
    const items = [];
    const dayMarks = [
      ["h24", "24 hours", 1],
      ["d7", "7 days", 7],
      ["d30", "30 days", 30],
      ["d60", "60 days", 60],
      ["d90", "90 days", 90],
    ];
    dayMarks.forEach(function (mark) {
      items.push({
        id: mark[0],
        label: mark[1],
        dateISO: formatISO(addDays(start, mark[2])),
      });
    });
    const monthMarks = [
      ["m6", "6 months", 6],
      ["m9", "9 months", 9],
      ["y1", "1 year", 12],
      ["m18", "18 months", 18],
    ];
    monthMarks.forEach(function (mark) {
      items.push({
        id: mark[0],
        label: mark[1],
        dateISO: formatISO(addMonths(start, mark[2])),
      });
    });
    const maxYear = Math.max(5, elapsedYears + 1);
    for (let year = 2; year <= maxYear; year += 1) {
      items.push({
        id: `y${year}`,
        label: year === 1 ? "1 year" : `${year} years`,
        dateISO: formatISO(addMonths(start, year * 12)),
      });
    }
    items.sort(function (a, b) {
      if (a.dateISO < b.dateISO) return -1;
      if (a.dateISO > b.dateISO) return 1;
      return 0;
    });
    return items;
  }

  function getProgress(soberDate, today) {
    const start = parseISO(soberDate);
    const todayDate = parseISO(today);
    const totalDays = daysBetween(start, todayDate);
    const diff = calendarDiff(start, todayDate);
    const milestones = buildMilestones(start, diff.years).map(function (milestone) {
      return Object.assign({}, milestone, { unlocked: milestone.dateISO <= today });
    });
    const unlocked = milestones.filter(function (milestone) {
      return milestone.unlocked;
    });
    return {
      totalDays: totalDays,
      diff: diff,
      milestones: milestones,
      unlocked: unlocked,
      todayMilestones: milestones.filter(function (milestone) {
        return milestone.dateISO === today;
      }),
      next: milestones.find(function (milestone) {
        return milestone.dateISO > today;
      }) || null,
      latest: unlocked.length ? unlocked[unlocked.length - 1] : null,
    };
  }

  function icsEscape(text) {
    return String(text)
      .replace(/\\/g, "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");
  }

  function fold(line) {
    const parts = [];
    let rest = line;
    let limit = 75;
    while (rest.length > limit) {
      parts.push(rest.slice(0, limit));
      rest = ` ${rest.slice(limit)}`;
      limit = 75;
    }
    parts.push(rest);
    return parts.join("\r\n");
  }

  function formatUtcStamp(date) {
    const pad = function (value) {
      return String(value).padStart(2, "0");
    };
    return (
      date.getUTCFullYear() +
      pad(date.getUTCMonth() + 1) +
      pad(date.getUTCDate()) +
      "T" +
      pad(date.getUTCHours()) +
      pad(date.getUTCMinutes()) +
      pad(date.getUTCSeconds()) +
      "Z"
    );
  }

  function buildIcs(milestone, now) {
    const start = milestone.dateISO.replace(/-/g, "");
    const end = formatISO(addDays(parseISO(milestone.dateISO), 1)).replace(/-/g, "");
    const summary = `Root to Rise milestone: ${milestone.label}`;
    const description =
      "A day to mark on your recovery path. Root to Rise Recovery - All pathways welcome.";
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Root to Rise//Sober Anniversary//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:rtr-${milestone.id}-${milestone.dateISO}@sober-anniversary`,
      `DTSTAMP:${formatUtcStamp(now || new Date())}`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${icsEscape(summary)}`,
      `DESCRIPTION:${icsEscape(description)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "TRIGGER:-P1D",
      "DESCRIPTION:Your Root to Rise milestone is tomorrow.",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ];
    return `${lines.map(fold).join("\r\n")}\r\n`;
  }

  return {
    parseISO: parseISO,
    formatISO: formatISO,
    formatLong: formatLong,
    todayISO: todayISO,
    daysBetween: daysBetween,
    addDays: addDays,
    addMonths: addMonths,
    calendarDiff: calendarDiff,
    formatSpan: formatSpan,
    dayLabel: dayLabel,
    countdownPhrase: countdownPhrase,
    joinLabels: joinLabels,
    cleanName: cleanName,
    validateSoberDate: validateSoberDate,
    cardHeadline: cardHeadline,
    getProgress: getProgress,
    buildIcs: buildIcs,
  };
});
