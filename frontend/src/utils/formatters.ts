export function formatMacAddress(mac: string, mask: boolean = false): string {
  if (!mac) return '--:--:--:--:--:--';
  const clean = mac.toUpperCase().replace(/[^A-F0-9]/g, '');
  if (clean.length < 12) return mac;
  const formatted = clean.match(/.{1,2}/g)?.join(':') || mac;
  if (mask) {
    const parts = formatted.split(':');
    return `${parts[0]}:${parts[1]}:${parts[2]}:XX:XX:${parts[5]}`;
  }
  return formatted;
}

export function formatRelativeTime(dateStr: string): string {
  if (!dateStr) return 'Just now';
  const date = new Date(dateStr);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (isNaN(diffInSeconds)) return dateStr;
  if (diffInSeconds < 30) return 'Just now';
  if (diffInSeconds < 60) return `${diffInSeconds}s ago`;
  const mins = Math.floor(diffInSeconds / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function formatTimestamp(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    month: 'short',
    day: 'numeric'
  }).format(date);
}

export function truncateString(str: string, maxLen: number = 24): string {
  if (!str) return '';
  if (str.length <= maxLen) return str;
  return `${str.substring(0, maxLen - 3)}...`;
}
