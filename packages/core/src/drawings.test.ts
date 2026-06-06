import { describe, expect, it } from "vitest";
import { Clock, ClockPassesTime, DoubleSpeechBubble, Scene, SpeechBubble, Speedometer, Text, ThoughtBubble } from "./index.js";

describe("specialized drawing mobjects", () => {
  it("creates speech and thought bubbles with manageable content", () => {
    const target = new Text("speaker").moveTo([-3, -2, 0]);
    const speech = new SpeechBubble().add_content("Hello").pin_to(target);
    const thought = new ThoughtBubble().addContent(new Text("Idea"));
    const double = new DoubleSpeechBubble().addContent("Dialogue");

    expect(speech.get_body()).toBe(speech.body);
    expect(speech.getTail()).toBe(speech.tail);
    expect(speech.has_content()).toBe(true);
    expect(speech.get_content_scale_factor()).toBeCloseTo(0.75);
    expect(speech.content?.getCenter()[0]).toBeCloseTo(speech.body.getCenter()[0]);
    expect(speech.content?.getCenter()[1]).toBeCloseTo(speech.body.getCenter()[1]);
    expect(thought.tail.submobjects).toHaveLength(2);
    expect(double.tail.submobjects).toHaveLength(2);
    speech.resize_to_content().clear_content();
    expect(speech.content).toBeUndefined();
    expect(speech.hasContent()).toBe(false);
  });

  it("sets clock time and animates elapsed hours deterministically", () => {
    const clock = new Clock({ hour: 3, minute: 30 });
    const animation = new ClockPassesTime(clock, 3, { run_time: 1 });
    const scene = new Scene().add(clock).play(animation);

    expect(clock.get_time()).toBeCloseTo(3.5);
    expect(clock.getHour()).toBe(3);
    expect(clock.get_minute()).toBe(30);
    expect(clock.getRadius()).toBeCloseTo(1.5);
    expect(clock.get_tick_count()).toBe(12);
    expect(clock.getTicks()).toHaveLength(12);
    expect(clock.get_hour_hand()).toBe(clock.hourHand);
    expect(clock.getMinuteHand()).toBe(clock.minuteHand);
    expect(clock.get_center_dot()).toBe(clock.centerDot);
    expect(animation.get_hours_passed()).toBe(3);
    expect(animation.getStartTime()).toBeCloseTo(3.5);
    expect(scene.frameAt(0.5)).toEqual(scene.frameAt(0.5));
    expect(scene.frameAt(1).commands.length).toBeGreaterThan(12);
  });

  it("maps speedometer velocity onto a clamped needle position", () => {
    const speedometer = new Speedometer({ min_velocity: 20, max_velocity: 120 }).move_needle_to_velocity(70);

    expect(speedometer.get_velocity()).toBe(70);
    expect(speedometer.get_velocity_alpha()).toBeCloseTo(0.5);
    expect(speedometer.getVelocityAlpha(20)).toBe(0);
    expect(speedometer.getVelocityAlpha(120)).toBe(1);
    expect(speedometer.get_min_velocity()).toBe(20);
    expect(speedometer.getMaxVelocity()).toBe(120);
    expect(speedometer.getRadius()).toBeCloseTo(1.6);
    expect(speedometer.get_tick_count()).toBe(10);
    expect(speedometer.getTicks()).toHaveLength(11);
    expect(speedometer.get_needle()).toBe(speedometer.needle);
    expect(speedometer.get_center_dot()).toBe(speedometer.centerDot);
    expect(speedometer.needle.getEnd()[1]).toBeCloseTo(speedometer.arc.getRadius() * 0.72);
    speedometer.moveNeedleToVelocity(1000);
    expect(speedometer.getVelocity()).toBe(120);
    expect(speedometer.needle.getEnd()[0]).toBeGreaterThan(0);
  });

  it("renders all drawing mobjects deterministically", () => {
    const scene = new Scene().add(new SpeechBubble(), new ThoughtBubble(), new Clock(), new Speedometer());

    expect(scene.currentFrame()).toEqual(scene.currentFrame());
    expect(scene.currentFrame().commands.length).toBeGreaterThan(30);
  });
});
