export type OsRequirementStatus =
  | "not-provided"
  | "unreadable"
  | "platform-mismatch"
  | "below-minimum"
  | "meets-minimum";

export interface OsRequirementAssessment {
  status: OsRequirementStatus;
  suppliedVersion: string;
  minimumVersion: string;
  comparison: -1 | 0 | 1 | null;
}

function parseVersion(value: string): { prefix: string | null; parts: number[] } | null {
  const match = value.trim().match(/^(?:(android|ios|ipados)\\s*)?v?(\\d+(?:\\.\\d+){0,2})$/i);
  if (!match) return null;

  return {
    prefix: match[1]?.toLowerCase() ?? null,
    parts: match[2].split(".").map(Number)
  };
}

function compareVersions(left: number[], right: number[]): -1 | 0 | 1 {
  const length = Math.max(left.length, right.length);

  for (let index = 0; index < length; index += 1) {
    const a = left[index] ?? 0;
    const b = right[index] ?? 0;
    if (a < b) return -1;
    if (a > b) return 1;
  }

  return 0;
}

export function assessOsRequirement(
  suppliedValue: string,
  platform: "Android" | "iOS",
  minimumVersion: string
): OsRequirementAssessment {
  const supplied = suppliedValue.trim();

  if (!supplied) {
    return {
      status: "not-provided",
      suppliedVersion: "",
      minimumVersion,
      comparison: null
    };
  }

  const suppliedParsed = parseVersion(supplied);
  const minimumParsed = parseVersion(minimumVersion);

  if (!suppliedParsed || !minimumParsed || minimumParsed.prefix) {
    return {
      status: "unreadable",
      suppliedVersion: supplied,
      minimumVersion,
      comparison: null
    };
  }

  const prefix = suppliedParsed.prefix;
  const isAndroid = platform === "Android";
  if (
    (isAndroid && prefix && prefix !== "android") ||
    (!isAndroid && prefix === "android")
  ) {
    return {
      status: "platform-mismatch",
      suppliedVersion: supplied,
      minimumVersion,
      comparison: null
    };
  }

  const comparison = compareVersions(
    suppliedParsed.parts,
    minimumParsed.parts
  );

  return {
    status: comparison < 0 ? "below-minimum" : "meets-minimum",
    suppliedVersion: supplied,
    minimumVersion,
    comparison
  };
}
