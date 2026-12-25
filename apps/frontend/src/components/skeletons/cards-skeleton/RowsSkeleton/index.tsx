/** Placeholder for a `news-list` of text rows. */
const RowsSkeleton = () => (
  <div aria-hidden className="news-list animate-pulse">
    {[1, 2, 3].map((key) => (
      <div key={key} className="space-y-2">
        <div className="bg-muted h-5 w-1/2 rounded" />
        <div className="bg-muted h-4 w-1/3 rounded" />
      </div>
    ))}
  </div>
);

export default RowsSkeleton;
