import { Button } from "./Button";

const LoadError: React.FC<{ onRetry: () => void }> = ({ onRetry }) => (
  <div role="alert" className="space-y-4 py-10 text-center">
    <p className="text-muted-foreground">তথ্য আনা যায়নি।</p>
    <Button variant="outline" className="foreground" onClick={onRetry}>
      আবার চেষ্টা করুন
    </Button>
  </div>
);

export default LoadError;
