import {
  Building2,
  Users,
  Bed,
  BedDouble,
  Layers,
  Waves,
  Car,
  ThumbsUp,
  FileText,
  CheckCircle2,
  Mountain,
  Trees,
  Sparkles,
  Sun,
  Sofa,
} from 'lucide-react';

export const STEPS = [
  { id: 1, title: 'Ukuran & Bangunan', icon: Building2 },
  { id: 2, title: 'Kapasitas', icon: Users },
  { id: 3, title: 'Kamar & Kasur', icon: Bed },
  { id: 4, title: 'Kolam & Floaties', icon: Waves },
  { id: 5, title: 'Parkir', icon: Car },
  { id: 6, title: 'Kelebihan & Kekurangan', icon: ThumbsUp },
  { id: 7, title: 'Catatan Tambahan', icon: FileText },
  { id: 8, title: 'Selesai', icon: CheckCircle2 },
];

export const BED_SIZES_OPTIONS = [
  { name: 'King Bed (180x200 cm)', icon: BedDouble },
  { name: 'Queen Bed (160x200 cm)', icon: Bed },
  { name: 'Single Bed (90x200 cm)', icon: Bed },
  { name: 'Bunk Bed / Kasur Tingkat', icon: Layers },
  { name: 'Sofa Bed', icon: Sofa },
];

export const VIEW_OPTIONS = [
  { label: 'Pemandangan Gunung & Lembah', icon: Mountain },
  { label: 'Pegunungan & City Light', icon: Sparkles },
  { label: 'Kebun Teh & Hutan Pinus', icon: Trees },
  { label: 'Taman & Kolam Renang', icon: Waves },
  { label: 'Sungai & Alam Terbuka', icon: Sun },
];
