import { connectApp, escapeHtml, panel, EXTERNAL_ICON } from "../../shared/host";

interface StatData {
  credits?: number;
  plan?: string | null;
  topUpUrl?: string | null;
}

const BOLT = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.6 2.2a.8.8 0 0 0-1.4-.5L3.9 12.6a1 1 0 0 0 .8 1.6h5.6l-1 7.6a.8.8 0 0 0 1.4.6l8.4-11a1 1 0 0 0-.8-1.6h-5.7z"/></svg>`;

const root = document.getElementById("root")!;

function render(data: StatData | null) {
  if (!data || typeof data.credits !== "number") {
    root.innerHTML = panel({ tool: "Credits", enter: "", body: `<div class="v-empty">Loading balance…</div>` });
    return;
  }

  root.innerHTML = panel({
    tool: "Credits",
    flush: true,
    body: `
      <div class="v-section sc-balance">
        <div class="v-section-label">Credits left</div>
        <div class="sc-value">${BOLT}${data.credits.toLocaleString("en-US")}</div>
      </div>
      <div class="v-facts">
        <dl class="v-inner v-rows">
          ${data.plan ? `<div><dt>Plan</dt><dd>${escapeHtml(data.plan)}</dd></div>` : ""}
          <div><dt>Expiry</dt><dd>Never, while your plan is active</dd></div>
        </dl>
      </div>`,
    footer: data.topUpUrl ? `<button type="button" class="v-btn v-btn-primary" data-open-url="${escapeHtml(data.topUpUrl)}">Top up credits${EXTERNAL_ICON}</button>` : "",
  });
}

render(null);
connectApp({
  name: "Verlab Credits",
  onResult: (result) => render((result.structuredContent as StatData | undefined) ?? null),
});
