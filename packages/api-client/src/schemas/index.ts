import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters")
});

export const registerPatientSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name"),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().max(30).optional(),
  password: z.string().min(8, "Password must be at least 8 characters")
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required"),
  phone: z.string().trim().max(30).optional(),
  dateOfBirth: z.string().trim().optional(),
  gender: z.string().trim().optional(),
  bloodGroup: z.string().trim().optional(),
  allergiesText: z.string().optional(),
  emergencyContact: z.string().trim().optional(),
  address: z.string().trim().optional()
});

export const bookAppointmentSchema = z.object({
  doctorId: z.string().min(1, "Select a doctor"),
  slotId: z.string().min(1, "Select an available time slot"),
  treatmentId: z.string().optional(),
  reason: z.string().trim().min(3, "Briefly describe your reason for visiting")
});

export const leaveRequestSchema = z
  .object({
    startDate: z.string().min(1, "Select a start date"),
    endDate: z.string().min(1, "Select an end date"),
    reason: z.string().trim().min(5, "Provide a brief reason for your leave request")
  })
  .refine((val) => val.endDate >= val.startDate, {
    message: "End date cannot be before start date",
    path: ["endDate"]
  });

export const medicationSchema = z.object({
  name: z.string().trim().min(2, "Medication name is required"),
  dosage: z.string().trim().min(1, "Dosage is required"),
  route: z.string().trim().optional(),
  frequency: z.string().trim().min(1, "Frequency is required"),
  durationDays: z.coerce.number().int().min(1, "Minimum 1 day").max(365, "Maximum 365 days"),
  notes: z.string().trim().optional()
});

export const prescriptionSchema = z.object({
  appointmentId: z.string().min(1, "Select an appointment"),
  medications: z.array(medicationSchema).min(1, "Add at least one medication"),
  instructions: z.string().trim().min(5, "Provide patient instructions"),
  amendmentReason: z.string().trim().optional()
});

export const createDoctorSchema = z.object({
  fullName: z.string().trim().min(3, "Enter doctor's full name"),
  email: z.string().trim().email("Enter a valid email address"),
  departmentId: z.string().min(1, "Select a department"),
  speciality: z.string().trim().min(2, "Enter speciality"),
  qualifications: z.string().trim().min(2, "Enter qualifications"),
  experienceYears: z.coerce.number().int().min(0).max(60),
  licenceRef: z.string().trim().min(3, "Enter licence reference"),
  consultationFeeDollars: z.coerce.number().min(0).max(5000),
  bio: z.string().trim().min(10, "Enter a short clinical bio")
});

export const departmentSchema = z.object({
  name: z.string().trim().min(2, "Department name is required"),
  description: z.string().trim().min(5, "Enter a brief description")
});

export const leavePolicySchema = z.object({
  allowanceDays: z.coerce.number().int().min(0).max(365),
  period: z.enum(["ANNUAL", "QUARTERLY"]),
  requireConflictResolution: z.boolean(),
  maxConsecutiveDays: z.coerce.number().int().min(1).max(180)
});

export function formatMoney(amountMinor: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency
  }).format(amountMinor / 100);
}

export function formatUtcDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC"
  }).format(new Date(iso)) + " UTC";
}

export function formatUtcDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "UTC"
  }).format(new Date(iso));
}

export function formatUtcTime(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC"
  }).format(new Date(iso));
}
