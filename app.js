(function () {
  const dates = window.RTRDates;
  const config = window.RTR_CONFIG || {};
  const cafeText = typeof config.cafeOfferText === "string" ? config.cafeOfferText.trim() : "";
  const showCafe = config.cafeCoffeeOffer === true && cafeText.length > 0;
  const STORAGE_KEY = "rtr-sober-anniversary-v1";
  const SERIF = "Palatino, 'Palatino Linotype', 'Iowan Old Style', 'Noto Serif', Georgia, serif";
  const SANS = "Inter, 'Segoe UI', 'Avenir Next', 'Noto Sans', sans-serif";

  const el = {
    settingsBtn: document.getElementById("settings-btn"),
    onboarding: document.getElementById("view-onboarding"),
    onboardForm: document.getElementById("onboard-form"),
    onboardName: document.getElementById("onboard-name"),
    onboardDate: document.getElementById("onboard-date"),
    onboardError: document.getElementById("onboard-error"),
    home: document.getElementById("view-home"),
    greeting: document.getElementById("greeting"),
    dayCount: document.getElementById("day-count"),
    dayUnit: document.getElementById("day-unit"),
    spanLine: document.getElementById("span-line"),
    openCelebrate: document.getElementById("open-celebrate"),
    shareOpen: document.getElementById("share-open"),
    nextLabel: document.getElementById("next-label"),
    nextCount: document.getElementById("next-count"),
    nextDate: document.getElementById("next-date"),
    reminderBtn: document.getElementById("reminder-btn"),
    badgeList: document.getElementById("badge-list"),
    celebrate: document.getElementById("view-celebrate"),
    confetti: document.getElementById("confetti"),
    celebrateTitle: document.getElementById("celebrate-title"),
    coffeeNote: document.getElementById("coffee-note"),
    celebrateNext: document.getElementById("celebrate-next"),
    celebrateHome: document.getElementById("celebrate-home"),
    celebrateShare: document.getElementById("celebrate-share"),
    celebrateReminder: document.getElementById("celebrate-reminder"),
    settings: document.getElementById("view-settings"),
    settingsForm: document.getElementById("settings-form"),
    settingsName: document.getElementById("settings-name"),
    settingsDate: document.getElementById("settings-date"),
    settingsError: document.getElementById("settings-error"),
    settingsBack: document.getElementById("settings-back"),
    settingsReset: document.getElementById("settings-reset"),
    shareDialog: document.getElementById("share-dialog"),
    shareCanvas: document.getElementById("share-canvas"),
    shareSummary: document.getElementById("share-summary"),
    shareMilestone: document.getElementById("share-milestone"),
    shareNameChoice: document.getElementById("share-name-choice"),
    shareAnonNote: document.getElementById("share-anon-note"),
    shareStatus: document.getElementById("share-status"),
    downloadBtn: document.getElementById("download-btn"),
    shareBtn: document.getElementById("share-btn"),
    shareClose: document.getElementById("share-close"),
    resetDialog: document.getElementById("reset-dialog"),
    resetTitle: document.getElementById("reset-title"),
    resetConfirm: document.getElementById("reset-confirm"),
    resetCancel: document.getElementById("reset-cancel"),
    main: document.getElementById("main"),
    footer: document.querySelector(".site-footer"),
  };

  const views = {
    onboarding: el.onboarding,
    home: el.home,
    celebrate: el.celebrate,
    settings: el.settings,
  };

  let state = null;
  let view = "onboarding";
  let progress = null;
  let lastFocus = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || typeof data.soberDate !== "string") return null;
      if (dates.validateSoberDate(data.soberDate, dates.todayISO())) return null;
      const name = dates.cleanName(data.name);
      return {
        name: name,
        soberDate: data.soberDate,
        anonymous: name ? data.anonymous === true : true,
      };
    } catch (error) {
      return null;
    }
  }

  function saveState(next) {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        name: next.name,
        soberDate: next.soberDate,
        anonymous: next.anonymous === true,
      })
    );
  }

  function storageError(target) {
    target.textContent = "This browser couldn't save your data. Check that site storage is allowed.";
  }

  function greetingFor(name, now) {
    const hour = now.getHours();
    const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    return name ? `${hello}, ${name}` : hello;
  }

  function showView(name, focus) {
    view = name;
    Object.keys(views).forEach(function (key) {
      views[key].hidden = key !== name;
    });
    el.settingsBtn.hidden = !state || name === "onboarding";
    if (name === "celebrate") buildConfetti();
    else el.confetti.replaceChildren();
    if (focus) {
      const heading = views[name].querySelector("h1");
      if (heading) heading.focus({ preventScroll: true, focusVisible: false });
    }
  }

  function render() {
    const today = dates.todayISO();
    el.onboardDate.max = today;
    el.settingsDate.max = today;
    el.settingsBtn.hidden = !state || view === "onboarding";
    if (!state) {
      document.title = "Root to Rise — Sober anniversary";
      progress = null;
      return;
    }
    progress = dates.getProgress(state.soberDate, today);
    fillHome(progress, today);
    fillCelebrate(progress);
    document.title = `Root to Rise — ${dates.dayLabel(progress.totalDays)}`;
    if (view === "celebrate" && progress.todayMilestones.length === 0) showView("home", false);
  }

  function fillHome(current, today) {
    el.greeting.textContent = greetingFor(state.name, new Date());
    el.dayCount.textContent = current.totalDays.toLocaleString("en-US");
    el.dayUnit.textContent = current.totalDays === 1 ? "day sober" : "days sober";
    el.spanLine.textContent = current.totalDays === 0 ? "Today is the start." : dates.formatSpan(current.diff);
    el.openCelebrate.hidden = current.todayMilestones.length === 0;
    if (current.next) {
      const daysUntil = dates.daysBetween(dates.parseISO(today), dates.parseISO(current.next.dateISO));
      el.nextLabel.textContent = current.next.label;
      el.nextCount.textContent = dates.countdownPhrase(daysUntil);
      el.nextDate.textContent = dates.formatLong(dates.parseISO(current.next.dateISO));
      el.nextDate.dateTime = current.next.dateISO;
    }
    const list = document.createDocumentFragment();
    current.milestones.forEach(function (milestone) {
      const item = document.createElement("li");
      const badge = document.createElement(milestone.unlocked ? "button" : "div");
      badge.className = "badge";
      badge.dataset.state = milestone.unlocked ? "unlocked" : "locked";
      if (milestone.unlocked) {
        badge.type = "button";
        badge.addEventListener("click", function () {
          openShare(milestone.id);
        });
      }
      const kicker = document.createElement("span");
      kicker.className = "badge-kicker";
      kicker.textContent = milestone.unlocked ? "Reached" : "Ahead";
      const label = document.createElement("span");
      label.className = "badge-label";
      label.textContent = milestone.label;
      const when = document.createElement("span");
      when.className = "badge-date";
      when.textContent = dates.formatLong(dates.parseISO(milestone.dateISO));
      badge.append(kicker, label, when);
      item.append(badge);
      list.append(item);
    });
    el.badgeList.replaceChildren(list);
  }

  function fillCelebrate(current) {
    const labels = current.todayMilestones.map(function (milestone) {
      return milestone.label;
    });
    el.celebrateTitle.textContent = dates.joinLabels(labels);
    if (showCafe) {
      el.coffeeNote.hidden = false;
      el.coffeeNote.textContent = cafeText;
    } else {
      el.coffeeNote.hidden = true;
      el.coffeeNote.textContent = "";
    }
    el.celebrateNext.replaceChildren();
    if (current.next) {
      const when = document.createElement("time");
      when.dateTime = current.next.dateISO;
      when.textContent = dates.formatLong(dates.parseISO(current.next.dateISO));
      el.celebrateNext.append(
        `Your next milestone is ${current.next.label} on `,
        when,
        "."
      );
    }
  }

  function buildConfetti() {
    el.confetti.replaceChildren();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const colors = ["#E7C56A", "#F7F1E4", "#F0D48A", "#8FBF7A", "#D7E6D2"];
    const count = reduce ? 12 : 36;
    for (let index = 0; index < count; index += 1) {
      const piece = document.createElement("span");
      const size = 6 + ((index * 17) % 9);
      piece.style.left = `${(index * 29) % 100}%`;
      piece.style.width = `${size}px`;
      piece.style.height = `${Math.round(size * 1.45)}px`;
      piece.style.background = colors[index % colors.length];
      piece.style.borderRadius = index % 2 === 0 ? "2px" : "999px";
      if (reduce) {
        piece.style.top = `${8 + ((index * 13) % 70)}%`;
        piece.style.opacity = "0.85";
      } else {
        piece.style.animationDuration = `${2.8 + (index % 5) * 0.45}s`;
        piece.style.animationDelay = `${(index % 8) * 0.22}s`;
      }
      el.confetti.append(piece);
    }
  }

  function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius);
    ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius);
    ctx.closePath();
  }

  function drawMark(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.translate(-32, -40);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#E7C56A";
    ctx.stroke(new Path2D("M14 50c8 7 28 7 36 0"));
    ctx.strokeStyle = "#F7F1E4";
    ctx.stroke(new Path2D("M32 50V28"));
    ctx.fillStyle = "#E7C56A";
    ctx.fill(new Path2D("M32 38c-2-8-10-14-20-14 2 10 10 14 20 14z"));
    ctx.fillStyle = "#F7F1E4";
    ctx.fill(new Path2D("M32 30c2-10 12-18 22-16-4 10-12 16-22 16z"));
    ctx.restore();
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = text.split(" ");
    const lines = [];
    let line = "";
    words.forEach(function (word) {
      const trial = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(trial).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = trial;
      }
    });
    if (line) lines.push(line);
    return lines;
  }

function fitLines(ctx, text, maxWidth, maxLines, startSize, minSize, family) {
  let size = startSize;
  let lines = [text];
  while (size >= minSize) {
    ctx.font = `600 ${size}px ${family}`;
    lines = wrapLines(ctx, text, maxWidth);
    const widest = lines.reduce(function (max, line) {
      return Math.max(max, ctx.measureText(line).width);
    }, 0);
    if (lines.length <= maxLines && widest <= maxWidth) break;
    size -= 2;
  }
  return {
    family: family,
    size: size,
    lines: lines,
    lineHeight: Math.round(size * 1.15),
  };
}

function paintLines(ctx, measured, x, y, fill) {
  ctx.font = `600 ${measured.size}px ${measured.family}`;
  ctx.fillStyle = fill;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  measured.lines.forEach(function (line, index) {
    ctx.fillText(line, x, y + index * measured.lineHeight);
  });
  return measured.lines.length * measured.lineHeight;
}

  function shareLabelFor(id) {
    if (!progress) return "";
    if (id === "today") return dates.dayLabel(progress.totalDays);
    const found = progress.milestones.find(function (milestone) {
      return milestone.id === id;
    });
    return found ? found.label : dates.dayLabel(progress.totalDays);
  }

  function cardDisplayName() {
    if (!state || !state.name) return "Anonymous";
    const selected = document.querySelector('input[name="share-name"]:checked');
    if (!selected || selected.value === "anonymous") return "Anonymous";
    return state.name;
  }

  function drawShareCard() {
    const canvas = el.shareCanvas;
    const ctx = canvas.getContext("2d");
    if (!ctx || !progress) return;
    const width = 1080;
    const height = 1350;
    canvas.width = width;
    canvas.height = height;
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#10281f");
    gradient.addColorStop(0.55, "#1e4636");
    gradient.addColorStop(1, "#2c6a4a");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    const sun = ctx.createRadialGradient(540, 300, 20, 540, 300, 380);
    sun.addColorStop(0, "rgba(231, 197, 106, 0.38)");
    sun.addColorStop(1, "rgba(231, 197, 106, 0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, width, height);

    roundRect(ctx, 48, 48, width - 96, height - 96, 42);
    ctx.strokeStyle = "#E7C56A";
    ctx.lineWidth = 6;
    ctx.stroke();
    roundRect(ctx, 68, 68, width - 136, height - 136, 32);
    ctx.lineWidth = 2;
    ctx.stroke();

    drawMark(ctx, 540, 250, 4.2);
    ctx.fillStyle = "#E7C56A";
    ctx.textAlign = "center";
    ctx.font = `700 34px ${SANS}`;
    try {
      ctx.letterSpacing = "0.28em";
    } catch (error) {
      /* Letter spacing is optional. */
    }
    ctx.fillText("ROOT TO RISE", 540, 430);
    try {
      ctx.letterSpacing = "0px";
    } catch (error) {
      /* Letter spacing is optional. */
    }

    const headline = dates.cardHeadline(cardDisplayName(), shareLabelFor(el.shareMilestone.value));
    const tagline = "Root to Rise Recovery - All pathways welcome";
    const panel = { x: 120, y: 500, w: 840, h: 680 };
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.18)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 14;
    roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 36);
    ctx.fillStyle = "#F7F1E4";
    ctx.fill();
    ctx.restore();
    roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 36);
    ctx.strokeStyle = "#E7C56A";
    ctx.lineWidth = 4;
    ctx.stroke();

    const headlineFit = fitLines(ctx, headline, 740, 4, 72, 34, SERIF);
    const taglineFit = {
      family: SANS,
      size: 32,
      lines: ["Root to Rise Recovery -", "All pathways welcome"],
      lineHeight: 46,
    };
    const ruleGap = 40;
    const headlineHeight = headlineFit.lines.length * headlineFit.lineHeight;
    const taglineHeight = taglineFit.lines.length * taglineFit.lineHeight;
    const blockHeight = headlineHeight + ruleGap + ruleGap + taglineHeight;
    const top = panel.y + (panel.h - blockHeight) / 2;
    paintLines(ctx, headlineFit, 540, top + headlineFit.size, "#1E4636");
    const ruleY = top + headlineHeight + ruleGap;
    ctx.strokeStyle = "#C6A15A";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(390, ruleY);
    ctx.lineTo(690, ruleY);
    ctx.stroke();
    paintLines(ctx, taglineFit, 540, ruleY + ruleGap + taglineFit.size, "#1E4636");
    el.shareSummary.textContent = `${headline}. ${tagline}`;
  }

  function fileSlug(label) {
    return String(label || "milestone")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);
  }

  function setBackgroundInert(inert) {
    el.main.inert = inert;
    el.footer.inert = inert;
    document.querySelector(".site-header").inert = inert;
  }

  function focusable(dialog) {
    return Array.from(dialog.querySelectorAll("button, [href], input, select, textarea")).filter(function (node) {
      return !node.disabled && node.offsetParent !== null;
    });
  }

  function openDialog(backdrop, dialog) {
    lastFocus = document.activeElement;
    backdrop.hidden = false;
    setBackgroundInert(true);
    const heading = dialog.querySelector("h2");
    if (heading) heading.focus({ preventScroll: true, focusVisible: false });
  }

  function closeDialog(backdrop) {
    backdrop.hidden = true;
    if (el.shareDialog.hidden && el.resetDialog.hidden) setBackgroundInert(false);
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  function onDialogKeydown(event) {
    const backdrop = event.currentTarget;
    if (backdrop.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeDialog(backdrop);
      return;
    }
    if (event.key !== "Tab") return;
    const dialog = backdrop.querySelector("[role='dialog']");
    const nodes = focusable(dialog);
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function openShare(selectedId) {
    if (!state || !progress) return;
    const options = [{ id: "today", text: `Today's count (${dates.dayLabel(progress.totalDays)})` }];
    progress.unlocked.forEach(function (milestone) {
      options.push({ id: milestone.id, text: milestone.label });
    });
    el.shareMilestone.replaceChildren();
    options.forEach(function (option) {
      const node = document.createElement("option");
      node.value = option.id;
      node.textContent = option.text;
      el.shareMilestone.append(node);
    });
    const fallback = progress.latest ? progress.latest.id : "today";
    el.shareMilestone.value = options.some(function (option) {
      return option.id === selectedId;
    })
      ? selectedId
      : fallback;
    const useName = Boolean(state.name) && !state.anonymous;
    el.shareNameChoice.hidden = !state.name;
    el.shareAnonNote.hidden = Boolean(state.name);
    const nameRadio = document.querySelector('input[name="share-name"][value="name"]');
    const anonRadio = document.querySelector('input[name="share-name"][value="anonymous"]');
    if (useName) nameRadio.checked = true;
    else anonRadio.checked = true;
    el.shareStatus.textContent = "";
    drawShareCard();
    openDialog(el.shareDialog, el.shareDialog.querySelector("[role='dialog']"));
  }

  function downloadCard() {
    drawShareCard();
    const label = shareLabelFor(el.shareMilestone.value);
    el.shareCanvas.toBlob(function (blob) {
      if (!blob) {
        el.shareStatus.textContent = "This browser couldn't make the image. Your counter still works.";
        return;
      }
      downloadBlob(blob, `root-to-rise-${fileSlug(label)}.png`);
    }, "image/png");
  }

  function shareCard() {
    drawShareCard();
    const headline = dates.cardHeadline(cardDisplayName(), shareLabelFor(el.shareMilestone.value));
    const label = shareLabelFor(el.shareMilestone.value);
    el.shareCanvas.toBlob(async function (blob) {
      if (!blob) {
        el.shareStatus.textContent = "This browser couldn't make the image. Your counter still works.";
        return;
      }
      if (!navigator.share) {
        el.shareStatus.textContent = "Sharing isn't available in this browser. You can download the image instead.";
        return;
      }
      const file = new File([blob], `root-to-rise-${fileSlug(label)}.png`, { type: "image/png" });
      const withFile = { files: [file], title: "Root to Rise milestone", text: headline };
      try {
        if (navigator.canShare && !navigator.canShare(withFile)) {
          await navigator.share({ title: "Root to Rise milestone", text: `${headline}. Root to Rise Recovery - All pathways welcome` });
          return;
        }
        await navigator.share(withFile);
      } catch (error) {
        if (error && error.name === "AbortError") return;
        el.shareStatus.textContent = "Couldn't open the share sheet. You can download the image instead.";
      }
    }, "image/png");
  }

  function downloadReminder() {
    if (!progress || !progress.next) return;
    const ics = dates.buildIcs(progress.next, new Date());
    downloadBlob(new Blob([ics], { type: "text/calendar" }), "root-to-rise-milestone.ics");
  }

  function rememberAnonymous() {
    if (!state || !state.name) return;
    const selected = document.querySelector('input[name="share-name"]:checked');
    state.anonymous = !selected || selected.value === "anonymous";
    try {
      saveState(state);
    } catch (error) {
      el.shareStatus.textContent = "This browser couldn't save that choice.";
    }
  }

  function submitProfile(nameInput, dateInput, errorTarget, anonymousDefault) {
    const name = dates.cleanName(nameInput.value);
    const soberDate = dateInput.value;
    const message = dates.validateSoberDate(soberDate, dates.todayISO());
    if (message) {
      errorTarget.textContent = message;
      dateInput.focus();
      return;
    }
    const next = {
      name: name,
      soberDate: soberDate,
      anonymous: name ? anonymousDefault : true,
    };
    try {
      saveState(next);
    } catch (error) {
      storageError(errorTarget);
      return;
    }
    state = next;
    errorTarget.textContent = "";
    render();
    showView(progress && progress.todayMilestones.length ? "celebrate" : "home", true);
  }

  function openSettings() {
    if (!state) return;
    el.settingsName.value = state.name;
    el.settingsDate.value = state.soberDate;
    el.settingsError.textContent = "";
    showView("settings", true);
  }

  el.onboardForm.addEventListener("submit", function (event) {
    event.preventDefault();
    submitProfile(el.onboardName, el.onboardDate, el.onboardError, false);
  });

  el.settingsForm.addEventListener("submit", function (event) {
    event.preventDefault();
    submitProfile(el.settingsName, el.settingsDate, el.settingsError, state ? state.anonymous : false);
  });

  el.settingsBtn.addEventListener("click", openSettings);
  el.settingsBack.addEventListener("click", function () {
    showView("home", true);
  });
  el.settingsReset.addEventListener("click", function () {
    openDialog(el.resetDialog, el.resetDialog.querySelector("[role='dialog']"));
  });
  el.resetCancel.addEventListener("click", function () {
    closeDialog(el.resetDialog);
  });
  el.resetConfirm.addEventListener("click", function () {
    localStorage.removeItem(STORAGE_KEY);
    state = null;
    progress = null;
    closeDialog(el.resetDialog);
    el.onboardForm.reset();
    el.onboardError.textContent = "";
    render();
    showView("onboarding", true);
  });
  el.openCelebrate.addEventListener("click", function () {
    showView("celebrate", true);
  });
  el.celebrateHome.addEventListener("click", function () {
    showView("home", true);
  });
  el.shareOpen.addEventListener("click", function () {
    openShare(progress && progress.latest ? progress.latest.id : "today");
  });
  el.celebrateShare.addEventListener("click", function () {
    const todayId = progress && progress.todayMilestones.length
      ? progress.todayMilestones[progress.todayMilestones.length - 1].id
      : "today";
    openShare(todayId);
  });
  el.reminderBtn.addEventListener("click", downloadReminder);
  el.celebrateReminder.addEventListener("click", downloadReminder);
  el.shareMilestone.addEventListener("change", drawShareCard);
  document.querySelectorAll('input[name="share-name"]').forEach(function (input) {
    input.addEventListener("change", function () {
      rememberAnonymous();
      drawShareCard();
    });
  });
  el.downloadBtn.addEventListener("click", downloadCard);
  el.shareBtn.addEventListener("click", shareCard);
  el.shareClose.addEventListener("click", function () {
    closeDialog(el.shareDialog);
  });
  el.shareDialog.addEventListener("click", function (event) {
    if (event.target === el.shareDialog) closeDialog(el.shareDialog);
  });
  el.resetDialog.addEventListener("click", function (event) {
    if (event.target === el.resetDialog) closeDialog(el.resetDialog);
  });
  el.shareDialog.addEventListener("keydown", onDialogKeydown);
  el.resetDialog.addEventListener("keydown", onDialogKeydown);

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") render();
  });

  function scheduleMidnight() {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const delay = Math.max(1000, Math.min(next - now + 1000, 2147483647));
    window.setTimeout(function () {
      render();
      if (state && progress && progress.todayMilestones.length && view !== "settings") {
        showView("celebrate", false);
      }
      scheduleMidnight();
    }, delay);
  }

  state = loadState();
  render();
  if (!state) showView("onboarding", false);
  else if (progress.todayMilestones.length) showView("celebrate", false);
  else showView("home", false);
  scheduleMidnight();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      if (!el.shareDialog.hidden) drawShareCard();
    });
  }
})();
