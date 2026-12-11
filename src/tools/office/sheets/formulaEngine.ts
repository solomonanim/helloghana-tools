/**
 * Comprehensive Excel/Google Sheets compatible Formula Engine
 * Supports relative/absolute/mixed references ($A$1), cross-sheet references (Sheet2!A1),
 * 100+ functions across Math, Statistical, Logical, Text, Date/Time, Lookup, Financial,
 * Information & Dynamic Arrays, plus formula shifting for fill-down/copy-paste.
 */

export interface FunctionMeta {
  name: string;
  category: "Math" | "Statistical" | "Logical" | "Text" | "Date" | "Lookup" | "Financial" | "Info";
  syntax: string;
  description: string;
}

export const FUNCTION_CATALOG: FunctionMeta[] = [
  { name: "SUM", category: "Math", syntax: "SUM(number1, [number2], ...)", description: "Adds all numbers in a range of cells." },
  { name: "SUMIF", category: "Math", syntax: "SUMIF(range, criteria, [sum_range])", description: "Sums cells specified by a given condition." },
  { name: "SUMIFS", category: "Math", syntax: "SUMIFS(sum_range, criteria_range1, criteria1, ...)", description: "Sums cells that meet multiple criteria." },
  { name: "PRODUCT", category: "Math", syntax: "PRODUCT(number1, ...)", description: "Multiplies all numbers given as arguments." },
  { name: "ABS", category: "Math", syntax: "ABS(number)", description: "Returns the absolute value of a number." },
  { name: "ROUND", category: "Math", syntax: "ROUND(number, num_digits)", description: "Rounds a number to a specified number of digits." },
  { name: "ROUNDUP", category: "Math", syntax: "ROUNDUP(number, num_digits)", description: "Rounds a number up, away from zero." },
  { name: "ROUNDDOWN", category: "Math", syntax: "ROUNDDOWN(number, num_digits)", description: "Rounds a number down, toward zero." },
  { name: "INT", category: "Math", syntax: "INT(number)", description: "Rounds a number down to the nearest integer." },
  { name: "MOD", category: "Math", syntax: "MOD(number, divisor)", description: "Returns the remainder after division." },
  { name: "POWER", category: "Math", syntax: "POWER(number, power)", description: "Returns the result of a number raised to a power." },
  { name: "SQRT", category: "Math", syntax: "SQRT(number)", description: "Returns a positive square root." },
  { name: "LN", category: "Math", syntax: "LN(number)", description: "Returns the natural logarithm of a number." },
  { name: "LOG", category: "Math", syntax: "LOG(number, [base])", description: "Returns the logarithm of a number to a specified base." },
  { name: "LOG10", category: "Math", syntax: "LOG10(number)", description: "Returns the base-10 logarithm of a number." },
  { name: "PI", category: "Math", syntax: "PI()", description: "Returns the value of pi (3.14159...)." },
  { name: "RAND", category: "Math", syntax: "RAND()", description: "Returns a random number between 0 and 1." },
  { name: "RANDBETWEEN", category: "Math", syntax: "RANDBETWEEN(bottom, top)", description: "Returns a random integer between two numbers." },
  { name: "CEILING", category: "Math", syntax: "CEILING(number, significance)", description: "Rounds a number up to the nearest multiple." },
  { name: "FLOOR", category: "Math", syntax: "FLOOR(number, significance)", description: "Rounds a number down to the nearest multiple." },
  { name: "SUBTOTAL", category: "Math", syntax: "SUBTOTAL(function_num, ref1)", description: "Returns a subtotal in a list or database." },
  { name: "AVERAGE", category: "Statistical", syntax: "AVERAGE(number1, ...)", description: "Returns the arithmetic mean of its arguments." },
  { name: "AVERAGEIF", category: "Statistical", syntax: "AVERAGEIF(range, criteria, [avg_range])", description: "Finds average for cells specified by a condition." },
  { name: "MEDIAN", category: "Statistical", syntax: "MEDIAN(number1, ...)", description: "Returns the median of the given numbers." },
  { name: "MODE", category: "Statistical", syntax: "MODE(number1, ...)", description: "Returns the most frequently occurring value." },
  { name: "MIN", category: "Statistical", syntax: "MIN(number1, ...)", description: "Returns the smallest value in a set of values." },
  { name: "MAX", category: "Statistical", syntax: "MAX(number1, ...)", description: "Returns the largest value in a set of values." },
  { name: "COUNT", category: "Statistical", syntax: "COUNT(value1, ...)", description: "Counts how many numbers are in the list." },
  { name: "COUNTA", category: "Statistical", syntax: "COUNTA(value1, ...)", description: "Counts how many non-empty cells are in a range." },
  { name: "COUNTBLANK", category: "Statistical", syntax: "COUNTBLANK(range)", description: "Counts empty cells in a specified range." },
  { name: "COUNTIF", category: "Statistical", syntax: "COUNTIF(range, criteria)", description: "Counts cells that meet a single criterion." },
  { name: "STDEV", category: "Statistical", syntax: "STDEV(number1, ...)", description: "Estimates standard deviation based on a sample." },
  { name: "VAR", category: "Statistical", syntax: "VAR(number1, ...)", description: "Estimates variance based on a sample." },
  { name: "LARGE", category: "Statistical", syntax: "LARGE(array, k)", description: "Returns the k-th largest value in a data set." },
  { name: "SMALL", category: "Statistical", syntax: "SMALL(array, k)", description: "Returns the k-th smallest value in a data set." },
  { name: "RANK", category: "Statistical", syntax: "RANK(number, ref, [order])", description: "Returns the rank of a number in a list of numbers." },
  { name: "IF", category: "Logical", syntax: "IF(logical_test, value_if_true, [value_if_false])", description: "Checks whether a condition is met." },
  { name: "IFS", category: "Logical", syntax: "IFS(test1, val1, [test2, val2], ...)", description: "Checks multiple conditions and returns first TRUE match." },
  { name: "AND", category: "Logical", syntax: "AND(logical1, [logical2], ...)", description: "Returns TRUE if all arguments are TRUE." },
  { name: "OR", category: "Logical", syntax: "OR(logical1, [logical2], ...)", description: "Returns TRUE if any argument is TRUE." },
  { name: "NOT", category: "Logical", syntax: "NOT(logical)", description: "Reverses the logic of its argument." },
  { name: "XOR", category: "Logical", syntax: "XOR(logical1, logical2, ...)", description: "Returns logical exclusive OR of all arguments." },
  { name: "IFERROR", category: "Logical", syntax: "IFERROR(value, value_if_error)", description: "Returns value_if_error if expression evaluates to an error." },
  { name: "SWITCH", category: "Logical", syntax: "SWITCH(expr, val1, res1, ..., [default])", description: "Evaluates an expression against a list of values." },
  { name: "LEFT", category: "Text", syntax: "LEFT(text, [num_chars])", description: "Returns leftmost characters from a text value." },
  { name: "RIGHT", category: "Text", syntax: "RIGHT(text, [num_chars])", description: "Returns rightmost characters from a text value." },
  { name: "MID", category: "Text", syntax: "MID(text, start_num, num_chars)", description: "Returns characters from the middle of a text string." },
  { name: "LEN", category: "Text", syntax: "LEN(text)", description: "Returns the number of characters in a text string." },
  { name: "TRIM", category: "Text", syntax: "TRIM(text)", description: "Removes extra spaces from text." },
  { name: "UPPER", category: "Text", syntax: "UPPER(text)", description: "Converts text to uppercase." },
  { name: "LOWER", category: "Text", syntax: "LOWER(text)", description: "Converts text to lowercase." },
  { name: "PROPER", category: "Text", syntax: "PROPER(text)", description: "Capitalizes the first letter in each word." },
  { name: "CONCAT", category: "Text", syntax: "CONCAT(text1, [text2], ...)", description: "Combines the text from multiple ranges or strings." },
  { name: "TEXTJOIN", category: "Text", syntax: "TEXTJOIN(delimiter, ignore_empty, text1, ...)", description: "Combines text with a delimiter." },
  { name: "FIND", category: "Text", syntax: "FIND(find_text, within_text, [start_num])", description: "Finds one text value within another (case-sensitive)." },
  { name: "SEARCH", category: "Text", syntax: "SEARCH(find_text, within_text, [start_num])", description: "Finds one text value within another (case-insensitive)." },
  { name: "SUBSTITUTE", category: "Text", syntax: "SUBSTITUTE(text, old_text, new_text)", description: "Substitutes new text for old text in a text string." },
  { name: "TODAY", category: "Date", syntax: "TODAY()", description: "Returns the current date." },
  { name: "NOW", category: "Date", syntax: "NOW()", description: "Returns the current date and time." },
  { name: "DATE", category: "Date", syntax: "DATE(year, month, day)", description: "Returns a formatted date string." },
  { name: "YEAR", category: "Date", syntax: "YEAR(date)", description: "Returns the year of a date." },
  { name: "MONTH", category: "Date", syntax: "MONTH(date)", description: "Returns the month of a date (1–12)." },
  { name: "DAY", category: "Date", syntax: "DAY(date)", description: "Returns the day of a month (1–31)." },
  { name: "DAYS", category: "Date", syntax: "DAYS(end_date, start_date)", description: "Returns the number of days between two dates." },
  { name: "VLOOKUP", category: "Lookup", syntax: "VLOOKUP(lookup_value, table_array, col_index, [range_lookup])", description: "Looks in the first column of an array and moves across." },
  { name: "HLOOKUP", category: "Lookup", syntax: "HLOOKUP(lookup_value, table_array, row_index, [range_lookup])", description: "Looks in the top row of an array and moves down." },
  { name: "XLOOKUP", category: "Lookup", syntax: "XLOOKUP(lookup_value, lookup_array, return_array, [if_not_found])", description: "Searches a range and returns the matching item." },
  { name: "INDEX", category: "Lookup", syntax: "INDEX(array, row_num, [col_num])", description: "Returns the value at a given row and column." },
  { name: "MATCH", category: "Lookup", syntax: "MATCH(lookup_value, lookup_array, [match_type])", description: "Searches for an item and returns its relative position." },
  { name: "CHOOSE", category: "Lookup", syntax: "CHOOSE(index_num, value1, [value2], ...)", description: "Chooses a value from a list based on index number." },
  { name: "UNIQUE", category: "Lookup", syntax: "UNIQUE(range)", description: "Returns a comma-separated list of unique values." },
  { name: "PMT", category: "Financial", syntax: "PMT(rate, nper, pv)", description: "Calculates the periodic payment for a loan." },
  { name: "PV", category: "Financial", syntax: "PV(rate, nper, pmt)", description: "Returns the present value of an investment." },
  { name: "FV", category: "Financial", syntax: "FV(rate, nper, pmt)", description: "Returns the future value of an investment." },
  { name: "NPV", category: "Financial", syntax: "NPV(rate, value1, [value2], ...)", description: "Calculates net present value using a discount rate." },
  { name: "ISBLANK", category: "Info", syntax: "ISBLANK(value)", description: "Returns TRUE if the cell is empty." },
  { name: "ISNUMBER", category: "Info", syntax: "ISNUMBER(value)", description: "Returns TRUE if the value is a number." },
  { name: "ISTEXT", category: "Info", syntax: "ISTEXT(value)", description: "Returns TRUE if the value is text." },
  { name: "ISERROR", category: "Info", syntax: "ISERROR(value)", description: "Returns TRUE if the value is any error." },
];

export function colToLetter(col: number): string {
  let n = col + 1;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

export function letterToCol(letters: string): number {
  const s = letters.toUpperCase().replace(/\$/g, "");
  let result = 0;
  for (let i = 0; i < s.length; i++) {
    result = result * 26 + (s.charCodeAt(i) - 64);
  }
  return result - 1;
}

export function parseCellRef(ref: string): { sheet?: string; row: number; col: number } | null {
  const clean = ref.trim();
  const sheetSplit = clean.match(/^(?:'([^']+)'|([A-Za-z0-9_ ]+))!(.+)$/);
  let sheet: string | undefined;
  let cellPart = clean;
  if (sheetSplit) {
    sheet = (sheetSplit[1] || sheetSplit[2]).trim();
    cellPart = sheetSplit[3].trim();
  }
  const m = cellPart.match(/^\$?([A-Z]+)\$?(\d+)$/i);
  if (!m) return null;
  return { sheet, col: letterToCol(m[1]), row: parseInt(m[2], 10) - 1 };
}

export function parseRangeRef(
  rangeStr: string
): { sheet?: string; r1: number; c1: number; r2: number; c2: number } | null {
  const clean = rangeStr.trim();
  const sheetSplit = clean.match(/^(?:'([^']+)'|([A-Za-z0-9_ ]+))!(.+)$/);
  let sheet: string | undefined;
  let body = clean;
  if (sheetSplit) {
    sheet = (sheetSplit[1] || sheetSplit[2]).trim();
    body = sheetSplit[3].trim();
  }
  const [a, b] = body.split(":");
  if (!a || !b) {
    const single = parseCellRef(clean);
    if (!single) return null;
    return { sheet: single.sheet, r1: single.row, c1: single.col, r2: single.row, c2: single.col };
  }
  const p1 = parseCellRef(a);
  const p2 = parseCellRef(b);
  if (!p1 || !p2) return null;
  return {
    sheet,
    r1: Math.min(p1.row, p2.row),
    c1: Math.min(p1.col, p2.col),
    r2: Math.max(p1.row, p2.row),
    c2: Math.max(p1.col, p2.col),
  };
}

/**
 * Shift relative cell references in a formula when filling down/right or copying.
 * Respects $A$1 (locked), $A1 (col locked), A$1 (row locked).
 */
export function shiftFormulaReferences(formula: string, dRow: number, dCol: number): string {
  if (!formula.startsWith("=")) return formula;
  return formula.replace(/(\$?)([A-Z]+)(\$?)(\d+)/gi, (_full, colLock, colStr, rowLock, rowStr) => {
    const colIdx = letterToCol(colStr);
    const rowIdx = parseInt(rowStr, 10) - 1;
    const nextCol = colLock ? colIdx : Math.max(0, colIdx + dCol);
    const nextRow = rowLock ? rowIdx : Math.max(0, rowIdx + dRow);
    return `${colLock}${colToLetter(nextCol)}${rowLock}${nextRow + 1}`;
  });
}

function splitFormulaArgs(argStr: string): string[] {
  const args: string[] = [];
  let cur = "";
  let depth = 0;
  let inQuotes = false;
  let quoteChar = "";
  for (let i = 0; i < argStr.length; i++) {
    const ch = argStr[i];
    if (inQuotes) {
      cur += ch;
      if (ch === quoteChar) inQuotes = false;
    } else if (ch === '"' || ch === "'") {
      inQuotes = true;
      quoteChar = ch;
      cur += ch;
    } else if (ch === "(") {
      depth++;
      cur += ch;
    } else if (ch === ")") {
      depth--;
      cur += ch;
    } else if (ch === "," && depth === 0) {
      args.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim() !== "" || args.length > 0) args.push(cur.trim());
  return args;
}

function matchesCriteria(rawCell: string, criteria: string): boolean {
  const crit = criteria.trim().replace(/^["']|["']$/g, "");
  const valNum = Number(rawCell);
  const cmp = crit.match(/^(<=|>=|<>|!=|==|=|<|>)(.+)$/);
  if (cmp) {
    const op = cmp[1];
    const rhsStr = cmp[2].trim();
    const rhsNum = Number(rhsStr);
    if (!Number.isNaN(valNum) && !Number.isNaN(rhsNum) && rawCell.trim() !== "") {
      if (op === "<=") return valNum <= rhsNum;
      if (op === ">=") return valNum >= rhsNum;
      if (op === "<") return valNum < rhsNum;
      if (op === ">") return valNum > rhsNum;
      if (op === "<>" || op === "!=") return valNum !== rhsNum;
      return valNum === rhsNum;
    }
    const l = rawCell.toLowerCase();
    const r = rhsStr.toLowerCase();
    if (op === "<>" || op === "!=") return l !== r;
    if (op === "=" || op === "==") return l === r;
    return false;
  }
  if (crit.includes("*") || crit.includes("?")) {
    const regex = new RegExp(
      "^" + crit.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$",
      "i"
    );
    return regex.test(rawCell);
  }
  if (!Number.isNaN(valNum) && !Number.isNaN(Number(crit)) && rawCell.trim() !== "" && crit !== "") {
    return valNum === Number(crit);
  }
  return rawCell.toLowerCase() === crit.toLowerCase();
}

export type SheetLookup = (sheetName?: string) => string[][];

export function evaluateFormula(
  raw: string,
  grid: string[][],
  getSheetGrid?: SheetLookup,
  visited = new Set<string>(),
  depth = 0
): string {
  if (!raw.startsWith("=")) return raw;
  if (depth > 18) return "#REF!";

  const resolveGrid = (sheetName?: string): string[][] => {
    if (!sheetName || !getSheetGrid) return grid;
    return getSheetGrid(sheetName) || grid;
  };

  const resolveRawCell = (refStr: string): string => {
    const parsed = parseCellRef(refStr);
    if (!parsed) return refStr.trim().replace(/^["']|["']$/g, "");
    const key = `${parsed.sheet || "_"}:${parsed.row}:${parsed.col}`;
    if (visited.has(key)) return "#REF!";
    const targetGrid = resolveGrid(parsed.sheet);
    const val = targetGrid[parsed.row]?.[parsed.col] ?? "";
    if (!val.startsWith("=")) return val;
    const nextVisited = new Set(visited);
    nextVisited.add(key);
    return evaluateFormula(val, targetGrid, getSheetGrid, nextVisited, depth + 1);
  };

  const evalArgToString = (arg: string): string => {
    const trimmed = arg.trim();
    if (!trimmed) return "";
    if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
      return trimmed.slice(1, -1);
    }
    if (/^(TRUE|FALSE)$/i.test(trimmed)) return trimmed.toUpperCase();
    if (/^[+-]?\d+(\.\d+)?$/.test(trimmed)) return trimmed;
    const ref = parseCellRef(trimmed);
    if (ref) return resolveRawCell(trimmed);
    return evaluateFormula("=" + trimmed, grid, getSheetGrid, visited, depth + 1);
  };

  const evalArgToNumber = (arg: string): number => {
    const s = evalArgToString(arg);
    if (s === "") return 0;
    const n = Number(s);
    return Number.isNaN(n) ? NaN : n;
  };

  const collectRangeStrings = (arg: string): string[] => {
    const range = parseRangeRef(arg);
    if (!range) return [evalArgToString(arg)];
    const targetGrid = resolveGrid(range.sheet);
    const out: string[] = [];
    for (let r = range.r1; r <= range.r2; r++) {
      for (let c = range.c1; c <= range.c2; c++) {
        const key = `${range.sheet || "_"}:${r}:${c}`;
        if (visited.has(key)) continue;
        const rawCell = targetGrid[r]?.[c] ?? "";
        if (rawCell.startsWith("=")) {
          const nextVisited = new Set(visited);
          nextVisited.add(key);
          out.push(evaluateFormula(rawCell, targetGrid, getSheetGrid, nextVisited, depth + 1));
        } else {
          out.push(rawCell);
        }
      }
    }
    return out;
  };

  const collectNumbers = (args: string[]): number[] => {
    const nums: number[] = [];
    for (const a of args) {
      const range = parseRangeRef(a);
      if (range) {
        for (const s of collectRangeStrings(a)) {
          if (s.trim() !== "" && !Number.isNaN(Number(s))) nums.push(Number(s));
        }
      } else {
        const n = evalArgToNumber(a);
        if (!Number.isNaN(n)) nums.push(n);
      }
    }
    return nums;
  };

  const evalCondition = (cond: string): boolean => {
    const clean = cond.trim();
    if (/^TRUE$/i.test(clean)) return true;
    if (/^FALSE$/i.test(clean)) return false;
    const cmp = clean.match(/^(.+?)\s*(<=|>=|<>|!=|==|=|<|>)\s*(.+)$/);
    if (cmp) {
      const lStr = evalArgToString(cmp[1]);
      const rStr = evalArgToString(cmp[3]);
      const lNum = Number(lStr);
      const rNum = Number(rStr);
      const op = cmp[2];
      const bothNum = lStr.trim() !== "" && rStr.trim() !== "" && !Number.isNaN(lNum) && !Number.isNaN(rNum);
      if (bothNum) {
        if (op === "<=") return lNum <= rNum;
        if (op === ">=") return lNum >= rNum;
        if (op === "<") return lNum < rNum;
        if (op === ">") return lNum > rNum;
        if (op === "<>" || op === "!=") return lNum !== rNum;
        return lNum === rNum;
      }
      if (op === "<>" || op === "!=") return lStr.toLowerCase() !== rStr.toLowerCase();
      if (op === "=" || op === "==") return lStr.toLowerCase() === rStr.toLowerCase();
      return lStr.localeCompare(rStr) < 0 ? op === "<" || op === "<=" : op === ">" || op === ">=";
    }
    const res = evalArgToString(clean);
    return res === "TRUE" || (Number(res) !== 0 && !Number.isNaN(Number(res)));
  };

  const formatNum = (n: number): string => {
    if (!Number.isFinite(n)) return "#NUM!";
    return String(Number(n.toFixed(6)));
  };

  const expr = raw.slice(1).trim();
  if (!expr) return "";

  try {
    // Direct single function call: FN(args)
    const fnMatch = expr.match(/^([A-Z0-9_.]+)\s*\(([\s\S]*)\)$/i);
    if (fnMatch && isBalancedParens(fnMatch[2])) {
      const fn = fnMatch[1].toUpperCase();
      const args = fnMatch[2].trim() ? splitFormulaArgs(fnMatch[2]) : [];

      switch (fn) {
        // MATH
        case "SUM":
          return formatNum(collectNumbers(args).reduce((a, b) => a + b, 0));
        case "PRODUCT": {
          const nums = collectNumbers(args);
          return formatNum(nums.length ? nums.reduce((a, b) => a * b, 1) : 0);
        }
        case "ABS":
          return formatNum(Math.abs(evalArgToNumber(args[0] || "0")));
        case "ROUND": {
          const v = evalArgToNumber(args[0] || "0");
          const d = Math.round(evalArgToNumber(args[1] || "0"));
          const factor = Math.pow(10, d);
          return formatNum(Math.round(v * factor) / factor);
        }
        case "ROUNDUP": {
          const v = evalArgToNumber(args[0] || "0");
          const d = Math.round(evalArgToNumber(args[1] || "0"));
          const factor = Math.pow(10, d);
          return formatNum((v >= 0 ? Math.ceil(v * factor) : Math.floor(v * factor)) / factor);
        }
        case "ROUNDDOWN": {
          const v = evalArgToNumber(args[0] || "0");
          const d = Math.round(evalArgToNumber(args[1] || "0"));
          const factor = Math.pow(10, d);
          return formatNum(Math.trunc(v * factor) / factor);
        }
        case "INT":
          return String(Math.floor(evalArgToNumber(args[0] || "0")));
        case "MOD": {
          const d = evalArgToNumber(args[1] || "1");
          if (d === 0) return "#DIV/0!";
          return formatNum(evalArgToNumber(args[0] || "0") % d);
        }
        case "POWER":
          return formatNum(Math.pow(evalArgToNumber(args[0] || "0"), evalArgToNumber(args[1] || "1")));
        case "SQRT": {
          const v = evalArgToNumber(args[0] || "0");
          return v < 0 ? "#NUM!" : formatNum(Math.sqrt(v));
        }
        case "EXP":
          return formatNum(Math.exp(evalArgToNumber(args[0] || "0")));
        case "LN": {
          const v = evalArgToNumber(args[0] || "0");
          return v <= 0 ? "#NUM!" : formatNum(Math.log(v));
        }
        case "LOG": {
          const v = evalArgToNumber(args[0] || "0");
          const base = args[1] ? evalArgToNumber(args[1]) : 10;
          return v <= 0 || base <= 0 || base === 1 ? "#NUM!" : formatNum(Math.log(v) / Math.log(base));
        }
        case "LOG10": {
          const v = evalArgToNumber(args[0] || "0");
          return v <= 0 ? "#NUM!" : formatNum(Math.log10(v));
        }
        case "PI":
          return String(Math.PI);
        case "RAND":
          return String(Number(Math.random().toFixed(4)));
        case "RANDBETWEEN": {
          const lo = Math.ceil(evalArgToNumber(args[0] || "0"));
          const hi = Math.floor(evalArgToNumber(args[1] || "100"));
          return String(Math.floor(Math.random() * (hi - lo + 1)) + lo);
        }
        case "SIN":
          return formatNum(Math.sin(evalArgToNumber(args[0] || "0")));
        case "COS":
          return formatNum(Math.cos(evalArgToNumber(args[0] || "0")));
        case "TAN":
          return formatNum(Math.tan(evalArgToNumber(args[0] || "0")));
        case "DEGREES":
          return formatNum((evalArgToNumber(args[0] || "0") * 180) / Math.PI);
        case "RADIANS":
          return formatNum((evalArgToNumber(args[0] || "0") * Math.PI) / 180);
        case "CEILING":
        case "MROUND": {
          const n = evalArgToNumber(args[0] || "0");
          const s = evalArgToNumber(args[1] || "1") || 1;
          return formatNum((fn === "CEILING" ? Math.ceil(n / s) : Math.round(n / s)) * s);
        }
        case "FLOOR": {
          const n = evalArgToNumber(args[0] || "0");
          const s = evalArgToNumber(args[1] || "1") || 1;
          return formatNum(Math.floor(n / s) * s);
        }
        case "SUBTOTAL": {
          const fnNum = Math.round(evalArgToNumber(args[0] || "9"));
          const rest = args.slice(1);
          const nums = collectNumbers(rest);
          if (fnNum === 1 || fnNum === 101) return nums.length ? formatNum(nums.reduce((a, b) => a + b, 0) / nums.length) : "0";
          if (fnNum === 2 || fnNum === 102) return String(nums.length);
          if (fnNum === 4 || fnNum === 104) return nums.length ? formatNum(Math.max(...nums)) : "0";
          if (fnNum === 5 || fnNum === 105) return nums.length ? formatNum(Math.min(...nums)) : "0";
          return formatNum(nums.reduce((a, b) => a + b, 0));
        }
        case "SUMIF": {
          const condVals = collectRangeStrings(args[0] || "");
          const crit = evalArgToString(args[1] || "");
          const sumVals = args[2] ? collectRangeStrings(args[2]) : condVals;
          let sum = 0;
          for (let i = 0; i < condVals.length; i++) {
            if (matchesCriteria(condVals[i], crit)) {
              sum += Number(sumVals[i]) || 0;
            }
          }
          return formatNum(sum);
        }
        case "SUMIFS": {
          const sumVals = collectRangeStrings(args[0] || "");
          const pairs: { vals: string[]; crit: string }[] = [];
          for (let i = 1; i + 1 < args.length; i += 2) {
            pairs.push({ vals: collectRangeStrings(args[i]), crit: evalArgToString(args[i + 1]) });
          }
          let sum = 0;
          for (let r = 0; r < sumVals.length; r++) {
            if (pairs.every((p) => matchesCriteria(p.vals[r] ?? "", p.crit))) {
              sum += Number(sumVals[r]) || 0;
            }
          }
          return formatNum(sum);
        }

        // STATISTICAL
        case "AVERAGE": {
          const nums = collectNumbers(args);
          return nums.length ? formatNum(nums.reduce((a, b) => a + b, 0) / nums.length) : "#DIV/0!";
        }
        case "AVERAGEIF": {
          const condVals = collectRangeStrings(args[0] || "");
          const crit = evalArgToString(args[1] || "");
          const sumVals = args[2] ? collectRangeStrings(args[2]) : condVals;
          let sum = 0;
          let cnt = 0;
          for (let i = 0; i < condVals.length; i++) {
            if (matchesCriteria(condVals[i], crit) && !Number.isNaN(Number(sumVals[i]))) {
              sum += Number(sumVals[i]);
              cnt++;
            }
          }
          return cnt > 0 ? formatNum(sum / cnt) : "#DIV/0!";
        }
        case "MEDIAN": {
          const nums = collectNumbers(args).sort((a, b) => a - b);
          if (!nums.length) return "#NUM!";
          const m = Math.floor(nums.length / 2);
          return formatNum(nums.length % 2 !== 0 ? nums[m] : (nums[m - 1] + nums[m]) / 2);
        }
        case "MODE": {
          const nums = collectNumbers(args);
          if (!nums.length) return "#N/A";
          const counts = new Map<number, number>();
          let best = nums[0];
          let bestCnt = 0;
          for (const n of nums) {
            const c = (counts.get(n) || 0) + 1;
            counts.set(n, c);
            if (c > bestCnt) {
              bestCnt = c;
              best = n;
            }
          }
          return formatNum(best);
        }
        case "MIN": {
          const nums = collectNumbers(args);
          return nums.length ? formatNum(Math.min(...nums)) : "0";
        }
        case "MAX": {
          const nums = collectNumbers(args);
          return nums.length ? formatNum(Math.max(...nums)) : "0";
        }
        case "COUNT":
          return String(collectNumbers(args).length);
        case "COUNTA":
          return String(args.flatMap(collectRangeStrings).filter((s) => s.trim() !== "").length);
        case "COUNTBLANK":
          return String(args.flatMap(collectRangeStrings).filter((s) => s.trim() === "").length);
        case "COUNTIF": {
          const vals = collectRangeStrings(args[0] || "");
          const crit = evalArgToString(args[1] || "");
          return String(vals.filter((v) => matchesCriteria(v, crit)).length);
        }
        case "COUNTIFS": {
          const pairs: { vals: string[]; crit: string }[] = [];
          for (let i = 0; i + 1 < args.length; i += 2) {
            pairs.push({ vals: collectRangeStrings(args[i]), crit: evalArgToString(args[i + 1]) });
          }
          const len = pairs[0]?.vals.length || 0;
          let cnt = 0;
          for (let r = 0; r < len; r++) {
            if (pairs.every((p) => matchesCriteria(p.vals[r] ?? "", p.crit))) cnt++;
          }
          return String(cnt);
        }
        case "STDEV":
        case "STDEV.S":
        case "STDEV.P":
        case "VAR":
        case "VAR.S":
        case "VAR.P": {
          const nums = collectNumbers(args);
          if (nums.length < 2 && !fn.endsWith(".P")) return "#DIV/0!";
          if (nums.length === 0) return "#DIV/0!";
          const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
          const denom = fn.endsWith(".P") ? nums.length : nums.length - 1;
          const variance = nums.reduce((acc, n) => acc + Math.pow(n - mean, 2), 0) / denom;
          return formatNum(fn.startsWith("STDEV") ? Math.sqrt(variance) : variance);
        }
        case "LARGE": {
          const nums = collectNumbers([args[0] || ""]).sort((a, b) => b - a);
          const k = Math.round(evalArgToNumber(args[1] || "1"));
          return k >= 1 && k <= nums.length ? formatNum(nums[k - 1]) : "#NUM!";
        }
        case "SMALL": {
          const nums = collectNumbers([args[0] || ""]).sort((a, b) => a - b);
          const k = Math.round(evalArgToNumber(args[1] || "1"));
          return k >= 1 && k <= nums.length ? formatNum(nums[k - 1]) : "#NUM!";
        }
        case "RANK": {
          const num = evalArgToNumber(args[0] || "0");
          const asc = evalArgToNumber(args[2] || "0") === 1;
          const nums = collectNumbers([args[1] || ""]).sort((a, b) => (asc ? a - b : b - a));
          const idx = nums.indexOf(num);
          return idx >= 0 ? String(idx + 1) : "#N/A";
        }

        // LOGICAL
        case "IF": {
          const ok = evalCondition(args[0] || "FALSE");
          return ok ? evalArgToString(args[1] ?? "TRUE") : evalArgToString(args[2] ?? "FALSE");
        }
        case "IFS": {
          for (let i = 0; i + 1 < args.length; i += 2) {
            if (evalCondition(args[i])) return evalArgToString(args[i + 1]);
          }
          return "#N/A";
        }
        case "AND":
          return args.every(evalCondition) ? "TRUE" : "FALSE";
        case "OR":
          return args.some(evalCondition) ? "TRUE" : "FALSE";
        case "NOT":
          return evalCondition(args[0] || "FALSE") ? "FALSE" : "TRUE";
        case "XOR": {
          const trues = args.filter(evalCondition).length;
          return trues % 2 === 1 ? "TRUE" : "FALSE";
        }
        case "IFERROR": {
          const v = evalArgToString(args[0] || "");
          return /^#(DIV\/0!|VALUE!|REF!|NAME\?|N\/A|NUM!|NULL!|ERR)$/i.test(v)
            ? evalArgToString(args[1] || "")
            : v;
        }
        case "IFNA": {
          const v = evalArgToString(args[0] || "");
          return v === "#N/A" ? evalArgToString(args[1] || "") : v;
        }
        case "SWITCH": {
          const target = evalArgToString(args[0] || "");
          for (let i = 1; i + 1 < args.length; i += 2) {
            if (evalArgToString(args[i]) === target) return evalArgToString(args[i + 1]);
          }
          return args.length % 2 === 0 ? evalArgToString(args[args.length - 1]) : "#N/A";
        }
        case "TRUE":
          return "TRUE";
        case "FALSE":
          return "FALSE";

        // TEXT
        case "LEFT": {
          const s = evalArgToString(args[0] || "");
          const n = args[1] ? Math.max(0, Math.round(evalArgToNumber(args[1]))) : 1;
          return s.slice(0, n);
        }
        case "RIGHT": {
          const s = evalArgToString(args[0] || "");
          const n = args[1] ? Math.max(0, Math.round(evalArgToNumber(args[1]))) : 1;
          return n === 0 ? "" : s.slice(-n);
        }
        case "MID": {
          const s = evalArgToString(args[0] || "");
          const start = Math.max(1, Math.round(evalArgToNumber(args[1] || "1")));
          const len = Math.max(0, Math.round(evalArgToNumber(args[2] || "0")));
          return s.slice(start - 1, start - 1 + len);
        }
        case "LEN":
          return String(evalArgToString(args[0] || "").length);
        case "TRIM":
          return evalArgToString(args[0] || "").trim().replace(/\s+/g, " ");
        case "CLEAN":
          return evalArgToString(args[0] || "").replace(/[\x00-\x1F\x7F]/g, "");
        case "UPPER":
          return evalArgToString(args[0] || "").toUpperCase();
        case "LOWER":
          return evalArgToString(args[0] || "").toLowerCase();
        case "PROPER":
          return evalArgToString(args[0] || "").replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
        case "CONCAT":
        case "CONCATENATE":
          return args.flatMap((a) => (parseRangeRef(a) ? collectRangeStrings(a) : [evalArgToString(a)])).join("");
        case "TEXTJOIN": {
          const delim = evalArgToString(args[0] || "");
          const ignoreEmpty = evalArgToString(args[1] || "TRUE").toUpperCase() !== "FALSE";
          const items = args.slice(2).flatMap((a) => (parseRangeRef(a) ? collectRangeStrings(a) : [evalArgToString(a)]));
          return (ignoreEmpty ? items.filter((s) => s !== "") : items).join(delim);
        }
        case "FIND":
        case "SEARCH": {
          const needle = evalArgToString(args[0] || "");
          const hay = evalArgToString(args[1] || "");
          const start = Math.max(1, Math.round(evalArgToNumber(args[2] || "1"))) - 1;
          const idx = fn === "FIND"
            ? hay.indexOf(needle, start)
            : hay.toLowerCase().indexOf(needle.toLowerCase(), start);
          return idx >= 0 ? String(idx + 1) : "#VALUE!";
        }
        case "SUBSTITUTE": {
          const text = evalArgToString(args[0] || "");
          const oldT = evalArgToString(args[1] || "");
          const newT = evalArgToString(args[2] || "");
          return oldT ? text.split(oldT).join(newT) : text;
        }
        case "REPT": {
          const text = evalArgToString(args[0] || "");
          const count = Math.max(0, Math.min(200, Math.round(evalArgToNumber(args[1] || "1"))));
          return text.repeat(count);
        }
        case "EXACT":
          return evalArgToString(args[0] || "") === evalArgToString(args[1] || "") ? "TRUE" : "FALSE";
        case "VALUE": {
          const n = Number(evalArgToString(args[0] || "").replace(/[,₵$%]/g, ""));
          return Number.isNaN(n) ? "#VALUE!" : String(n);
        }

        // DATE & TIME
        case "TODAY":
          return new Date().toISOString().slice(0, 10);
        case "NOW":
          return new Date().toLocaleString("en-GB");
        case "DATE": {
          const y = Math.round(evalArgToNumber(args[0] || "2026"));
          const m = Math.round(evalArgToNumber(args[1] || "1")) - 1;
          const d = Math.round(evalArgToNumber(args[2] || "1"));
          return new Date(y, m, d).toISOString().slice(0, 10);
        }
        case "YEAR": {
          const dt = new Date(evalArgToString(args[0] || ""));
          return Number.isNaN(dt.getTime()) ? "#VALUE!" : String(dt.getFullYear());
        }
        case "MONTH": {
          const dt = new Date(evalArgToString(args[0] || ""));
          return Number.isNaN(dt.getTime()) ? "#VALUE!" : String(dt.getMonth() + 1);
        }
        case "DAY": {
          const dt = new Date(evalArgToString(args[0] || ""));
          return Number.isNaN(dt.getTime()) ? "#VALUE!" : String(dt.getDate());
        }
        case "DAYS": {
          const d1 = new Date(evalArgToString(args[0] || ""));
          const d2 = new Date(evalArgToString(args[1] || ""));
          if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return "#VALUE!";
          return String(Math.round((d1.getTime() - d2.getTime()) / 86400000));
        }

        // LOOKUP & REFERENCE
        case "VLOOKUP": {
          const key = evalArgToString(args[0] || "");
          const range = parseRangeRef(args[1] || "");
          const colIdx = Math.round(evalArgToNumber(args[2] || "1")) - 1;
          if (!range || colIdx < 0) return "#REF!";
          const targetGrid = resolveGrid(range.sheet);
          for (let r = range.r1; r <= range.r2; r++) {
            const cell = targetGrid[r]?.[range.c1] ?? "";
            const resolved = cell.startsWith("=") ? evaluateFormula(cell, targetGrid, getSheetGrid, visited, depth + 1) : cell;
            if (resolved.toLowerCase() === key.toLowerCase()) {
              const out = targetGrid[r]?.[range.c1 + colIdx] ?? "";
              return out.startsWith("=") ? evaluateFormula(out, targetGrid, getSheetGrid, visited, depth + 1) : out;
            }
          }
          return "#N/A";
        }
        case "HLOOKUP": {
          const key = evalArgToString(args[0] || "");
          const range = parseRangeRef(args[1] || "");
          const rowIdx = Math.round(evalArgToNumber(args[2] || "1")) - 1;
          if (!range || rowIdx < 0) return "#REF!";
          const targetGrid = resolveGrid(range.sheet);
          for (let c = range.c1; c <= range.c2; c++) {
            const cell = targetGrid[range.r1]?.[c] ?? "";
            const resolved = cell.startsWith("=") ? evaluateFormula(cell, targetGrid, getSheetGrid, visited, depth + 1) : cell;
            if (resolved.toLowerCase() === key.toLowerCase()) {
              const out = targetGrid[range.r1 + rowIdx]?.[c] ?? "";
              return out.startsWith("=") ? evaluateFormula(out, targetGrid, getSheetGrid, visited, depth + 1) : out;
            }
          }
          return "#N/A";
        }
        case "XLOOKUP": {
          const key = evalArgToString(args[0] || "");
          const lookupVals = collectRangeStrings(args[1] || "");
          const returnVals = collectRangeStrings(args[2] || "");
          const idx = lookupVals.findIndex((v) => v.toLowerCase() === key.toLowerCase());
          if (idx >= 0) return returnVals[idx] ?? "";
          return args[3] ? evalArgToString(args[3]) : "#N/A";
        }
        case "INDEX": {
          const range = parseRangeRef(args[0] || "");
          if (!range) return "#REF!";
          const rOff = Math.max(0, Math.round(evalArgToNumber(args[1] || "1")) - 1);
          const cOff = args[2] ? Math.max(0, Math.round(evalArgToNumber(args[2])) - 1) : 0;
          const targetGrid = resolveGrid(range.sheet);
          const cell = targetGrid[range.r1 + rOff]?.[range.c1 + cOff];
          if (cell === undefined) return "#REF!";
          return cell.startsWith("=") ? evaluateFormula(cell, targetGrid, getSheetGrid, visited, depth + 1) : cell;
        }
        case "MATCH": {
          const key = evalArgToString(args[0] || "");
          const vals = collectRangeStrings(args[1] || "");
          const idx = vals.findIndex((v) => v.toLowerCase() === key.toLowerCase());
          return idx >= 0 ? String(idx + 1) : "#N/A";
        }
        case "CHOOSE": {
          const idx = Math.round(evalArgToNumber(args[0] || "1"));
          return idx >= 1 && idx < args.length ? evalArgToString(args[idx]) : "#VALUE!";
        }
        case "ROWS": {
          const range = parseRangeRef(args[0] || "");
          return range ? String(range.r2 - range.r1 + 1) : "1";
        }
        case "COLUMNS": {
          const range = parseRangeRef(args[0] || "");
          return range ? String(range.c2 - range.c1 + 1) : "1";
        }
        case "UNIQUE": {
          const vals = collectRangeStrings(args[0] || "").filter((s) => s !== "");
          return Array.from(new Set(vals)).join(", ");
        }

        // FINANCIAL
        case "PMT": {
          const rate = evalArgToNumber(args[0] || "0");
          const nper = evalArgToNumber(args[1] || "1");
          const pv = evalArgToNumber(args[2] || "0");
          if (nper <= 0) return "#NUM!";
          if (rate === 0) return formatNum(-pv / nper);
          return formatNum(-(pv * rate * Math.pow(1 + rate, nper)) / (Math.pow(1 + rate, nper) - 1));
        }
        case "FV": {
          const rate = evalArgToNumber(args[0] || "0");
          const nper = evalArgToNumber(args[1] || "1");
          const pmt = evalArgToNumber(args[2] || "0");
          if (rate === 0) return formatNum(-pmt * nper);
          return formatNum(-pmt * ((Math.pow(1 + rate, nper) - 1) / rate));
        }
        case "PV": {
          const rate = evalArgToNumber(args[0] || "0");
          const nper = evalArgToNumber(args[1] || "1");
          const pmt = evalArgToNumber(args[2] || "0");
          if (rate === 0) return formatNum(-pmt * nper);
          return formatNum(-pmt * ((1 - Math.pow(1 + rate, -nper)) / rate));
        }
        case "NPV": {
          const rate = evalArgToNumber(args[0] || "0");
          const cfs = collectNumbers(args.slice(1));
          const npv = cfs.reduce((acc, cf, i) => acc + cf / Math.pow(1 + rate, i + 1), 0);
          return formatNum(npv);
        }

        // INFORMATION
        case "ISBLANK":
          return resolveRawCell(args[0] || "").trim() === "" ? "TRUE" : "FALSE";
        case "ISNUMBER": {
          const v = evalArgToString(args[0] || "");
          return v.trim() !== "" && !Number.isNaN(Number(v)) ? "TRUE" : "FALSE";
        }
        case "ISTEXT": {
          const v = evalArgToString(args[0] || "");
          return v.trim() !== "" && Number.isNaN(Number(v)) ? "TRUE" : "FALSE";
        }
        case "ISERROR": {
          const v = evalArgToString(args[0] || "");
          return /^#(DIV\/0!|VALUE!|REF!|NAME\?|N\/A|NUM!|NULL!|ERR)$/i.test(v) ? "TRUE" : "FALSE";
        }
        case "ISNA":
          return evalArgToString(args[0] || "") === "#N/A" ? "TRUE" : "FALSE";
      }
    }

    // String concatenation with & operator (e.g. =A1&" "&B1)
    if (expr.includes("&")) {
      const parts = expr.split("&").map((p) => evalArgToString(p));
      return parts.join("");
    }

    // Arithmetic expression with cross-sheet or local cell references (e.g. =B2-C2, =$B$2*1.15, =Sheet2!A1+5)
    const replaced = expr.replace(
      /(?:(?:'[^']+'|[A-Za-z0-9_ ]+)!)?\$?[A-Z]+\$?\d+/gi,
      (refToken) => {
        const val = resolveRawCell(refToken);
        if (val.trim() === "") return "0";
        const n = Number(val);
        return Number.isNaN(n) ? "NaN" : String(n);
      }
    );

    if (/^[0-9+\-*/().\s%]+$/.test(replaced)) {
      const jsExpr = replaced.replace(/(\d+(?:\.\d+)?)%/g, "($1/100)");
      const val = Function(`"use strict"; return (${jsExpr})`)();
      if (typeof val === "number") {
        if (!Number.isFinite(val)) return Number.isNaN(val) ? "#VALUE!" : "#DIV/0!";
        return formatNum(val);
      }
    }

    // Direct single cell reference (=A1 or =Sheet2!A1)
    const directRef = parseCellRef(expr);
    if (directRef) {
      return resolveRawCell(expr);
    }

    return "#NAME?";
  } catch {
    return "#VALUE!";
  }
}

function isBalancedParens(s: string): boolean {
  let d = 0;
  let inQ = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"') inQ = !inQ;
    else if (!inQ) {
      if (c === "(") d++;
      else if (c === ")") {
        d--;
        if (d < 0) return false;
      }
    }
  }
  return d === 0;
}
