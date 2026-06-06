import { describe, expect, it } from "vitest";
import {
  clampRate,
  clamp_rate,
  composeRateFuncs,
  compose_rate_funcs,
  doubleSmooth,
  double_smooth,
  easeInOutBack,
  easeInOutCubic,
  ease_in_out_cubic,
  easeInQuad,
  easeOutQuad,
  exponentialDecay,
  exponential_decay,
  lingering,
  notQuiteThere,
  not_quite_there,
  one,
  reverseRateFunc,
  reverse_rate_func,
  runningStart,
  running_start,
  rush_from,
  rush_into,
  sigmoid,
  smoothstep,
  squishRateFunc,
  squish_rate_func,
  thereAndBack,
  thereAndBackFromRunningStart,
  thereAndBackWithPause,
  there_and_back,
  there_and_back_from_running_start,
  there_and_back_with_pause,
  wiggle,
  zero
} from "./index.js";

describe("expanded rate functions", () => {
  it("keeps common easing functions inside their expected endpoint behavior", () => {
    expect(smoothstep(0)).toBe(0);
    expect(smoothstep(1)).toBe(1);
    expect(easeInQuad(0.5)).toBeCloseTo(0.25);
    expect(easeOutQuad(0.5)).toBeCloseTo(0.75);
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutBack()(0)).toBeCloseTo(0);
    expect(easeInOutBack()(1)).toBeCloseTo(1);
  });

  it("supports Manim-style rate combinators", () => {
    expect(thereAndBack(0)).toBe(0);
    expect(thereAndBack(0.5)).toBe(1);
    expect(thereAndBack(1)).toBe(0);
    expect(thereAndBackWithPause(0.5)(0.5)).toBe(1);
    expect(doubleSmooth(0.5)).toBeCloseTo(0.5);
    expect(notQuiteThere(undefined, 0.25)(1)).toBeCloseTo(0.25);
    expect(squishRateFunc((alpha) => alpha, 0.25, 0.75)(0.5)).toBeCloseTo(0.5);
    expect(lingering(0.9)).toBe(1);
    expect(exponentialDecay(0.1)(1)).toBeGreaterThan(0.99);
    expect(wiggle(2)(0)).toBeCloseTo(0);
  });

  it("exports Manim-style snake_case aliases and running-start helpers", () => {
    expect(rush_into(0.5)).toBeCloseTo(0.3125);
    expect(rush_from(0.5)).toBeCloseTo(0.6875);
    expect(there_and_back(0.5)).toBe(thereAndBack(0.5));
    expect(there_and_back_with_pause(0.5)(0.5)).toBe(thereAndBackWithPause(0.5)(0.5));
    expect(thereAndBackFromRunningStart(0)).toBeCloseTo(0);
    expect(thereAndBackFromRunningStart(0.5)).toBeCloseTo(1);
    expect(there_and_back_from_running_start(1)).toBeCloseTo(0);
    expect(double_smooth(0.5)).toBe(doubleSmooth(0.5));
    expect(not_quite_there(undefined, 0.4)(1)).toBeCloseTo(notQuiteThere(undefined, 0.4)(1));
    expect(squish_rate_func((alpha) => alpha, 0.25, 0.75)(0.5)).toBeCloseTo(squishRateFunc((alpha) => alpha, 0.25, 0.75)(0.5));
    expect(exponential_decay(0.1)(1)).toBeCloseTo(exponentialDecay(0.1)(1));
    expect(runningStart()(0)).toBeCloseTo(0);
    expect(runningStart()(1)).toBeCloseTo(1);
    expect(running_start(-0.5)(0.5)).toBeCloseTo(runningStart(-0.5)(0.5));
    expect(ease_in_out_cubic(0.75)).toBeCloseTo(easeInOutCubic(0.75));
    expect(sigmoid(0)).toBeCloseTo(0.5);
  });

  it("supports rate-function utility helpers for script translation", () => {
    expect(zero(0.75)).toBe(0);
    expect(one(0.25)).toBe(1);
    expect(clampRate(-0.5)).toBe(0);
    expect(clamp_rate(1.5)).toBe(1);

    const composed = composeRateFuncs(easeOutQuad, easeInQuad);
    expect(composed(0.5)).toBeCloseTo(easeOutQuad(easeInQuad(0.5)));
    expect(compose_rate_funcs(easeOutQuad, easeInQuad)(0.5)).toBeCloseTo(composed(0.5));

    expect(reverseRateFunc(easeInQuad)(0.5)).toBeCloseTo(easeOutQuad(0.5));
    expect(reverse_rate_func(easeInQuad)(0.5)).toBeCloseTo(reverseRateFunc(easeInQuad)(0.5));
  });
});
