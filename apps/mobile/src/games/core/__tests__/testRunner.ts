export interface TestCase {
  name: string;
  run: () => void;
}

export function assertEqual<T>(actual: T, expected: T, message?: string): void {
  if (actual !== expected) {
    throw new Error(
      `${message ? `${message}: ` : ''}Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
    );
  }
}

export function assertDeepEqual<T>(
  actual: T,
  expected: T,
  message?: string
): void {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) {
    throw new Error(`${message ? `${message}: ` : ''}Expected ${b}, got ${a}`);
  }
}

export function runSuite(suiteName: string, cases: readonly TestCase[]): void {
  let passed = 0;
  for (const tc of cases) {
    tc.run();
    passed += 1;
    console.log(`  ok - ${suiteName}: ${tc.name}`);
  }
  console.log(`PASS ${suiteName} (${passed}/${cases.length})`);
}
