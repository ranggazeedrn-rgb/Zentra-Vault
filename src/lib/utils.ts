import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatKeyNameInput(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9_]+/g, '_');
}

export function formatErrorMessage(
  rawError: unknown,
  fallback = 'Terjadi kesalahan.'
): string {
  let message = '';

  if (typeof rawError === 'string') {
    message = rawError.trim();
  } else if (rawError instanceof Error) {
    message = rawError.message.trim();
  } else if (
    rawError &&
    typeof rawError === 'object' &&
    'message' in rawError &&
    typeof (rawError as { message?: unknown }).message === 'string'
  ) {
    message = (rawError as { message: string }).message.trim();
  }

  if (!message) {
    return fallback;
  }

  if (message.startsWith('[') || message.startsWith('{')) {
    try {
      const parsed: unknown = JSON.parse(message);
      if (Array.isArray(parsed)) {
        const messages = parsed
          .map((item) =>
            item && typeof item === 'object' && 'message' in item
              ? String((item as { message: unknown }).message)
              : ''
          )
          .filter(Boolean);
        if (messages.length > 0) {
          return messages.join(', ');
        }
      } else if (
        parsed &&
        typeof parsed === 'object' &&
        'message' in parsed &&
        typeof (parsed as { message?: unknown }).message === 'string'
      ) {
        return (parsed as { message: string }).message;
      }
    } catch {
      // Not valid JSON; return original message
    }
  }

  return message;
}
