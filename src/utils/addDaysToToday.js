function addDaysToToday(daysToAdd) {
  // Get today's date
  const today = new Date();

  // Create a new date object so we don't mutate the original
  const result = new Date(today);

  // Add the days
  result.setDate(result.getDate() + daysToAdd);

  return result;
}
