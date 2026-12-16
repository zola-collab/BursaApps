export function formatRM(value: number, decimals = 2): string {
  return (
    'RM ' +
    value.toLocaleString('en-MY', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  );
}

export function formatRMInteger(value: number): string {
  return 'RM ' + Math.round(value).toLocaleString('en-MY');
}

export function formatRMCompact(value: number): string {
  if (value >= 1_000_000) {
    return 'RM' + (value / 1_000_000).toFixed(2) + 'M';
  }
  if (value >= 1_000) {
    const k = value / 1_000;
    return 'RM' + (Number.isInteger(k) ? k.toFixed(0) : k.toFixed(1)) + 'k';
  }
  return 'RM' + Math.round(value).toString();
}

export function formatPct(value: number, showPlus = true): string {
  const prefix = showPlus && value > 0 ? '+' : '';
  return `${prefix}${value.toFixed(1)}%`;
}

export function formatDateShort(isoString: string): string {
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString('ms-MY', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return isoString;
  }
}
