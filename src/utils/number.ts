export const formatNumber = (number: number): string => {
  if (number < 1000) {
    return number.toString();
  } else if (number < 1000000) {
    return (number / 1000).toFixed(0) + "k";
  } else if (number < 1000000000) {
    return (number / 1000000).toFixed(0) + "m";
  } else if (number < 1000000000000) {
    return (number / 1000000000).toFixed(0) + "b";
  } else if (number < 1000000000000000) {
    return (number / 1000000000000).toFixed(0) + "t";
  }
  return number.toString();
};

export const calculatePercentageChange = (current: number, previous: number): string => {
  const percentage = ((current - previous) / previous) * 100;
  const formattedPercentage = Number(percentage.toFixed(2));
  return formattedPercentage >= 0 ? `+${formattedPercentage}%` : `${formattedPercentage}%`;
};
