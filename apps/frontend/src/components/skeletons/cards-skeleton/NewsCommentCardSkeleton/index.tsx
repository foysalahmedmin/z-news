const NewsCommentCardSkeleton: React.FC = () => {
  return (
    <div className="flex animate-pulse items-start gap-3 py-4">
      <div className="bg-muted size-8 shrink-0 rounded-full" />
      <div className="flex-1 space-y-2">
        <div className="bg-muted h-4 w-32 rounded" />
        <div className="bg-muted h-4 w-full rounded" />
        <div className="bg-muted h-4 w-5/6 rounded" />
      </div>
    </div>
  );
};

export default NewsCommentCardSkeleton;
