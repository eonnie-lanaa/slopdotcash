import { describe, expect, it } from "vitest";
import { conditionalGitHub } from "../src/testing/github/conditional.ts";

const lastModified = "Wed, 01 Jan 2025 00:00:00 GMT";

async function statusFor(sentDate: string): Promise<number> {
  const fake = conditionalGitHub(async () => new Response("hello", { status: 200 }), lastModified);
  const response = await fake.fetch(
    new Request("https://api.github.com/repos/example/app", {
      headers: { "if-modified-since": sentDate },
    }),
  );
  return response.status;
}

describe("conditional GitHub If-Modified-Since", () => {
  it('answers 304 when the sent date is at or after the modification time, in every HTTP-date spelling (spec/points/ingestion.md, "A read classifies each response and waits only for a rate limit, a retried page or a gateway error")', async () => {
    expect(await statusFor(lastModified)).toBe(304);
    expect(await statusFor("Thu, 02 Jan 2025 00:00:00 GMT")).toBe(304);
    expect(await statusFor("Wednesday, 01-Jan-25 00:00:00 GMT")).toBe(304);
    expect(await statusFor("Wed Jan  1 00:00:00 2025")).toBe(304);
  });

  it("answers 200 for an earlier or unreadable date", async () => {
    expect(await statusFor("Tue, 31 Dec 2024 23:59:59 GMT")).toBe(200);
    expect(await statusFor("not a date")).toBe(200);
    expect(await statusFor("2025-01-02T00:00:00Z")).toBe(200);
  });
});
