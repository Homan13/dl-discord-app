/**
 * Secrets come from the environment, never from the repository.
 * Run with `--env-file-if-exists=.env` (the npm scripts do) to load a local
 * .env during development; in deployment the variables are set directly.
 */
export const requireEnv = (name: string): string => {
  const value = process.env[name];

  if (value === undefined || value === "") {
    throw new Error(
      `Missing required environment variable ${name}. ` +
        `Copy .env.example to .env and fill it in.`,
    );
  }

  return value;
};
