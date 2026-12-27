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
      <ShmsProvider role="SUPER_ADMIN" mode="demo">
        <ToastProvider>
          <MemoryRouter initialEntries={initialEntries}>
            <App />
          </MemoryRouter>
        </ToastProvider>
      </ShmsProvider>
    </QueryClientProvider>
  );
}

describe("Super Admin Web Portal", () => {
  it("guards admin dashboard behind authentication", async () => {
    renderApp(["/dashboard"]);
    await waitFor(() => expect(screen.getByRole("heading", { name: /Administration sign in/i })).toBeInTheDocument());
  });

  it("signs in Super Admin and renders operations overview", async () => {
    const user = userEvent.setup();
    renderApp(["/login"]);

    await user.type(screen.getByLabelText(/Admin email/i), "admin@carepoint.example");
    await user.type(screen.getByLabelText(/Password/i), "demo1234");
    await user.click(screen.getByRole("button", { name: /Sign in to Admin Console/i }));

    await waitFor(() => expect(screen.getByRole("heading", { name: /Operations Overview/i })).toBeInTheDocument());
    expect(await screen.findByRole("heading", { name: /Pending leave requests/i })).toBeInTheDocument();
  });
});
