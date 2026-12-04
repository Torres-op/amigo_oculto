const MIN_SECRET_LENGTH = 32;

export function getAppSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET environment variable must have at least ${MIN_SECRET_LENGTH} characters`,
    );
  }

  return secret;
}
