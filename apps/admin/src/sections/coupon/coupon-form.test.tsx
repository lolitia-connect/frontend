// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import CouponForm from "./coupon-form";

vi.mock("@/stores/subscribe", () => ({
  useSubscribe: () => ({ subscribes: [] }),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (_key: string, fallback: string) => fallback }),
}));

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("submits the selected local registration time as epoch milliseconds", async () => {
  const onSubmit = vi.fn().mockResolvedValue(true);
  render(
    <CouponForm onSubmit={onSubmit} title="Create coupon" trigger="Create" />
  );
  fireEvent.click(screen.getByRole("button", { name: "Create" }));
  const cutoff = await screen.findByLabelText("Registration Cutoff");
  const localTime = "2025-12-01T09:30:15.250";
  fireEvent.change(screen.getByLabelText("Name"), {
    target: { value: "Loyalty offer" },
  });
  fireEvent.change(cutoff, { target: { value: localTime } });
  fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
  await waitFor(() =>
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        registration_cutoff: new Date(localTime).getTime(),
      })
    )
  );
});

it("loads the saved cutoff and sends zero when it is cleared", async () => {
  const onSubmit = vi.fn().mockResolvedValue(true);
  const localTime = "2025-12-01T09:30:15.250";
  render(
    <CouponForm
      initialValues={{
        name: "Loyalty offer",
        type: 1,
        registration_cutoff: new Date(localTime).getTime(),
      }}
      onSubmit={onSubmit}
      title="Edit coupon"
      trigger="Edit"
    />
  );
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  const cutoff = await screen.findByLabelText<HTMLInputElement>(
    "Registration Cutoff"
  );
  expect(cutoff.value).toBe(localTime);
  fireEvent.click(screen.getByRole("button", { name: "Clear" }));
  expect(cutoff.value).toBe("");
  fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
  await waitFor(() =>
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        registration_cutoff: 0,
      })
    )
  );
});
