export const parseQueryString = <T>(keys: string[], endpoint: string): T[] => {
  // Create regex pattern with the escaped function name
  const final: T[] = [];

  keys.forEach((key) => {
    const pattern = new RegExp(`${endpoint}\\((\\{.*\\})\\)`);
    const argsMatch = key.match(pattern);
    if (argsMatch) {
      const cleanedString = argsMatch[1].replace(/\\"/g, '"');
      try {
        final.push(JSON.parse(cleanedString) as T);
      } catch (error) {
        console.error(`Error parsing query string: `, JSON.stringify(error));
      }
    }
  });
  return final;
};
