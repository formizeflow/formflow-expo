/** An Expo Router path: always one leading slash, groups such as /(app)/listings/new and any query left intact. */
export const expoRoute = (route: string): string => `/${route.replace(/^\/+/, "")}`;
