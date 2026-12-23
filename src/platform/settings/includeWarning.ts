import * as vscode from "vscode";
import { dismissIncludeWarning, isIncludeWarningDismissed } from "../cache";
import { logger } from "../logger";
import {
  fetchAlwaysInclude,
  fetchInclude,
  fetchLanguagePresets,
} from "./config";
import { getActivePresets, getPresetLabel, presetsNotCovered } from "./presets";

const openSettingsButton = "Open Settings";
const dismissButton = "Don't Show Again";

let lastWarning = "";

function getWarning(): string {
  if (!getActivePresets().length || fetchLanguagePresets() !== "auto") {
    return "";
  }
  const include = fetchInclude();
  const languages = presetsNotCovered(
    [include, ...fetchAlwaysInclude()],
    getActivePresets()
  )
    .map(getPresetLabel)
    .join(" and ");
  return languages
    ? `Search Everywhere can't find ${languages} files in this ${languages} project: ` +
        `your "searchEverywhere.include" setting (${include}) leaves them out.`
    : "";
}

/**
 * Warns when the user's own `include` replaces a detected preset and leaves out the source files
 * of its language. The same warning is shown once per session. Resolves when the user answers the
 * notification, so callers must not await it before indexing.
 */
async function showIfNeeded(): Promise<void> {
  const warning = includeWarning.getWarning();
  if (warning === lastWarning) {
    return;
  }
  lastWarning = warning;
  if (!warning) {
    return;
  }
  logger.log(warning);
  if (isIncludeWarningDismissed()) {
    return;
  }

  const answer = await vscode.window.showWarningMessage(
    warning,
    openSettingsButton,
    dismissButton
  );
  if (answer === openSettingsButton) {
    await vscode.commands.executeCommand(
      "workbench.action.openSettings",
      "searchEverywhere.include"
    );
  } else if (answer === dismissButton) {
    dismissIncludeWarning();
  }
}

function reset(): void {
  lastWarning = "";
}

export const includeWarning = {
  getWarning,
  showIfNeeded,
  reset,
};
