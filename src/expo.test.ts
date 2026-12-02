import { describe, expect, it, vi } from "vitest";
vi.mock("react-native", () => ({ Platform: { OS: "ios" } }));
import { defaultStorage, expoAttributes, loadExpoModules, readExpoInfo } from "./expo";

// Under vitest `require` is not defined, so every guarded require throws: the same as the modules not being installed.
describe("optional Expo modules", () => {
  it("a missing module is skipped, not fatal", () => {
    const m = loadExpoModules(); // AsyncStorage is a devDependency in the package's own CI, absent in the monorepo: either is fine
    expect(m).toMatchObject({ application: undefined, constants: undefined, device: undefined, localization: undefined });
    expect(m.storage === undefined || typeof m.storage.getItem === "function").toBe(true);
    expect(readExpoInfo()).toMatchObject({ appVersion: undefined, deviceModel: undefined, locale: undefined });
    expect(defaultStorage()).toBe(m.storage);
    expect(expoAttributes({ plan: "pro" })).toEqual({ plan: "pro" });
  });
  it("reads what is installed", () => {
    const info = readExpoInfo({ device: { modelName: "Pixel 9", deviceType: 1, osName: "Android", osVersion: "15" }, localization: { getLocales: () => [{ languageTag: "de-DE", regionCode: "DE" }] } });
    expect(info).toMatchObject({ deviceModel: "Pixel 9", deviceType: "phone", osName: "Android", locale: "de-DE", region: "DE" });
  });
  it("deviceInfo replaces the Expo modules; own attributes still win", () => {
    expect(expoAttributes({ a: 1 }, true, { a: 0, device_model: "X" })).toEqual({ a: 1, device_model: "X" });
    expect(expoAttributes({ a: 1 }, true, () => ({ device_model: "Y" }))).toEqual({ a: 1, device_model: "Y" });
    expect(expoAttributes({ a: 1 }, false, { device_model: "Z" })).toEqual({ a: 1 });
  });
});
