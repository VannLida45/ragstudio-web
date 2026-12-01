// Allowed domains of the web widget. Run with: npm test
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  domainMatches,
  isLocalhost,
  isOriginAllowed,
  normalizeDomain,
} from "../domains.ts";

describe("normalizeDomain", () => {
  it("strips the scheme, the path and the case", () => {
    assert.equal(
      normalizeDomain("  https://WWW.Example.com/page?x=1  "),
      "www.example.com",
    );
  });

  it("keeps a port", () => {
    assert.equal(normalizeDomain("shop.example.com:3000"), "shop.example.com:3000");
  });

  it("refuses what is not a domain", () => {
    assert.equal(normalizeDomain(""), null);
    assert.equal(normalizeDomain("example"), null);
    assert.equal(normalizeDomain("example.com:99999"), null);
  });
});

describe("isLocalhost", () => {
  it("catches what the API refuses to store", () => {
    // The API answers ALLOWED_DOMAIN_INVALID for each of these.
    assert.ok(isLocalhost("localhost"));
    assert.ok(isLocalhost("localhost:3001"));
    assert.ok(isLocalhost("app.localhost"));
    assert.ok(isLocalhost("127.0.0.1"));
    assert.ok(isLocalhost("127.0.0.1:3000"));
  });

  it("leaves real domains alone, including the loopback ones", () => {
    assert.equal(isLocalhost("example.com"), false);
    // lvh.me and localtest.me resolve to 127.0.0.1 but are real domain names,
    // so the API stores them and they are how a widget is tested locally.
    assert.equal(isLocalhost("lvh.me"), false);
    assert.equal(isLocalhost("localtest.me"), false);
  });
});

describe("domainMatches", () => {
  it("matches the name and adds www", () => {
    assert.ok(domainMatches("example.com", "example.com"));
    assert.ok(domainMatches("example.com", "www.example.com"));
    assert.equal(domainMatches("example.com", "shop.example.com"), false);
  });

  it("ignores the port, the way the API does", () => {
    // One entry has to cover https on 443 and a dev server on 3000.
    assert.ok(domainMatches("lvh.me", "lvh.me:3000"));
    assert.ok(domainMatches("example.com:3000", "example.com"));
  });

  it("a star covers subdomains but not the domain itself", () => {
    assert.ok(domainMatches("*.example.com", "shop.example.com"));
    assert.equal(domainMatches("*.example.com", "example.com"), false);
  });
});

describe("isOriginAllowed", () => {
  it("reads the host out of the origin", () => {
    assert.ok(isOriginAllowed("http://lvh.me:3000", ["lvh.me"]));
    assert.ok(
      isOriginAllowed("https://sathim.vercel.app", ["sathim.vercel.app"]),
    );
    assert.equal(isOriginAllowed("https://other.com", ["example.com"]), false);
  });

  it("refuses something that is not an origin", () => {
    assert.equal(isOriginAllowed("not a url", ["example.com"]), false);
  });
});
