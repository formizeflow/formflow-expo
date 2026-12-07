import React, { forwardRef, useMemo } from "react";
import {
  FormFlow as RNFormFlow, FormFlowForm as RNForm, FormFlowView as RNView, useFormFlowOnboarding as rnOnboarding,
  type DecideOptions, type FormFlowFormProps as RNFormProps, type PrefetchOptions, type Scalar, type FormFlowHandle, type FormFlowViewProps as RNViewProps, type Storage,
} from "@formizeflow/react-native";
import { defaultStorage, expoAttributes, type DeviceInfo } from "./expo";
import { expoRoute } from "./route";

export * from "@formizeflow/react-native";
export { attributesFrom, type ExpoInfo } from "./attributes";
export { readExpoInfo, defaultStorage, expoAttributes, loadExpoModules, type DeviceInfo } from "./expo";
export { expoRoute } from "./route";
export const expoVersion = "0.4.1";

const DEFAULT_BASE = "https://formize.net";
type WithBase<T extends { baseUrl: string }> = Omit<T, "baseUrl"> & { baseUrl?: string };

function useExpoAttrs(p: { attributes?: Record<string, Scalar>; autoAttributes?: boolean; deviceInfo?: DeviceInfo }) {
  const key = JSON.stringify(p.attributes ?? {});
  const di = typeof p.deviceInfo === "function" ? undefined : JSON.stringify(p.deviceInfo ?? null); // a function is called on every load
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => expoAttributes(p.attributes, p.autoAttributes !== false, p.deviceInfo), [key, p.autoAttributes, di, typeof p.deviceInfo === "function" ? p.deviceInfo : null]);
}

export type FormFlowFormProps = WithBase<RNFormProps>;
export type FormFlowViewProps = WithBase<RNViewProps>;

/** The React Native <FormFlowForm>, with formize.net as the default host and Expo's device and app details as attributes. */
export const FormFlowForm = forwardRef<FormFlowHandle, FormFlowFormProps>(function FormFlowForm(props, ref) {
  const attributes = useExpoAttrs(props);
  return <RNForm sdk="expo" {...props} ref={ref} baseUrl={props.baseUrl ?? DEFAULT_BASE} attributes={attributes} />;
});

/** The React Native <FormFlowView entry onDone onRoute/>, with the same Expo defaults. onRoute receives an Expo Router path (`/(app)/listings/new`). */
export const FormFlowView = forwardRef<FormFlowHandle, FormFlowViewProps>(function FormFlowView(props, ref) {
  const attributes = useExpoAttrs(props);
  const { onRoute } = props;
  return <RNView sdk="expo" {...props} ref={ref} baseUrl={props.baseUrl ?? DEFAULT_BASE} attributes={attributes} onRoute={onRoute && ((r, e) => onRoute(expoRoute(r), e))} />;
});

/** useFormFlowOnboarding with your `storage` (or AsyncStorage, when installed) as the offline cache, formize.net as the default host and Expo's attributes. */
export function useFormFlowOnboarding(o: DecideOptions & { baseUrl?: string; storage?: Storage; timeoutMs?: number; autoAttributes?: boolean; deviceInfo?: DeviceInfo }) {
  const attributes = useExpoAttrs(o);
  return rnOnboarding({ ...o, baseUrl: o.baseUrl ?? DEFAULT_BASE, storage: o.storage ?? defaultStorage(), attributes });
}

/** FormFlow.prefetch(slug, opts?) with formize.net as the default host and Expo's attributes; see the React Native SDK. */
export const FormFlow = {
  prefetch: (slug: string, o: Partial<PrefetchOptions> = {}) => RNFormFlow.prefetch(slug, { ...o, baseUrl: o.baseUrl ?? DEFAULT_BASE, attributes: expoAttributes(o.attributes, o.autoAttributes !== false, o.deviceInfo) }),
};
