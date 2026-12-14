import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Holiday from "./Holiday";

const api = vi.hoisted(() => ({ createHolidayRoom: vi.fn(), joinHolidayRoom: vi.fn() }));
const roomSocket = vi.hoisted(() => vi.fn());
vi.mock("./api", () => api);
vi.mock("./useRoomSocket", () => ({ useRoomSocket: roomSocket }));

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
  window.history.replaceState(null, "", "/");
});

describe("holiday entry", () => {
  it("resumes the saved player when a code is typed manually", () => {
    window.history.replaceState(null, "", "/holiday");
    const token = "x".repeat(32);
    localStorage.setItem("team-arcade:holiday:player:ABCDE", JSON.stringify({
      roomCode: "ABCDE", playerId: "old-player", sessionToken: token
    }));
    localStorage.setItem("team-arcade:holiday:stage:ABCDE", JSON.stringify({
      roomCode: "ABCDE", playerId: "stage", sessionToken: "s".repeat(32)
    }));
    roomSocket.mockReturnValue({ status: "connecting" });
    render(<Holiday />);

    fireEvent.change(screen.getByRole("textbox", { name: "Your name" }), { target: { value: "Different name" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Room code" }), { target: { value: "abcde" } });
    fireEvent.click(screen.getByRole("button", { name: "Resume saved seat" }));

    expect(roomSocket).toHaveBeenCalledWith("ABCDE", token, true, true);
    expect(window.location.search).toBe("?room=ABCDE");
    expect(api.joinHolidayRoom).not.toHaveBeenCalled();
  });
});
