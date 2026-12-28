function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function isWeekend(date) {
  const day = new Date(date).getUTCDay();
  return day === 0 || day === 6;
}

function previousWorkingDay(date) {
  const d = new Date(date);
  do {
    d.setUTCDate(d.getUTCDate() - 1);
  } while (isWeekend(d));
  return d.toISOString().slice(0, 10);
}

module.exports = { today, isWeekend, previousWorkingDay };