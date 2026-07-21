"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { WeekdayRestockPoint } from "@/lib/types";

const chartConfig = {
  events: {
    label: "Restock events",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

type RestockWeekdayChartProps = Readonly<{
  data: readonly WeekdayRestockPoint[];
}>;

export function RestockWeekdayChart({ data }: RestockWeekdayChartProps) {
  const chartSummary = data
    .filter((point) => point.events > 0)
    .map(
      (point) =>
        `${point.weekday}: ${point.events} event${point.events === 1 ? "" : "s"}`,
    )
    .join(", ");

  return (
    <ChartContainer
      aria-label={`Restock detections by weekday. ${
        chartSummary || "No restock events observed yet"
      }.`}
      role="img"
      config={chartConfig}
      initialDimension={{ width: 640, height: 272 }}
      className="h-60 w-full sm:h-68"
    >
      <BarChart
        accessibilityLayer
        data={[...data]}
        margin={{ top: 12, right: 4, bottom: 0, left: -12 }}
      >
        <CartesianGrid vertical={false} strokeDasharray="4 4" />
        <XAxis
          dataKey="shortLabel"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
        />
        <YAxis
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          width={28}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent indicator="line" />}
        />
        <Bar
          dataKey="events"
          fill="var(--color-events)"
          radius={[8, 8, 3, 3]}
          maxBarSize={44}
        />
      </BarChart>
    </ChartContainer>
  );
}
