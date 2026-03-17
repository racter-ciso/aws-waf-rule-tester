import type { TestPayload } from '../types';

/**
 * Storage keys used by the application
 */
const STORAGE_KEYS = {
  TEMPLATE: 'waf-debugger-template',
  FORMAT: 'waf-debugger-format',
  PAYLOAD: 'waf-debugger-payload',
  TIMESTAMP: 'waf-debugger-timestamp',
} as const;

/**
 * StorageManager
 *
 * Manages browser localStorage for session persistence.
 * Handles saving and loading of CloudFormation templates and test payloads.
 *
 * Requirements: 10.1-10.5 - Data persistence and session management
 * Design: Property 29 - Storage Persistence Round-Trip
 */
export class StorageManager {
  /**
   * Save a CloudFormation template to localStorage
   *
   * @param template The template content to save
   * @param format The template format (yaml or json)
   */
  saveTemplate(template: string, format: 'yaml' | 'json'): void {
    try {
      localStorage.setItem(STORAGE_KEYS.TEMPLATE, template);
      localStorage.setItem(STORAGE_KEYS.FORMAT, format);
      localStorage.setItem(STORAGE_KEYS.TIMESTAMP, new Date().toISOString());
    } catch (error) {
      console.error('Failed to save template to localStorage:', error);
      if (error instanceof Error && error.name === 'QuotaExceededError') {
        throw new Error(
          'Storage quota exceeded. Please clear some data or use a smaller template.'
        );
      }
      throw new Error('Failed to save template. localStorage may be disabled.');
    }
  }

  /**
   * Load a CloudFormation template from localStorage
   *
   * @returns The template content and format, or null if not found
   */
  loadTemplate(): { content: string; format: 'yaml' | 'json' } | null {
    try {
      const content = localStorage.getItem(STORAGE_KEYS.TEMPLATE);
      const format = localStorage.getItem(STORAGE_KEYS.FORMAT);

      if (!content || !format) {
        return null;
      }

      if (format !== 'yaml' && format !== 'json') {
        console.warn('Invalid format in localStorage, defaulting to yaml');
        return { content, format: 'yaml' };
      }

      return { content, format };
    } catch (error) {
      console.error('Failed to load template from localStorage:', error);
      return null;
    }
  }

  /**
   * Save a test payload to localStorage
   *
   * @param payload The test payload to save
   */
  savePayload(payload: TestPayload): void {
    try {
      const payloadJson = JSON.stringify(payload);
      localStorage.setItem(STORAGE_KEYS.PAYLOAD, payloadJson);
      localStorage.setItem(STORAGE_KEYS.TIMESTAMP, new Date().toISOString());
    } catch (error) {
      console.error('Failed to save payload to localStorage:', error);
      if (error instanceof Error && error.name === 'QuotaExceededError') {
        throw new Error('Storage quota exceeded. Please clear some data or use a smaller payload.');
      }
      throw new Error('Failed to save payload. localStorage may be disabled.');
    }
  }

  /**
   * Load a test payload from localStorage
   *
   * @returns The test payload, or null if not found
   */
  loadPayload(): TestPayload | null {
    try {
      const payloadJson = localStorage.getItem(STORAGE_KEYS.PAYLOAD);

      if (!payloadJson) {
        return null;
      }

      const payload = JSON.parse(payloadJson) as TestPayload;
      return payload;
    } catch (error) {
      console.error('Failed to load payload from localStorage:', error);
      return null;
    }
  }

  /**
   * Clear all session data from localStorage
   */
  clearSession(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.TEMPLATE);
      localStorage.removeItem(STORAGE_KEYS.FORMAT);
      localStorage.removeItem(STORAGE_KEYS.PAYLOAD);
      localStorage.removeItem(STORAGE_KEYS.TIMESTAMP);
    } catch (error) {
      console.error('Failed to clear session from localStorage:', error);
      throw new Error('Failed to clear session. localStorage may be disabled.');
    }
  }

  /**
   * Get the approximate size of stored data in bytes
   *
   * @returns The approximate storage size in bytes
   */
  getStorageSize(): number {
    try {
      let totalSize = 0;

      for (const key of Object.values(STORAGE_KEYS)) {
        const value = localStorage.getItem(key);
        if (value) {
          // Approximate size: key length + value length (in UTF-16 characters)
          totalSize += (key.length + value.length) * 2;
        }
      }

      return totalSize;
    } catch (error) {
      console.error('Failed to calculate storage size:', error);
      return 0;
    }
  }

  /**
   * Get the last save timestamp
   *
   * @returns The last save timestamp, or null if not found
   */
  getLastSaveTimestamp(): Date | null {
    try {
      const timestamp = localStorage.getItem(STORAGE_KEYS.TIMESTAMP);
      if (!timestamp) {
        return null;
      }
      return new Date(timestamp);
    } catch (error) {
      console.error('Failed to get last save timestamp:', error);
      return null;
    }
  }

  /**
   * Check if localStorage is available and working
   *
   * @returns True if localStorage is available, false otherwise
   */
  isAvailable(): boolean {
    try {
      const testKey = '__waf_debugger_test__';
      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }
}

// Export a singleton instance
export const storageManager = new StorageManager();
