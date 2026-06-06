import type { Scene, SceneSection } from "@manim-web/core";
import { PixiSceneRenderer } from "@manim-web/render-pixi";

export interface PreviewControllerOptions {
  loop?: boolean;
  autoplay?: boolean;
  speed?: number;
  range?: PreviewRange;
  onFrame?: (state: PreviewState) => void;
}

export interface PreviewRange {
  start: number;
  end: number;
}

export interface PreviewMarker {
  name: string;
  time: number;
}

export interface PreviewState {
  playing: boolean;
  time: number;
  duration: number;
  speed: number;
  loop: boolean;
  frameIndex: number;
  frameCount: number;
  range?: PreviewRange;
  section?: string;
  marker?: string;
}

export interface PreviewSectionRange {
  section: SceneSection;
  index: number;
  start: number;
  end: number;
  duration: number;
}

export class PreviewController {
  private raf = 0;
  private startedAt = 0;
  private pausedAt = 0;
  private playing = false;
  private speed: number;
  private loop: boolean;
  private range: PreviewRange | undefined;
  private readonly markers: PreviewMarker[] = [];
  private readonly listeners = new Set<(state: PreviewState) => void>();

  constructor(
    readonly scene: Scene,
    readonly renderer: PixiSceneRenderer,
    readonly options: PreviewControllerOptions = {}
  ) {
    this.speed = options.speed ?? 1;
    this.loop = options.loop ?? false;
    if (options.range) this.range = this.normalizeRange(options.range.start, options.range.end);
  }

  async mount(target: HTMLElement): Promise<this> {
    await this.renderer.mount(target);
    this.renderer.render(this.scene.frameAt(0));
    if (this.options.autoplay ?? true) this.play();
    return this;
  }

  play(): void {
    if (this.playing) return;
    const active = this.activeRange;
    if (this.pausedAt < active.start || this.pausedAt >= active.end) this.pausedAt = active.start;
    this.playing = true;
    this.startedAt = performance.now() - ((this.pausedAt - active.start) / Math.max(this.speed, 1e-9)) * 1000;
    const tick = () => {
      if (!this.playing) return;
      const elapsed = ((performance.now() - this.startedAt) / 1000) * this.speed;
      const currentRange = this.activeRange;
      const span = Math.max(currentRange.end - currentRange.start, 0.001);
      const time = this.loop ? currentRange.start + (elapsed % span) : Math.min(currentRange.start + elapsed, currentRange.end);
      this.renderAt(time);
      if (!this.loop && currentRange.start + elapsed >= currentRange.end) {
        this.pause();
        return;
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  pause(): void {
    if (!this.playing) return;
    const active = this.activeRange;
    const elapsed = ((performance.now() - this.startedAt) / 1000) * this.speed;
    const span = Math.max(active.end - active.start, 0.001);
    this.pausedAt = this.loop ? active.start + (elapsed % span) : Math.min(active.start + elapsed, active.end);
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.emit();
  }

  toggle(): void {
    if (this.playing) this.pause();
    else this.play();
  }

  seek(time: number): void {
    const active = this.activeRange;
    this.pausedAt = Math.max(active.start, Math.min(time, active.end));
    if (this.playing) this.startedAt = performance.now() - ((this.pausedAt - active.start) / Math.max(this.speed, 1e-9)) * 1000;
    this.renderAt(this.pausedAt);
  }

  seekSceneTime(time: number): void {
    const next = Math.max(0, Math.min(time, this.scene.duration));
    this.pausedAt = next;
    if (this.playing) this.startedAt = performance.now() - ((this.pausedAt - this.activeRange.start) / Math.max(this.speed, 1e-9)) * 1000;
    this.renderAt(this.pausedAt);
  }

  seek_scene_time(time: number): void {
    this.seekSceneTime(time);
  }

  step(frames = 1): void {
    this.seek(this.pausedAt + frames / this.scene.frameRate);
  }

  stepFrames(frames = 1): void {
    this.step(frames);
  }

  step_frames(frames = 1): void {
    this.stepFrames(frames);
  }

  nextFrame(): void {
    this.step(1);
  }

  next_frame(): void {
    this.nextFrame();
  }

  previousFrame(): void {
    this.step(-1);
  }

  previous_frame(): void {
    this.previousFrame();
  }

  seekToFrame(frameIndex: number): void {
    const index = Math.max(0, Math.min(Math.round(frameIndex), this.frameCount - 1));
    this.seek(index / this.scene.frameRate);
  }

  seek_to_frame(frameIndex: number): void {
    this.seekToFrame(frameIndex);
  }

  seekToRangeFrame(frameIndex: number): void {
    const active = this.activeRange;
    const count = this.getRangeFrameCount(active);
    const index = Math.max(0, Math.min(Math.round(frameIndex), count - 1));
    this.seek(active.start + index / this.scene.frameRate);
  }

  seek_to_range_frame(frameIndex: number): void {
    this.seekToRangeFrame(frameIndex);
  }

  restart(): void {
    this.seek(this.activeRange.start);
    if (!this.playing) this.play();
  }

  setSpeed(speed: number): void {
    const currentTime = this.currentTime;
    this.speed = Math.max(0.001, speed);
    this.pausedAt = currentTime;
    if (this.playing) this.startedAt = performance.now() - ((this.pausedAt - this.activeRange.start) / this.speed) * 1000;
    this.emit();
  }

  set_speed(speed: number): void {
    this.setSpeed(speed);
  }

  setLoop(loop: boolean): void {
    this.loop = loop;
    if (!loop && this.currentTime >= this.scene.duration) this.seek(this.scene.duration);
    else this.emit();
  }

  set_loop(loop: boolean): void {
    this.setLoop(loop);
  }

  setPlaybackRange(start: number, end: number): void {
    this.range = this.normalizeRange(start, end);
    if (this.pausedAt < this.range.start || this.pausedAt > this.range.end) this.pausedAt = this.range.start;
    if (this.playing) this.startedAt = performance.now() - ((this.pausedAt - this.range.start) / Math.max(this.speed, 1e-9)) * 1000;
    this.renderAt(this.pausedAt);
  }

  set_playback_range(start: number, end: number): void {
    this.setPlaybackRange(start, end);
  }

  clearPlaybackRange(): void {
    this.range = undefined;
    this.emit();
  }

  clear_playback_range(): void {
    this.clearPlaybackRange();
  }

  getPlaybackRange(): PreviewRange | undefined {
    return this.range ? { ...this.range } : undefined;
  }

  get_playback_range(): PreviewRange | undefined {
    return this.getPlaybackRange();
  }

  addMarker(name: string, time = this.currentTime): void {
    const marker = { name, time: Math.max(0, Math.min(time, this.scene.duration)) };
    const existing = this.markers.findIndex((item) => item.name === name);
    if (existing >= 0) this.markers[existing] = marker;
    else this.markers.push(marker);
    this.markers.sort((a, b) => a.time - b.time || a.name.localeCompare(b.name));
    this.emit();
  }

  add_marker(name: string, time = this.currentTime): void {
    this.addMarker(name, time);
  }

  removeMarker(name: string): void {
    const index = this.markers.findIndex((marker) => marker.name === name);
    if (index >= 0) {
      this.markers.splice(index, 1);
      this.emit();
    }
  }

  remove_marker(name: string): void {
    this.removeMarker(name);
  }

  getMarkers(): PreviewMarker[] {
    return this.markers.map((marker) => ({ ...marker }));
  }

  get_markers(): PreviewMarker[] {
    return this.getMarkers();
  }

  jumpToMarker(name: string): void {
    const marker = this.markers.find((item) => item.name === name);
    if (marker) this.seekSceneTime(marker.time);
  }

  jump_to_marker(name: string): void {
    this.jumpToMarker(name);
  }

  nextMarker(): void {
    const marker = this.markers.find((item) => item.time > this.currentTime + 1e-9);
    if (marker) this.seekSceneTime(marker.time);
  }

  next_marker(): void {
    this.nextMarker();
  }

  previousMarker(): void {
    const marker = [...this.markers].reverse().find((item) => item.time < this.currentTime - 1e-9);
    if (marker) this.seekSceneTime(marker.time);
  }

  previous_marker(): void {
    this.previousMarker();
  }

  onFrame(listener: (state: PreviewState) => void): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => this.listeners.delete(listener);
  }

  on_frame(listener: (state: PreviewState) => void): () => void {
    return this.onFrame(listener);
  }

  get currentTime(): number {
    if (!this.playing) return this.pausedAt;
    const active = this.activeRange;
    const elapsed = ((performance.now() - this.startedAt) / 1000) * this.speed;
    const span = Math.max(active.end - active.start, 0.001);
    return this.loop ? active.start + (elapsed % span) : Math.min(active.start + elapsed, active.end);
  }

  get currentFrameIndex(): number {
    return Math.max(0, Math.min(Math.round(this.currentTime * this.scene.frameRate), this.frameCount - 1));
  }

  get current_frame_index(): number {
    return this.currentFrameIndex;
  }

  get frameCount(): number {
    return Math.max(1, Math.ceil(this.scene.duration * this.scene.frameRate));
  }

  get frame_count(): number {
    return this.frameCount;
  }

  getSpeed(): number {
    return this.speed;
  }

  get_speed(): number {
    return this.getSpeed();
  }

  getLoop(): boolean {
    return this.loop;
  }

  get_loop(): boolean {
    return this.getLoop();
  }

  isPlaying(): boolean {
    return this.playing;
  }

  is_playing(): boolean {
    return this.isPlaying();
  }

  isPaused(): boolean {
    return !this.playing;
  }

  is_paused(): boolean {
    return this.isPaused();
  }

  getActiveRange(): PreviewRange {
    return { ...this.activeRange };
  }

  get_active_range(): PreviewRange {
    return this.getActiveRange();
  }

  timeToFrameIndex(time: number): number {
    return Math.max(0, Math.min(Math.round(time * this.scene.frameRate), this.frameCount - 1));
  }

  time_to_frame_index(time: number): number {
    return this.timeToFrameIndex(time);
  }

  frameIndexToTime(frameIndex: number): number {
    const index = Math.max(0, Math.min(Math.round(frameIndex), this.frameCount - 1));
    return index / this.scene.frameRate;
  }

  frame_index_to_time(frameIndex: number): number {
    return this.frameIndexToTime(frameIndex);
  }

  getRangeFrameCount(range: PreviewRange = this.activeRange): number {
    const normalized = this.normalizeRange(range.start, range.end);
    return Math.max(1, Math.ceil((normalized.end - normalized.start) * this.scene.frameRate - 1e-9));
  }

  get_range_frame_count(range: PreviewRange = this.activeRange): number {
    return this.getRangeFrameCount(range);
  }

  getRangeFrameTime(frameIndex: number, range: PreviewRange = this.activeRange): number {
    const normalized = this.normalizeRange(range.start, range.end);
    const count = this.getRangeFrameCount(normalized);
    const index = Math.max(0, Math.min(Math.round(frameIndex), count - 1));
    return normalized.start + index / this.scene.frameRate;
  }

  get_range_frame_time(frameIndex: number, range: PreviewRange = this.activeRange): number {
    return this.getRangeFrameTime(frameIndex, range);
  }

  getRangeFrameTimes(range: PreviewRange = this.activeRange): number[] {
    const normalized = this.normalizeRange(range.start, range.end);
    return Array.from({ length: this.getRangeFrameCount(normalized) }, (_value, index) => normalized.start + index / this.scene.frameRate);
  }

  get_range_frame_times(range: PreviewRange = this.activeRange): number[] {
    return this.getRangeFrameTimes(range);
  }

  getCurrentSection(): string | undefined {
    return this.getCurrentSectionObject()?.name;
  }

  get_current_section(): string | undefined {
    return this.getCurrentSection();
  }

  getCurrentSectionObject(): SceneSection | undefined {
    return this.getSectionAtTime(this.currentTime);
  }

  get_current_section_object(): SceneSection | undefined {
    return this.getCurrentSectionObject();
  }

  getSections(): SceneSection[] {
    return this.scene.getSections(true);
  }

  get_sections(): SceneSection[] {
    return this.getSections();
  }

  getSectionNames(): string[] {
    return this.scene.getSectionNames();
  }

  get_section_names(): string[] {
    return this.getSectionNames();
  }

  getSectionRange(section: string | number): PreviewSectionRange | undefined {
    const sections = this.scene.getSections(true);
    const index = typeof section === "number" ? section : sections.findIndex((item) => item.name === section);
    const target = sections[index];
    if (!target) return undefined;
    const end = target.end ?? this.scene.duration;
    return { section: target.copy(), index, start: target.start, end, duration: Math.max(0, end - target.start) };
  }

  get_section_range(section: string | number): PreviewSectionRange | undefined {
    return this.getSectionRange(section);
  }

  getSectionRanges(): PreviewSectionRange[] {
    return this.scene.getSections(true).map((section, index) => {
      const end = section.end ?? this.scene.duration;
      return { section: section.copy(), index, start: section.start, end, duration: Math.max(0, end - section.start) };
    });
  }

  get_section_ranges(): PreviewSectionRange[] {
    return this.getSectionRanges();
  }

  getSectionAtTime(time: number): SceneSection | undefined {
    return this.scene.getSectionAtTime(time, true);
  }

  get_section_at_time(time: number): SceneSection | undefined {
    return this.getSectionAtTime(time);
  }

  setSectionPlaybackRange(section: string | number): void {
    const range = this.getSectionRange(section);
    if (range) this.setPlaybackRange(range.start, range.end);
  }

  set_section_playback_range(section: string | number): void {
    this.setSectionPlaybackRange(section);
  }

  jumpToSection(section: string | number): void {
    const range = this.getSectionRange(section);
    if (range) this.seek(range.start);
  }

  jump_to_section(section: string | number): void {
    this.jumpToSection(section);
  }

  nextSection(): void {
    const sections = this.getSections();
    const target = sections.find((section) => section.start > this.currentTime + 1e-9);
    if (target) this.seek(target.start);
    else this.seek(this.scene.duration);
  }

  next_section(): void {
    this.nextSection();
  }

  previousSection(): void {
    const sections = this.getSections();
    const target = [...sections].reverse().find((section) => section.start < this.currentTime - 1e-9);
    if (target) this.seek(target.start);
    else this.seek(0);
  }

  previous_section(): void {
    this.previousSection();
  }

  getState(): PreviewState {
    const section = this.getCurrentSection();
    const marker = this.getCurrentMarker();
    const state: PreviewState = {
      playing: this.playing,
      time: this.currentTime,
      duration: this.scene.duration,
      speed: this.speed,
      loop: this.loop,
      frameIndex: this.currentFrameIndex,
      frameCount: this.frameCount
    };
    if (this.range) state.range = { ...this.range };
    if (section !== undefined) state.section = section;
    if (marker !== undefined) state.marker = marker.name;
    return state;
  }

  get_state(): PreviewState {
    return this.getState();
  }

  destroy(): void {
    this.pause();
    this.renderer.destroy();
  }

  private renderAt(time: number): void {
    this.renderer.render(this.scene.frameAt(time));
    this.pausedAt = time;
    this.emit();
  }

  private get activeRange(): PreviewRange {
    return this.range ?? { start: 0, end: this.scene.duration };
  }

  private normalizeRange(start: number, end: number): PreviewRange {
    const a = Math.max(0, Math.min(start, this.scene.duration));
    const b = Math.max(0, Math.min(end, this.scene.duration));
    if (Math.abs(a - b) <= 1e-9) return { start: a, end: Math.min(this.scene.duration, a + 1 / this.scene.frameRate) };
    return { start: Math.min(a, b), end: Math.max(a, b) };
  }

  private getCurrentMarker(): PreviewMarker | undefined {
    const tolerance = 0.5 / this.scene.frameRate;
    return this.markers.find((marker) => Math.abs(marker.time - this.currentTime) <= tolerance);
  }

  private emit(): void {
    const state = this.getState();
    this.options.onFrame?.(state);
    for (const listener of this.listeners) listener(state);
  }
}

export async function previewScene(scene: Scene, target: HTMLElement, options: PreviewControllerOptions = {}) {
  const renderer = new PixiSceneRenderer({ width: scene.width, height: scene.height, background: scene.background });
  return new PreviewController(scene, renderer, options).mount(target);
}

export function createPreviewControls(controller: PreviewController, target: HTMLElement): HTMLElement {
  const root = document.createElement("div");
  root.style.display = "flex";
  root.style.gap = "8px";
  root.style.alignItems = "center";
  root.style.flexWrap = "wrap";

  const playButton = document.createElement("button");
  playButton.type = "button";
  playButton.textContent = "Play";
  playButton.addEventListener("click", () => controller.toggle());

  const prevButton = document.createElement("button");
  prevButton.type = "button";
  prevButton.textContent = "<";
  prevButton.title = "Previous frame";
  prevButton.addEventListener("click", () => controller.previousFrame());

  const nextButton = document.createElement("button");
  nextButton.type = "button";
  nextButton.textContent = ">";
  nextButton.title = "Next frame";
  nextButton.addEventListener("click", () => controller.nextFrame());

  const restartButton = document.createElement("button");
  restartButton.type = "button";
  restartButton.textContent = "Restart";
  restartButton.addEventListener("click", () => controller.restart());

  const prevSectionButton = document.createElement("button");
  prevSectionButton.type = "button";
  prevSectionButton.textContent = "<<";
  prevSectionButton.title = "Previous section";
  prevSectionButton.addEventListener("click", () => controller.previousSection());

  const nextSectionButton = document.createElement("button");
  nextSectionButton.type = "button";
  nextSectionButton.textContent = ">>";
  nextSectionButton.title = "Next section";
  nextSectionButton.addEventListener("click", () => controller.nextSection());

  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = String(controller.getPlaybackRange()?.start ?? 0);
  slider.max = String(controller.getPlaybackRange()?.end ?? controller.scene.duration);
  slider.step = String(1 / controller.scene.frameRate);
  slider.value = "0";
  slider.addEventListener("input", () => controller.seek(Number(slider.value)));

  const speed = document.createElement("select");
  for (const value of [0.25, 0.5, 1, 1.5, 2, 4]) {
    const option = document.createElement("option");
    option.value = String(value);
    option.textContent = `${value}x`;
    if (value === controller.getState().speed) option.selected = true;
    speed.append(option);
  }
  speed.addEventListener("change", () => controller.setSpeed(Number(speed.value)));

  const loopLabel = document.createElement("label");
  const loop = document.createElement("input");
  loop.type = "checkbox";
  loop.checked = controller.getState().loop;
  loop.addEventListener("change", () => controller.setLoop(loop.checked));
  loopLabel.append(loop, " Loop");

  const section = document.createElement("select");
  const sections = controller.getSectionRanges();
  for (const item of sections) {
    const option = document.createElement("option");
    option.value = String(item.index);
    option.textContent = item.section.name;
    option.title = `${item.start.toFixed(2)}-${item.end.toFixed(2)}`;
    section.append(option);
  }
  const sectionRangeLabel = document.createElement("label");
  const sectionRange = document.createElement("input");
  sectionRange.type = "checkbox";
  sectionRange.addEventListener("change", () => {
    if (sectionRange.checked) controller.setSectionPlaybackRange(Number(section.value));
    else controller.clearPlaybackRange();
  });
  sectionRangeLabel.append(sectionRange, " Section");
  section.addEventListener("change", () => {
    if (sectionRange.checked) controller.setSectionPlaybackRange(Number(section.value));
    else controller.jumpToSection(Number(section.value));
  });

  const time = document.createElement("span");

  controller.onFrame((state) => {
    playButton.textContent = state.playing ? "Pause" : "Play";
    slider.min = String(state.range?.start ?? 0);
    slider.max = String(state.range?.end ?? state.duration);
    slider.value = String(state.time);
    time.textContent = `${state.time.toFixed(2)} / ${state.duration.toFixed(2)} (${state.frameIndex + 1}/${state.frameCount})${state.marker ? ` @ ${state.marker}` : ""}`;
    const activeSection = sections.find((item) => item.section.name === state.section);
    if (activeSection) section.value = String(activeSection.index);
    sectionRange.checked = state.range !== undefined
      && activeSection !== undefined
      && Math.abs(state.range.start - activeSection.start) <= 1e-9
      && Math.abs(state.range.end - activeSection.end) <= 1e-9;
  });

  root.append(playButton, prevButton, nextButton, restartButton, prevSectionButton, nextSectionButton, slider, speed, loopLabel);
  if (sections.length > 0) root.append(section, sectionRangeLabel);
  root.append(time);
  target.append(root);
  return root;
}
