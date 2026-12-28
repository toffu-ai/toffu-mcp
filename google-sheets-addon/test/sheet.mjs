// Loads the add-on's .gs files with a small in-memory stand-in for Apps Script.
import { readFileSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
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
    getFilter: () => (filtered.length ? {} : null),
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

export function loadAddon({ sheet, select, fetch, token, expiresIn = 3600, blocks = 1 }) {
  const store = (map) => ({
    getProperty: (k) => map.get(k) ?? null, setProperty: (k, v) => map.set(k, v), deleteProperty: (k) => map.delete(k),
  });
  const props = new Map(token ? [["TOFFU_TOKENS", JSON.stringify({ access: token, refresh: "r1", expiresAt: Date.now() + expiresIn * 1000 })]] : []);
  const scriptProps = new Map(), cache = new Map();
  const lock = { held: 0, taken: 0, tryLock: () => { lock.held++; lock.taken++; return true; }, releaseLock: () => { lock.held--; } };
  const context = vm.createContext({
    Utilities: {
      getUuid: randomUUID,
      DigestAlgorithm: { SHA_256: "sha256" }, Charset: { US_ASCII: "ascii" },
      computeDigest: (algorithm, text) => [...createHash(algorithm).update(text).digest()],
      base64EncodeWebSafe: (bytes) => Buffer.from(bytes).toString("base64").replace(/\+/g, "-").replace(/\//g, "_"),
    },
    ScriptApp: {
      getScriptId: () => "SCRIPT",
      newStateToken: () => {
        const state = { args: {} };
        const builder = {
          withMethod: (m) => { state.method = m; return builder; },
          withArgument: (k, v) => { state.args[k] = v; return builder; },
          withTimeout: (seconds) => { if (seconds > 3600) throw new Error("timeout too long"); return builder; },
          createToken: () => JSON.stringify(state),
        };
        return builder;
      },
    },
    CacheService: { getUserCache: () => ({
      put: (k, v) => cache.set(k, v), get: (k) => cache.get(k) ?? null, remove: (k) => cache.delete(k),
    }) },
    LockService: { getUserLock: () => lock, getScriptLock: () => lock },
    HtmlService: { createHtmlOutput: (html) => ({ html, setTitle() { return this; } }) },
    UrlFetchApp: { fetch },
    PropertiesService: { getUserProperties: () => store(props), getScriptProperties: () => store(scriptProps) },
    SpreadsheetApp: {
      getActiveRange: () => (select ? sheet.getRange(...select) : null),
      getActiveRangeList: () => ({ getRanges: () => Array(blocks).fill(null) }),
      getActiveSpreadsheet: () => ({ getSheets: () => [sheet] }),
    },
  });
  for (const file of ["Mcp.gs", "Auth.gs", "Code.gs"]) vm.runInContext(readFileSync(new URL(file, SRC), "utf8"), context, { filename: file });
  Object.assign(context, { props, scriptProps, lock });
  return context;
}
