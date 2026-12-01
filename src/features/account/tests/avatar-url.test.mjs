// Unit tests for the profile photo address. Run with: npm test
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { AVATAR_ROUTE, avatarUrl } from "../../../constants/account.ts";

describe("avatarUrl", () => {
  test("no avatarKey means no photo, so initials show", () => {
    assert.equal(avatarUrl(null), null);
    assert.equal(avatarUrl(undefined), null);
    assert.equal(avatarUrl(""), null);
  });

  test("puts the key in the address, so a new upload is never cached away", () => {
    assert.equal(
      avatarUrl("avatars/user 1.png"),
      `${AVATAR_ROUTE}?v=avatars%2Fuser%201.png`,
    );
  });
});
