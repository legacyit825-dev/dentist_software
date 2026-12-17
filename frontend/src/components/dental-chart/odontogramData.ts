import type {
  DjangoToothRecordDto,
  DjangoTreatmentDto,
} from "@/services/clinicApiService"

export type ToothArch = "upper" | "lower"
export type ToothSide = "right" | "left"
export type ToothMorphology = "molar" | "premolar" | "canine" | "incisor"

export interface UniversalToothMeta {
  number: number
  arch: ToothArch
  side: ToothSide
  quadrant: 1 | 2 | 3 | 4
  morphology: ToothMorphology
  nameKey: string
  typeKey: ToothMorphology
}

export type ToothSurfaceId =
  | "mesial"
  | "distal"
  | "occlusal"
  | "buccal"
  | "lingual"

export const TOOTH_SURFACES: ToothSurfaceId[] = [
  "mesial",
  "distal",
  "occlusal",
  "buccal",
  "lingual",
]

export const SURFACE_SHORT_CODES: Record<ToothSurfaceId, string> = {
  mesial: "M",
  distal: "D",
  occlusal: "O",
  buccal: "B",
  lingual: "L",
}

export type OdontogramConditionId =
  | "healthy"
  | "cavity"
  | "missing"
  | "extracted"
  | "crowned"
  | "root_canal"
  | "filled"
  | "fractured"
  | "implant"
  | "bridge"
  | "impacted"
  | "requires_treatment"

export interface ConditionVisualMeta {
  id: OdontogramConditionId
  code: string
  fillHex: string
  strokeHex: string
  badgeBgHex: string
  badgeTextHex: string
  backendCondition: string
  noteTag?: string
}

export const ODONTOGRAM_CONDITIONS: ConditionVisualMeta[] = [
  {
    id: "healthy",
    code: "OK",
    fillHex: "#FFFFFF",
    strokeHex: "#CBD5E1",
    badgeBgHex: "#F8FAFC",
    badgeTextHex: "#64748B",
    backendCondition: "healthy",
  },
  {
    id: "cavity",
    code: "CAR",
    fillHex: "#FEE2E2",
    strokeHex: "#B91C1C",
    badgeBgHex: "#FEE2E2",
    badgeTextHex: "#991B1B",
    backendCondition: "cavity",
  },
  {
    id: "missing",
    code: "MIS",
    fillHex: "#F8FAFC",
    strokeHex: "#94A3B8",
    badgeBgHex: "#F1F5F9",
    badgeTextHex: "#475569",
    backendCondition: "missing",
  },
  {
    id: "extracted",
    code: "EXT",
    fillHex: "#F1F5F9",
    strokeHex: "#475569",
    badgeBgHex: "#E2E8F0",
    badgeTextHex: "#1E293B",
    backendCondition: "extracted",
  },
  {
    id: "crowned",
    code: "CRN",
    fillHex: "#FEF3C7",
    strokeHex: "#B45309",
    badgeBgHex: "#FEF3C7",
    badgeTextHex: "#92400E",
    backendCondition: "crowned",
  },
  {
    id: "root_canal",
    code: "RCT",
    fillHex: "#FCE7F3",
    strokeHex: "#9D174D",
    badgeBgHex: "#FCE7F3",
    badgeTextHex: "#831843",
    backendCondition: "root_canal",
  },
  {
    id: "filled",
    code: "FIL",
    fillHex: "#DFF5F5",
    strokeHex: "#087E8B",
    badgeBgHex: "#DFF5F5",
    badgeTextHex: "#087E8B",
    backendCondition: "filled",
  },
  {
    id: "fractured",
    code: "FRX",
    fillHex: "#FFEDD5",
    strokeHex: "#C2410C",
    badgeBgHex: "#FFEDD5",
    badgeTextHex: "#9A3412",
    backendCondition: "fractured",
  },
  {
    id: "implant",
    code: "IMP",
    fillHex: "#E0E7FF",
    strokeHex: "#16324F",
    badgeBgHex: "#E0E7FF",
    badgeTextHex: "#16324F",
    backendCondition: "implant",
  },
  {
    id: "bridge",
    code: "BRG",
    fillHex: "#E0F2FE",
    strokeHex: "#0369A1",
    badgeBgHex: "#E0F2FE",
    badgeTextHex: "#075985",
    backendCondition: "other",
    noteTag: "[Condition:Bridge]",
  },
  {
    id: "impacted",
    code: "IPC",
    fillHex: "#F3E8FF",
    strokeHex: "#6B21A8",
    badgeBgHex: "#F3E8FF",
    badgeTextHex: "#581C87",
    backendCondition: "other",
    noteTag: "[Condition:Impacted]",
  },
  {
    id: "requires_treatment",
    code: "TX",
    fillHex: "#FEF9C3",
    strokeHex: "#087E8B",
    badgeBgHex: "#DFF5F5",
    badgeTextHex: "#16324F",
    backendCondition: "other",
    noteTag: "[Condition:RequiresTreatment]",
  },
]

export const CONDITION_META_MAP = new Map<
  OdontogramConditionId,
  ConditionVisualMeta
>(ODONTOGRAM_CONDITIONS.map((c) => [c.id, c]))

const ANATOMY_BY_OFFSET: Array<{
  morphology: ToothMorphology
  nameKey: string
}> = [
  { morphology: "molar", nameKey: "thirdMolar" }, // 1, 16, 17, 32
  { morphology: "molar", nameKey: "secondMolar" }, // 2, 15, 18, 31
  { morphology: "molar", nameKey: "firstMolar" }, // 3, 14, 19, 30
  { morphology: "premolar", nameKey: "secondPremolar" }, // 4, 13, 20, 29
  { morphology: "premolar", nameKey: "firstPremolar" }, // 5, 12, 21, 28
  { morphology: "canine", nameKey: "canine" }, // 6, 11, 22, 27
  { morphology: "incisor", nameKey: "lateralIncisor" }, // 7, 10, 23, 26
  { morphology: "incisor", nameKey: "centralIncisor" }, // 8, 9, 24, 25
]

function buildToothMeta(num: number): UniversalToothMeta {
  const arch: ToothArch = num <= 16 ? "upper" : "lower"
  let quadrant: 1 | 2 | 3 | 4
  let offset: number
  if (num <= 8) {
    quadrant = 1
    offset = num - 1
  } else if (num <= 16) {
    quadrant = 2
    offset = 16 - num
  } else if (num <= 24) {
    quadrant = 3
    offset = 24 - num
  } else {
    quadrant = 4
    offset = num - 25
  }
  const side: ToothSide = quadrant === 1 || quadrant === 4 ? "right" : "left"
  const spec = ANATOMY_BY_OFFSET[offset]
  return {
    number: num,
    arch,
    side,
    quadrant,
    morphology: spec.morphology,
    nameKey: spec.nameKey,
    typeKey: spec.morphology,
  }
}

export const UNIVERSAL_TEETH: UniversalToothMeta[] = Array.from(
  { length: 32 },
  (_, idx) => buildToothMeta(idx + 1)
)

export const TOOTH_META_MAP = new Map<number, UniversalToothMeta>(
  UNIVERSAL_TEETH.map((t) => [t.number, t])
)

// Anatomical left-to-right chart arrays (patient facing clinician)
export const UPPER_RIGHT_TEETH = [1, 2, 3, 4, 5, 6, 7, 8]
export const UPPER_LEFT_TEETH = [9, 10, 11, 12, 13, 14, 15, 16]
export const LOWER_RIGHT_TEETH = [32, 31, 30, 29, 28, 27, 26, 25]
export const LOWER_LEFT_TEETH = [24, 23, 22, 21, 20, 19, 18, 17]

const CONDITION_TAG_REGEX = /\[Condition:(Bridge|Impacted|RequiresTreatment)\]\s*/gi
const SURFACES_TAG_REGEX = /\[Surfaces:([A-Za-z,\s]+)\]\s*/i

export function encodeToothConditionPayload(
  conditionId: OdontogramConditionId,
  surfaces: ToothSurfaceId[],
  notes: string
): {
  condition: string
  surface: string | null
  notes: string
} {
  const meta = CONDITION_META_MAP.get(conditionId) ?? ODONTOGRAM_CONDITIONS[0]
  const cleanNotes = notes.trim()
  const tags: string[] = []
  if (meta.noteTag) tags.push(meta.noteTag)
  if (surfaces.length > 1) {
    tags.push(`[Surfaces:${surfaces.map((s) => SURFACE_SHORT_CODES[s]).join(",")}]`)
  }
  const combinedNotes = [...tags, cleanNotes].filter(Boolean).join(" ").slice(0, 255)
  return {
    condition: meta.backendCondition,
    surface:
      surfaces.length === 1
        ? surfaces[0]
        : surfaces.length > 1
          ? "whole"
          : null,
    notes: combinedNotes,
  }
}

export function decodeToothRecordCondition(
  record: DjangoToothRecordDto | undefined
): OdontogramConditionId {
  if (!record) return "healthy"
  const cond = record.condition
  if (cond === "other") {
    const rawNotes = record.notes || ""
    if (/\[Condition:Bridge\]/i.test(rawNotes)) return "bridge"
    if (/\[Condition:Impacted\]/i.test(rawNotes)) return "impacted"
    if (/\[Condition:RequiresTreatment\]/i.test(rawNotes)) {
      return "requires_treatment"
    }
    return "requires_treatment"
  }
  if (
    cond === "healthy" ||
    cond === "cavity" ||
    cond === "missing" ||
    cond === "extracted" ||
    cond === "crowned" ||
    cond === "root_canal" ||
    cond === "filled" ||
    cond === "fractured" ||
    cond === "implant"
  ) {
    return cond
  }
  return "healthy"
}

export function stripRecordTags(rawNotes: string | undefined): string {
  if (!rawNotes) return ""
  return rawNotes
    .replace(CONDITION_TAG_REGEX, "")
    .replace(SURFACES_TAG_REGEX, "")
    .trim()
}

export function encodeTreatmentNotesWithSurfaces(
  surfaces: ToothSurfaceId[],
  notes: string
): string {
  const clean = notes.replace(SURFACES_TAG_REGEX, "").trim()
  if (surfaces.length === 0) return clean
  const tag = `[Surfaces:${surfaces.map((s) => SURFACE_SHORT_CODES[s]).join(",")}]`
  return clean ? `${tag} ${clean}` : tag
}

const CODE_TO_SURFACE: Record<string, ToothSurfaceId> = {
  M: "mesial",
  D: "distal",
  O: "occlusal",
  B: "buccal",
  L: "lingual",
  MESIAL: "mesial",
  DISTAL: "distal",
  OCCLUSAL: "occlusal",
  BUCCAL: "buccal",
  LINGUAL: "lingual",
}

export function decodeTreatmentSurfaces(rawNotes: string | undefined): {
  surfaces: ToothSurfaceId[]
  cleanNotes: string
} {
  if (!rawNotes) return { surfaces: [], cleanNotes: "" }
  const match = rawNotes.match(SURFACES_TAG_REGEX)
  const surfaces: ToothSurfaceId[] = []
  if (match && match[1]) {
    for (const part of match[1].split(",")) {
      const key = part.trim().toUpperCase()
      const mapped = CODE_TO_SURFACE[key]
      if (mapped && !surfaces.includes(mapped)) {
        surfaces.push(mapped)
      }
    }
  }
  const cleanNotes = rawNotes.replace(SURFACES_TAG_REGEX, "").trim()
  return { surfaces, cleanNotes }
}

export function resolveEffectiveToothCondition(
  toothNumber: number,
  toothRecords: DjangoToothRecordDto[],
  treatments: DjangoTreatmentDto[]
): {
  conditionId: OdontogramConditionId
  latestRecord?: DjangoToothRecordDto
  hasPendingTreatment: boolean
} {
  const recordsForTooth = toothRecords.filter(
    (r) => r.is_active && Number(r.tooth_number) === toothNumber
  )
  const latestRecord = recordsForTooth[0]
  const hasPendingTreatment = treatments.some(
    (t) =>
      Number(t.tooth_number) === toothNumber &&
      (t.status === "planned" || t.status === "in_progress")
  )

  if (latestRecord) {
    return {
      conditionId: decodeToothRecordCondition(latestRecord),
      latestRecord,
      hasPendingTreatment,
    }
  }

  return {
    conditionId: hasPendingTreatment ? "requires_treatment" : "healthy",
    latestRecord: undefined,
    hasPendingTreatment,
  }
}
