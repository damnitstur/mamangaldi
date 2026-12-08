'use client';

import { useState, useEffect } from 'react';
import { X, RefreshCw, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { getFallbackAdmins } from '@/app/lib/booking-admins';
import { LogoSingle } from '@/components/Logo';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  MessageScroller,
  MessageScrollerViewport,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerButton,
  MessageScrollerProvider,
} from '@/components/ui/message-scroller';
import {
  Message,
  MessageAvatar,
  MessageContent,
} from '@/components/ui/message';
import {
  Bubble,
  BubbleContent,
} from '@/components/ui/bubble';

// Import split sub-components
import MainMenu from './ulul-bot/MainMenu';
import CapacityForm from './ulul-bot/CapacityForm';
import DateForm from './ulul-bot/DateForm';
import SearchResultsMenu from './ulul-bot/SearchResultsMenu';
import NameForm from './ulul-bot/NameForm';
import AdminContactList from './ulul-bot/AdminContactList';
import VillaSelector from './ulul-bot/VillaSelector';
import VillaInquiryMenu from './ulul-bot/VillaInquiryMenu';
import FaqMenu from './ulul-bot/FaqMenu';

interface BotFilter {
  active: boolean;
  capacity: number;
  checkIn: string;
  checkOut: string;
  availableVillaIds: string[];
}

interface UlulBotProps {
  villas: any[];
  admins?: any[];
  botFilter: BotFilter;
  onChangeFilter: (filter: BotFilter) => void;
}

interface MessageData {
  sender: 'bot' | 'user';
  text: string;
  timestamp: string;
}

export default function UlulBot({ villas, admins: propAdmins, botFilter, onChangeFilter }: UlulBotProps) {
  const t = useTranslations('ululBot');

  const [mounted, setMounted] = useState(false);
  const isVisible = true;
  const [isOpen, setIsOpen] = useState(false);
  const [showSpeechBubble, setShowSpeechBubble] = useState(true);

  // Chat flow state (step 0 = Main Menu)
  const [step, setStep] = useState<number>(0);
  const [messages, setMessages] = useState<MessageData[]>([]);
  const [selectedVillaId, setSelectedVillaId] = useState<string>('');
  const [askedQuestions, setAskedQuestions] = useState<string[]>([]);

  // Inputs
  const [capacity, setCapacity] = useState<number | ''>('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [userName, setUserName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Admins state - preloaded from server props with zero network requests
  const [admins, setAdmins] = useState<any[]>(() => {
    if (propAdmins && propAdmins.length > 0) return propAdmins;
    return getFallbackAdmins();
  });
  const [loadingAdmins, setLoadingAdmins] = useState(false);

  useEffect(() => {
    if (propAdmins && propAdmins.length > 0) {
      setAdmins(propAdmins);
    }
  }, [propAdmins]);

  // Initialize first message in active locale if empty
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          sender: 'bot',
          text: t('mainMenu'),
          timestamp: new Date().toISOString(),
        },
      ]);
    }
  }, [messages.length, t]);

  // Load state from localStorage on mount (client-only)
  useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined') {
      const savedStep = localStorage.getItem('ulul_bot_step');
      const savedMessages = localStorage.getItem('ulul_bot_messages');
      const savedCapacity = localStorage.getItem('ulul_bot_capacity');
      const savedCheckIn = localStorage.getItem('ulul_bot_checkin');
      const savedCheckOut = localStorage.getItem('ulul_bot_checkout');
      const savedUserName = localStorage.getItem('ulul_bot_user_name');
      const savedSelectedVilla = localStorage.getItem('ulul_bot_selected_villa');
      const savedAskedQuestions = localStorage.getItem('ulul_bot_asked_questions');

      if (savedStep) setStep(Number(savedStep));
      if (savedMessages) {
        try {
          setMessages(JSON.parse(savedMessages));
        } catch (e) {
          // fallback
        }
      } else {
        setMessages([
          {
            sender: 'bot',
            text: t('mainMenu'),
            timestamp: new Date().toISOString(),
          },
        ]);
      }
      if (savedCapacity) setCapacity(Number(savedCapacity));
      if (savedCheckIn) setCheckIn(savedCheckIn);
      if (savedCheckOut) setCheckOut(savedCheckOut);
      if (savedUserName) setUserName(savedUserName);
      if (savedSelectedVilla) setSelectedVillaId(savedSelectedVilla);
      if (savedAskedQuestions) {
        try {
          setAskedQuestions(JSON.parse(savedAskedQuestions));
        } catch (e) {
          // fallback
        }
      }
    }
  }, [t]);

  // Save state to localStorage whenever it changes
  useEffect(() => {
    if (typeof window !== 'undefined' && step !== undefined && messages.length > 0) {
      localStorage.setItem('ulul_bot_step', String(step));
      localStorage.setItem('ulul_bot_messages', JSON.stringify(messages));
      localStorage.setItem('ulul_bot_capacity', String(capacity));
      localStorage.setItem('ulul_bot_checkin', checkIn);
      localStorage.setItem('ulul_bot_checkout', checkOut);
      localStorage.setItem('ulul_bot_user_name', userName);
      localStorage.setItem('ulul_bot_selected_villa', selectedVillaId);
      localStorage.setItem('ulul_bot_asked_questions', JSON.stringify(askedQuestions));
    }
  }, [step, messages, capacity, checkIn, checkOut, userName, selectedVillaId, askedQuestions]);

  // Listen to external filter resets (e.g., from the HomePage banner)
  useEffect(() => {
    if (!botFilter.active && step === 4) {
      handleReset();
    }
  }, [botFilter.active, step]);

  // Hide the initial speech bubble after 8 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSpeechBubble(false);
    }, 8000);
    return () => clearTimeout(timer);
  }, []);

  const addMessage = (sender: 'bot' | 'user', text: string) => {
    setMessages((prev) => [...prev, { sender, text, timestamp: new Date().toISOString() }]);
  };

  const loadAdminsList = () => {
    if (admins.length === 0) {
      setAdmins(propAdmins && propAdmins.length > 0 ? propAdmins : getFallbackAdmins());
    }
  };

  const checkCapacityAvailable = (val: number): boolean => {
    return villas.some(v => v.isActive !== false && (v.capacity || 0) >= val);
  };

  const getMaxCapacity = (): number => {
    const activeVillas = villas.filter(v => v.isActive !== false);
    if (activeVillas.length === 0) return 0;
    return Math.max(...activeVillas.map(v => v.capacity || 0));
  };

  const handleSelectCapacity = (val: number) => {
    addMessage('user', t('userSaysCapacity', { capacity: val }));
    setCapacity(val);
    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      if (!checkCapacityAvailable(val)) {
        const max = getMaxCapacity();
        addMessage('bot', t('capacityLimitExceeded', { max }));
      } else {
        setStep(2);
        addMessage('bot', t('askDates'));
      }
    }, 800);
  };

  const handleCustomCapacitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!capacity || capacity <= 0) return;

    const val = Number(capacity);
    addMessage('user', t('userSaysCapacity', { capacity: val }));
    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      if (!checkCapacityAvailable(val)) {
        const max = getMaxCapacity();
        addMessage('bot', t('capacityLimitExceeded', { max }));
      } else {
        setStep(2);
        addMessage('bot', t('askDates'));
      }
    }, 800);
  };

  const handleDatesSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkIn || !checkOut) return;

    const inDate = new Date(checkIn);
    const outDate = new Date(checkOut);
    if (inDate >= outDate) {
      alert('Tanggal check-out harus setelah tanggal check-in, kak!');
      return;
    }

    const formatDateStr = (dateStr: string) => {
      const d = new Date(dateStr);
      return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    addMessage('user', t('userDatesFormat', { dates: `${formatDateStr(checkIn)} s/d ${formatDateStr(checkOut)}` }));
    setStep(3);
    setIsLoading(true);

    addMessage('bot', t('processing'));

    try {
      const candidateVillas = villas.filter(
        (v) => v.isActive !== false && (v.capacity || 0) >= Number(capacity)
      );

      if (candidateVillas.length === 0) {
        setIsLoading(false);
        setStep(4);
        addMessage('bot', t('noCapacityMatch'));
        return;
      }

      // Generate date range [checkIn, checkOut)
      const datesInRange: string[] = [];
      const current = new Date(checkIn);
      const end = new Date(checkOut);
      while (current < end) {
        datesInRange.push(current.toISOString().split('T')[0]);
        current.setDate(current.getDate() + 1);
      }

      const availableIds: string[] = [];
      const missingSlugs: { id: string; slug: string }[] = [];

      // 1. In-memory check against preloaded bookedDates (zero network request)
      for (const villa of candidateVillas) {
        const bookedList: string[] | undefined = villa.bookedDates || villa.booked_dates;
        if (Array.isArray(bookedList)) {
          const bookedSet = new Set(bookedList);
          const isAvailable = !datesInRange.some((d) => bookedSet.has(d));
          if (isAvailable) {
            availableIds.push(String(villa.id));
          }
        } else {
          missingSlugs.push({ id: String(villa.id), slug: villa.slug });
        }
      }

      // 2. Direct static CDN/R2 JSON fallback if any villa missed bookedDates (production only)
      if (missingSlugs.length > 0 && process.env.NODE_ENV !== 'development') {
        const STORAGE_BASE = (process.env.NEXT_PUBLIC_STORAGE_URL || 'https://storage.itstur.tech').replace(/\/$/, '');
        await Promise.all(
          missingSlugs.map(async ({ id, slug }) => {
            try {
              const res = await fetch(`${STORAGE_BASE}/json/availability/${slug}.json`);
              if (res.ok) {
                const avData = await res.json();
                const bookedList = avData.booked_dates || [];
                const bookedSet = new Set(bookedList);
                if (!datesInRange.some((d: string) => bookedSet.has(d))) {
                  availableIds.push(id);
                }
              }
            } catch {
              availableIds.push(id);
            }
          })
        );
      } else if (missingSlugs.length > 0) {
        // Dev mode: semua villa dari JSON lokal dianggap tersedia jika tidak ada bookedDates
        missingSlugs.forEach(({ id }) => {
          if (!availableIds.includes(id)) {
            availableIds.push(id);
          }
        });
      }

      setIsLoading(false);
      setStep(4);

      if (availableIds.length > 0) {
        addMessage('bot', t('successMatch', { count: availableIds.length }));
        onChangeFilter({
          active: true,
          capacity: Number(capacity),
          checkIn,
          checkOut,
          availableVillaIds: availableIds,
        });

        setTimeout(() => {
          const section = document.getElementById('villa-categories');
          if (section) {
            section.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 300);
      } else {
        addMessage('bot', t('noDatesMatch'));
      }
    } catch (error) {
      console.error('Error in UlulBot availability check:', error);
      setIsLoading(false);
      setStep(4);
      addMessage('bot', t('errorChecking'));
    }
  };

  const handleTanyaAdminClick = () => {
    addMessage('user', t('contactAdminBtn'));
    if (!userName.trim()) {
      setStep(5);
      addMessage('bot', t('askName'));
    } else {
      setStep(6);
      loadAdminsList();
      addMessage('bot', t('contactAdminsMessage'));
    }
  };

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) return;

    addMessage('user', t('userSaysName', { name: userName.trim() }));
    setStep(6);
    loadAdminsList();

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      addMessage('bot', t('contactAdminsMessage'));
    }, 600);
  };

  const handleContactAdmin = (admin: any) => {
    const formatDate = (dateStr: string) => {
      if (!dateStr) return '';
      const d = new Date(dateStr);
      return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const text = `Halo ${admin.name}, saya ${userName.trim()}. Saya tertarik dengan rekomendasi villa dari Ulul Bot (Kapasitas: ${capacity} orang, Tanggal: ${formatDate(checkIn)} s/d ${formatDate(checkOut)}).`;
    const encodedText = encodeURIComponent(text);

    const url = `${admin.whatsappUrl}?text=${encodedText}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Expanded Bot Data Handlers
  const handleSelectMainMenuOption = (option: 'filter' | 'details' | 'faq') => {
    setIsLoading(true);
    setAskedQuestions([]);
    if (option === 'filter') {
      addMessage('user', t('menuFilter'));
      setTimeout(() => {
        setIsLoading(false);
        setStep(1);
        addMessage('bot', t('greeting'));
      }, 600);
    } else if (option === 'details') {
      addMessage('user', t('menuDetails'));
      setTimeout(() => {
        setIsLoading(false);
        setStep(10);
        addMessage('bot', t('selectVilla'));
      }, 600);
    } else if (option === 'faq') {
      addMessage('user', t('menuFaq'));
      setTimeout(() => {
        setIsLoading(false);
        setStep(20);
        addMessage('bot', t('mainMenu'));
      }, 600);
    }
  };

  const handleSelectVilla = (villa: any) => {
    addMessage('user', villa.name);
    setSelectedVillaId(String(villa.id));
    setAskedQuestions([]);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setStep(11);
      addMessage('bot', t('villaMenuTitle', { name: villa.name }));
    }, 600);
  };

  const getSelectedVilla = () => {
    return villas.find(v => String(v.id) === selectedVillaId);
  };

  const handleAskPricing = () => {
    const villa = getSelectedVilla();
    if (!villa) return;
    addMessage('user', t('qPricing'));
    setAskedQuestions((prev) => [...prev, 'pricing']);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      const formatIdr = (num: number) => {
        if (!num) return 'Rp 0';
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
      };
      addMessage('bot', t('ansPricing', {
        name: villa.name,
        weekday: formatIdr(villa.pricing?.weekday || 0),
        friday: formatIdr(villa.pricing?.friday || 0),
        weekend: formatIdr(villa.pricing?.weekend || 0),
      }));
    }, 600);
  };

  const handleAskCapacityDetail = () => {
    const villa = getSelectedVilla();
    if (!villa) return;
    addMessage('user', t('qCapacity'));
    setAskedQuestions((prev) => [...prev, 'capacity']);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      addMessage('bot', t('ansCapacity', {
        name: villa.name,
        capacity: villa.capacity || 0,
      }));
    }, 600);
  };

  const handleAskAmenities = () => {
    const villa = getSelectedVilla();
    if (!villa) return;
    addMessage('user', t('qAmenities'));
    setAskedQuestions((prev) => [...prev, 'amenities']);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      const activeAmenities: string[] = [];
      const am = villa.amenities || {};
      if (am.private_pool) activeAmenities.push('Kolam Renang Pribadi (Private Pool)');
      if (am.wifi) activeAmenities.push('Wi-Fi');
      if (am.biliard) activeAmenities.push('Meja Billiard');
      if (am.karaoke) activeAmenities.push('Karaoke & Sound System');
      if (am.kitchen_set) activeAmenities.push('Dapur Lengkap (Kitchen Set)');
      if (am.alat_bbq) activeAmenities.push('Alat BBQ');
      if (am.water_heater) activeAmenities.push('Pemanas Air (Water Heater)');
      if (am.playground) activeAmenities.push('Playground / Tempat Bermain');
      if (am.gathering_space) activeAmenities.push('Area Kumpul (Gathering Space)');

      const listString = activeAmenities.length > 0
        ? activeAmenities.map(item => `- ${item}`).join('\n')
        : '- Info fasilitas detail belum tersedia';

      addMessage('bot', t('ansAmenities', {
        name: villa.name,
        amenities: listString,
      }));
    }, 600);
  };

  const handleAskLocation = () => {
    const villa = getSelectedVilla();
    if (!villa) return;
    addMessage('user', t('qLocation'));
    setAskedQuestions((prev) => [...prev, 'location']);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      addMessage('bot', t('ansLocation', {
        name: villa.name,
        area: villa.location?.area || 'Puncak',
        view: villa.location?.pemandangan || 'Pemandangan alam yang indah',
        access: villa.location?.dari_jalan_utama || 'Akses jalan mudah',
      }));
    }, 600);
  };

  const handleAskParking = () => {
    const villa = getSelectedVilla();
    if (!villa) return;
    addMessage('user', t('qParking'));
    setAskedQuestions((prev) => [...prev, 'parking']);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      addMessage('bot', t('ansParking', {
        name: villa.name,
        parking: villa.location?.parkir || 'Parkir memadai',
      }));
    }, 600);
  };

  const handleAskBookingGuide = () => {
    addMessage('user', t('qBookingGuide'));
    setAskedQuestions((prev) => [...prev, 'booking']);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      addMessage('bot', t('ansBookingGuide'));
    }, 600);
  };

  const handleAskCheckinRules = () => {
    addMessage('user', t('qCheckinRules'));
    setAskedQuestions((prev) => [...prev, 'checkin']);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      addMessage('bot', t('ansCheckinRules'));
    }, 600);
  };

  const handleAskAlcoholBan = () => {
    addMessage('user', t('qAlcoholBan'));
    setAskedQuestions((prev) => [...prev, 'alcohol']);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      addMessage('bot', t('ansAlcoholBan'));
    }, 600);
  };

  const handleAskReschedule = () => {
    addMessage('user', t('qReschedule'));
    setAskedQuestions((prev) => [...prev, 'reschedule']);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      addMessage('bot', t('ansReschedule'));
    }, 600);
  };

  const handleAskCancelRefund = () => {
    addMessage('user', t('qCancelRefund'));
    setAskedQuestions((prev) => [...prev, 'cancelRefund']);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      addMessage('bot', t('ansCancelRefund'));
    }, 600);
  };

  const handleAskAntiScam = () => {
    addMessage('user', t('qAntiScam'));
    setAskedQuestions((prev) => [...prev, 'antiScam']);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      addMessage('bot', t('ansAntiScam'));
    }, 600);
  };

  const handleBackToMainMenu = () => {
    addMessage('user', t('backToMenu'));
    setAskedQuestions([]);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setStep(0);
      addMessage('bot', t('mainMenu'));
    }, 600);
  };

  const handleBackToVillas = () => {
    addMessage('user', t('backToVillas'));
    setAskedQuestions([]);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setStep(10);
      addMessage('bot', t('selectVilla'));
    }, 600);
  };

  const handleClearChat = () => {
    setCapacity('');
    setCheckIn('');
    setCheckOut('');
    setUserName('');
    setStep(0);
    setSelectedVillaId('');
    setAskedQuestions([]);
    setMessages([
      {
        sender: 'bot',
        text: t('mainMenu'),
        timestamp: new Date().toISOString(),
      },
    ]);
    onChangeFilter({
      active: false,
      capacity: 0,
      checkIn: '',
      checkOut: '',
      availableVillaIds: [],
    });
    if (typeof window !== 'undefined') {
      localStorage.removeItem('ulul_bot_step');
      localStorage.removeItem('ulul_bot_messages');
      localStorage.removeItem('ulul_bot_capacity');
      localStorage.removeItem('ulul_bot_checkin');
      localStorage.removeItem('ulul_bot_checkout');
      localStorage.removeItem('ulul_bot_user_name');
      localStorage.removeItem('ulul_bot_filter');
      localStorage.removeItem('ulul_bot_selected_villa');
      localStorage.removeItem('ulul_bot_asked_questions');
    }
  };

  const handleReset = () => {
    setCapacity('');
    setCheckIn('');
    setCheckOut('');
    setStep(0);
    setSelectedVillaId('');
    setAskedQuestions([]);
    onChangeFilter({
      active: false,
      capacity: 0,
      checkIn: '',
      checkOut: '',
      availableVillaIds: [],
    });
    addMessage('bot', t('mainMenu'));
  };

  if (!isVisible) return null;

  if (!mounted) {
    return null;
  }

  return (
    <div className="fixed bottom-15 end-4 z-50 flex flex-col items-end font-sans">

      {/* Speech Bubble (collapsed status) */}
      {!isOpen && showSpeechBubble && (
        <div className="mb-3 me-1 flex items-start animate-bounce max-w-[220px]">
          <div className="bg-popover text-popover-foreground text-xs px-3.5 py-2.5 rounded-2xl shadow-xl border border-border relative font-medium leading-relaxed">
            {t('bubbleText')}
            <div className="absolute bottom-[-6px] end-6 w-3 h-3 bg-popover border-r border-b border-border rotate-45"></div>
          </div>
          <button
            onClick={() => setShowSpeechBubble(false)}
            className="bg-popover/90 border border-border p-1 rounded-full -ms-2 -mt-2 shadow hover:bg-muted text-muted-foreground hover:text-foreground"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      <Popover open={isOpen} onOpenChange={(open) => {
        setIsOpen(open);
        if (open) setShowSpeechBubble(false);
      }}>
        <PopoverTrigger asChild>
          <button
            className={`w-14 h-14 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 relative hover:scale-105 active:scale-95 ${isOpen
              ? 'bg-muted text-foreground ring-2 ring-primary/30'
              : 'bg-primary text-primary-foreground'
              }`}
          >
            {isOpen ? (
              <X className="w-6 h-6 animate-in spin-in duration-300" />
            ) : (
              <LogoSingle className="w-6 h-6" variant="foreground" />
            )}

            <span className="absolute top-0 end-0 flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-600 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border-2 border-background"></span>
            </span>
          </button>
        </PopoverTrigger>

        <PopoverContent
          side="top"
          align="end"
          sideOffset={12}
          className="p-0 border-0 bg-transparent shadow-none w-auto max-w-[calc(100vw-2rem)] z-50 outline-none"
        >
          <div className="w-[360px] max-w-full h-[460px] rounded-2xl shadow-2xl border border-border bg-card/95 backdrop-blur-md text-card-foreground overflow-hidden flex flex-col transition-all duration-300 animate-in slide-in-from-bottom-5 data-open:zoom-in-95 data-closed:zoom-out-95">
            {/* Header */}
            <div className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between shadow-md">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-primary-foreground/20 flex items-center justify-center relative shadow-inner">
                  <LogoSingle className="w-5 h-5" variant="foreground" />
                  <span className="absolute bottom-0 end-0 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-primary"></span>
                </div>
                <div>
                  <h4 className="font-bold text-sm leading-tight text-primary-foreground">Asisten Mamang Aldi</h4>
                  <p className="text-[10px] text-primary-foreground/80 font-medium">Virtual Assistant • Online</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={handleClearChat}
                  title="Clear Chat"
                  className="text-primary-foreground/80 hover:text-primary-foreground p-1 rounded-lg hover:bg-primary-foreground/10 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-primary-foreground/80 hover:text-primary-foreground p-1 rounded-lg hover:bg-primary-foreground/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <MessageScrollerProvider>
              <div className="relative flex-1 min-h-0">
                <div className="absolute inset-0 vlr bg-pattren-c pointer-events-none" />
                <MessageScroller className="h-full bg-transparent relative z-10">
                  <MessageScrollerViewport className="p-4 scrollbar-thin">
                    <MessageScrollerContent className="gap-4">
                      {messages.map((msg, index) => {
                        const isUser = msg.sender === 'user';
                        return (
                          <MessageScrollerItem
                            key={index}
                            scrollAnchor={index === messages.length - 1 && !isLoading}
                          >
                            <Message align={isUser ? 'end' : 'start'}>
                              {!isUser && (
                                <MessageAvatar className="w-8 h-8 rounded-full bg-muted border border-primary/20 flex items-center justify-center text-primary shadow-sm shrink-0">
                                  <LogoSingle className="w-4 h-4" variant="primary" />
                                </MessageAvatar>
                              )}

                              <MessageContent>
                                <Bubble variant={isUser ? 'default' : 'secondary'}>
                                  <BubbleContent className={isUser
                                    ? 'bg-primary text-primary-foreground rounded-se-none border-0 text-xs py-2 px-3.5 font-medium whitespace-pre-line'
                                    : 'bg-muted text-foreground rounded-ss-none border-0 text-xs py-2 px-3.5  font-medium whitespace-pre-line'
                                  }>
                                    {msg.text}
                                  </BubbleContent>
                                </Bubble>
                              </MessageContent>
                            </Message>
                          </MessageScrollerItem>
                        );
                      })}

                      {/* Loading Indicator */}
                      {isLoading && (
                        <MessageScrollerItem scrollAnchor={true}>
                          <Message align="start">
                            <MessageAvatar className="w-8 h-8 rounded-full bg-muted border border-primary/20 flex items-center justify-center shadow-sm shrink-0">
                              <LogoSingle className="w-4 h-4" variant="primary" />
                            </MessageAvatar>
                            <MessageContent>
                              <Bubble variant="secondary">
                                <BubbleContent className="bg-muted text-foreground rounded-ss-none border-0 py-3 px-3.5 shadow-sm">
                                  <ShimmerDemo />
                                </BubbleContent>
                              </Bubble>
                            </MessageContent>
                          </Message>
                        </MessageScrollerItem>
                      )}
                    </MessageScrollerContent>
                    <MessageScrollerButton />
                  </MessageScrollerViewport>
                </MessageScroller>
              </div>
            </MessageScrollerProvider>

            {/* Interactive Inputs */}
            <div className="p-3 border-t border-border bg-muted/30">

              {/* Step 0: Main Menu */}
              {step === 0 && !isLoading && (
                <MainMenu
                  t={t}
                  onSelectOption={handleSelectMainMenuOption}
                />
              )}

              {/* Step 1: Capacity Quick buttons & input */}
              {step === 1 && !isLoading && (
                <CapacityForm
                  capacity={capacity}
                  setCapacity={setCapacity}
                  onSelectCapacity={handleSelectCapacity}
                  onSubmitCustom={handleCustomCapacitySubmit}
                  onBack={handleBackToMainMenu}
                  t={t}
                />
              )}

              {/* Step 2: Date select */}
              {step === 2 && !isLoading && (
                <DateForm
                  checkIn={checkIn}
                  setCheckIn={setCheckIn}
                  checkOut={checkOut}
                  setCheckOut={setCheckOut}
                  onSubmit={handleDatesSubmit}
                  onBack={handleBackToMainMenu}
                  t={t}
                />
              )}

              {/* Step 4: Search Results (Filter active) */}
              {step === 4 && !isLoading && (
                <SearchResultsMenu
                  activeFilter={botFilter.active}
                  onTanyaAdmin={handleTanyaAdminClick}
                  onReset={handleReset}
                  onTurnOffFilter={() => {
                    handleReset();
                    setIsOpen(false);
                  }}
                  onBackToMenu={handleBackToMainMenu}
                  t={t}
                />
              )}

              {/* Step 5: Name custom input */}
              {step === 5 && !isLoading && (
                <NameForm
                  userName={userName}
                  setUserName={setUserName}
                  onSubmit={handleNameSubmit}
                  t={t}
                />
              )}

              {/* Step 6: Admins selection list */}
              {step === 6 && !isLoading && (
                <AdminContactList
                  admins={admins}
                  loadingAdmins={loadingAdmins}
                  onContactAdmin={handleContactAdmin}
                  onBack={() => {
                    setStep(4);
                    addMessage('bot', 'Baik kak, silakan dicek rekomendasinya.');
                  }}
                  onReset={handleReset}
                  t={t}
                />
              )}

              {/* Step 10: List of Active Villas */}
              {step === 10 && !isLoading && (
                <VillaSelector
                  villas={villas}
                  onSelectVilla={handleSelectVilla}
                  onBack={handleBackToMainMenu}
                  t={t}
                />
              )}

              {/* Step 11: Villa Inquiry Options */}
              {step === 11 && !isLoading && (
                <VillaInquiryMenu
                  askedQuestions={askedQuestions}
                  onAskPricing={handleAskPricing}
                  onAskCapacity={handleAskCapacityDetail}
                  onAskAmenities={handleAskAmenities}
                  onAskLocation={handleAskLocation}
                  onAskParking={handleAskParking}
                  onBackToVillas={handleBackToVillas}
                  onBackToMenu={handleBackToMainMenu}
                  t={t}
                />
              )}

              {/* Step 20: FAQ Options */}
              {step === 20 && !isLoading && (
                <FaqMenu
                  askedQuestions={askedQuestions}
                  onAskBooking={handleAskBookingGuide}
                  onAskCheckin={handleAskCheckinRules}
                  onAskAlcohol={handleAskAlcoholBan}
                  onAskReschedule={handleAskReschedule}
                  onAskCancelRefund={handleAskCancelRefund}
                  onAskAntiScam={handleAskAntiScam}
                  onBack={handleBackToMainMenu}
                  t={t}
                />
              )}

            </div>
          </div>
        </PopoverContent>
      </Popover>

    </div>
  );
}

export function ShimmerDemo() {
  return (
    <p className="shimmer text-sm text-muted-foreground">
      Generating response&hellip;
    </p>
  );
}
