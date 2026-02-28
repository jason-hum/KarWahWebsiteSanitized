export const toTitleCaseIfAllCaps = (value: string): string => {
  if (!value) {
    return value;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return value;
  }

  if (/[a-z]/.test(trimmed)) {
    return value;
  }

  const lower = trimmed.toLowerCase();
  return lower.replace(/(^|[\s/()\-])([a-z])/g, (match, sep, char) => {
    return `${sep}${char.toUpperCase()}`;
  });
};
