import { describe, expect, it } from "vitest";
import { mailCapture } from "../src/testing/mail.ts";

const mail = (raw: string) => ({ from: "sender@example.com", to: "reader@example.com", raw });

describe("mail capture singleton headers", () => {
  it('refuses a second From or Message-ID header instead of letting the last one hide the first (spec/operations/notifications.md, "Only independent provider evidence for the exact attempt and destination settles a send")', () => {
    const capture = mailCapture();
    expect(
      capture.binding(
        mail("From: attacker@example.com\r\nFrom: sender@example.com\r\nMessage-ID: <one@example.com>\r\n\r\nbody"),
      ),
    ).toBe("duplicate from header");
    expect(
      capture.binding(
        mail("From: sender@example.com\r\nMessage-ID: <one@example.com>\r\nMessage-ID: <two@example.com>\r\n\r\nbody"),
      ),
    ).toBe("duplicate message-id header");
    expect(capture.messages()).toEqual([]);
  });

  it("still captures a message with one From and one Message-ID, folded or not", () => {
    const capture = mailCapture();
    expect(
      capture.binding(
        mail("From: Sender\r\n <sender@example.com>\r\nMessage-ID: <one@example.com>\r\nSubject: hi\r\nSubject: again\r\n\r\nbody"),
      ),
    ).toBeUndefined();
    expect(capture.messages()).toHaveLength(1);
    expect(capture.messages()[0]?.headers["message-id"]).toBe("<one@example.com>");
  });
});
