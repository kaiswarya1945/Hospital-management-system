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
      <ShmsProvider role="PATIENT" mode="demo">
        <ToastProvider>
          <MemoryRouter initialEntries={initialEntries}>
            <App />
          </MemoryRouter>
        </ToastProvider>
      </ShmsProvider>
    </QueryClientProvider>
  );
}

describe("Patient Web Portal", () => {
  it("renders the CarePoint landing page", () => {
    renderApp(["/"]);
    expect(screen.getByText(/Your hospital visits/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Book an appointment/i })).toBeInTheDocument();
  });

  it("redirects unauthenticated users from protected dashboard to login", async () => {
    renderApp(["/dashboard"]);
    await waitFor(() => expect(screen.getByRole("heading", { name: /Welcome back/i })).toBeInTheDocument());
  });

  it("allows patient login with synthetic demo credentials and displays dashboard", async () => {
    const user = userEvent.setup();
    renderApp(["/login"]);

    await user.type(screen.getByLabelText(/Email address/i), "maya.patel@example.com");
    await user.type(screen.getByLabelText(/Password/i), "demo1234");
    await user.click(screen.getByRole("button", { name: /^Sign in$/i }));

    await waitFor(() => expect(screen.getByRole("heading", { name: /Hello, Maya/i })).toBeInTheDocument());
    expect(await screen.findByText(/Upcoming visits/i)).toBeInTheDocument();
  });
});
