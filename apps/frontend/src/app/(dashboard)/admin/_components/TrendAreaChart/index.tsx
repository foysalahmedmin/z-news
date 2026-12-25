"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import type { ChartConfig } from "@/components/ui/Chart";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/Chart";

// Shared presentational trend chart for the Admin dashboard's daily
// count-over-time series (view trends, user growth, ...). Extracted from
// the old ChartAreaInteractiveSection, which fetched its own data via
// useQuery and let the viewer pick a 7d/30d/90d range. That component is
// gone now: the Admin dashboard fetches everything up front in one
// fetchAdminDashboard() call with a fixed 30-day window, so there's no
// per-chart data fetching or day-range control left to keep here -- this
// component only renders whatever `data` it's given.
type TrendPoint = { date: string; count: number };

type TrendAreaChartProps = {
  title: string;
  description: string;
  data: TrendPoint[];
  dataKey?: string;
  color?: string;
};

const TrendAreaChart = ({
  title,
  description,
  data,
  dataKey = "count",
  color = "var(--primary)",
}: TrendAreaChartProps) => {
  const chartConfig = {
    [dataKey]: {
      label: title,
      color,
    },
  } satisfies ChartConfig;

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <div className="text-muted-foreground text-sm">{description}</div>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-56 w-full sm:h-72"
        >
          <AreaChart data={data} margin={{ left: 0, right: 12 }}>
            <CartesianGrid vertical={false} />
            <YAxis
              width={32}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              tickFormatter={(value) => {
                const date = new Date(value);
                return date.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                });
              }}
            />
            <ChartTooltip
              cursor={false}
              content={(props) => (
                <ChartTooltipContent
                  {...props}
                  labelFormatter={(value) => {
                    return new Date(value as string | number).toLocaleDateString(
                      "en-US",
                      {
                        month: "short",
                        day: "numeric",
                      },
                    );
                  }}
                  indicator="dot"
                />
              )}
            />
            <Area
              dataKey={dataKey}
              type="monotone"
              fill={`var(--color-${dataKey})`}
              fillOpacity={0.15}
              stroke={`var(--color-${dataKey})`}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
};

export default TrendAreaChart;
