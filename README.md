# @formizeflow/expo

[![CI](https://github.com/formizeflow/formflow-expo/actions/workflows/ci.yml/badge.svg)](https://github.com/formizeflow/formflow-expo/actions/workflows/ci.yml)

FormFlow forms in Expo apps: onboarding, surveys, feedback and onboarding A/B tests. Works in **Expo Go** with no config plugin and no prebuild, and in development and production builds.

It is [`@formizeflow/react-native`](https://github.com/formizeflow/formflow-react-native) with Expo defaults:

- `https://formize.net` as the host, so `baseUrl` is optional.
- App version, build, app id, device model and type, OS, locale and country sent as attributes for targeting. In Expo Go the app's own version and id come from `app.json`, not Expo Go's.
- AsyncStorage as the offline cache for onboarding decisions.

Everything else in the React Native SDK is re-exported unchanged.

## Install

```
npx expo install @formizeflow/expo react-native-webview
```

That is the minimal install. Everything else is optional and used only when present; add what you want with `npx expo install` (it picks the versions that match your Expo SDK, and all of them ship in Expo Go):

| Module | Used for | Without it |
| --- | --- | --- |
| `expo-application` | the native app version, build and id | taken from app.json (`expo-constants`, part of every Expo app) |
| `expo-device` | device model and type, OS | platform and OS version from React Native; model and type left out |
| `expo-localization` | locale and country | taken from the device locale `Intl` reports |
| `@react-native-async-storage/async-storage` | offline cache of onboarding decisions | decisions are cached in memory only |

Or pass your own: `deviceInfo` (an object or a function returning attributes) replaces the Expo modules as the source of device attributes, and `storage` (`{ getItem, setItem, removeItem }`, async) replaces AsyncStorage in `useFormFlowOnboarding`. Both take precedence over the modules.

The package ships compiled JavaScript and `.d.ts` files, so your own TypeScript settings never compile our source.

## Onboarding

```tsx
import { FormFlowView, useFormFlowOnboarding } from "@formizeflow/expo";

export function Onboarding({ userId, onDone }: { userId: string; onDone: () => void }) {
  const { status, props } = useFormFlowOnboarding({ entry: "app-welcome", uid: userId, firstRunOnly: true });
  if (status === "loading") return null;
  if (status === "skip" || !props) { onDone(); return null; }
  return <FormFlowView entry={props.slug} variant={props.variant} uid={userId} onDone={onDone} onRoute={(path) => router.push(path)} />;
}
```

`status` is `skip` for the holdout group, for people who already finished, and when offline with no cached decision. A failure never blocks your app.

## A single form

```tsx
import { FormFlowForm } from "@formizeflow/expo";

<FormFlowForm slug="feedback" uid={userId} onSubmit={() => router.back()} style={{ flex: 1 }} />
```

## Attributes

Sent as `attrs.<key>`: `app_version`, `app_build`, `app_id`, `device_model`, `device_type` (phone, tablet, desktop, tv), `platform`, `os_version`, `locale`, `country`. Values you pass in `attributes` win. Set `autoAttributes={false}` to send only yours. `expoAttributes()` returns the same map for your own calls.

## Options and ref

Same as the React Native SDK: `onSubmit` (`onComplete` is a deprecated alias), `loader`, `hideHeader`, `hideFooter`, `transparent`, `padding`, `maxWidth`, `startAt` (section id), `errorDisplay="host"` (errors reach `onError`), and on the ref of `FormFlowForm` and `FormFlowView`: `setAttributes(patch)` (`null` deletes a key, no reload) and `setColorScheme("light" | "dark" | "system")`, besides `restart`, `reload`, `retry`, `goTo` and `skip`.

## Signed uids

A uid in a URL can be forged. When a test or form relies on who the person is, have **your server** sign the uid with the workspace identity secret and pass `uidSignature`. Never sign inside the app.

## Expo Router

Endings with a `ctaRoute`, or a custom-scheme address such as `myapp://tools/scan`, arrive in `onRoute` as an Expo Router path, `/tools/scan`; groups stay intact (`/(app)/listings/new`). Push it with `router.push(path)` (Expo Router: `onRoute={(r) => router.push(r)}`). Web addresses open in the system browser.

## Two apps, one account

`app_id` (the bundle id or Android package, from expo-application) is sent as an attribute, so `net.crossly.app` and `net.crossly.shop` each report their own. Target one app from a test or segment with `attrs.app_id`.

## Custom domain

Pass `baseUrl="https://forms.example.com"` (a verified custom domain, see the custom domains guide) to load the form from your own host; embeds and the WebView then never show formize.net.

## Versions

Developed against Expo SDK 58 (react-native 0.88, React 19.3); the peer ranges still accept older SDKs.

## Ready time, prefetch and timeout

`onReady({ ms, from })` reports how long the form took (`from` is `"mount"` or `"prefetch"`). `FormFlow.prefetch("slug", opts?)` warms a form before its screen opens (host and Expo attributes are filled in like on the components); render `<FormFlowPrefetchHost />` once near the root so the form loads off screen and a matching `FormFlowForm` adopts it. If a form is not ready within `loadTimeoutMs` (default 10000), `onError({ code: "load_timeout" })` fires and a retry button appears; `ref.retry()` does the same from code. Details: the React Native README.
