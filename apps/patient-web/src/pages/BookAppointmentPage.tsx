import React, { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarCheck2 } from "lucide-react";
import { formatMoney, formatUtcDateTime, formatUtcTime, useShms } from "@shms/api-client";
import {
  Alert,
  Button,
  CalendarDateStrip,
  Card,
  CardHeader,
  EmptyState,
  LoadingState,
  Select,
  Textarea,
  useToast
} from "@shms/ui";
import { PatientLayout } from "../components/PatientLayout";

export const BookAppointmentPage: React.FC = () => {
  const { api } = useShms();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [params] = useSearchParams();

  const [doctorId, setDoctorId] = useState(params.get("doctorId") ?? "");
  const [treatmentId, setTreatmentId] = useState(params.get("treatmentId") ?? "");
  const [selectedDate, setSelectedDate] = useState("");
  const [slotId, setSlotId] = useState(params.get("slotId") ?? "");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const doctorsQuery = useQuery({ queryKey: ["doctors", "book"], queryFn: () => api.listDoctors() });
  const selectedDoctor = (doctorsQuery.data ?? []).find((d) => d.id === doctorId);

  const treatmentsQuery = useQuery({
    queryKey: ["treatments", selectedDoctor?.departmentId],
    queryFn: () => api.listTreatments(selectedDoctor?.departmentId),
    enabled: Boolean(selectedDoctor)
  });

  const slotsQuery = useQuery({
    queryKey: ["doctor-slots", doctorId],
    queryFn: () => api.listDoctorSlots(doctorId),
    enabled: Boolean(doctorId)
  });

  const dateOptions = useMemo(() => {
    const map = new Map<string, number>();
    for (const slot of slotsQuery.data ?? []) {
      const iso = slot.startAt.slice(0, 10);
      if (new Date(slot.endAt).getTime() < Date.now()) continue;
      if (!map.has(iso)) map.set(iso, 0);
      if (slot.state === "AVAILABLE") map.set(iso, (map.get(iso) ?? 0) + 1);
    }
    return [...map.entries()].slice(0, 7).map(([isoDate, availableCount]) => {
      const d = new Date(`${isoDate}T00:00:00Z`);
      return {
        isoDate,
        dayShort: new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(d),
        dayNum: String(d.getUTCDate()),
        monthShort: new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(d),
        countLabel: `${availableCount} open`,
        disabled: availableCount === 0
      };
    });
  }, [slotsQuery.data]);

  const effectiveDate = selectedDate || dateOptions.find((d) => !d.disabled)?.isoDate || "";
  const slotsForDate = useMemo(
    () => (slotsQuery.data ?? []).filter((s) => s.startAt.startsWith(effectiveDate)),
    [slotsQuery.data, effectiveDate]
  );

  const selectedSlot = (slotsQuery.data ?? []).find((s) => s.id === slotId);
  const selectedTreatment = (treatmentsQuery.data ?? []).find((t) => t.id === treatmentId);

  const bookMutation = useMutation({
    mutationFn: () => api.bookAppointment({ doctorId, slotId, treatmentId: treatmentId || null, reason }),
    onSuccess: (appt) => {
      queryClient.invalidateQueries({ queryKey: ["patient"] });
      queryClient.invalidateQueries({ queryKey: ["doctor-slots", doctorId] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.push(`Appointment confirmed for ${formatUtcDateTime(appt.startAt)}`, "success");
      navigate("/appointments");
    },
    onError: (err: Error) => {
      setFormError(err.message);
      queryClient.invalidateQueries({ queryKey: ["doctor-slots", doctorId] });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!doctorId) return setFormError("Please select a doctor.");
    if (!slotId) return setFormError("Please select an available time slot.");
    if (reason.trim().length < 3) return setFormError("Please describe your reason for visiting (at least 3 characters).");
    bookMutation.mutate();
  };

  return (
    <PatientLayout title="Book an Appointment">
      <div className="shms-grid shms-grid--2" style={{ alignItems: "start" }}>
        <Card>
          <CardHeader title="Choose specialist & slot" subtitle="Slots are reserved atomically to prevent double-booking" />
          <form onSubmit={handleSubmit} className="shms-stack" noValidate>
            {formError && <Alert tone="danger">{formError}</Alert>}

            <Select
              label="Doctor"
              required
              placeholder="Select an active specialist"
              value={doctorId}
              onChange={(e) => {
                setDoctorId(e.target.value);
                setTreatmentId("");
                setSelectedDate("");
                setSlotId("");
              }}
              options={(doctorsQuery.data ?? []).map((d) => ({
                value: d.id,
                label: `${d.fullName} — ${d.departmentName} (${formatMoney(d.consultationFeeMinor, d.currency)})`
              }))}
            />

            {selectedDoctor && (
              <Select
                label="Treatment / consultation type (optional)"
                placeholder="Standard consultation"
                value={treatmentId}
                onChange={(e) => setTreatmentId(e.target.value)}
                options={(treatmentsQuery.data ?? []).map((t) => ({
                  value: t.id,
                  label: `${t.name} (${t.durationMinutes} min · ${formatMoney(t.priceMinor, t.currency)})`
                }))}
              />
            )}

            {doctorId && (
              <div className="shms-stack">
                <span className="shms-label">Select date (UTC)</span>
                {slotsQuery.isLoading ? (
                  <LoadingState label="Loading open slots…" />
                ) : dateOptions.length === 0 ? (
                  <EmptyState title="No upcoming dates" description="This doctor has no open slots in the next 7 days." />
                ) : (
                  <>
                    <CalendarDateStrip
                      dates={dateOptions}
                      selectedDate={effectiveDate}
                      onSelect={(iso) => {
                        setSelectedDate(iso);
                        setSlotId("");
                      }}
                    />
                    <span className="shms-label" style={{ marginTop: 8 }}>Select 30-minute time slot (UTC)</span>
                    <div className="shms-slot-grid">
                      {slotsForDate.map((slot) => (
                        <button
                          key={slot.id}
                          type="button"
                          className="shms-slot-btn"
                          aria-pressed={slotId === slot.id}
                          disabled={slot.state !== "AVAILABLE"}
                          onClick={() => setSlotId(slot.id)}
                          title={slot.state !== "AVAILABLE" ? `Unavailable (${slot.state.toLowerCase()})` : "Available"}
                        >
                          {formatUtcTime(slot.startAt)}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            <Textarea
              label="Reason for visit"
              required
              placeholder="e.g. Follow-up on blood pressure readings, knee stiffness after running…"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />

            <Button type="submit" variant="primary" size="lg" loading={bookMutation.isPending}>
              <CalendarCheck2 size={17} aria-hidden="true" /> Confirm booking
            </Button>
          </form>
        </Card>

        <Card muted>
          <CardHeader title="Booking summary" subtitle="Review details before confirming" />
          <div className="shms-stack" style={{ fontSize: 14 }}>
            <div>
              <div className="shms-hint">Doctor</div>
              <strong>{selectedDoctor ? `${selectedDoctor.fullName} (${selectedDoctor.departmentName})` : "Not selected"}</strong>
            </div>
            <div>
              <div className="shms-hint">Service</div>
              <strong>{selectedTreatment?.name ?? "Standard consultation"}</strong>
            </div>
            <div>
              <div className="shms-hint">Date & time</div>
              <strong>{selectedSlot ? formatUtcDateTime(selectedSlot.startAt) : "Not selected"}</strong>
            </div>
            <div>
              <div className="shms-hint">Estimated fee</div>
              <strong style={{ fontSize: 18 }}>
                {selectedTreatment
                  ? formatMoney(selectedTreatment.priceMinor, selectedTreatment.currency)
                  : selectedDoctor
                  ? formatMoney(selectedDoctor.consultationFeeMinor, selectedDoctor.currency)
                  : "—"}
              </strong>
            </div>
            <Alert tone="info">
              Booking creates a confirmed appointment and generates a corresponding sandbox invoice in your Billing page.
            </Alert>
          </div>
        </Card>
      </div>
    </PatientLayout>
  );
};
