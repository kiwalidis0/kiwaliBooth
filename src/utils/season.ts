/**
 * Returns true during the holiday season (December 1 through January 7, inclusive)
 * based on the local clock.
 */
export function isHolidaySeason(date: Date = new Date()): boolean {
  const month = date.getMonth(); // 0-indexed: 0 = Jan, 11 = Dec
  const day = date.getDate();

  if (month === 11) {
    return true; // All of December (Dec 1 – Dec 31)
  }
  if (month === 0 && day <= 7) {
    return true; // Jan 1 – Jan 7
  }
  return false;
}
