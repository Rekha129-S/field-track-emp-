import { fail, ok, withStore } from "@/lib/server/http";
import { readLatLng } from "@/lib/server/geo";
import type { AttendanceInput, AttendanceStatus, TravelMode, WorkType, WorkingArea } from "@/lib/types";

export const dynamic = "force-dynamic";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_IMAGE_SIZE = 4 * 1024 * 1024;
const WORK_TYPES: WorkType[] = ["field_work", "office_sitting", "both"];
const WORKING_AREAS: WorkingArea[] = ["city", "ex_city", "tour"];
const TRAVEL_MODES: TravelMode[] = ["private", "public"];

function enumValue<T extends string>(value: unknown, choices: readonly T[], label: string): T {
  const choice = choices.find((item) => item === value);
  if (!choice) throw new Error(`Choose a valid ${label}.`);
  return choice;
}

function readAttendanceInput(body: Record<string, unknown>): AttendanceInput {
  return {
    workType: enumValue(body.workType, WORK_TYPES, "work type"),
    workingArea: enumValue(body.workingArea, WORKING_AREAS, "working area"),
    travelMode: enumValue(body.travelMode, TRAVEL_MODES, "travelling mode"),
    remarks: String(body.remarks ?? ""),
  };
}

export async function POST(request: Request) {
  let action = "";
  let body: Record<string, unknown> = {};
  let checkInPhoto: File | null = null;
  let checkoutFiles: File[] = [];

  if (request.headers.get("content-type")?.includes("multipart/form-data")) {
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return fail("Invalid attendance upload.");
    }
    action = String(form.get("action") ?? "");
    body = {
      lat: typeof form.get("lat") === "string" ? form.get("lat") : null,
      lng: typeof form.get("lng") === "string" ? form.get("lng") : null,
      workType: form.get("workType"),
      workingArea: form.get("workingArea"),
      travelMode: form.get("travelMode"),
      remarks: form.get("remarks"),
    };
    if (action === "in") {
      const entry = form.get("photo");
      if (!(entry instanceof File)) return fail("Take a selfie before checking in.");
      if (!IMAGE_TYPES.includes(entry.type)) return fail("Use a JPEG, PNG, WebP, or GIF selfie.");
      if (entry.size === 0) return fail("The selfie is empty.");
      if (entry.size > MAX_IMAGE_SIZE) return fail("The selfie must be 4 MB or smaller.");
      checkInPhoto = entry;
    } else if (action === "out") {
      const entries = form.getAll("photos");
      if (entries.length === 0) return fail("Upload at least one photo before checking out.");
      for (const entry of entries) {
        if (!(entry instanceof File)) return fail("Only image files can be attached to checkout.");
        if (!IMAGE_TYPES.includes(entry.type)) {
          return fail("Use a JPEG, PNG, WebP, or GIF image.");
        }
        if (entry.size === 0) return fail("One of the selected images is empty.");
        if (entry.size > 4 * 1024 * 1024) return fail("Each image must be 4 MB or smaller.");
        checkoutFiles.push(entry);
      }
    }
  } else {
    body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    action = String(body.action ?? "");
    if (action === "in") return fail("Take a selfie before checking in.");
    if (action === "out") return fail("Upload at least one photo before checking out.");
  }

  let attendanceInput: AttendanceInput | null = null;
  let attendanceStatus: Exclude<AttendanceStatus, "present"> | null = null;
  try {
    if (action === "in") attendanceInput = readAttendanceInput(body);
    if (action === "mark-status") {
      const status = enumValue(body.status, ["leave", "weekly_off"] as const, "attendance status");
      attendanceStatus = status;
      attendanceInput = readAttendanceInput(body);
    }
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Invalid attendance details.");
  }

  let loc = null;
  try {
    loc = readLatLng(body);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Invalid location.");
  }
  return withStore(async (store) => {
    if (action === "in") {
      if (!checkInPhoto) return fail("Take a selfie before checking in.");
      if (!attendanceInput) return fail("Complete the attendance details before checking in.");
      const photoPath = await store.saveCheckInSelfie({
        name: checkInPhoto.name,
        type: checkInPhoto.type,
        bytes: Buffer.from(await checkInPhoto.arrayBuffer()),
      });
      return ok(await store.checkIn(loc, photoPath, attendanceInput));
    }
    if (action === "mark-status") {
      if (!attendanceStatus || !attendanceInput) return fail("Choose Leave or Weekly Off.");
      return ok({ attendance: await store.markAttendance(attendanceStatus, attendanceInput) });
    }
    if (action === "out") {
      const uploaded = await Promise.all(
        checkoutFiles.map(async (file) =>
          store.saveFile({ name: file.name, type: file.type, bytes: Buffer.from(await file.arrayBuffer()) }),
        ),
      );
      return ok(await store.checkOut(loc, uploaded.map((file) => file.url)));
    }
    if (action === "reset-today") {
      await store.resetToday();
      return ok({ ok: true });
    }
    return fail("Unknown attendance action.");
  });
}
