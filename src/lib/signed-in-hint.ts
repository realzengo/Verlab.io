/**
 * A yes/no note for the marketing site: "this browser is signed in on the app".
 *
 * The session itself stays on app.verlab.io only, so verlab.io can't see it.
 * proxy.ts writes this cookie for the whole domain whenever it has checked the
 * account. It holds no id and no token, and it only chooses which buttons the
 * site's header shows: never use it to let anyone in.
 */
export const SIGNED_IN_HINT = "verlab_signed_in";

export const SIGNED_IN_HINT_MAX_AGE = 60 * 60 * 24 * 365;

/** Shared by verlab.io and app.verlab.io; elsewhere (previews, local) the host's own. */
export function signedInHintDomain(host: string): string | undefined {
  return host === "verlab.io" || host.endsWith(".verlab.io") ? ".verlab.io" : undefined;
}

/** Marks <html> before the first paint, so the header never flips from one set of buttons to the other. */
export const SIGNED_IN_INIT_SCRIPT = `
(function () {
  try {
    var on = document.cookie.split("; ").indexOf("${SIGNED_IN_HINT}=1") !== -1;
    document.documentElement.toggleAttribute("data-signed-in", on);
  } catch (e) {}
})();
`;
