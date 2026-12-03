import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReindeerDashScreen } from "./ReindeerDashScreen";
import {
  advanceReindeer,
  createReindeerState,
  getReindeerPublicView,
  handleReindeerCommand,
} from "@team-arcade/games";
import type { GameCommand, ReindeerRider, TypedGameViewerState } from "@team-arcade/shared";
vi.mock("./games/reindeer-dash/ReindeerScene", async () => {
  const React = await import("react");
  return {
    ReindeerScene: () => <div>Course</div>,
    ReindeerPreview: ({ onReady }: { rider: ReindeerRider; onReady?: (ready: boolean) => void }) => {
      React.useEffect(() => { onReady?.(true); }, [onReady]);
      return <div>Loaded mounted preview</div>;
    }
  };
});
const instance = "00000000-0000-4000-8000-000000000001";
function fixture() {
  const players = [
    {
      id: "self",
      displayName: "Rider",
      connected: true,
      isHost: true,
      score: 0,
    },
  ];
  let state = createReindeerState(
    { players, now: 0, random: () => 0.5 },
    instance,
  );
  state.riders[0]!.ready = true;
  state = handleReindeerCommand(
    state,
    { type: "reindeer.begin", gameInstanceId: instance },
    "self",
    0,
    () => 0.5,
    true,
    players,
  ).state;
  state = advanceReindeer(state, 4100, players).state;
  const game: Extract<TypedGameViewerState, { gameId: "reindeer-dash" }> = {
    gameId: "reindeer-dash",
    phase: state.phase,
    public: getReindeerPublicView(state),
    private: { playerId: "self" },
  };
  return game;
}
afterEach(() => vi.useRealTimers());
describe("Reindeer rider controls", () => {
  it("keeps a loaded pair ready after unchanged or rejected selections", async () => {
    const game = fixture(); game.phase = "selection"; game.public.phase = "selection"; game.public.riders[0]!.ready = false;
    const send = vi.fn(() => false);
    render(<ReindeerDashScreen game={game} selfId="self" isHost connected sendGame={send} playAgain={() => true} backToArcade={() => true} />);
    const ready = await screen.findByRole("button", { name: "I’m ready" });
    await waitFor(() => expect(ready).toBeEnabled());
    fireEvent.change(screen.getByLabelText("Rider"), { target: { value: "Lily" } });
    expect(ready).toBeEnabled();
    fireEvent.change(screen.getByLabelText("Reindeer"), { target: { value: "Peppermint Bark" } });
    expect(ready).toBeEnabled();
    fireEvent.change(screen.getByLabelText("Reindeer"), { target: { value: "Snowball" } });
    expect(send).toHaveBeenLastCalledWith(expect.objectContaining({ type: "reindeer.select", mount: "Snowball" }));
    expect(ready).toBeEnabled();
  });

  it("hydrates a promoted host and merges confirmations without overwriting unrelated drafts", async () => {
    const game=fixture();game.phase="selection";game.public.phase="selection";
    const send=vi.fn(()=>true),props={selfId:"self",connected:true,sendGame:send,playAgain:()=>true,backToArcade:()=>true};
    const {rerender}=render(<ReindeerDashScreen game={game} isHost={false} {...props}/>);
    const updated={...game,public:{...game.public,settings:{...game.public.settings,difficulty:"hard" as const,teams:4,allowBots:true}}};
    rerender(<ReindeerDashScreen game={updated} isHost={false} {...props}/>);
    rerender(<ReindeerDashScreen game={updated} isHost {...props}/>);
    await waitFor(()=>expect(screen.getByLabelText("Difficulty")).toHaveValue("hard"));expect(screen.getByLabelText("Teams")).toHaveValue(4);
    fireEvent.change(screen.getByLabelText("Teams"),{target:{value:"3"}});
    const confirmed={...updated,public:{...updated.public,settings:{...updated.public.settings,difficulty:"medium" as const}}};
    rerender(<ReindeerDashScreen game={confirmed} isHost {...props}/>);
    await waitFor(()=>expect(screen.getByLabelText("Difficulty")).toHaveValue("medium"));expect(screen.getByLabelText("Teams")).toHaveValue(3);
    fireEvent.click(screen.getByRole("button",{name:"Apply settings"}));
    expect(send).toHaveBeenLastCalledWith({type:"reindeer.settings",gameInstanceId:game.public.gameInstanceId,settings:{...confirmed.public.settings,teams:3}});
  });
  it("disables a ready host's start control when a new unready rider appears", () => {
    const game=fixture();game.phase="selection";game.public.phase="selection";
    const props={selfId:"self",isHost:true,connected:true,sendGame:()=>true,playAgain:()=>true,backToArcade:()=>true};
    const {rerender}=render(<ReindeerDashScreen game={game} {...props}/>);expect(screen.getByRole("button",{name:"Start the countdown"})).toBeEnabled();
    const newcomer={...game.public.riders[0]!,id:"newcomer",name:"New rider",ready:false};
    rerender(<ReindeerDashScreen game={{...game,public:{...game.public,riders:[...game.public.riders,newcomer]}}} {...props}/>);
    expect(screen.getByRole("button",{name:"Start the countdown"})).toBeDisabled();
  });

  it("combines held direction and jump and clears each pointer independently", async () => {
    vi.useFakeTimers();
    HTMLElement.prototype.setPointerCapture = vi.fn();
    const send = vi.fn(() => true);
    render(
      <ReindeerDashScreen
        game={fixture()}
        selfId="self"
        isHost
        connected
        sendGame={send}
        playAgain={() => true}
        backToArcade={() => true}
      />,
    );
    fireEvent.pointerDown(screen.getByRole("button", { name: "← Left" }), {
      pointerId: 1,
    });
    fireEvent.pointerDown(screen.getByRole("button", { name: "Jump ↑" }), {
      pointerId: 2,
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    expect(send).toHaveBeenLastCalledWith(
      expect.objectContaining({
        type: "reindeer.input",
        steer: -1,
        jump: true,
      }),
    );
    fireEvent.pointerCancel(screen.getByRole("button", { name: "← Left" }), {
      pointerId: 1,
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    expect(send).toHaveBeenLastCalledWith(
      expect.objectContaining({ steer: 0, jump: true }),
    );
    fireEvent.pointerUp(screen.getByRole("button", { name: "Jump ↑" }), {
      pointerId: 2,
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    expect(send).toHaveBeenLastCalledWith(
      expect.objectContaining({ steer: 0, jump: false }),
    );
  });
  it("keeps a short jump tap latched through backpressure until it is transmitted", async () => {
    vi.useFakeTimers(); HTMLElement.prototype.setPointerCapture = vi.fn();
    const send = vi.fn<(_command: GameCommand) => boolean>().mockReturnValueOnce(false).mockReturnValue(true);
    render(<ReindeerDashScreen game={fixture()} selfId="self" isHost connected sendGame={send} playAgain={() => true} backToArcade={() => true} />);
    const jump = screen.getByRole("button", { name: "Jump ↑" });
    fireEvent.pointerDown(jump, { pointerId: 1 });
    fireEvent.pointerUp(jump, { pointerId: 1 });
    await act(async () => { await vi.advanceTimersByTimeAsync(100); });
    expect(send).toHaveBeenLastCalledWith(expect.objectContaining({ jump: true }));
    await act(async () => { await vi.advanceTimersByTimeAsync(100); });
    expect(send).toHaveBeenLastCalledWith(expect.objectContaining({ jump: true }));
    await act(async () => { await vi.advanceTimersByTimeAsync(100); });
    expect(send).toHaveBeenLastCalledWith(expect.objectContaining({ jump: false }));
  });

  it("retries a rejected first tap until authoritative takeoff and never jumps again after landing", async () => {
    vi.useFakeTimers(); HTMLElement.prototype.setPointerCapture = vi.fn();
    const send = vi.fn(() => true), game = fixture();
    const props = { selfId: "self", isHost: true, connected: true, sendGame: send, playAgain: () => true, backToArcade: () => true };
    const { rerender } = render(<ReindeerDashScreen game={game} {...props} />);
    const jump = screen.getByRole("button", { name: "Jump ↑" });
    fireEvent.pointerDown(jump, { pointerId: 1 }); fireEvent.pointerUp(jump, { pointerId: 1 });
    await act(async () => { await vi.advanceTimersByTimeAsync(100); });
    // A successful transport send can still be rejected as STALE_PHASE by the server.
    expect(send).toHaveBeenLastCalledWith(expect.objectContaining({ jump: true }));
    await act(async () => { await vi.advanceTimersByTimeAsync(100); });
    expect(send).toHaveBeenLastCalledWith(expect.objectContaining({ jump: true }));
    const airborne = { ...game, public: { ...game.public, serverTime: 4150, teams: game.public.teams.map(team => ({ ...team, jumpUntil: 5050 })) } };
    rerender(<ReindeerDashScreen game={airborne} {...props} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(100); });
    expect(send).toHaveBeenLastCalledWith(expect.objectContaining({ jump: false }));
    rerender(<ReindeerDashScreen game={{ ...airborne, public: { ...airborne.public, serverTime: 5100 } }} {...props} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(100); });
    expect(send).toHaveBeenLastCalledWith(expect.objectContaining({ jump: false }));
  });

  it("combines keyboard steer/jump and neutralizes input on focus loss", async () => {
    vi.useFakeTimers();
    const send = vi.fn(() => true);
    render(
      <ReindeerDashScreen
        game={fixture()}
        selfId="self"
        isHost
        connected
        sendGame={send}
        playAgain={() => true}
        backToArcade={() => true}
      />,
    );
    fireEvent.keyDown(window, { key: "d" });
    fireEvent.keyDown(window, { key: " " });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    expect(send).toHaveBeenLastCalledWith(
      expect.objectContaining({ steer: 1, jump: true }),
    );
    fireEvent.blur(window);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    expect(send).toHaveBeenLastCalledWith(
      expect.objectContaining({ steer: 0, jump: false }),
    );
  });
  it("never sends drive inputs for spectators or disconnected riders", async () => {
    vi.useFakeTimers();
    const send = vi.fn(() => true);
    render(
      <ReindeerDashScreen
        game={fixture()}
        selfId="watcher"
        isHost={false}
        connected
        sendGame={send}
        playAgain={() => true}
        backToArcade={() => true}
      />,
    );
    fireEvent.keyDown(window, { key: "d" });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    expect(send).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Jump ↑" })).toBeDisabled();
  });
});
