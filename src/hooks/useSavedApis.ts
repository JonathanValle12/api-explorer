"use client";

import { useSyncExternalStore } from "react";
import { normalizeUrl } from "@/services/savedApis";

import { addApi, getServerSnapshot, getSnapshot, removeApi, removeByUrl, renameApi, subscribe } from "@/services/savedStore";

const subscribeNoop = () => () => {};

export function useSavedApis() {
    const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

    // false en el servidor y al hidratar; true cuando ya se puede leer localStorage
    const ready = useSyncExternalStore(subscribeNoop, () => true, () => false);

    const isSaved = (url: string) => {
        const n = normalizeUrl(url);
        return n !== null && items.some((a) => a.url === n);
    };

    return { items, ready, isSaved, add: addApi, remove: removeApi, removeByUrl, rename: renameApi };
}
