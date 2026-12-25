import { Button } from "@/components/ui/Button";

const LoadFailed: React.FC<{ onRetry: () => void }> = ({ onRetry }) => (
  <div role="alert" className="space-y-4 py-16 text-center">
    <p className="text-muted-foreground">The settings could not be loaded.</p>
    <Button variant="outline" onClick={onRetry}>
      Try again
    </Button>
  </div>
);

export default LoadFailed;
