/**
 * Returns the address of a JSON Schema of the package, such as `template` for the manifest of a template, at the major version of `version`, or at the latest version for `0.0.0`, the version of the package's own repository.
 */
export function schemaUrl(version: string, name: string): string {
  const [major = "0"] = version.split(".");
  return `https://cdn.jsdelivr.net/npm/@nevoland/create@${version === "0.0.0" ? "latest" : major}/schemas/${name}.json`;
}
