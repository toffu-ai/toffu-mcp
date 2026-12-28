// Loads the add-on's .gs files with a small in-memory stand-in for Apps Script.
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import vm from "node:vm";

const SRC = new URL("../src/", import.meta.url);

export function makeSheet(rows, { name = "Sheet1", id = 7, maxRows = 1000, maxColumns = 26, filtered = [], hiddenRows = [], hiddenColumns = [], merged = null } = {}) {
  const cells = new Map();
  rows.forEach((row, r) => row.forEach((v, c) => { if (v !== "") cells.set(`${r + 1},${c + 1}`, v); }));
  const used = (i) => Math.max(0, ...[...cells.keys()].map((k) => Number(k.split(",")[i])));
  const letter = (n) => (n > 26 ? letter(Math.floor((n - 1) / 26)) : "") + String.fromCharCode(65 + ((n - 1) % 26));
  const sheet = {
    cells,
    getName: () => name, getSheetId: () => id,
    getLastRow: () => used(0), getLastColumn: () => used(1),
    getMaxRows: () => maxRows, getMaxColumns: () => maxColumns,
    isRowHiddenByFilter: (r) => filtered.includes(r), isRowHiddenByUser: (r) => hiddenRows.includes(r),
    isColumnHiddenByUser: (c) => hiddenColumns.includes(c),
    insertColumnAfter: () => { maxColumns += 1; },
    getRange(row, column, height = 1, width = 1) {
      if (row + height - 1 > maxRows || column + width - 1 > maxColumns) throw new Error("out of bounds");
      const get = (r, c) => cells.get(`${r},${c}`) ?? "";
      const range = {
        getSheet: () => sheet, getRow: () => row, getColumn: () => column,
        getLastRow: () => row + height - 1, getLastColumn: () => column + width - 1,
        getA1Notation: () => letter(column) + row + (height * width > 1 ? `:${letter(column + width - 1)}${row + height - 1}` : ""),
        getDisplayValues: () => Array.from({ length: height }, (_, r) =>
          Array.from({ length: width }, (_, c) => String(get(row + r, column + c)))),
        getDisplayValue: () => String(get(row, column)),
        getFormula: () => (String(get(row, column)).startsWith("=") ? get(row, column) : ""),
        setValue(v) { cells.set(`${row},${column}`, v); return range; },
        isPartOfMerge: () => Boolean(merged) && row >= merged[0] && row < merged[0] + merged[2]
          && column >= merged[1] && column < merged[1] + merged[3],
        getMergedRanges: () => [sheet.getRange(...merged)],
        getCell: (r, c) => sheet.getRange(row + r - 1, column + c - 1),
        setWrap: () => range, setVerticalAlignment: () => range,
      };
      return range;
    },
  };
  return sheet;
}

export function loadAddon({ sheet, select, fetch, key, blocks = 1 }) {
  const props = new Map(key ? [["TOFFU_API_KEY", key]] : []);
  const context = vm.createContext({
    Utilities: { getUuid: randomUUID },
    UrlFetchApp: { fetch },
    PropertiesService: { getUserProperties: () => ({
      getProperty: (k) => props.get(k) ?? null,
      setProperty: (k, v) => props.set(k, v),
      deleteProperty: (k) => props.delete(k),
    }) },
    SpreadsheetApp: {
      getActiveRange: () => (select ? sheet.getRange(...select) : null),
      getActiveRangeList: () => ({ getRanges: () => Array(blocks).fill(null) }),
      getActiveSpreadsheet: () => ({ getSheets: () => [sheet] }),
    },
  });
  for (const file of ["Mcp.gs", "Code.gs"]) vm.runInContext(readFileSync(new URL(file, SRC), "utf8"), context, { filename: file });
  context.props = props;
  return context;
}
