import type { CustomChainRecord, NativeCurrency } from "@/types/chain";
import { getChainById } from "@/config/chains";
import { validateExplorerUrl, validateRpcUrl } from "@/lib/validation/rpc-url";

export interface CustomChainFormValues {
  name: string;
  chainId: string;
  rpcUrls: string;
  blockExplorerUrl: string;
  nativeName: string;
  nativeSymbol: string;
  nativeDecimals: string;
}

export type CustomChainField = keyof CustomChainFormValues;
export type CustomChainFormErrors = Partial<Record<CustomChainField, string>>;

export interface CustomChainValidationOptions {
  existingCustomIds: readonly number[];
  editingId: number | null;
}

const MAX_NAME_LENGTH = 80;
const MAX_CURRENCY_NAME_LENGTH = 40;
const MAX_SYMBOL_LENGTH = 16;
const MAX_RPC_URLS = 10;
const MIN_DECIMALS = 0;
const MAX_DECIMALS = 36;

export function createEmptyCustomChainForm(): CustomChainFormValues {
  return {
    name: "",
    chainId: "",
    rpcUrls: "",
    blockExplorerUrl: "",
    nativeName: "",
    nativeSymbol: "",
    nativeDecimals: "18",
  };
}

export function customChainToFormValues(
  record: CustomChainRecord,
): CustomChainFormValues {
  return {
    name: record.name,
    chainId: String(record.id),
    rpcUrls: record.rpcUrls.join("\n"),
    blockExplorerUrl: record.blockExplorerUrl,
    nativeName: record.nativeCurrency.name,
    nativeSymbol: record.nativeCurrency.symbol,
    nativeDecimals: String(record.nativeCurrency.decimals),
  };
}

function parseChainId(raw: string): { id: number } | { error: string } {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return { error: "Chain ID must be a positive whole number." };
  }
  const id = Number(trimmed);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return { error: "Chain ID must be a positive whole number." };
  }
  return { id };
}

function chainIdError(
  chainId: number,
  options: CustomChainValidationOptions,
): string | null {
  const builtIn = getChainById(chainId);
  if (builtIn) return `Chain ID ${chainId} is already used by ${builtIn.name}.`;
  if (
    chainId !== options.editingId &&
    options.existingCustomIds.some((id) => id === chainId)
  ) {
    return "Another custom network already uses this chain ID.";
  }
  return null;
}

function nameError(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Enter a network name.";
  if (trimmed.length > MAX_NAME_LENGTH) {
    return `Keep the name under ${MAX_NAME_LENGTH} characters.`;
  }
  return null;
}

function currencyNameError(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Enter a currency name.";
  if (trimmed.length > MAX_CURRENCY_NAME_LENGTH) {
    return `Keep the name under ${MAX_CURRENCY_NAME_LENGTH} characters.`;
  }
  return null;
}

function currencySymbolError(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Enter a symbol.";
  if (/\s/.test(trimmed)) return "Symbol cannot contain spaces.";
  if (trimmed.length > MAX_SYMBOL_LENGTH) {
    return `Keep the symbol under ${MAX_SYMBOL_LENGTH} characters.`;
  }
  return null;
}

function decimalsError(
  value: string,
): { decimals: number } | { error: string } {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    return {
      error: `Decimals must be a whole number between ${MIN_DECIMALS} and ${MAX_DECIMALS}.`,
    };
  }
  const decimals = Number(trimmed);
  if (
    !Number.isInteger(decimals) ||
    decimals < MIN_DECIMALS ||
    decimals > MAX_DECIMALS
  ) {
    return {
      error: `Decimals must be a whole number between ${MIN_DECIMALS} and ${MAX_DECIMALS}.`,
    };
  }
  return { decimals };
}

export function parseCustomChainForm(
  values: CustomChainFormValues,
  options: CustomChainValidationOptions,
): { ok: true; value: CustomChainRecord } | { ok: false; errors: CustomChainFormErrors } {
  const errors: CustomChainFormErrors = {};

  const nameMessage = nameError(values.name);
  if (nameMessage) errors.name = nameMessage;

  let chainId: number | null = null;
  const parsedId = parseChainId(values.chainId);
  if ("error" in parsedId) {
    errors.chainId = parsedId.error;
  } else {
    const collision = chainIdError(parsedId.id, options);
    if (collision) errors.chainId = collision;
    else chainId = parsedId.id;
  }

  const rawUrls = values.rpcUrls
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const rpcUrls: string[] = [];
  if (rawUrls.length === 0) {
    errors.rpcUrls = "Enter at least one RPC URL.";
  } else if (rawUrls.length > MAX_RPC_URLS) {
    errors.rpcUrls = `Enter at most ${MAX_RPC_URLS} RPC URLs.`;
  } else {
    const seen = new Set<string>();
    for (let index = 0; index < rawUrls.length; index += 1) {
      const rawUrl = rawUrls[index] ?? "";
      const result = validateRpcUrl(rawUrl);
      if (!result.valid) {
        errors.rpcUrls = `RPC URL ${index + 1}: ${result.message}`;
        break;
      }
      if (!seen.has(result.normalized)) {
        seen.add(result.normalized);
        rpcUrls.push(result.normalized);
      }
    }
  }

  const explorer = validateExplorerUrl(values.blockExplorerUrl);
  if (!explorer.valid) errors.blockExplorerUrl = explorer.message;

  const nativeNameMessage = currencyNameError(values.nativeName);
  if (nativeNameMessage) errors.nativeName = nativeNameMessage;

  const nativeSymbolMessage = currencySymbolError(values.nativeSymbol);
  if (nativeSymbolMessage) errors.nativeSymbol = nativeSymbolMessage;

  const parsedDecimals = decimalsError(values.nativeDecimals);
  if ("error" in parsedDecimals) {
    errors.nativeDecimals = parsedDecimals.error;
  }

  if (
    Object.values(errors).some((message) => Boolean(message)) ||
    chainId === null ||
    !explorer.valid ||
    "error" in parsedDecimals
  ) {
    return { ok: false, errors };
  }

  const nativeCurrency: NativeCurrency = {
    name: values.nativeName.trim(),
    symbol: values.nativeSymbol.trim(),
    decimals: parsedDecimals.decimals,
  };

  return {
    ok: true,
    value: {
      id: chainId,
      name: values.name.trim(),
      rpcUrls,
      blockExplorerUrl: explorer.normalized,
      nativeCurrency,
    },
  };
}

export function validateCustomChainRecord(
  record: CustomChainRecord,
  options: CustomChainValidationOptions,
): { ok: true; value: CustomChainRecord } | { ok: false; message: string } {
  const result = parseCustomChainForm(
    customChainToFormValues(record),
    options,
  );
  if (result.ok) return result;
  const firstError = Object.values(result.errors).find((message) =>
    Boolean(message),
  );
  return {
    ok: false,
    message: firstError ?? "That custom network is not valid.",
  };
}

function sanitizeStoredRecord(
  input: unknown,
  seen: Set<number>,
): CustomChainRecord | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  if (
    typeof raw.id !== "number" ||
    !Number.isSafeInteger(raw.id) ||
    raw.id <= 0 ||
    getChainById(raw.id) ||
    seen.has(raw.id)
  ) {
    return null;
  }
  if (typeof raw.name !== "string" || nameError(raw.name)) return null;
  if (!Array.isArray(raw.rpcUrls)) return null;

  const rpcUrls: string[] = [];
  const seenUrls = new Set<string>();
  for (const rawUrl of raw.rpcUrls) {
    if (typeof rawUrl !== "string") continue;
    const result = validateRpcUrl(rawUrl);
    if (!result.valid) continue;
    if (seenUrls.has(result.normalized)) continue;
    seenUrls.add(result.normalized);
    rpcUrls.push(result.normalized);
    if (rpcUrls.length >= MAX_RPC_URLS) break;
  }
  if (rpcUrls.length === 0) return null;

  if (typeof raw.blockExplorerUrl !== "string") return null;
  const explorer = validateExplorerUrl(raw.blockExplorerUrl);
  if (!explorer.valid) return null;

  const currency = raw.nativeCurrency;
  if (!currency || typeof currency !== "object") return null;
  const currencyRecord = currency as Record<string, unknown>;
  if (
    typeof currencyRecord.name !== "string" ||
    typeof currencyRecord.symbol !== "string" ||
    typeof currencyRecord.decimals !== "number"
  ) {
    return null;
  }

  const currencyName = currencyRecord.name.trim();
  const currencySymbol = currencyRecord.symbol.trim();
  if (
    currencyNameError(currencyName) ||
    currencySymbolError(currencySymbol) ||
    !Number.isInteger(currencyRecord.decimals) ||
    currencyRecord.decimals < MIN_DECIMALS ||
    currencyRecord.decimals > MAX_DECIMALS
  ) {
    return null;
  }

  return {
    id: raw.id,
    name: raw.name.trim(),
    rpcUrls,
    blockExplorerUrl: explorer.normalized,
    nativeCurrency: {
      name: currencyName,
      symbol: currencySymbol,
      decimals: currencyRecord.decimals,
    },
  };
}

export function sanitizeCustomChains(input: unknown): CustomChainRecord[] {
  if (!Array.isArray(input)) return [];
  const records: CustomChainRecord[] = [];
  const seen = new Set<number>();
  for (const item of input) {
    const record = sanitizeStoredRecord(item, seen);
    if (!record) continue;
    seen.add(record.id);
    records.push(record);
  }
  return records;
}
