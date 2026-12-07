import type { BridgeEvent, ChainId, ParseError, ParseResult } from "./types";

/** Plain unsigned decimal, optionally with an exponent. */
const AMOUNT = /^(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i;
const VALUE_EVENT = /^(send|recv)\((.*)\)$/i;

function stripComment(line: string): string {
  const match = /#|\/\//.exec(line);
  return (match ? line.slice(0, match.index) : line).trim();
}

function parseChain(token: string): ChainId | null {
  const upper = token.toUpperCase();
  return upper === "A1" || upper === "A2" ? upper : null;
}

/** Returns the typed event, or a diagnostic message. */
function parseLine(source: string, lineNumber: number): BridgeEvent | string {
  const parts = /^(\S+)(?:\s+(.*))?$/.exec(source);
  const chainToken = parts?.[1] ?? "";
  const eventToken = (parts?.[2] ?? "").trim();

  const chain = parseChain(chainToken);
  if (chain === null) {
    return `Unknown chain "${chainToken}". Expected A1 or A2.`;
  }
  if (eventToken === "") {
    return `Missing event after "${chain}". Expected call, ret, send(v), recv(v) or fin.`;
  }

  const keyword = eventToken.toLowerCase();
  if (keyword === "call" || keyword === "ret" || keyword === "fin") {
    return { chain, kind: keyword, lineNumber, source };
  }

  const valueMatch = VALUE_EVENT.exec(eventToken);
  if (valueMatch) {
    const kind = valueMatch[1]?.toLowerCase() === "send" ? "send" : "recv";
    const argument = (valueMatch[2] ?? "").trim();
    const value = AMOUNT.test(argument) ? Number(argument) : Number.NaN;
    if (!Number.isFinite(value) || value <= 0) {
      return `Invalid amount "${argument}" for ${kind}. Expected a finite number greater than 0.`;
    }
    return { chain, kind, value, lineNumber, source };
  }

  if (keyword === "send" || keyword === "recv") {
    return `Missing amount. Expected ${keyword}(v) with v > 0.`;
  }
  return `Unknown event "${eventToken}". Expected call, ret, send(v), recv(v) or fin.`;
}

export function parseTrace(traceText: string): ParseResult {
  const events: BridgeEvent[] = [];
  const errors: ParseError[] = [];

  traceText.split(/\r\n|\r|\n/).forEach((line, index) => {
    const source = stripComment(line);
    if (source === "") return;

    const lineNumber = index + 1;
    const parsed = parseLine(source, lineNumber);
    if (typeof parsed === "string") {
      errors.push({ lineNumber, line, message: parsed });
    } else {
      events.push(parsed);
    }
  });

  if (events.length === 0 && errors.length === 0) {
    errors.push({
      lineNumber: 1,
      line: "",
      message: "Trace is empty. Add at least one event, e.g. A1 call.",
    });
  }

  return { events, errors };
}
