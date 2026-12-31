import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanFileName, detectPresentationType } from "../lib/presentation-file.ts";
import { readLimit } from "../lib/usage-limit.ts";

const zip = (content) => Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from(content)]);

test("erkennt PDF und PPTX am Inhalt", () => {
  assert.equal(detectPresentationType(Buffer.from("%PDF-1.7\n"))?.extension, "pdf");
  assert.equal(detectPresentationType(zip("..ppt/presentation.xml.."))?.extension, "pptx");
});

test("lehnt leere, getarnte und andere Dateien ab", () => {
  assert.equal(detectPresentationType(new Uint8Array()), null);
  assert.equal(detectPresentationType(Buffer.from("<script>kein PDF</script>")), null);
  assert.equal(detectPresentationType(zip("word/document.xml")), null);
  assert.equal(detectPresentationType(Buffer.from("ppt/presentation.xml")), null);
});

test("Dateiname bekommt die passende Endung und wird gekuerzt", () => {
  assert.equal(cleanFileName("Referat.PDF", "pdf"), "Referat.pdf");
  assert.equal(cleanFileName("getarnt.pdf", "pptx"), "getarnt.pptx");
  assert.equal(cleanFileName(".pdf", "pdf"), "Praesentation.pdf");
  assert.equal(cleanFileName("a".repeat(500), "pdf").length, 154);
});

test("ungueltige Limits fallen auf den Standard zurueck, 0 sperrt", () => {
  assert.equal(readLimit(undefined, 5), 5);
  assert.equal(readLimit("", 5), 5);
  assert.equal(readLimit("-1", 5), 5);
  assert.equal(readLimit("viele", 5), 5);
  assert.equal(readLimit("0", 5), 0);
  assert.equal(readLimit("20", 5), 20);
});
