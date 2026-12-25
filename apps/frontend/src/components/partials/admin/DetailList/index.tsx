type DetailListProps = {
  title?: string;
  /** Rows without a value are left out. */
  items: [label: string, value: React.ReactNode][];
};

/** "Label, value" rows on an admin detail page. */
const DetailList: React.FC<DetailListProps> = ({ title, items }) => (
  <section>
    {title && <h2 className="mb-2 text-lg font-semibold">{title}</h2>}
    <dl className="grid md:grid-cols-2 md:gap-x-10">
      {items
        .filter(([, value]) => value || value === 0)
        .map(([label, value]) => (
          <div
            key={label}
            className="flex justify-between gap-4 border-b py-2.5 text-sm max-md:last:border-b-0 max-md:last:pb-0"
          >
            <dt className="text-muted-foreground shrink-0">{label}</dt>
            <dd className="min-w-0 text-end break-words">{value}</dd>
          </div>
        ))}
    </dl>
  </section>
);

export default DetailList;
