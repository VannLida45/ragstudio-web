/** What a reader sees while a file is being drawn, or when it cannot be. */
export const FILE_PREVIEW_COPY = {
  loading: "Opening the document…",
  failed: "This document could not be opened. Try opening the file instead.",
  /** Under a spreadsheet that was cut short, so the reader knows there is more. */
  moreRows: (shown: number, total: number) =>
    `Showing the first ${shown} of ${total} rows. Open the file to read all of them.`,
  /** A sheet that holds no cells at all. */
  sheetEmpty: "This sheet is empty.",
  /** Names the row of sheet buttons for a screen reader. */
  sheetTabs: "Sheets in this workbook",
} as const;

/** Rows of a spreadsheet drawn in the panel. The rest need the file itself. */
export const SHEET_ROW_LIMIT = 200;
