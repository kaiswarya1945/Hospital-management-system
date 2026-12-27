import React from "react";
import { Link } from "react-router-dom";
import { CalendarCheck2, FileText, ShieldCheck, ArrowRight, Stethoscope } from "lucide-react";
import { BrandMark, Button, Card } from "@shms/ui";

export const LandingPage: React.FC = () => (
  <div className="patient-hero">
    <header className="patient-hero__nav">
      <BrandMark portalLabel="Smart Hospital" />
      <div className="shms-row">
        <Link to="/login">
          <Button variant="secondary" size="md">Sign in</Button>
        </Link>
        <Link to="/register">
          <Button variant="primary" size="md">Create account</Button>
        </Link>
      </div>
    </header>

    <main className="patient-hero__body">
      <div>
        <span className="shms-badge shms-badge--teal" style={{ marginBottom: 18 }}>
          Calm, coordinated healthcare
        </span>
        <h1 className="patient-hero__title">
          Your hospital visits,{" "}
          <span className="patient-hero__accent">prescriptions</span>, and care in one place.
        </h1>
        <p className="patient-hero__lead">
          Browse specialists by department, book conflict-free appointments in real time, review immutable prescriptions,
          and manage your care profile securely through the CarePoint Patient Portal.
        </p>
        <div className="shms-row" style={{ marginTop: 28 }}>
          <Link to="/register">
            <Button variant="primary" size="lg">
              Book an appointment <ArrowRight size={16} aria-hidden="true" />
            </Button>
          </Link>
          <Link to="/login">
            <Button variant="secondary" size="lg">Sign in to portal</Button>
          </Link>
        </div>
      </div>

      <div className="shms-stack">
        <Card>
          <div className="shms-row" style={{ alignItems: "flex-start", flexWrap: "nowrap" }}>
            <span className="shms-stat__icon"><CalendarCheck2 size={18} /></span>
            <div>
              <h2 style={{ fontSize: 15, fontWeight: 600 }}>Conflict-free scheduling</h2>
              <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginTop: 4 }}>
                Pick verified 30-minute UTC slots backed by atomic reservation rules to prevent double-booking.
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="shms-row" style={{ alignItems: "flex-start", flexWrap: "nowrap" }}>
            <span className="shms-stat__icon"><FileText size={18} /></span>
            <div>
              <h2 style={{ fontSize: 15, fontWeight: 600 }}>Clear prescription history</h2>
              <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginTop: 4 }}>
                Access your issued prescriptions and any audited revisions from your assigned clinicians.
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="shms-row" style={{ alignItems: "flex-start", flexWrap: "nowrap" }}>
            <span className="shms-stat__icon"><ShieldCheck size={18} /></span>
            <div>
              <h2 style={{ fontSize: 15, fontWeight: 600 }}>Private & role-isolated</h2>
              <p style={{ fontSize: 13, color: "var(--color-text-secondary)", marginTop: 4 }}>
                Only you and your assigned care team see your medical records. No medical data is stored in localStorage.
              </p>
            </div>
          </div>
        </Card>
        <Card muted>
          <div className="shms-row" style={{ justifyContent: "space-between" }}>
            <div className="shms-row">
              <Stethoscope size={16} color="var(--color-primary-hover)" aria-hidden="true" />
              <span style={{ fontSize: 13, fontWeight: 500 }}>5 active clinical specialists</span>
            </div>
            <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>Prototype MVP</span>
          </div>
        </Card>
      </div>
    </main>
  </div>
);
