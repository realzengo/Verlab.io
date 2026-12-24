import "server-only";

/**
 * Every private bucket keys its objects as `<user_id>/...`. Paths read back
 * from a database row are signed, served and deleted with the service-role
 * client, which ignores Storage's own rules -- so check the owner's prefix
 * first, or a row holding someone else's path would hand over their file.
 */
export function isOwnStoragePath(userId: string, path: unknown): path is string {
  return typeof path === "string" && path.startsWith(`${userId}/`) && !path.split("/").includes("..");
}
