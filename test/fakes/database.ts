// Each test has its own database names. A core left over from an earlier test
// can still open its database; under the same name it would create an empty one
// in the current test, and JsStore then fails every query of that test.
const scope = globalThis as { __testDatabases?: number };

/** Starts new database names; `test/setup.ts` calls it before each test. */
export function newDatabaseNames(): void {
  scope.__testDatabases = (scope.__testDatabases ?? 0) + 1;
}

/** The name the current test uses for the core's database `name`. */
export function databaseName(name: string): string {
  return `${name}-${scope.__testDatabases}`;
}
