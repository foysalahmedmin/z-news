import Icon from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

export type TStatistic = {
  title: string;
  value: number;
  icon: string;
};

type StatisticsProps = {
  items: TStatistic[];
};

/** The key figures at the top of an admin page, in one panel. */
const Statistics: React.FC<StatisticsProps> = ({ items }) => (
  <dl
    className={cn(
      "bg-border grid grid-cols-2 gap-px overflow-hidden rounded-md border",
      items.length === 3 && "grid-cols-3",
      items.length === 5 && "md:grid-cols-5",
      items.length % 4 === 0 && "md:grid-cols-4",
    )}
  >
    {items.map(({ title, value, icon }) => (
      <div
        key={title}
        className="bg-card flex flex-col gap-1 px-4 py-3 max-md:nth-[5]:last:col-span-2 lg:px-5 lg:py-4"
      >
        <dt className="text-muted-foreground flex items-center gap-2 text-sm">
          <Icon name={icon} className="size-4 shrink-0 max-sm:hidden" />
          {title}
        </dt>
        <dd className="text-xl font-semibold tabular-nums md:text-2xl">
          {value.toLocaleString("en-US")}
        </dd>
      </div>
    ))}
  </dl>
);

export default Statistics;
