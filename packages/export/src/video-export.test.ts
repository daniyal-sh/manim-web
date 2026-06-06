import { beforeEach, describe, expect, it, vi } from "vitest";
import { Scene, Square } from "@manim-web/core";

const addMock = vi.fn(async () => undefined);
const audioAddMock = vi.fn(async () => undefined);
const startMock = vi.fn(async () => undefined);
const finalizeMock = vi.fn(async () => undefined);
const getMimeTypeMock = vi.fn(async () => "video/mp4; codecs=avc1");
const addAudioTrackMock = vi.fn();

vi.mock("mediabunny", () => {
  class BufferTarget {
    buffer: ArrayBuffer | null = new Uint8Array([1, 2, 3]).buffer;
  }
  class CanvasSource {
    constructor(readonly canvas: unknown, readonly config: unknown) {}
    add = addMock;
  }
  class AudioBufferSource {
    constructor(readonly config: unknown) {}
    add = audioAddMock;
  }
  class Output {
    readonly target: BufferTarget;
    constructor(readonly options: { target: BufferTarget }) {
      this.target = options.target;
    }
    addVideoTrack = vi.fn();
    addAudioTrack = addAudioTrackMock;
    finalize = finalizeMock;
    getMimeType = getMimeTypeMock;
    start = startMock;
  }
  return {
    AudioBufferSource,
    BufferTarget,
    CanvasSource,
    Mp4OutputFormat: class {},
    Output,
    QUALITY_HIGH: 1_000_000,
    WebMOutputFormat: class {}
  };
});

describe("video export", () => {
  beforeEach(() => {
    addMock.mockClear();
    audioAddMock.mockClear();
    addAudioTrackMock.mockClear();
    startMock.mockClear();
    finalizeMock.mockClear();
    getMimeTypeMock.mockClear();
  });

  it("throws a helpful error when WebCodecs is unavailable", async () => {
    vi.stubGlobal("VideoEncoder", undefined);
    const { exportVideo } = await import("./index.js");

    await expect(exportVideo(new Scene(), fakeRenderer())).rejects.toThrow("WebCodecs VideoEncoder is unavailable");
    vi.unstubAllGlobals();
  });

  it("exports frames through Mediabunny when WebCodecs is available", async () => {
    vi.stubGlobal("VideoEncoder", class {});
    const { exportVideo } = await import("./index.js");
    const scene = new Scene({ frameRate: 2, width: 10, height: 10 }).add(new Square()).wait(1);
    const result = await exportVideo(scene, fakeRenderer(), { format: "mp4" });

    expect(result.blob.type).toBe("video/mp4; codecs=avc1");
    expect(result.manifest.frameCount).toBe(2);
    expect(addMock).toHaveBeenCalledTimes(2);
    expect(startMock).toHaveBeenCalled();
    expect(finalizeMock).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("mixes scene sounds into an optional video audio track", async () => {
    vi.stubGlobal("VideoEncoder", class {});
    vi.stubGlobal("AudioEncoder", class {});
    vi.stubGlobal("AudioBuffer", FakeAudioBuffer);
    const { exportVideo, mixSceneAudio } = await import("./index.js");
    const ping = fakeAudioBuffer([[0.5, 0.5]], 4);
    const pong = fakeAudioBuffer([[0.25, 0.25, 0.25, 0.25]], 4);
    const loadAudioBuffer = vi.fn((src: string) => (src === "ping.wav" ? ping : pong));
    const scene = new Scene({ frameRate: 2, width: 10, height: 10 })
      .add(new Square())
      .addSound("ping.wav", { gain: 0.5 })
      .wait(0.5)
      .addSound("pong.wav")
      .wait(0.5);

    const mixed = await mixSceneAudio(scene, { sampleRate: 4, channels: 1, loadAudioBuffer });
    const result = await exportVideo(scene, fakeRenderer(), { format: "mp4", audio: { sampleRate: 4, channels: 1, loadAudioBuffer } });

    expect(mixed?.getChannelData(0)).toEqual(new Float32Array([0.25, 0.25, 0.25, 0.25]));
    expect(addAudioTrackMock).toHaveBeenCalledTimes(1);
    expect(audioAddMock).toHaveBeenCalledTimes(1);
    expect(result.manifest.sounds).toEqual([
      { src: "ping.wav", time: 0, gain: 0.5 },
      { src: "pong.wav", time: 0.5, gain: 1 }
    ]);
    vi.unstubAllGlobals();
  });
});

function fakeRenderer() {
  return {
    render: vi.fn(async () => ({
      width: 10,
      height: 10,
      getContext: vi.fn(() => ({
        clearRect: vi.fn(),
        drawImage: vi.fn()
      })),
      toBlob: vi.fn()
    }))
  };
}

class FakeAudioBuffer {
  readonly duration: number;
  private readonly channels: Float32Array[];

  constructor(readonly options: AudioBufferOptions) {
    this.length = options.length;
    this.numberOfChannels = options.numberOfChannels;
    this.sampleRate = options.sampleRate;
    this.duration = this.length / this.sampleRate;
    this.channels = Array.from({ length: this.numberOfChannels }, () => new Float32Array(this.length));
  }

  readonly length: number;
  readonly numberOfChannels: number;
  readonly sampleRate: number;

  getChannelData(channel: number): Float32Array {
    return this.channels[channel]!;
  }
}

function fakeAudioBuffer(channels: number[][], sampleRate: number): AudioBuffer {
  const buffer = new FakeAudioBuffer({ length: channels[0]?.length ?? 0, numberOfChannels: channels.length, sampleRate });
  channels.forEach((samples, index) => buffer.getChannelData(index).set(samples));
  return buffer as unknown as AudioBuffer;
}
