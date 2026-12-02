export class MockError extends Error {}

export async function mockFetch<T>(
  data: T,
  opts: { forceError?: boolean; serverDown?: boolean; delay?: number } = {},
): Promise<T> {
  await new Promise((r) => setTimeout(r, opts.delay ?? 350));
  if (opts.serverDown) throw new MockError('Server unreachable');
  if (opts.forceError) throw new MockError('Could not load data');
  return structuredClone(data);
}
