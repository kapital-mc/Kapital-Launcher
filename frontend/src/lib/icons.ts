/**
 * The only module in the app that imports `lucide-react`; eslint.config.js
 * refuses the import anywhere else.
 *
 * Every render site takes the icon as a component through components/ui/Icon,
 * so swapping the icon set is an edit here, not a sweep across the tree, and
 * the entry chunk pays only for what is re-exported (`sideEffects: false`).
 * Adding an icon: find it on https://lucide.dev/icons, add its PascalCase name
 * to the export below. Never hand-copy an SVG into a component.
 *
 * lucide-react is ISC licensed (c) Lucide Icons and Contributors.
 */
export type { LucideIcon } from 'lucide-react'

export {
  ArrowDown,
  ArrowLeft,
  BookOpen,
  Check,
  ChevronRight,
  ChevronDown,
  Clock,
  Code,
  Columns3,
  Copy,
  Download,
  Ellipsis,
  ExternalLink,
  Folder,
  FolderOpen,
  HardDrive,
  Info,
  KeyRound,
  LifeBuoy,
  Maximize2,
  // lucide's `Map`, renamed: a bare `Map` would shadow the global one.
  Map as MapIcon,
  MemoryStick,
  Minus,
  Package,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plane,
  Play,
  Plus,
  Puzzle,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Server,
  Settings,
  Skull,
  Square,
  SquareTerminal,
  Trash2,
  Triangle,
  TriangleAlert,
  Upload,
  UserRound,
  X,
} from 'lucide-react'
