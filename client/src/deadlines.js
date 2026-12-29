function addDays(iso, n) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function addMonths(iso, n) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
}
function addYears(iso, n) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCFullYear(d.getUTCFullYear() + n);
  return d.toISOString().slice(0, 10);
}

export function computeDeadlines(complaintDate, causeOfActionDate) {
  return [
    { label: "Grievance officer must acknowledge",
      date: addDays(complaintDate, 2),
      basis: "48 hours, Consumer Protection (E-Commerce) Rules, Rule 4(5)" },
    { label: "Grievance officer must redress",
      date: addMonths(complaintDate, 1),
      basis: "One month from receipt, Rule 4(5)" },
    { label: "NCH outer response window",
      date: addDays(complaintDate, 30),
      basis: "Up to 30 days, NCH portal" },
    { label: "Limitation period ends",
      date: addYears(causeOfActionDate, 2),
      basis: "Two years from cause of action, Consumer Protection Act, 2019" }
  ];
}
