import * as fs from "fs";
import * as path from "path";
import * as sinon from "sinon";
import * as vscode from "vscode";
import * as cache from "../../../platform/cache";
import { logger } from "../../../platform/logger";
import { includeWarning } from "../../../platform/settings/includeWarning";
import { PresetName, setActivePresets } from "../../../platform/settings/presets";
import { stubMultiple } from "../../util/stubHelpers";
import { getTestSetups as getPresetsTestSetups } from "./presets.testSetup";

export const getDefaultAlwaysInclude = (): string[] =>
  JSON.parse(
    fs.readFileSync(path.join(__dirname, "../../../../package.json"), "utf8")
  ).contributes.configuration.properties[
    "searchEverywhere.alwaysInclude"
  ].default;

export const getTestSetups = () => {
  const presetsSetups = getPresetsTestSetups();
  const sandbox = sinon.createSandbox();

  return {
    afterEach: () => {
      sandbox.restore();
      presetsSetups.afterEach();
      includeWarning.reset();
    },

    setupForWarning: ({
      presets = ["go"],
      userSettings = {},
      languagePresets,
      dismissed = false,
      answer,
    }: {
      presets?: PresetName[];
      userSettings?: { [key: string]: unknown };
      languagePresets?: string;
      dismissed?: boolean;
      answer?: string;
    }) => {
      presetsSetups.setupForPresets({
        markers: [],
        userSettings,
        ...(languagePresets ? { languagePresets } : {}),
      });
      setActivePresets(presets);
      return stubMultiple(
        [
          {
            object: vscode.window,
            method: "showWarningMessage",
            returns: Promise.resolve(answer),
          },
          { object: vscode.commands, method: "executeCommand" },
          { object: cache, method: "dismissIncludeWarning" },
          {
            object: cache,
            method: "isIncludeWarningDismissed",
            returns: dismissed,
          },
          { object: logger, method: "log" },
        ],
        sandbox
      );
    },
  };
};
