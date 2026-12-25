import type { LucideProps } from "lucide-react";
import type { ComponentType } from "react";
import {
  Activity,
  AlertTriangle,
  Archive,
  ArrowRight,
  Award,
  Banknote,
  Bell,
  Blocks,
  Book,
  BookOpen,
  Bookmark,
  Briefcase,
  Building,
  Building2,
  Calendar,
  CalendarClock,
  Camera,
  Car,
  CheckCircle,
  Circle,
  Church,
  Clapperboard,
  Clock,
  CloudRain,
  Coffee,
  Coins,
  Cpu,
  DollarSign,
  Dumbbell,
  Earth,
  Edit2,
  Eye,
  Facebook,
  Factory,
  Feather,
  File,
  FileEdit,
  FileText,
  Film,
  Flag,
  FlaskConical,
  Folder,
  FolderOpen,
  Gamepad2,
  Gavel,
  Globe,
  GraduationCap,
  Hash,
  Headphones,
  Heart,
  HeartPulse,
  House,
  Image as ImageIcon,
  Instagram,
  Landmark,
  Laptop,
  LayoutDashboard,
  LayoutTemplate,
  Leaf,
  Lightbulb,
  Linkedin,
  List,
  Map as MapIcon,
  MapPin,
  Megaphone,
  MessageSquare,
  MessageSquareQuote,
  Mic,
  Microscope,
  Mountain,
  Music,
  Newspaper,
  Palette,
  Plane,
  Radio,
  Rocket,
  Scale,
  Settings,
  Shield,
  ShoppingCart,
  Smartphone,
  Smile,
  Sparkles,
  Star,
  Stethoscope,
  Sun,
  Tag,
  Trash,
  TrendingUp,
  Trophy,
  Tv,
  User,
  Users,
  Utensils,
  Video,
  Volleyball,
  Vote,
  Wheat,
  X,
  XCircle,
  Zap,
} from "lucide-react";

// lucide has no X (Twitter) mark; its "x" is the close cross.
const XLogo = ({ className }: LucideProps) => (
  <svg
    viewBox="0 0 24 24"
    width={24}
    height={24}
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

// Explicit list instead of `import * as icons` so only these icons ship.
// Covers every name used in code and menu data, plus common news-section
// icons for the free-text `icon` field on categories/events.
// shortcut: a category/event icon outside this list renders nothing; add it
// here (or switch to lucide-react's dynamic per-icon import) if admins need more.
const ICONS: Record<string, ComponentType<LucideProps>> = {
  Activity,
  AlertTriangle,
  Archive,
  ArrowRight,
  Award,
  Banknote,
  Bell,
  Blocks,
  Book,
  BookOpen,
  Bookmark,
  Briefcase,
  Building,
  Building2,
  Calendar,
  CalendarClock,
  Camera,
  Car,
  CheckCircle,
  Circle,
  Church,
  Clapperboard,
  Clock,
  CloudRain,
  Coffee,
  Coins,
  Cpu,
  DollarSign,
  Dumbbell,
  Earth,
  Edit2,
  Eye,
  Facebook,
  Factory,
  Feather,
  File,
  FileEdit,
  FileText,
  Film,
  Flag,
  FlaskConical,
  Folder,
  FolderOpen,
  Gamepad2,
  Gavel,
  Globe,
  GraduationCap,
  Hash,
  Headphones,
  Heart,
  HeartPulse,
  Home: House,
  House,
  Image: ImageIcon,
  Instagram,
  Landmark,
  Laptop,
  LayoutDashboard,
  LayoutTemplate,
  Leaf,
  Lightbulb,
  Linkedin,
  List,
  Map: MapIcon,
  MapPin,
  Megaphone,
  MessageSquare,
  MessageSquareQuote,
  Mic,
  Microscope,
  Mountain,
  Music,
  Newspaper,
  Palette,
  Plane,
  Radio,
  Rocket,
  Scale,
  Settings,
  Shield,
  ShoppingCart,
  Smartphone,
  Smile,
  Sparkles,
  Star,
  Stethoscope,
  Sun,
  Tag,
  Trash,
  TrendingUp,
  Trophy,
  Tv,
  User,
  Users,
  Utensils,
  Video,
  Volleyball,
  Vote,
  Wheat,
  X,
  XCircle,
  XLogo,
  Zap,
};

/** Icon names accepted by <Icon name="…">, in the kebab-case admins type. */
export const ICON_NAMES = Object.keys(ICONS).map((key) =>
  key.replace(/(?!^)([A-Z])/g, "-$1").toLowerCase(),
);

interface IconProps extends LucideProps {
  name: string;
}

function toPascalCase(input: string): string {
  return input
    .replace(/[_\-\s]+/g, " ")
    .trim()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join("");
}

const Icon = ({ name, ...props }: IconProps) => {
  const LucideIcon = ICONS[toPascalCase(name)];

  if (!LucideIcon) {
    console.warn(`[Icon] Unknown icon name: "${name}"`);
    return null;
  }

  return <LucideIcon {...props} />;
};

export default Icon;
