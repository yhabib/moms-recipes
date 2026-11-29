import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

const localText = read("../ic-architecture/tmpl.local.json");
const icText = read("../ic-architecture/tmpl.ic.json");
const local = JSON.parse(localText);
const ic = JSON.parse(icText);

describe("ic-architecture templates", () => {
  for (const [env, manifest] of [
    ["local", local],
    ["ic", ic],
  ] as const) {
    it(`${env} template lists exactly the frontend and backend`, () => {
      expect(manifest.version).toBe("1.0.0");
      expect(
        manifest.canisters.map((c: { id: string; name: string }) => [
          c.name,
          c.id,
        ]),
      ).toEqual([
        ["frontend", "${ICP_CLI_CID_FRONTEND}"],
        ["backend", "${ICP_CLI_CID_BACKEND}"],
      ]);
    });

    it(`${env} backend description tells agents to call getApiDoc()`, () => {
      const backend = manifest.canisters.find(
        (c: { name: string }) => c.name === "backend",
      );
      expect(backend.description).toContain("getApiDoc()");
    });
  }

  it("local and ic templates are equal", () => {
    expect(ic).toEqual(local);
  });
});

describe("public/_headers", () => {
  it("serves the manifest as application/json", () => {
    const headers = read("../public/_headers");
    expect(headers).toMatch(
      /^\/\.well-known\/ic-architecture\s*\n\s+Content-Type:\s*application\/json\s*$/m,
    );
  });
});
