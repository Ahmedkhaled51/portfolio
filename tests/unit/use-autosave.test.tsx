// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAutosave } from "@/hooks/use-autosave";

describe("useAutosave", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("saves once after 10 s when enabled", async () => {
    const save = vi.fn().mockResolvedValue({ ok: true, data: null });
    const { result } = renderHook(() => useAutosave({ enabled: true, save }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(9_999);
    });
    expect(save).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(save).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe("saved");
    expect(result.current.lastSavedAt).toBeInstanceOf(Date);
  });

  it("never saves when disabled", async () => {
    const save = vi.fn().mockResolvedValue({ ok: true, data: null });
    renderHook(() => useAutosave({ enabled: false, save }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(save).not.toHaveBeenCalled();
  });

  it("stops after UNAUTHORIZED and reports it", async () => {
    const save = vi.fn().mockResolvedValue({ ok: false, error: "UNAUTHORIZED" });
    const { result } = renderHook(() => useAutosave({ enabled: true, save }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(40_000);
    });
    expect(save).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe("unauthorized");
  });
});
