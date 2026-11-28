import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UNIT_SYSTEM_STORAGE_KEY, loadUnitSystem, saveUnitSystem } from "./unitSystemPreference";

/** In-memory stand-in for the browser's localStorage. */
function createStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => {
      data.delete(key);
    },
    setItem: (key, value) => {
      data.set(key, String(value));
    },
  };
}

let storage: Storage;

beforeEach(() => {
  storage = createStorage();
  vi.stubGlobal("localStorage", storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("unit system preference", () => {
  it("loads what was saved, for both systems", () => {
    saveUnitSystem("us");
    expect(loadUnitSystem()).toBe("us");
    saveUnitSystem("metric");
    expect(loadUnitSystem()).toBe("metric");
  });

  it("stores the plain string under the key", () => {
    saveUnitSystem("us");
    expect(storage.getItem(UNIT_SYSTEM_STORAGE_KEY)).toBe("us");
  });

  it("defaults to metric when nothing is stored", () => {
    expect(loadUnitSystem()).toBe("metric");
  });

  it("defaults to metric for an invalid stored value", () => {
    storage.setItem(UNIT_SYSTEM_STORAGE_KEY, "imperial");
    expect(loadUnitSystem()).toBe("metric");
    storage.setItem(UNIT_SYSTEM_STORAGE_KEY, '"us"');
    expect(loadUnitSystem()).toBe("metric");
  });

  it("copes with localStorage missing", () => {
    vi.stubGlobal("localStorage", undefined);
    expect(loadUnitSystem()).toBe("metric");
    expect(() => saveUnitSystem("us")).not.toThrow();
  });

  it("copes with getItem throwing", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
    });
    expect(loadUnitSystem()).toBe("metric");
  });

  it("copes with setItem throwing", () => {
    vi.stubGlobal("localStorage", {
      setItem: () => {
        throw new Error("full");
      },
    });
    expect(() => saveUnitSystem("us")).not.toThrow();
  });
});
