"use client";

import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import type { ChartConfig } from "@/components/ui/Chart";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/Chart";
import type { TCategoryBreakdownItem } from "@/types/dashboard.type";

// Presentational bar chart for the Admin dashboard's category breakdown.
// Categorical data (article count per category), not a time series, so this
// uses recharts' BarChart/Bar rather than the AreaChart used by
// TrendAreaChart -- kept in the same Card/ChartContainer wrapper style for
// visual consistency with the trend charts above it.
type CategoryBreakdownChartProps = {
  data: TCategoryBreakdownItem[];
};

const chartConfig = {
  count: {
    label: "Articles",
    color: "var(--primary)",
  },
} satisfies ChartConfig;

const CategoryBreakdownChart = ({ data }: CategoryBreakdownChartProps) => {
  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>Content by Category</CardTitle>
        <div className="text-muted-foreground text-sm">
          Article count per category
        </div>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <p className="text-muted-foreground text-sm">No category data yet</p>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto w-full"
            style={{ height: data.length * 32 }}
          >
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 0, right: 40, bottom: 0, left: 0 }}
            >
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="name"
                width={92}
                tickLine={false}
                axisLine={false}
                interval={0}
              />
              <ChartTooltip
                cursor={false}
                content={(props) => (
                  <ChartTooltipContent {...props} indicator="dot" />
                )}
              />
              <Bar
                dataKey="count"
                fill="var(--color-count)"
                radius={2}
                barSize={14}
              >
                <LabelList
                  dataKey="count"
                  position="right"
                  className="fill-foreground"
                />
              </Bar>
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
};

export default CategoryBreakdownChart;
