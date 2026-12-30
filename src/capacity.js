export function parseMinCapacity(rawValue, {withExample = false} = {}) {
  if (rawValue === null || rawValue === undefined) {
    return {valid: true, empty: true, value: null};
  }
  const trimmed = String(rawValue).trim();
  if (trimmed === '') {
    return {valid: true, empty: true, value: null};
  }
  const formatError = withExample
    ? 'Số người dự họp phải là số nguyên dương (ví dụ: 8)'
    : 'Số người dự họp phải là số nguyên dương';

  if (!/^\d+$/.test(trimmed)) {
    return {valid: false, empty: false, value: null, code: 'invalid_format', error: formatError};
  }

  const parsed = Number(trimmed);
  if (parsed < 1) {
    return {valid: false, empty: false, value: null, code: 'invalid_format', error: formatError};
  }
  if (!Number.isSafeInteger(parsed)) {
    return {valid: false, empty: false, value: null, code: 'too_large', error: 'Số người dự họp quá lớn'};
  }

  return {valid: true, empty: false, value: parsed};
}
