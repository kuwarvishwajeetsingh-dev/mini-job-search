import { useEffect, useState } from "react";

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Keeps a value in localStorage. Every access is wrapped, because storage can be blocked.
export function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // storage unavailable, ignore
    }
  }, [key, value]);
  return [value, setValue];
}

export function useTheme() {
  const [theme, setTheme] = useState(
    () => {
      try {
        return localStorage.getItem("mjs-theme") || document.documentElement.dataset.theme || "light";
      } catch {
        return document.documentElement.dataset.theme || "light";
      }
    }
  );
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("mjs-theme", theme);
    } catch {
      // ignore
    }
  }, [theme]);
  return [theme, () => setTheme((t) => (t === "dark" ? "light" : "dark"))];
}

// Counts from 0 up to `target` with an ease-out curve.
export function useCountUp(target, ms = 1200) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (reducedMotion()) {
      setValue(target);
      return undefined;
    }
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / ms);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);
  return value;
}

// Types and deletes example phrases, to use as an animated placeholder.
export function useTypingPlaceholder(phrases, active) {
  const [text, setText] = useState("");
  useEffect(() => {
    if (!active) return undefined;
    let index = 0;
    let pos = 0;
    let deleting = false;
    let timer;
    const step = () => {
      const phrase = phrases[index % phrases.length];
      if (!deleting) {
        pos += 1;
        setText(phrase.slice(0, pos));
        if (pos === phrase.length) {
          deleting = true;
          timer = setTimeout(step, 1400);
          return;
        }
        timer = setTimeout(step, 55);
      } else {
        pos -= 1;
        setText(phrase.slice(0, pos));
        if (pos === 0) {
          deleting = false;
          index += 1;
        }
        timer = setTimeout(step, 25);
      }
    };
    timer = setTimeout(step, 400);
    return () => clearTimeout(timer);
  }, [phrases, active]);
  return text;
}
