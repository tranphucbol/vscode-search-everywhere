import { assert } from "chai";
import { includeWarning } from "../../../platform/settings/includeWarning";
import { getDefaultAlwaysInclude, getTestSetups } from "./includeWarning.testSetup";

const jsOnly = "**/*.{js,jsx,ts,tsx}";

describe("IncludeWarning", () => {
  let setups: ReturnType<typeof getTestSetups>;

  before(() => {
    setups = getTestSetups();
  });
  afterEach(() => setups.afterEach());

  describe("getWarning", () => {
    it("should name the language and the include that leaves it out", () => {
      setups.setupForWarning({ userSettings: { include: jsOnly } });

      const warning = includeWarning.getWarning();

      assert.include(warning, "can't find Go files");
      assert.include(warning, jsOnly);
    });

    it("should name every language left out", () => {
      setups.setupForWarning({
        presets: ["go", "java"],
        userSettings: { include: jsOnly },
      });

      assert.include(includeWarning.getWarning(), "Go and Java files");
    });

    it("should be empty when the preset include is used", () => {
      setups.setupForWarning({});

      assert.equal(includeWarning.getWarning(), "");
    });

    it("should be empty when no language is detected", () => {
      setups.setupForWarning({
        presets: [],
        userSettings: { include: jsOnly },
      });

      assert.equal(includeWarning.getWarning(), "");
    });

    it("should be empty when presets are turned off", () => {
      setups.setupForWarning({
        userSettings: { include: jsOnly },
        languagePresets: "off",
      });

      assert.equal(includeWarning.getWarning(), "");
    });

    it("should be empty when always include covers the language", () => {
      setups.setupForWarning({
        userSettings: { include: jsOnly, alwaysInclude: ["**/*.go"] },
      });

      assert.equal(includeWarning.getWarning(), "");
    });

    it("should not count the default always include patterns as covering the language", () => {
      setups.setupForWarning({
        userSettings: {
          include: jsOnly,
          alwaysInclude: getDefaultAlwaysInclude(),
        },
      });

      assert.include(includeWarning.getWarning(), "can't find Go files");
    });

    ["**/*.{go,ts}", "**/*", "**", "cmd/**/*_handler.go", "**/*.*"].forEach(
      (include) => {
        it(`should be empty when include is ${include}`, () => {
          setups.setupForWarning({ userSettings: { include } });

          assert.equal(includeWarning.getWarning(), "");
        });
      }
    );

    it("should be empty for a Java project that includes only Kotlin", () => {
      setups.setupForWarning({
        presets: ["java"],
        userSettings: { include: "**/*.kt" },
      });

      assert.equal(includeWarning.getWarning(), "");
    });
  });

  describe("showIfNeeded", () => {
    it("should show the same warning once", async () => {
      const [showWarningMessage] = setups.setupForWarning({
        userSettings: { include: jsOnly },
      });

      await includeWarning.showIfNeeded();
      await includeWarning.showIfNeeded();

      assert.equal(showWarningMessage.calledOnce, true);
    });

    it("should open the include setting", async () => {
      const [, executeCommand, dismiss] = setups.setupForWarning({
        userSettings: { include: jsOnly },
        answer: "Open Settings",
      });

      await includeWarning.showIfNeeded();

      assert.equal(
        executeCommand.calledOnceWith(
          "workbench.action.openSettings",
          "searchEverywhere.include"
        ),
        true
      );
      assert.equal(dismiss.called, false);
    });

    it("should remember not to show it again", async () => {
      const [, executeCommand, dismiss] = setups.setupForWarning({
        userSettings: { include: jsOnly },
        answer: "Don't Show Again",
      });

      await includeWarning.showIfNeeded();

      assert.equal(dismiss.calledOnce, true);
      assert.equal(executeCommand.called, false);
    });

    it("should only log a dismissed warning", async () => {
      const [showWarningMessage, , , , log] = setups.setupForWarning({
        userSettings: { include: jsOnly },
        dismissed: true,
      });

      await includeWarning.showIfNeeded();

      assert.equal(showWarningMessage.called, false);
      assert.equal(log.calledOnce, true);
    });

    it("should not show anything when the language is covered", async () => {
      const [showWarningMessage] = setups.setupForWarning({});

      await includeWarning.showIfNeeded();

      assert.equal(showWarningMessage.called, false);
    });
  });
});
