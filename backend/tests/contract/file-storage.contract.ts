import { beforeEach, describe, expect, it } from "vitest";
import type { FileStorage } from "../../src/ports/file-storage.ts";

const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x00, 0xff]);

/** What every file storage must do. `create` gives an empty one. */
export function describeFileStorage(name: string, create: () => Promise<FileStorage>) {
  describe(`${name} keeps the file storage contract`, () => {
    let storage: FileStorage;
    beforeEach(async () => {
      storage = await create();
    });

    it("gives back exactly the same bytes and type", async () => {
      await storage.put("cv/one", pdf, "application/pdf");
      expect(await storage.read("cv/one")).toEqual({ content: pdf, contentType: "application/pdf" });
    });

    it("is not changed when someone changes their copy", async () => {
      const mine = pdf.slice();
      await storage.put("cv/one", mine, "application/pdf");
      mine[0] = 0;
      (await storage.read("cv/one"))!.content[1] = 0;

      expect((await storage.read("cv/one"))?.content).toEqual(pdf);
    });

    it("replaces a file with the same key", async () => {
      await storage.put("cv/one", pdf, "application/pdf");
      await storage.put("cv/one", new Uint8Array([1]), "text/plain");
      expect(await storage.read("cv/one")).toEqual({ content: new Uint8Array([1]), contentType: "text/plain" });
    });

    it("answers null for a file that does not exist", async () => {
      expect(await storage.read("cv/none")).toBeNull();
    });

    it("removes only the named files and ignores unknown ones", async () => {
      await storage.put("cv/one", pdf, "application/pdf");
      await storage.put("cv/two", pdf, "application/pdf");
      await storage.remove(["cv/one", "cv/none"]);

      expect(await storage.read("cv/one")).toBeNull();
      expect(await storage.read("cv/two")).not.toBeNull();
    });
  });
}
