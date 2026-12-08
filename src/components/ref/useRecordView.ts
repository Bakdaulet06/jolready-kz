import { useEffect } from "react";
import { loadRecent, saveRecent } from "../../logic/storage.ts";
import { pushRecent } from "../../logic/reference.ts";

/** Remembers an opened reference card for "Недавно открытые" on the reference home. */
export function useRecordView(id: string | undefined) {
  useEffect(() => {
    if (id) saveRecent(pushRecent(loadRecent(), id));
  }, [id]);
}
