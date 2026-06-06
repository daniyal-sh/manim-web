export type RateFunction = (alpha: number) => number;

export const linear: RateFunction = (alpha) => alpha;
export const smooth: RateFunction = (alpha) => {
  const clamped = Math.min(1, Math.max(0, alpha));
  return clamped * clamped * (3 - 2 * clamped);
};
export const smoothererstep: RateFunction = (alpha) => {
  const t = clamp01(alpha);
  return t ** 3 * (t * (6 * t - 15) + 10);
};
export const smoothstep: RateFunction = smooth;
export const rushInto: RateFunction = (alpha) => 2 * smooth(alpha / 2);
export const rushFrom: RateFunction = (alpha) => 2 * smooth(alpha / 2 + 0.5) - 1;
export const thereAndBack: RateFunction = (alpha) => (alpha < 0.5 ? smooth(2 * alpha) : smooth(2 - 2 * alpha));
export const thereAndBackFromRunningStart: RateFunction = (alpha) => {
  const t = clamp01(alpha);
  return t < 0.5 ? runningStart()(2 * t) : runningStart()(2 - 2 * t);
};
export const thereAndBackWithPause =
  (pauseRatio = 1 / 3): RateFunction =>
  (alpha) => {
    const pause = clamp01(pauseRatio);
    const active = (1 - pause) / 2;
    if (alpha < active) return smooth(alpha / active);
    if (alpha > active + pause) return smooth((1 - alpha) / active);
    return 1;
  };
export const slowInto: RateFunction = (alpha) => Math.sqrt(1 - (1 - alpha) * (1 - alpha));
export const doubleSmooth: RateFunction = (alpha) => (alpha < 0.5 ? 0.5 * smooth(2 * alpha) : 0.5 + 0.5 * smooth(2 * alpha - 1));
export const runningStart =
  (pullFactor = -0.5): RateFunction =>
  (alpha) => {
    const t = clamp01(alpha);
    return t * t * ((pullFactor + 1) * t - pullFactor);
  };
export const notQuiteThere =
  (rateFunc: RateFunction = smooth, proportion = 0.7): RateFunction =>
  (alpha) =>
    proportion * rateFunc(alpha);
export const wiggle =
  (wiggles = 2): RateFunction =>
  (alpha) =>
    thereAndBack(alpha) * Math.sin(wiggles * Math.PI * alpha);
export const squishRateFunc =
  (rateFunc: RateFunction, a = 0.4, b = 0.6): RateFunction =>
  (alpha) => {
    if (alpha < a) return rateFunc(0);
    if (alpha > b) return rateFunc(1);
    return rateFunc((alpha - a) / Math.max(1e-12, b - a));
  };
export const lingering: RateFunction = (alpha) => (alpha < 0.8 ? smooth(alpha / 0.8) : 1);
export const exponentialDecay = (halfLife = 0.1): RateFunction => (alpha) => 1 - Math.exp(-alpha / halfLife);
export const sigmoid = (alpha: number): number => 1 / (1 + Math.exp(-alpha));
export const zero: RateFunction = () => 0;
export const one: RateFunction = () => 1;

export function clampRate(alpha: number): number {
  return clamp01(alpha);
}

export function composeRateFuncs(...rateFuncs: RateFunction[]): RateFunction {
  return (alpha) => rateFuncs.reduceRight((value, rateFunc) => rateFunc(value), alpha);
}

export function reverseRateFunc(rateFunc: RateFunction = linear): RateFunction {
  return (alpha) => 1 - rateFunc(1 - alpha);
}

export const easeInSine: RateFunction = (alpha) => 1 - Math.cos((clamp01(alpha) * Math.PI) / 2);
export const easeOutSine: RateFunction = (alpha) => Math.sin((clamp01(alpha) * Math.PI) / 2);
export const easeInOutSine: RateFunction = (alpha) => -(Math.cos(Math.PI * clamp01(alpha)) - 1) / 2;
export const easeInQuad: RateFunction = (alpha) => clamp01(alpha) ** 2;
export const easeOutQuad: RateFunction = (alpha) => 1 - (1 - clamp01(alpha)) ** 2;
export const easeInOutQuad: RateFunction = (alpha) => {
  const t = clamp01(alpha);
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
};
export const easeInCubic: RateFunction = (alpha) => clamp01(alpha) ** 3;
export const easeOutCubic: RateFunction = (alpha) => 1 - (1 - clamp01(alpha)) ** 3;
export const easeInOutCubic: RateFunction = (alpha) => {
  const t = clamp01(alpha);
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
};
export const easeInQuart: RateFunction = (alpha) => clamp01(alpha) ** 4;
export const easeOutQuart: RateFunction = (alpha) => 1 - (1 - clamp01(alpha)) ** 4;
export const easeInOutQuart: RateFunction = (alpha) => {
  const t = clamp01(alpha);
  return t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
};
export const easeInQuint: RateFunction = (alpha) => clamp01(alpha) ** 5;
export const easeOutQuint: RateFunction = (alpha) => 1 - (1 - clamp01(alpha)) ** 5;
export const easeInOutQuint: RateFunction = (alpha) => {
  const t = clamp01(alpha);
  return t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2;
};
export const easeInExpo: RateFunction = (alpha) => (alpha <= 0 ? 0 : 2 ** (10 * alpha - 10));
export const easeOutExpo: RateFunction = (alpha) => (alpha >= 1 ? 1 : 1 - 2 ** (-10 * alpha));
export const easeInOutExpo: RateFunction = (alpha) => {
  if (alpha <= 0) return 0;
  if (alpha >= 1) return 1;
  return alpha < 0.5 ? 2 ** (20 * alpha - 10) / 2 : (2 - 2 ** (-20 * alpha + 10)) / 2;
};
export const easeInCirc: RateFunction = (alpha) => 1 - Math.sqrt(1 - clamp01(alpha) ** 2);
export const easeOutCirc: RateFunction = (alpha) => Math.sqrt(1 - (clamp01(alpha) - 1) ** 2);
export const easeInOutCirc: RateFunction = (alpha) => {
  const t = clamp01(alpha);
  return t < 0.5 ? (1 - Math.sqrt(1 - (2 * t) ** 2)) / 2 : (Math.sqrt(1 - (-2 * t + 2) ** 2) + 1) / 2;
};
export const easeInBack =
  (overshoot = 1.70158): RateFunction =>
  (alpha) => {
    const t = clamp01(alpha);
    return (overshoot + 1) * t ** 3 - overshoot * t ** 2;
  };
export const easeOutBack =
  (overshoot = 1.70158): RateFunction =>
  (alpha) => {
    const t = clamp01(alpha) - 1;
    return 1 + (overshoot + 1) * t ** 3 + overshoot * t ** 2;
  };
export const easeInOutBack =
  (overshoot = 1.70158): RateFunction =>
  (alpha) => {
    const t = clamp01(alpha);
    const c = overshoot * 1.525;
    return t < 0.5 ? ((2 * t) ** 2 * ((c + 1) * 2 * t - c)) / 2 : ((2 * t - 2) ** 2 * ((c + 1) * (2 * t - 2) + c) + 2) / 2;
  };

export const rush_into = rushInto;
export const rush_from = rushFrom;
export const there_and_back = thereAndBack;
export const there_and_back_with_pause = thereAndBackWithPause;
export const there_and_back_from_running_start = thereAndBackFromRunningStart;
export const slow_into = slowInto;
export const double_smooth = doubleSmooth;
export const running_start = runningStart;
export const not_quite_there = notQuiteThere;
export const squish_rate_func = squishRateFunc;
export const exponential_decay = exponentialDecay;
export const clamp_rate = clampRate;
export const compose_rate_funcs = composeRateFuncs;
export const reverse_rate_func = reverseRateFunc;

export const ease_in_sine = easeInSine;
export const ease_out_sine = easeOutSine;
export const ease_in_out_sine = easeInOutSine;
export const ease_in_quad = easeInQuad;
export const ease_out_quad = easeOutQuad;
export const ease_in_out_quad = easeInOutQuad;
export const ease_in_cubic = easeInCubic;
export const ease_out_cubic = easeOutCubic;
export const ease_in_out_cubic = easeInOutCubic;
export const ease_in_quart = easeInQuart;
export const ease_out_quart = easeOutQuart;
export const ease_in_out_quart = easeInOutQuart;
export const ease_in_quint = easeInQuint;
export const ease_out_quint = easeOutQuint;
export const ease_in_out_quint = easeInOutQuint;
export const ease_in_expo = easeInExpo;
export const ease_out_expo = easeOutExpo;
export const ease_in_out_expo = easeInOutExpo;
export const ease_in_circ = easeInCirc;
export const ease_out_circ = easeOutCirc;
export const ease_in_out_circ = easeInOutCirc;
export const ease_in_back = easeInBack;
export const ease_out_back = easeOutBack;
export const ease_in_out_back = easeInOutBack;

export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
