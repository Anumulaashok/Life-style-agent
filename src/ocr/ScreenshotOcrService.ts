import { NativeModules, Platform } from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { env } from '../config/env';

const CAPTURE_KEY = '@lifepilot/last_screenshot_text';

interface ScreenshotOcrNative {
  extractTextFromBase64: (base64: string) => Promise<string>;
  extractTextFromUri: (uri: string) => Promise<string>;
  extractTextFromFile: (path: string) => Promise<string>;
}

const NativeOcr = NativeModules.ScreenshotOcrModule as ScreenshotOcrNative | undefined;

class ScreenshotOcrService {
  private localOnly = env.ocrLocalOnly;

  async extractFromBase64(base64: string): Promise<string> {
    if (!NativeOcr?.extractTextFromBase64) {
      return this.fallbackExtract('base64 capture');
    }
    const text = await NativeOcr.extractTextFromBase64(base64);
    await this.persistCapture(text);
    return text;
  }

  async extractFromUri(uri: string): Promise<string> {
    if (!NativeOcr?.extractTextFromUri) {
      return this.fallbackExtract(uri);
    }
    const text = await NativeOcr.extractTextFromUri(uri);
    await this.persistCapture(text);
    return text;
  }

  async extractFromFile(path: string): Promise<string> {
    if (!NativeOcr?.extractTextFromFile) {
      return this.fallbackExtract(path);
    }
    const text = await NativeOcr.extractTextFromFile(path);
    await this.persistCapture(text);
    return text;
  }

  async analyzeLatestCapture(): Promise<string | null> {
    try {
      const raw = await AsyncStorage.getItem(CAPTURE_KEY);
      return raw;
    } catch {
      return null;
    }
  }

  async setCaptureText(text: string): Promise<void> {
    await AsyncStorage.setItem(CAPTURE_KEY, text);
  }

  private async persistCapture(text: string): Promise<void> {
    if (this.localOnly || env.cloudSyncEnabled === false) {
      await AsyncStorage.setItem(CAPTURE_KEY, text);
    }
  }

  private fallbackExtract(source: string): string {
    if (Platform.OS !== 'android') {
      return '';
    }
    return `[OCR unavailable on this build] Source: ${source}. Paste screen text in chat.`;
  }

  isSupported(): boolean {
    return Platform.OS === 'android' && !!NativeOcr;
  }
}

export const screenshotOcrService = new ScreenshotOcrService();
