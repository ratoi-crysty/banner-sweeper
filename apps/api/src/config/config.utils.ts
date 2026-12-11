export function getEnvOrThrow(key: string): string {
  const value: string | undefined = process.env[key];

  if (!value) {
    throw new Error(`Env variable "${key}" not found.`);
  }

  return value;
}
