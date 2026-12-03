import { TriangleAlert } from "lucide-react";
import { CurrencyCircleDollarIcon, TrendDownIcon, UserIcon, UsersIcon } from "@phosphor-icons/react/dist/ssr";
import { getRevenueData } from "@/lib/server/admin-queries";
import { PageHeader, LiveIndicator } from "@/components/admin/PageHeader";
import { Callout, HeroFigure, MiniStat, Panel } from "@/components/admin/Panel";
import { Kpi, KpiStrip, rateTone, signed } from "@/components/admin/KpiStrip";
import { formatStat, sumOf } from "@/components/admin/charts/format";
import { RevenueTransactionsTable } from "@/components/admin/RevenueTransactionsTable";
import { FailedPaymentsTable } from "@/components/admin/FailedPaymentsTable";
import { TimeSeriesChart } from "@/components/admin/charts/TimeSeriesChart";
import { ShareBar } from "@/components/admin/charts/ShareBar";
import { BarList } from "@/components/admin/charts/BarList";
import { formatCurrency } from "@/lib/utils";
import { shareDetail } from "@/components/admin/details";

/** Cents shown: $23.62, not $24. */
const formatMoney = (value: number) =>
  value.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const dynamic = "force-dynamic";

const TIER_COLOR: Record<string, string> = {
  core: "var(--viz-tier-1)",
  pro: "var(--viz-tier-2)",
  scale: "var(--viz-tier-3)",
};

export default async function AdminRevenuePage() {
  const {
    mrr,
    arr,
    arpu,
    activeSubscribers,
    trialingCount,
    pastDueCount,
    churnedLast30d,
    newSubscribersLast30d,
    churnRatePct,
    netCollectedLast30d,
    planBreakdown,
    dailySeries,
    recentTransactions,
    failedPayments,
    webhookConfigured,
    cancellationBreakdown,
  } = await getRevenueData();

  const netSubscribers = newSubscribersLast30d - churnedLast30d;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Revenue" description="MRR, subscribers and transactions from billing.">
        <LiveIndicator />
      </PageHeader>

      {!webhookConfigured && (
        <Callout icon={<TriangleAlert className="h-4 w-4" />} title="Paddle isn't connected yet">
          Payments, MRR and subscriber status update from Paddle&apos;s webhook. New figures stay at zero until{" "}
          <code className="rounded bg-(--admin-fill-strong) px-1 py-0.5 font-mono text-[12px]">PADDLE_WEBHOOK_SECRET</code> is set
          and a Paddle notification destination points at{" "}
          <code className="rounded bg-(--admin-fill-strong) px-1 py-0.5 font-mono text-[12px]">/api/webhooks/paddle</code>.
        </Callout>
      )}

      <KpiStrip>
        <Kpi
          label="MRR"
          value={formatCurrency(mrr)}
          footnote={`${formatCurrency(arr)} annualized`}
          icon={CurrencyCircleDollarIcon}
          accent
        />
        <Kpi
          label="Active subscribers"
          value={formatStat(activeSubscribers)}
          icon={UsersIcon}
          delta={{
            value: signed(newSubscribersLast30d),
            direction: newSubscribersLast30d > 0 ? "up" : "flat",
            sentiment: newSubscribersLast30d > 0 ? "positive" : "neutral",
            label: "new, last 30 days",
          }}
        />
        <Kpi label="ARPU" value={formatCurrency(arpu)} footnote="per subscriber, monthly" icon={UserIcon} />
        <Kpi
          label="Churn rate"
          value={`${churnRatePct}%`}
          tone={rateTone(churnRatePct, 0, 5, false)}
          icon={TrendDownIcon}
          delta={{
            value: `${churnedLast30d} canceled`,
            sentiment: churnedLast30d > 0 ? "negative" : "positive",
            label: "last 30 days",
          }}
        />
      </KpiStrip>

      <Panel>
        <HeroFigure value={formatMoney(netCollectedLast30d)} unit="collected" caption="Last 30 days, after refunds, and after fees and tax where the provider reports them" />
        <TimeSeriesChart
          dates={dailySeries.map((p) => p.date)}
          series={[{ label: "Collected", values: dailySeries.map((p) => p.collected) }]}
          format="currency"
          height={240}
          ariaLabel="Revenue collected per day, last 30 days"
        />
      </Panel>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel title="MRR by plan" description="Monthly-normalized, active subscribers">
          <ShareBar
            format="currency"
            emptyLabel="No paying subscribers yet"
            segments={planBreakdown.map((p) => ({
              label: p.label,
              value: p.mrr,
              color: TIER_COLOR[p.plan],
              detail: `${p.subscriberCount} sub${p.subscriberCount === 1 ? "" : "s"}`,
            }))}
          />
        </Panel>

        <Panel
          className="xl:col-span-2"
          title="Subscriber health"
          description="Trials, at-risk renewals and churn this period"
          bodyClassName="flex flex-col"
        >
          <div className="grid flex-1 grid-cols-2 gap-3 lg:grid-cols-4 nest-r-14 nest-b-1 nest-p-5 sm:nest-p-6">
            <MiniStat label="Trialing" value={formatStat(trialingCount)} hint="Not yet billed" />
            <MiniStat label="New (30d)" value={formatStat(newSubscribersLast30d)} hint={`Net ${signed(netSubscribers)} after churn`} />
            <MiniStat
              label="Past due"
              value={formatStat(pastDueCount)}
              hint="In the grace window"
              tone={pastDueCount > 0 ? "warning" : "default"}
            />
            <MiniStat
              label="Canceled (30d)"
              value={formatStat(churnedLast30d)}
              hint={`${churnRatePct}% churn`}
              tone={churnedLast30d > 0 ? "critical" : "default"}
            />
          </div>
        </Panel>
      </div>

      <Panel title="Cancellation reasons" description="From subscribers who finished the exit survey" bodyClassName="flex flex-col">
        <BarList
          items={cancellationBreakdown
            .map((r) => ({
              label: r.label,
              value: r.count,
              detail: shareDetail(r.label, r.count, sumOf(cancellationBreakdown.map((x) => x.count)), "Cancellations"),
            }))
            .sort((a, b) => b.value - a.value)}
          emptyLabel="No cancellations recorded yet"
          fill
        />
      </Panel>

      <FailedPaymentsTable payments={failedPayments} />

      <RevenueTransactionsTable transactions={recentTransactions} />
    </div>
  );
}
