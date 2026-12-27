import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ShmsProvider } from "@shms/api-client";
import { ToastProvider } from "@shms/ui";
import { App } from "../App";

function renderApp(initialEntries: string[]) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ShmsProvider role="DOCTOR" mode="demo">
        <ToastProvider>
          <MemoryRouter initialEntries={initialEntries}>
            <App />
          </MemoryRouter>
        </ToastProvider>
      </ShmsProvider>
    </QueryClientProvider>
  );
}

describe("Doctor Web Portal", () => {
  it("guards dashboard behind doctor authentication", async () => {
    renderApp(["/dashboard"]);
    await waitFor(() => expect(screen.getByRole("heading", { name: /Clinician sign in/i })).toBeInTheDocument());
  });

  it("signs in Dr. Elena Rossi and shows assigned dashboard", async () => {
    const user = userEvent.setup();
    renderApp(["/login"]);

    await user.type(screen.getByLabelText(/Work email/i), "elena.rossi@carepoint.example");
    await user.type(screen.getByLabelText(/Password/i), "demo1234");
    await user.click(screen.getByRole("button", { name: /Sign in to Doctor Portal/i }));

    await waitFor(() => expect(screen.getByRole("heading", { name: /Welcome, Dr\. Elena Rossi/i })).toBeInTheDocument());
    expect(await screen.findByText(/Leave remaining/i)).toBeInTheDocument();
  });
});
