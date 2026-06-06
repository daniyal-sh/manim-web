import { DefaultSectionType, type RenderFrame, type Scene } from "@manim-web/core";
import { AudioBufferSource, BufferTarget, CanvasSource, Mp4OutputFormat, Output, QUALITY_HIGH, WebMOutputFormat, type AudioCodec } from "mediabunny";

export interface FrameExportOptions {
  start?: number;
  end?: number;
  frameRate?: number;
  includePartialFrame?: boolean;
}

export type VideoExportFormat = "mp4" | "webm";

export interface VideoExportOptions extends FrameExportOptions {
  format?: VideoExportFormat;
  codec?: "avc" | "vp8" | "vp9";
  bitrate?: number;
  keyFrameInterval?: number;
  audio?: boolean | AudioExportOptions;
  onProgress?: (progress: VideoExportProgress) => void;
}

export interface AudioExportOptions {
  include?: boolean;
  codec?: AudioCodec;
  bitrate?: number;
  sampleRate?: number;
  channels?: number;
  loadAudioBuffer?: AudioBufferLoader;
}

export type AudioBufferLoader = (src: string) => Promise<AudioBuffer> | AudioBuffer;

export interface VideoExportProgress {
  frameIndex: number;
  frameCount: number;
  time: number;
}

export interface VideoExportResult {
  blob: Blob;
  mimeType: string;
  manifest: SceneExportManifest;
}

export interface CueExportManifest {
  range: { start: number; end: number };
  sections: Scene["sections"];
  sounds: Scene["sounds"];
  subcaptions: Scene["subcaptions"];
}

export interface PngFrame {
  index: number;
  time: number;
  filename: string;
  blob: Blob;
}

export interface FrameSample {
  index: number;
  time: number;
}

export interface NamedFrameSample extends FrameSample {
  filename: string;
}

export interface NormalizedFrameRange {
  start: number;
  end: number;
  frameRate: number;
  duration: number;
  frameCount: number;
}

export interface SectionExport {
  name: string;
  index: number;
  section: Scene["sections"][number];
  range: { start: number; end: number };
  manifest: SceneExportManifest;
  frames: RenderFrame[];
}

export interface SectionExportRange {
  section: Scene["sections"][number];
  index: number;
  start: number;
  end: number;
  duration: number;
}

export interface SceneFileWriterOptions extends VideoExportOptions {
  scene?: Scene;
  renderer?: CanvasFrameRenderer;
  writeToMovie?: boolean;
  write_to_movie?: boolean;
  movieFileExtension?: ".mp4" | ".webm";
  movie_file_extension?: ".mp4" | ".webm";
}

export interface SceneFileWriterResult {
  manifest: SceneExportManifest;
  frames: RenderFrame[];
  sections: SectionExport[];
  subcaptions: string;
  video?: VideoExportResult;
}

export class SceneFileWriter {
  readonly scene: Scene;
  readonly sceneName: string;
  readonly outputName: string;
  readonly sections: Scene["sections"];
  readonly partialMovieFiles: (string | null)[] = [];
  readonly cachedInvocations = new Set<string>();
  renderer: CanvasFrameRenderer | undefined;
  writeToMovie: boolean;
  movieFileExtension: ".mp4" | ".webm";
  frameCount = 0;
  private readonly streamedFrames: RenderFrame[] = [];
  private animationOpen = false;

  constructor(scene: Scene, sceneName?: string, options?: SceneFileWriterOptions);
  constructor(renderer: CanvasFrameRenderer, sceneName: string, options: SceneFileWriterOptions & { scene: Scene });
  constructor(sceneOrRenderer: Scene | CanvasFrameRenderer, sceneName = "Scene", options: SceneFileWriterOptions = {}) {
    const isScene = "frameAt" in sceneOrRenderer;
    this.scene = isScene ? sceneOrRenderer : options.scene!;
    if (!this.scene) throw new Error("SceneFileWriter requires a Scene.");
    this.renderer = isScene ? options.renderer : sceneOrRenderer;
    this.sceneName = sceneName;
    this.outputName = sceneName;
    this.writeToMovie = options.writeToMovie ?? options.write_to_movie ?? false;
    this.movieFileExtension = options.movieFileExtension ?? options.movie_file_extension ?? (options.format === "webm" ? ".webm" : ".mp4");
    if (this.scene.sections.length === 0) this.scene.nextSection("autocreated", { sectionType: DefaultSectionType.NORMAL });
    this.sections = this.scene.sections;
  }

  get partial_movie_files(): (string | null)[] {
    return this.partialMovieFiles;
  }

  get write_to_movie(): boolean {
    return this.writeToMovie;
  }

  set write_to_movie(value: boolean) {
    this.writeToMovie = value;
  }

  get movie_file_extension(): ".mp4" | ".webm" {
    return this.movieFileExtension;
  }

  set movie_file_extension(value: ".mp4" | ".webm") {
    this.movieFileExtension = value;
  }

  initOutputDirectories(sceneName = this.sceneName): string {
    return sceneName;
  }

  init_output_directories(sceneName = this.sceneName): string {
    return this.initOutputDirectories(sceneName);
  }

  initAudio(): this {
    return this;
  }

  init_audio(): this {
    return this.initAudio();
  }

  nextSection(name: string, type = DefaultSectionType.NORMAL, skipAnimations = false): this {
    this.scene.nextSection(name, type, skipAnimations);
    const section = this.sections.at(-1);
    if (section) section.video = `${this.outputName}_${this.sections.length - 1}${this.movieFileExtension}`;
    return this;
  }

  next_section(name: string, type = DefaultSectionType.NORMAL, skipAnimations = false): this {
    return this.nextSection(name, type, skipAnimations);
  }

  addPartialMovieFile(hashAnimation: string | null): string | null {
    const file = hashAnimation === null ? null : `${hashAnimation}${this.movieFileExtension}`;
    this.partialMovieFiles.push(file);
    this.sections.at(-1)?.partialMovieFiles.push(file);
    if (hashAnimation !== null) this.cachedInvocations.add(hashAnimation);
    return file;
  }

  add_partial_movie_file(hashAnimation: string | null): string | null {
    return this.addPartialMovieFile(hashAnimation);
  }

  isAlreadyCached(hashInvocation: string): boolean {
    return this.cachedInvocations.has(hashInvocation);
  }

  is_already_cached(hashInvocation: string): boolean {
    return this.isAlreadyCached(hashInvocation);
  }

  beginAnimation(_allowWrite = false): this {
    this.animationOpen = true;
    return this;
  }

  begin_animation(allowWrite = false): this {
    return this.beginAnimation(allowWrite);
  }

  writeFrame(frame: RenderFrame, numFrames = 1): this {
    for (let index = 0; index < numFrames; index += 1) {
      this.streamedFrames.push(structuredClone(frame));
      this.frameCount += 1;
    }
    return this;
  }

  write_frame(frame: RenderFrame, numFrames = 1): this {
    return this.writeFrame(frame, numFrames);
  }

  encodeAndWriteFrame(frame: RenderFrame, numFrames = 1): this {
    return this.writeFrame(frame, numFrames);
  }

  encode_and_write_frame(frame: RenderFrame, numFrames = 1): this {
    return this.encodeAndWriteFrame(frame, numFrames);
  }

  endAnimation(hashAnimation: string | null = null): this {
    if (this.animationOpen) this.addPartialMovieFile(hashAnimation);
    this.animationOpen = false;
    return this;
  }

  end_animation(hashAnimation: string | null = null): this {
    return this.endAnimation(hashAnimation);
  }

  closePartialMovieStream(): this {
    return this.endAnimation();
  }

  close_partial_movie_stream(): this {
    return this.closePartialMovieStream();
  }

  addSound(soundFile: string, time = this.scene.duration, gain = 1): this {
    this.scene.sounds.push({ src: soundFile, time, gain });
    return this;
  }

  add_sound(soundFile: string, time = this.scene.duration, gain = 1): this {
    return this.addSound(soundFile, time, gain);
  }

  cleanCache(): this {
    this.cachedInvocations.clear();
    return this;
  }

  clean_cache(): this {
    return this.cleanCache();
  }

  flushCacheDirectory(): this {
    this.partialMovieFiles.length = 0;
    for (const section of this.sections) section.partialMovieFiles.length = 0;
    return this.cleanCache();
  }

  flush_cache_directory(): this {
    return this.flushCacheDirectory();
  }

  finishLastSection(): this {
    this.scene.closeCurrentSection();
    const last = this.sections.at(-1);
    if (last?.isEmpty()) this.sections.pop();
    return this;
  }

  finish_last_section(): this {
    return this.finishLastSection();
  }

  combineToSectionVideos(options: FrameExportOptions = {}): SectionExport[] {
    return collectSectionExports(this.scene, options);
  }

  combine_to_section_videos(options: FrameExportOptions = {}): SectionExport[] {
    return this.combineToSectionVideos(options);
  }

  writeSubcaptionFile(options: FrameExportOptions = {}): string {
    return exportSubcaptionsSrt(this.scene, options);
  }

  write_subcaption_file(options: FrameExportOptions = {}): string {
    return this.writeSubcaptionFile(options);
  }

  async saveImage(renderer = this.renderer, options: FrameExportOptions = {}): Promise<Blob> {
    if (!renderer) throw new Error("SceneFileWriter.saveImage requires a canvas renderer.");
    const frames = await collectPngFrames(this.scene, renderer, { ...options, start: options.end ?? this.scene.duration, end: options.end ?? this.scene.duration });
    return frames[0]!;
  }

  save_image(renderer = this.renderer, options: FrameExportOptions = {}): Promise<Blob> {
    return this.saveImage(renderer, options);
  }

  outputImage(renderer = this.renderer, options: FrameExportOptions = {}): Promise<Blob> {
    return this.saveImage(renderer, options);
  }

  output_image(renderer = this.renderer, options: FrameExportOptions = {}): Promise<Blob> {
    return this.outputImage(renderer, options);
  }

  async finish(options: SceneFileWriterOptions = {}): Promise<SceneFileWriterResult> {
    const renderer = options.renderer ?? this.renderer;
    const format = options.format ?? (this.movieFileExtension === ".webm" ? "webm" : "mp4");
    const frameOptions = pickFrameOptions(options);
    const result: SceneFileWriterResult = {
      manifest: exportManifest(this.scene, frameOptions),
      frames: this.streamedFrames.length > 0 ? this.streamedFrames.map((frame) => structuredClone(frame)) : collectFrames(this.scene, frameOptions),
      sections: collectSectionExports(this.scene, frameOptions),
      subcaptions: exportSubcaptionsSrt(this.scene, frameOptions)
    };
    if ((options.writeToMovie ?? options.write_to_movie ?? this.writeToMovie) && renderer) {
      result.video = await exportVideo(this.scene, renderer, { ...options, format });
    }
    return result;
  }
}

export function collectFrames(scene: Scene, options: FrameExportOptions = {}): RenderFrame[] {
  return [...iterFrames(scene, options)].map((sample) => sample.frame);
}

export function* iterFrameSamples(scene: Scene, options: FrameExportOptions = {}): Generator<FrameSample> {
  const range = normalizeFrameRange(scene, options);
  for (let index = 0; index < range.frameCount; index += 1) {
    yield { index, time: range.start + index / range.frameRate };
  }
}

export function collectFrameSamples(scene: Scene, options: FrameExportOptions = {}): FrameSample[] {
  return [...iterFrameSamples(scene, options)];
}

export function* iterFrames(scene: Scene, options: FrameExportOptions = {}): Generator<{ index: number; time: number; frame: RenderFrame }> {
  for (const { index, time } of iterFrameSamples(scene, options)) {
    yield { index, time, frame: scene.frameAt(time) };
  }
}

export function supportsWebCodecs(): boolean {
  return typeof globalThis.VideoEncoder !== "undefined";
}

export function supportsAudioCodecs(): boolean {
  return typeof globalThis.AudioEncoder !== "undefined";
}

export interface SceneExportManifest {
  width: number;
  height: number;
  frameRate: number;
  duration: number;
  frameCount: number;
  sections: Scene["sections"];
  sounds: Scene["sounds"];
  subcaptions: Scene["subcaptions"];
  range: { start: number; end: number };
}

export interface FrameSequenceManifest {
  range: NormalizedFrameRange;
  frames: NamedFrameSample[];
}

export interface CanvasFrameRenderer {
  render(frame: RenderFrame): Promise<HTMLCanvasElement | OffscreenCanvas> | HTMLCanvasElement | OffscreenCanvas;
}

export function exportManifest(scene: Scene, options: FrameExportOptions = {}): SceneExportManifest {
  const { start, end, frameRate, duration, frameCount } = normalizeFrameRange(scene, options);
  return {
    width: scene.width,
    height: scene.height,
    frameRate,
    duration,
    frameCount,
    sections: collectRangedSections(scene, start, end),
    sounds: collectRangedSoundCues(scene, start, end),
    subcaptions: collectRangedSubcaptions(scene, start, end),
    range: { start, end }
  };
}

export function exportManifestJson(scene: Scene, options: FrameExportOptions & { pretty?: boolean } = {}): string {
  return JSON.stringify(exportManifest(scene, options), null, options.pretty ? 2 : 0);
}

export function exportCueManifest(scene: Scene, options: FrameExportOptions = {}): CueExportManifest {
  const manifest = exportManifest(scene, options);
  return {
    range: manifest.range,
    sections: manifest.sections,
    sounds: manifest.sounds,
    subcaptions: manifest.subcaptions
  };
}

export function exportCueManifestJson(scene: Scene, options: FrameExportOptions & { pretty?: boolean } = {}): string {
  return JSON.stringify(exportCueManifest(scene, options), null, options.pretty ? 2 : 0);
}

export function collectRangedSections(scene: Scene, start: number, end: number): Scene["sections"] {
  return trimSections(scene.getSections(true), start, end);
}

export function collectRangedSoundCues(scene: Scene, start: number, end: number): Scene["sounds"] {
  return scene.getSoundCuesInRange(start, end).map((sound) => ({ ...sound, time: sound.time - start }));
}

export function collectRangedSubcaptions(scene: Scene, start: number, end: number): Scene["subcaptions"] {
  return scene.getSubcaptionsInRange(start, end)
    .map((subcaption) => {
      const cueStart = Math.max(start, subcaption.start);
      const cueEnd = Math.min(end, subcaption.start + subcaption.duration);
      return {
        ...subcaption,
        start: cueStart - start,
        duration: Math.max(0, cueEnd - cueStart)
      };
    })
    .filter((subcaption) => subcaption.duration > 0);
}

export function collectSectionRanges(scene: Scene, options: FrameExportOptions = {}): SectionExportRange[] {
  const range = normalizeFrameRange(scene, options);
  return scene.getSections(true)
    .map((section, index) => {
      const sectionEnd = section.end ?? scene.duration;
      if (sectionEnd < range.start || section.start > range.end) return undefined;
      const start = Math.max(range.start, section.start);
      const end = Math.min(range.end, sectionEnd);
      return {
        section: section.copy(),
        index,
        start,
        end,
        duration: Math.max(0, end - start)
      };
    })
    .filter((sectionRange): sectionRange is SectionExportRange => sectionRange !== undefined);
}

export function frameFilename(index: number, options: { prefix?: string; pad?: number; extension?: string } = {}): string {
  const prefix = options.prefix ?? "frame";
  const pad = options.pad ?? 5;
  const extension = normalizeExtension(options.extension ?? "png");
  return `${prefix}-${String(index).padStart(pad, "0")}.${extension}`;
}

export function collectNamedFrameSamples(scene: Scene, options: FrameExportOptions & { prefix?: string; pad?: number; extension?: string } = {}): NamedFrameSample[] {
  return collectFrameSamples(scene, options).map((sample) => ({
    ...sample,
    filename: frameFilename(sample.index, options)
  }));
}

export function exportFrameSequenceManifest(scene: Scene, options: FrameExportOptions & { prefix?: string; pad?: number; extension?: string } = {}): FrameSequenceManifest {
  return {
    range: normalizeFrameRange(scene, options),
    frames: collectNamedFrameSamples(scene, options)
  };
}

export function exportFrameSequenceManifestJson(scene: Scene, options: FrameExportOptions & { prefix?: string; pad?: number; extension?: string; pretty?: boolean } = {}): string {
  return JSON.stringify(exportFrameSequenceManifest(scene, options), null, options.pretty ? 2 : 0);
}

export function collectSectionExports(scene: Scene, options: FrameExportOptions = {}): SectionExport[] {
  return collectSectionRanges(scene, options).map((sectionRange) => {
    const sectionOptions = { ...options, start: sectionRange.start, end: sectionRange.end };
    return {
      name: sectionRange.section.name,
      index: sectionRange.index,
      section: sectionRange.section.copy(),
      range: { start: sectionRange.start, end: sectionRange.end },
      manifest: exportManifest(scene, sectionOptions),
      frames: collectFrames(scene, sectionOptions)
    };
  });
}

export async function collectPngFrames(scene: Scene, renderer: CanvasFrameRenderer, options: FrameExportOptions = {}): Promise<Blob[]> {
  const pngs: Blob[] = [];
  for (const { frame } of iterFrames(scene, options)) {
    const canvas = await renderer.render(frame);
    pngs.push(await canvasToPng(canvas));
  }
  return pngs;
}

export async function collectPngSequence(scene: Scene, renderer: CanvasFrameRenderer, options: FrameExportOptions & { prefix?: string; pad?: number; extension?: string } = {}): Promise<PngFrame[]> {
  const frames: PngFrame[] = [];
  for (const { index, time, frame } of iterFrames(scene, options)) {
    const canvas = await renderer.render(frame);
    frames.push({
      index,
      time,
      filename: frameFilename(index, options),
      blob: await canvasToPng(canvas)
    });
  }
  return frames;
}

export function exportSubcaptionsVtt(scene: Scene, options: FrameExportOptions = {}): string {
  const manifest = exportManifest(scene, options);
  const cues = manifest.subcaptions.map((caption, index) => {
    const start = formatVttTime(caption.start);
    const end = formatVttTime(caption.start + caption.duration);
    return `${index + 1}\n${start} --> ${end}\n${caption.text}`;
  });
  return `WEBVTT\n\n${cues.join("\n\n")}${cues.length > 0 ? "\n" : ""}`;
}

export function exportSubcaptionsSrt(scene: Scene, options: FrameExportOptions = {}): string {
  const manifest = exportManifest(scene, options);
  const cues = manifest.subcaptions.map((caption, index) => {
    const start = formatSrtTime(caption.start);
    const end = formatSrtTime(caption.start + caption.duration);
    return `${index + 1}\n${start} --> ${end}\n${caption.text}`;
  });
  return `${cues.join("\n\n")}${cues.length > 0 ? "\n" : ""}`;
}

export function exportSectionsVtt(scene: Scene, options: FrameExportOptions = {}): string {
  const manifest = exportManifest(scene, options);
  const cues = manifest.sections.map((section, index) => {
    const start = formatVttTime(section.start);
    const end = formatVttTime(section.end ?? manifest.duration);
    return `${index + 1}\n${start} --> ${end}\n${section.name}`;
  });
  return `WEBVTT\nKind: chapters\n\n${cues.join("\n\n")}${cues.length > 0 ? "\n" : ""}`;
}

export async function exportVideo(scene: Scene, renderer: CanvasFrameRenderer, options: VideoExportOptions = {}): Promise<VideoExportResult> {
  if (!supportsWebCodecs()) {
    throw new Error("WebCodecs VideoEncoder is unavailable. Use PNG frame export or the planned export-server plugin.");
  }
  const manifest = exportManifest(scene, options);
  const frames = collectFrames(scene, options);
  const audioOptions = normalizeAudioOptions(options.audio);
  const audioBuffer = audioOptions.include && manifest.sounds.length > 0 ? await mixSceneAudio(scene, buildAudioMixOptions(options, audioOptions)) : null;
  const target = new BufferTarget();
  const output = new Output({
    format: options.format === "webm" ? new WebMOutputFormat() : new Mp4OutputFormat(),
    target
  });
  const firstCanvas = await renderer.render(frames[0]!);
  const canvas = normalizeCanvas(firstCanvas, scene.width, scene.height);
  const source = new CanvasSource(canvas, {
    codec: options.codec ?? (options.format === "webm" ? "vp9" : "avc"),
    bitrate: options.bitrate ?? QUALITY_HIGH,
    keyFrameInterval: options.keyFrameInterval ?? 2
  });
  output.addVideoTrack(source);
  if (audioBuffer) {
    if (!supportsAudioCodecs()) throw new Error("WebCodecs AudioEncoder is unavailable. Export without audio or use the export-server plugin.");
    const audioSource = new AudioBufferSource({
      codec: audioOptions.codec ?? (options.format === "webm" ? "opus" : "aac"),
      bitrate: audioOptions.bitrate ?? 128_000,
      transform: {
        sampleRate: audioOptions.sampleRate ?? audioBuffer.sampleRate,
        numberOfChannels: audioOptions.channels ?? audioBuffer.numberOfChannels
      }
    });
    output.addAudioTrack(audioSource);
    await output.start();
    await audioSource.add(audioBuffer);
  } else {
    await output.start();
  }

  for (let index = 0; index < frames.length; index += 1) {
    const frame = frames[index]!;
    if (index > 0) copyCanvas(await renderer.render(frame), canvas);
    const timestamp = index / manifest.frameRate;
    const duration = 1 / manifest.frameRate;
    await source.add(timestamp, duration);
    options.onProgress?.({ frameIndex: index, frameCount: frames.length, time: frame.time });
  }

  await output.finalize();
  const buffer = target.buffer;
  if (!buffer) throw new Error("Video export completed without producing a buffer.");
  const mimeType = await output.getMimeType();
  return { blob: new Blob([buffer], { type: mimeType }), mimeType, manifest };
}

export async function mixSceneAudio(scene: Scene, options: FrameExportOptions & AudioExportOptions = {}): Promise<AudioBuffer | null> {
  const manifest = exportManifest(scene, options);
  if (manifest.sounds.length === 0 || manifest.duration <= 0) return null;
  const loadAudioBuffer = options.loadAudioBuffer ?? decodeAudioAsset;
  const decoded = await Promise.all(manifest.sounds.map(async (sound) => ({ sound, buffer: await loadAudioBuffer(sound.src) })));
  const sampleRate = options.sampleRate ?? decoded[0]?.buffer.sampleRate ?? 48_000;
  const channels = Math.max(1, options.channels ?? Math.min(2, Math.max(...decoded.map(({ buffer }) => buffer.numberOfChannels), 1)));
  const length = Math.max(1, Math.ceil(manifest.duration * sampleRate));
  const output = createEmptyAudioBuffer({ length, numberOfChannels: channels, sampleRate });

  for (const { sound, buffer } of decoded) {
    const startFrame = Math.round(sound.time * sampleRate);
    if (startFrame >= output.length) continue;
    for (let channel = 0; channel < channels; channel += 1) {
      const target = output.getChannelData(channel);
      const source = buffer.getChannelData(Math.min(channel, buffer.numberOfChannels - 1));
      const available = Math.min(target.length - startFrame, Math.ceil(buffer.duration * sampleRate));
      for (let frame = 0; frame < available; frame += 1) {
        const sourceFrame = buffer.sampleRate === sampleRate ? frame : Math.min(source.length - 1, Math.floor((frame / sampleRate) * buffer.sampleRate));
        target[startFrame + frame] = clampAudioSample(target[startFrame + frame]! + source[sourceFrame]! * sound.gain);
      }
    }
  }

  return output;
}

export function normalizeFrameRange(scene: Scene, options: FrameExportOptions = {}): NormalizedFrameRange {
  const frameRate = Math.max(1e-9, options.frameRate ?? scene.frameRate);
  const rawStart = options.start ?? 0;
  const rawEnd = options.end ?? scene.duration;
  const start = Math.max(0, Math.min(rawStart, scene.duration));
  const end = Math.max(start, Math.min(rawEnd, scene.duration));
  const duration = Math.max(0, end - start);
  return {
    start,
    end,
    frameRate,
    duration,
    frameCount: frameCountForDuration(duration, frameRate, options.includePartialFrame)
  };
}

function frameCountForDuration(duration: number, frameRate: number, includePartialFrame = true): number {
  const raw = duration * frameRate;
  return Math.max(1, includePartialFrame ? Math.ceil(raw) : Math.floor(raw));
}

function normalizeExtension(extension: string): string {
  return extension.startsWith(".") ? extension.slice(1) : extension;
}

function trimSections(sections: Scene["sections"], start: number, end: number): Scene["sections"] {
  return sections
    .filter((section) => (section.end ?? end) >= start && section.start <= end)
    .map((section) => section.copy({
      start: Math.max(0, section.start - start),
      ...(section.end === undefined ? {} : { end: Math.max(0, Math.min(section.end, end) - start) })
    }));
}

function formatVttTime(time: number): string {
  const totalMs = Math.max(0, Math.round(time * 1000));
  const hours = Math.floor(totalMs / 3_600_000);
  const minutes = Math.floor((totalMs % 3_600_000) / 60_000);
  const seconds = Math.floor((totalMs % 60_000) / 1000);
  const millis = totalMs % 1000;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(millis).padStart(3, "0")}`;
}

function formatSrtTime(time: number): string {
  return formatVttTime(time).replace(".", ",");
}

async function canvasToPng(canvas: HTMLCanvasElement | OffscreenCanvas): Promise<Blob> {
  if ("convertToBlob" in canvas) return canvas.convertToBlob({ type: "image/png" });
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Canvas failed to produce a PNG blob."))), "image/png");
  });
}

function normalizeCanvas(source: HTMLCanvasElement | OffscreenCanvas, width: number, height: number): HTMLCanvasElement | OffscreenCanvas {
  if (source.width === width && source.height === height) return source;
  const canvas = createCanvas(width, height);
  copyCanvas(source, canvas);
  return canvas;
}

function createCanvas(width: number, height: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(width, height);
  if (typeof document === "undefined") throw new Error("No browser canvas implementation is available for video export.");
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function copyCanvas(source: HTMLCanvasElement | OffscreenCanvas, target: HTMLCanvasElement | OffscreenCanvas): void {
  if (source === target) return;
  const context = target.getContext("2d");
  if (!context) throw new Error("Unable to acquire a 2D context for video export.");
  context.clearRect(0, 0, target.width, target.height);
  context.drawImage(source, 0, 0, target.width, target.height);
}

function normalizeAudioOptions(audio: VideoExportOptions["audio"]): AudioExportOptions & { include: boolean } {
  if (audio === true) return { include: true };
  if (!audio) return { include: false };
  return { ...audio, include: audio.include ?? true };
}

async function decodeAudioAsset(src: string): Promise<AudioBuffer> {
  if (typeof fetch === "undefined") throw new Error("Audio export requires fetch or a custom loadAudioBuffer callback.");
  const response = await fetch(src);
  if (!response.ok) throw new Error(`Unable to fetch audio asset ${src}: ${response.status} ${response.statusText}`);
  const bytes = await response.arrayBuffer();
  const AudioContextCtor = globalThis.AudioContext ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) throw new Error("Audio export requires AudioContext or a custom loadAudioBuffer callback.");
  const context = new AudioContextCtor();
  try {
    return await context.decodeAudioData(bytes.slice(0));
  } finally {
    await context.close?.();
  }
}

interface ConcreteAudioBufferOptions {
  length: number;
  numberOfChannels: number;
  sampleRate: number;
}

function createEmptyAudioBuffer(options: ConcreteAudioBufferOptions): AudioBuffer {
  if (typeof AudioBuffer !== "undefined") return new AudioBuffer(options);
  const AudioContextCtor = globalThis.AudioContext ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) throw new Error("Audio export requires AudioBuffer/AudioContext or a custom browser runtime.");
  const context = new AudioContextCtor({ sampleRate: options.sampleRate });
  try {
    return context.createBuffer(options.numberOfChannels, options.length, options.sampleRate);
  } finally {
    void context.close?.();
  }
}

function clampAudioSample(value: number): number {
  return Math.max(-1, Math.min(1, value));
}

function buildAudioMixOptions(videoOptions: VideoExportOptions, audioOptions: AudioExportOptions): FrameExportOptions & AudioExportOptions {
  const options: FrameExportOptions & AudioExportOptions = {};
  if (videoOptions.start !== undefined) options.start = videoOptions.start;
  if (videoOptions.end !== undefined) options.end = videoOptions.end;
  if (videoOptions.frameRate !== undefined) options.frameRate = videoOptions.frameRate;
  if (videoOptions.includePartialFrame !== undefined) options.includePartialFrame = videoOptions.includePartialFrame;
  if (audioOptions.include !== undefined) options.include = audioOptions.include;
  if (audioOptions.codec !== undefined) options.codec = audioOptions.codec;
  if (audioOptions.bitrate !== undefined) options.bitrate = audioOptions.bitrate;
  if (audioOptions.sampleRate !== undefined) options.sampleRate = audioOptions.sampleRate;
  if (audioOptions.channels !== undefined) options.channels = audioOptions.channels;
  if (audioOptions.loadAudioBuffer !== undefined) options.loadAudioBuffer = audioOptions.loadAudioBuffer;
  return options;
}

function pickFrameOptions(options: FrameExportOptions): FrameExportOptions {
  return {
    ...(options.start !== undefined ? { start: options.start } : {}),
    ...(options.end !== undefined ? { end: options.end } : {}),
    ...(options.frameRate !== undefined ? { frameRate: options.frameRate } : {}),
    ...(options.includePartialFrame !== undefined ? { includePartialFrame: options.includePartialFrame } : {})
  };
}
