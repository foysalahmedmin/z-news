const NewsDetailsSectionSkeleton: React.FC = () => {
  return (
    <div className="container max-w-4xl animate-pulse space-y-6 py-4 md:py-6">
      <div className="space-y-3">
        <div className="bg-muted h-8 w-full rounded md:h-11" />
        <div className="bg-muted h-8 w-2/3 rounded md:h-11" />
        <div className="bg-muted h-4 w-1/2 rounded" />
      </div>
      <div className="bg-muted -mx-4 aspect-video md:mx-0 md:rounded-md" />
      <div className="space-y-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="bg-muted h-4 w-full rounded" />
        ))}
      </div>
    </div>
  );
};

export default NewsDetailsSectionSkeleton;
