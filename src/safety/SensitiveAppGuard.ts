const BANKING_PACKAGES = new Set([
  'com.chase.sig.android',
  'com.bankofamerica',
  'com.wf.wellsfargomobile',
  'com.usaa.mobile.android',
  'com.capitalone.mobile',
  'com.paypal.android',
  'com.venmo',
  'com.coinbase.android',
]);

export class SensitiveAppGuard {
  isBanking(packageName: string): boolean {
    return BANKING_PACKAGES.has(packageName);
  }

  isAutomationBlocked(packageName: string, excluded: string[]): boolean {
    if (excluded.includes(packageName)) return true;
    return this.isBanking(packageName);
  }
}

export const sensitiveAppGuard = new SensitiveAppGuard();
