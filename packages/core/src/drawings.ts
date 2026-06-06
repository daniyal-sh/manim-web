import { Animation, type AnimationContext, type AnimationOptions } from "./animation.js";
import { BLUE, WHITE, type Color } from "./color.js";
import { Mobject } from "./mobject.js";
import { Arc, Circle, Dot, Ellipse, Line, Polygon, RoundedRectangle } from "./shapes.js";
import { Text } from "./text.js";
import { type VectorLike } from "./vector.js";
import { VGroup, type VMobjectOptions } from "./vmobject.js";

export interface BubbleOptions extends VMobjectOptions {
  width?: number;
  height?: number;
  direction?: VectorLike;
  contentScaleFactor?: number;
  content_scale_factor?: number;
}

export class Bubble extends VGroup {
  readonly body: Mobject;
  readonly tail: Mobject;
  content: Mobject | undefined;
  readonly contentScaleFactor: number;

  constructor(body: Mobject, tail: Mobject, options: BubbleOptions = {}) {
    super(body, tail);
    this.body = body;
    this.tail = tail;
    this.contentScaleFactor = options.contentScaleFactor ?? options.content_scale_factor ?? 0.75;
  }

  addContent(content: Mobject | string): this {
    this.clearContent();
    const resolved = typeof content === "string" ? new Text(content, { fontSize: 32 }) : content;
    const box = this.body.getBoundingBox();
    const scale = Math.min(box.width / Math.max(resolved.getWidth(), 1e-12), box.height / Math.max(resolved.getHeight(), 1e-12)) * this.contentScaleFactor;
    if (Number.isFinite(scale) && scale < 1) resolved.scale(scale);
    resolved.moveTo(this.body.getCenter());
    this.content = resolved;
    this.add(resolved);
    return this;
  }

  add_content(content: Mobject | string): this {
    return this.addContent(content);
  }

  getBody(): Mobject {
    return this.body;
  }

  get_body(): Mobject {
    return this.getBody();
  }

  getTail(): Mobject {
    return this.tail;
  }

  get_tail(): Mobject {
    return this.getTail();
  }

  getContent(): Mobject | undefined {
    return this.content;
  }

  get_content(): Mobject | undefined {
    return this.getContent();
  }

  hasContent(): boolean {
    return this.content !== undefined;
  }

  has_content(): boolean {
    return this.hasContent();
  }

  getContentScaleFactor(): number {
    return this.contentScaleFactor;
  }

  get_content_scale_factor(): number {
    return this.getContentScaleFactor();
  }

  positionMobjectInside(content: Mobject): Mobject {
    return content.moveTo(this.body.getCenter());
  }

  position_mobject_inside(content: Mobject): Mobject {
    return this.positionMobjectInside(content);
  }

  resizeToContent(buff = 0.35): this {
    if (!this.content) return this;
    const contentBox = this.content.getBoundingBox();
    const bodyBox = this.body.getBoundingBox();
    this.body.stretchToFitWidth(contentBox.width + 2 * buff).stretchToFitHeight(contentBox.height + 2 * buff).moveTo(bodyBox.center);
    return this;
  }

  resize_to_content(buff = 0.35): this {
    return this.resizeToContent(buff);
  }

  pinTo(mobject: Mobject, direction: VectorLike = [1, 1, 0], buff = 0.2): this {
    return this.nextTo(mobject, direction, buff);
  }

  pin_to(mobject: Mobject, direction: VectorLike = [1, 1, 0], buff = 0.2): this {
    return this.pinTo(mobject, direction, buff);
  }

  clearContent(): this {
    if (this.content) this.remove(this.content);
    this.content = undefined;
    return this;
  }

  clear_content(): this {
    return this.clearContent();
  }

  override copy(): this {
    const clone = super.copy();
    const refs = clone as unknown as { body: Mobject; tail: Mobject; content: Mobject | undefined };
    refs.body = clone.submobjects[0]!;
    refs.tail = clone.submobjects[1]!;
    refs.content = this.content ? clone.submobjects[2] : undefined;
    return clone;
  }
}

export class SpeechBubble extends Bubble {
  constructor(options: BubbleOptions = {}) {
    const width = options.width ?? 4;
    const height = options.height ?? 2.4;
    const style = bubbleStyle(options);
    const body = new RoundedRectangle(width, height, Math.min(0.35, height / 4), style);
    const direction = options.direction ?? [-1, -1, 0];
    const sign = Math.sign(direction[0]) || -1;
    const tail = new Polygon([[0, 0, 0], [0.65 * sign, 0, 0], [0.18 * sign, -0.75, 0]], style).shift([sign * width * 0.28, -height / 2 + 0.03, 0]);
    super(body, tail, options);
  }
}

export class DoubleSpeechBubble extends Bubble {
  constructor(options: BubbleOptions = {}) {
    const width = options.width ?? 4.5;
    const height = options.height ?? 2.4;
    const style = bubbleStyle(options);
    const body = new RoundedRectangle(width, height, Math.min(0.35, height / 4), style);
    const tail = new VGroup(
      new Polygon([[0, 0, 0], [-0.65, 0, 0], [-0.18, -0.75, 0]], style).shift([-width * 0.28, -height / 2 + 0.03, 0]),
      new Polygon([[0, 0, 0], [0.65, 0, 0], [0.18, -0.75, 0]], style).shift([width * 0.28, -height / 2 + 0.03, 0])
    );
    super(body, tail, options);
  }
}

export class ThoughtBubble extends Bubble {
  constructor(options: BubbleOptions = {}) {
    const width = options.width ?? 4;
    const height = options.height ?? 2.5;
    const style = bubbleStyle(options);
    const body = new Ellipse(width, height, style);
    const direction = options.direction ?? [-1, -1, 0];
    const sign = Math.sign(direction[0]) || -1;
    const tail = new VGroup(
      new Circle(0.18, style).shift([sign * width * 0.3, -height * 0.57, 0]),
      new Circle(0.1, style).shift([sign * width * 0.42, -height * 0.76, 0])
    );
    super(body, tail, options);
  }
}

export interface ClockOptions extends VMobjectOptions {
  radius?: number;
  hour?: number;
  minute?: number;
  tickCount?: number;
  tick_count?: number;
}

export class Clock extends VGroup {
  readonly face: Circle;
  readonly ticks = new VGroup();
  readonly hourHand: Line;
  readonly minuteHand: Line;
  readonly centerDot: Dot;
  time = 0;
  private readonly radius: number;
  private readonly tickCount: number;

  constructor(options: ClockOptions = {}) {
    const radius = options.radius ?? 1.5;
    const style = { stroke: options.stroke ?? WHITE, strokeWidth: options.strokeWidth ?? options.stroke_width ?? 3 };
    const face = new Circle(radius, { ...options, fill: options.fill ?? null, ...style });
    const ticks = new VGroup();
    const count = options.tickCount ?? options.tick_count ?? 12;
    for (let index = 0; index < count; index += 1) {
      const angle = Math.PI / 2 - index / count * Math.PI * 2;
      ticks.add(new Line(
        [Math.cos(angle) * radius * 0.82, Math.sin(angle) * radius * 0.82, 0],
        [Math.cos(angle) * radius * 0.95, Math.sin(angle) * radius * 0.95, 0],
        { ...style, strokeWidth: index % Math.max(1, count / 4) === 0 ? 4 : 2 }
      ));
    }
    const hourHand = new Line([0, 0, 0], [0, radius * 0.52, 0], { stroke: options.stroke ?? WHITE, strokeWidth: 5 });
    const minuteHand = new Line([0, 0, 0], [0, radius * 0.76, 0], { stroke: options.stroke ?? WHITE, strokeWidth: 3 });
    const centerDot = new Dot([0, 0, 0], 0.06, options.stroke ?? WHITE);
    super(face, ticks, hourHand, minuteHand, centerDot);
    this.face = face;
    this.ticks = ticks;
    this.hourHand = hourHand;
    this.minuteHand = minuteHand;
    this.centerDot = centerDot;
    this.radius = radius;
    this.tickCount = count;
    this.setTime(options.hour ?? 12, options.minute ?? 0);
  }

  setTime(hour: number, minute = 0): this {
    this.time = ((hour % 12) + 12) % 12 + minute / 60;
    const center = this.face.getCenter();
    const radius = this.face.getRadius();
    const minuteAngle = Math.PI / 2 - (minute / 60) * Math.PI * 2;
    const hourAngle = Math.PI / 2 - (this.time / 12) * Math.PI * 2;
    this.hourHand.putStartAndEndOn(center, [center[0] + Math.cos(hourAngle) * radius * 0.52, center[1] + Math.sin(hourAngle) * radius * 0.52, center[2]]);
    this.minuteHand.putStartAndEndOn(center, [center[0] + Math.cos(minuteAngle) * radius * 0.76, center[1] + Math.sin(minuteAngle) * radius * 0.76, center[2]]);
    return this;
  }

  set_time(hour: number, minute = 0): this {
    return this.setTime(hour, minute);
  }

  getTime(): number {
    return this.time;
  }

  get_time(): number {
    return this.getTime();
  }

  getHour(): number {
    return Math.floor(this.time) || 12;
  }

  get_hour(): number {
    return this.getHour();
  }

  getMinute(): number {
    return Math.round((this.time % 1) * 60);
  }

  get_minute(): number {
    return this.getMinute();
  }

  getRadius(): number {
    return this.radius;
  }

  get_radius(): number {
    return this.getRadius();
  }

  getTickCount(): number {
    return this.tickCount;
  }

  get_tick_count(): number {
    return this.getTickCount();
  }

  getTicks(): Mobject[] {
    return [...this.ticks.submobjects];
  }

  get_ticks(): Mobject[] {
    return this.getTicks();
  }

  getHourHand(): Line {
    return this.hourHand;
  }

  get_hour_hand(): Line {
    return this.getHourHand();
  }

  getMinuteHand(): Line {
    return this.minuteHand;
  }

  get_minute_hand(): Line {
    return this.getMinuteHand();
  }

  getCenterDot(): Dot {
    return this.centerDot;
  }

  get_center_dot(): Dot {
    return this.getCenterDot();
  }

  override copy(): this {
    const clone = super.copy();
    const refs = clone as unknown as { face: Circle; ticks: VGroup; hourHand: Line; minuteHand: Line; centerDot: Dot };
    refs.face = clone.submobjects[0] as Circle;
    refs.ticks = clone.submobjects[1] as VGroup;
    refs.hourHand = clone.submobjects[2] as Line;
    refs.minuteHand = clone.submobjects[3] as Line;
    refs.centerDot = clone.submobjects[4] as Dot;
    return clone;
  }
}

export class ClockPassesTime extends Animation<Clock> {
  private startTime = 0;

  constructor(clock: Clock, readonly hoursPassed = 12, options: AnimationOptions = {}) {
    super(clock, options);
    this.startTime = clock.getTime();
  }

  override begin(context: AnimationContext): void {
    super.begin(context);
    this.startTime = this.mobject.getTime();
  }

  override interpolate(alpha: number): void {
    const time = this.startTime + this.hoursPassed * alpha;
    this.mobject.setTime(time, (time % 1) * 60);
  }

  override cloneFor(map: Map<string, Mobject>): Animation {
    return new ClockPassesTime((map.get(this.mobject.id) ?? this.mobject) as Clock, this.hoursPassed, {
      runTime: this.runTime,
      rateFunc: this.rateFunc
    });
  }

  getHoursPassed(): number {
    return this.hoursPassed;
  }

  get_hours_passed(): number {
    return this.getHoursPassed();
  }

  getStartTime(): number {
    return this.startTime;
  }

  get_start_time(): number {
    return this.getStartTime();
  }
}

export interface SpeedometerOptions extends VMobjectOptions {
  radius?: number;
  minVelocity?: number;
  min_velocity?: number;
  maxVelocity?: number;
  max_velocity?: number;
  tickCount?: number;
  tick_count?: number;
  needleColor?: Color;
  needle_color?: Color;
}

export class Speedometer extends VGroup {
  readonly arc: Arc;
  readonly ticks = new VGroup();
  readonly needle: Line;
  readonly centerDot: Dot;
  readonly minVelocity: number;
  readonly maxVelocity: number;
  readonly radius: number;
  readonly tickCount: number;
  velocity: number;

  constructor(options: SpeedometerOptions = {}) {
    const radius = options.radius ?? 1.6;
    const min = options.minVelocity ?? options.min_velocity ?? 0;
    const max = options.maxVelocity ?? options.max_velocity ?? 100;
    const arc = new Arc(radius, Math.PI, -Math.PI, { stroke: options.stroke ?? WHITE, strokeWidth: options.strokeWidth ?? options.stroke_width ?? 4 });
    const ticks = new VGroup();
    const count = options.tickCount ?? options.tick_count ?? 10;
    for (let index = 0; index <= count; index += 1) {
      const angle = Math.PI - index / count * Math.PI;
      ticks.add(new Line(
        [Math.cos(angle) * radius * 0.82, Math.sin(angle) * radius * 0.82, 0],
        [Math.cos(angle) * radius, Math.sin(angle) * radius, 0],
        { stroke: options.stroke ?? WHITE, strokeWidth: 2 }
      ));
    }
    const needle = new Line([0, 0, 0], [-radius * 0.72, 0, 0], { stroke: options.needleColor ?? options.needle_color ?? BLUE, strokeWidth: 4 });
    const centerDot = new Dot([0, 0, 0], 0.07, options.needleColor ?? options.needle_color ?? BLUE);
    super(arc, ticks, needle, centerDot);
    this.arc = arc;
    this.ticks = ticks;
    this.needle = needle;
    this.centerDot = centerDot;
    this.minVelocity = min;
    this.maxVelocity = max;
    this.radius = radius;
    this.tickCount = count;
    this.velocity = min;
  }

  moveNeedleToVelocity(velocity: number): this {
    this.velocity = Math.max(this.minVelocity, Math.min(this.maxVelocity, velocity));
    const alpha = (this.velocity - this.minVelocity) / Math.max(this.maxVelocity - this.minVelocity, 1e-12);
    const angle = Math.PI - alpha * Math.PI;
    const center = this.needle.getStart();
    const radius = this.arc.getRadius();
    this.needle.putStartAndEndOn(center, [center[0] + Math.cos(angle) * radius * 0.72, center[1] + Math.sin(angle) * radius * 0.72, center[2]]);
    return this;
  }

  move_needle_to_velocity(velocity: number): this {
    return this.moveNeedleToVelocity(velocity);
  }

  getVelocity(): number {
    return this.velocity;
  }

  get_velocity(): number {
    return this.getVelocity();
  }

  getVelocityAlpha(velocity = this.velocity): number {
    return Math.max(0, Math.min(1, (velocity - this.minVelocity) / Math.max(this.maxVelocity - this.minVelocity, 1e-12)));
  }

  get_velocity_alpha(velocity = this.velocity): number {
    return this.getVelocityAlpha(velocity);
  }

  getMinVelocity(): number {
    return this.minVelocity;
  }

  get_min_velocity(): number {
    return this.getMinVelocity();
  }

  getMaxVelocity(): number {
    return this.maxVelocity;
  }

  get_max_velocity(): number {
    return this.getMaxVelocity();
  }

  getRadius(): number {
    return this.radius;
  }

  get_radius(): number {
    return this.getRadius();
  }

  getTickCount(): number {
    return this.tickCount;
  }

  get_tick_count(): number {
    return this.getTickCount();
  }

  getTicks(): Mobject[] {
    return [...this.ticks.submobjects];
  }

  get_ticks(): Mobject[] {
    return this.getTicks();
  }

  getNeedle(): Line {
    return this.needle;
  }

  get_needle(): Line {
    return this.getNeedle();
  }

  getCenterDot(): Dot {
    return this.centerDot;
  }

  get_center_dot(): Dot {
    return this.getCenterDot();
  }

  override copy(): this {
    const clone = super.copy();
    const refs = clone as unknown as { arc: Arc; ticks: VGroup; needle: Line; centerDot: Dot };
    refs.arc = clone.submobjects[0] as Arc;
    refs.ticks = clone.submobjects[1] as VGroup;
    refs.needle = clone.submobjects[2] as Line;
    refs.centerDot = clone.submobjects[3] as Dot;
    return clone;
  }
}

function bubbleStyle(options: BubbleOptions): VMobjectOptions {
  return {
    fill: options.fill ?? "#000000",
    fillOpacity: options.fillOpacity ?? options.fill_opacity ?? 0.85,
    stroke: options.stroke ?? WHITE,
    strokeWidth: options.strokeWidth ?? options.stroke_width ?? 3,
    opacity: options.opacity
  };
}
