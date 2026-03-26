export const splitIntoColumns = <T>(items: T[]): { leftColumn: T[]; rightColumn: T[] } => {
  const leftColumn = items.filter((_, index) => index % 2 === 0);
  const rightColumn = items.filter((_, index) => index % 2 === 1);
  return { leftColumn, rightColumn };
};
