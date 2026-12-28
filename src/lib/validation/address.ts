import { getAddress, isAddress, type Address } from "viem";

export type AddressValidationResult =
  | { status: "empty" }
  | { status: "invalid"; message: string }
  | { status: "valid"; address: Address };

const FORMAT_ERROR =
  "Enter a valid EVM address — 0x followed by 40 hexadecimal characters.";

export function validateAddress(input: string): AddressValidationResult {
  const value = input.trim();
  if (value.length === 0) return { status: "empty" };

  if (!isAddress(value, { strict: false })) {
    return { status: "invalid", message: FORMAT_ERROR };
  }

  // All-lowercase and all-uppercase addresses are accepted without checksum checks.
  // Mixed-case input must match EIP-55; a mismatch usually means a typo.
  if (!isAddress(value, { strict: true })) {
    return {
      status: "invalid",
      message:
        "This address has an invalid checksum. Check for typos, or paste the lowercase address.",
    };
  }

  return { status: "valid", address: getAddress(value.toLowerCase()) };
}
