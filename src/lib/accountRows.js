// The account page's request list. xtm-construction.com/dashboard and
// fixitsanantonio.com/account show the same table: XTM project requests and
// Home Plan fixes together, newest first. Copied from
// xtmcon-web/src/lib/accountRows.js: keep the two files the same.

const toMs = (v) => {
  if (!v) return 0;
  if (typeof v === "number") return v;
  if (typeof v.toMillis === "function") return v.toMillis();
  if (typeof v.toDate === "function") return v.toDate().getTime();
  const t = Date.parse(v);
  return Number.isNaN(t) ? 0 : t;
};

export const formatDate = (v) => {
  const ms = toMs(v);
  if (!ms) return "Not set";
  return new Date(ms).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const visitDay = (v) => {
  const ms = toMs(v);
  return ms
    ? new Date(ms).toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      })
    : "";
};

const PROJECT_STATUS = {
  new: ["new", "tone-new"],
  in_review: ["in review", "tone-review"],
  scheduled: ["scheduled", "tone-scheduled"],
  in_progress: ["in progress", "tone-progress"],
  completed: ["completed", "tone-done"],
  cancelled: ["cancelled", "tone-muted"],
};

const FIX_STATUS = {
  requested: ["requested", "tone-new"],
  scheduled: ["scheduled", "tone-scheduled"],
  on_the_way: ["on the way", "tone-progress"],
  done: ["done", "tone-done"],
  canceled: ["canceled", "tone-muted"],
};

const statusOf = (map, s) => {
  const [label, tone] = map[s] || [String(s || "new").replace(/_/g, " "), "tone-new"];
  return { label, tone };
};

/** A project request from either site (Firestore doc or server view). */
export function projectRow(q) {
  const status = q.status || "new";
  // A booked crew visit: its day and window instead of the timeframe.
  const visit = q.visit?.start ? q.visit : null;
  return {
    key: `project-${q.id}`,
    title: q.title || q.serviceType || "Project request",
    detail: q.project || "",
    service: q.serviceType || "",
    when: visit
      ? {
          text: [visitDay(visit.start), visit.windowLabel].filter(Boolean).join(", "),
          sub: visit.techName ? `Crew: ${visit.techName}` : "",
        }
      : { tag: q.timeframe || "current" },
    // A request sent a moment ago has no server timestamp yet.
    submitted: toMs(q.timestamp || q.createdAt) || Date.now(),
    status: statusOf(PROJECT_STATUS, status),
    open: !["completed", "cancelled"].includes(status),
    done: status === "completed",
  };
}

/** A Home Plan fix, as fixit-server's /me/requests returns it. */
export function fixRow(r) {
  const visit =
    r.status === "done"
      ? visitDay(r.completedAt)
      : r.windowLabel || visitDay(r.scheduledStart);
  return {
    key: `fix-${r.id}`,
    title: r.title || "Home Plan fix",
    detail: [r.categoryName, r.room].filter(Boolean).join(" · "),
    service: "Home Plan",
    when: {
      text: visit || "Not booked yet",
      sub: r.techName && r.status !== "canceled" ? `Crew: ${r.techName}` : "",
    },
    submitted: toMs(r.createdAt),
    status: statusOf(FIX_STATUS, r.status),
    open: !["done", "canceled"].includes(r.status),
    done: r.status === "done",
  };
}

export const mergeRows = (projects = [], fixes = []) =>
  [...projects.map(projectRow), ...fixes.map(fixRow)].sort(
    (a, b) => b.submitted - a.submitted
  );

export const countRows = (rows) => ({
  active: rows.filter((r) => r.open).length,
  done: rows.filter((r) => r.done).length,
  total: rows.length,
});

/** First and last name, from the fields or split out of displayName. */
export const nameParts = (p) => {
  if (p?.firstName || p?.lastName) {
    return { firstName: p.firstName || "", lastName: p.lastName || "" };
  }
  const [first = "", ...rest] = (p?.displayName || "").trim().split(/\s+/).filter(Boolean);
  return { firstName: first, lastName: rest.join(" ") };
};
