type DetailHeaderProps = {
  /** A picture or an icon box, sized by the caller. */
  media: React.ReactNode;
  title: React.ReactNode;
  meta?: (string | undefined | false)[];
  badges?: React.ReactNode;
};

/** Picture, name, a line of facts and the status of one record. */
const DetailHeader: React.FC<DetailHeaderProps> = ({
  media,
  title,
  meta = [],
  badges,
}) => (
  <div className="flex items-start gap-4 max-sm:flex-col">
    {media}
    <div className="min-w-0 space-y-2">
      <h2 className="text-xl leading-snug font-semibold break-words">
        {title}
      </h2>
      <p className="meta-line text-muted-foreground text-sm break-all">
        {meta.filter(Boolean).map((item, i) => (
          <span key={i}>{item}</span>
        ))}
      </p>
      <div className="flex flex-wrap gap-2">{badges}</div>
    </div>
  </div>
);

export default DetailHeader;
