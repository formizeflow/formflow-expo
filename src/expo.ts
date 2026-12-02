import { Platform } from "react-native";
import type { Scalar, Storage } from "@formizeflow/react-native";
import { attributesFrom, type ExpoInfo } from "./attributes";

// Every expo-* module and AsyncStorage is an optional peer: the literal require lets Metro bundle it when installed, the try/catch skips it when not.
type Mod = Record<string, any> | undefined;
const opt = (load: () => unknown): Mod => { try { return load() as Mod; } catch { return undefined; } };
declare const require: (id: string) => unknown;
export type ExpoModules = { application?: Mod; constants?: Mod; device?: Mod; localization?: Mod; storage?: Storage };
export const loadExpoModules = (): ExpoModules => ({
  application: opt(() => require("expo-application")),
  constants: opt(() => require("expo-constants")),
  device: opt(() => require("expo-device")),
  localization: opt(() => require("expo-localization")),
  storage: opt(() => (require("@react-native-async-storage/async-storage") as { default?: Storage }).default) as Storage | undefined,
});

const DEVICE_TYPES: Record<number, string> = { 1: "phone", 2: "tablet", 3: "desktop", 4: "tv" };
const get = <T>(f: () => T): T | undefined => { try { return f(); } catch { return undefined; } };

/** Reads the install's details from the Expo modules that are installed; a missing module just leaves its fields out. All of them ship in Expo Go. */
export function readExpoInfo(m: ExpoModules = loadExpoModules()): ExpoInfo {
  const { application: App, constants: C, device: D, localization: L } = m;
  const loc = get(() => L?.getLocales?.()[0]);
  // without expo-localization, Hermes's Intl reports the device locale; the country is its region subtag
  const intl = loc ? undefined : get(() => Intl.DateTimeFormat().resolvedOptions().locale);
  // expoConfig (app.json) is embedded in every build; in Expo Go it is the only source, as the native app is Expo Go itself
  const cfg = C?.default?.expoConfig;
  const expoGo = cfg != null && C?.default?.executionEnvironment === C?.ExecutionEnvironment?.StoreClient;
  const native = (v: string | null | undefined, fromCfg: unknown) => (expoGo ? fromCfg : (v ?? fromCfg)) as string | undefined;
  const ios = Platform.OS === "ios";
  return {
    appVersion: native(App?.nativeApplicationVersion, cfg?.version),
    buildVersion: native(App?.nativeBuildVersion, ios ? cfg?.ios?.buildNumber : cfg?.android?.versionCode?.toString()),
    appId: native(App?.applicationId, ios ? cfg?.ios?.bundleIdentifier : cfg?.android?.package),
    deviceModel: D?.modelName,
    deviceType: D?.deviceType != null ? DEVICE_TYPES[D.deviceType] : undefined,
    osName: D?.osName ?? (ios ? "iOS" : Platform.OS === "android" ? "Android" : undefined),
    osVersion: D?.osVersion ?? (D || Platform.Version == null ? undefined : String(Platform.Version)),
    locale: loc?.languageTag ?? intl,
    region: loc?.regionCode ?? intl?.match(/-([A-Z]{2}|\d{3})(?=-|$)/)?.[1],
  };
}

let stored: Storage | null | undefined;
/** AsyncStorage as the decision cache, so an offline launch reuses the last decision; undefined when it is not installed (decisions are then cached in memory only). */
export const defaultStorage = (): Storage | undefined => (stored === undefined ? (stored = loadExpoModules().storage ?? null) : stored) ?? undefined;

export type DeviceInfo = Record<string, Scalar> | (() => Record<string, Scalar>);

/** Your attributes on top of what Expo reports (app version and build, device model and type, OS, locale, country), unless autoAttributes is false. `deviceInfo` (an object or a function) replaces the Expo modules as the source of the device part, so none of them is needed. */
export function expoAttributes(own?: Record<string, Scalar>, auto = true, deviceInfo?: DeviceInfo) {
  if (!auto) return own ?? {};
  try { return deviceInfo ? { ...(typeof deviceInfo === "function" ? deviceInfo() : deviceInfo), ...own } : attributesFrom(readExpoInfo(), own); } catch { return own ?? {}; }
}
