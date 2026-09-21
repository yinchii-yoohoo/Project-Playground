"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Delete,
  CalendarDays,
  Car,
  ChevronDown,
  Coffee,
  CreditCard,
  Dumbbell,
  Fuel,
  Gamepad2,
  GripVertical,
  HeartPulse,
  Home,
  MoreHorizontal,
  Moon,
  Pencil,
  Plane,
  Plus,
  Receipt,
  Settings2,
  ShoppingBag,
  Sun,
  Trash2,
  Utensils,
  WalletCards,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";

type Tab = "add" | "subscriptions" | "calendar";
type CategoryIconKey = keyof typeof categoryIcons;
type BrandKey = keyof typeof brandCatalog;
type Cycle = "weekly" | "monthly" | "quarterly" | "yearly";

type Category = {
  id: string;
  name: string;
  icon: CategoryIconKey;
  color: string;
};

type Expense = {
  id: string;
  amount: number;
  categoryId: string;
  date: string;
  createdAt: string;
};

type Subscription = {
  id: string;
  name: string;
  amount: number;
  cycle: Cycle;
  nextBillingDate: string;
  brand: BrandKey;
};

const categoryIcons = {
  food: Utensils,
  coffee: Coffee,
  transport: Car,
  shopping: ShoppingBag,
  bills: Receipt,
  health: HeartPulse,
  home: Home,
  fuel: Fuel,
  fun: Gamepad2,
  fitness: Dumbbell,
  travel: Plane,
  other: MoreHorizontal,
} satisfies Record<string, LucideIcon>;

const iconChoices = Object.keys(categoryIcons) as CategoryIconKey[];

type BrandDefinition = {
  name: string;
  icon?: string;
  glyph?: string;
  lucide?: LucideIcon;
  color: string;
  surface: string;
};

const brandCatalog = {
  openai: {
    name: "ChatGPT",
    icon: "/brands/openai.svg",
    color: "#111111",
    surface: "#F2F2F2",
  },
  claude: {
    name: "Claude",
    icon: "/brands/claude.svg",
    color: "#D97757",
    surface: "#FFF1EC",
  },
  netflix: {
    name: "Netflix",
    icon: "/brands/netflix.svg",
    color: "#E50914",
    surface: "#FFF0F1",
  },
  spotify: {
    name: "Spotify",
    icon: "/brands/spotify.svg",
    color: "#1DB954",
    surface: "#EAFBF0",
  },
  youtube: {
    name: "YouTube",
    icon: "/brands/youtube.svg",
    color: "#FF0033",
    surface: "#FFF0F3",
  },
  apple: {
    name: "iCloud+",
    icon: "/brands/apple.svg",
    color: "#111111",
    surface: "#F2F2F2",
  },
  disney: {
    name: "Disney+",
    icon: "/brands/disneyplus.png",
    color: "#113CCF",
    surface: "#EEF2FF",
  },
  hbomax: {
    name: "HBO Max",
    icon: "/brands/hbomax.svg",
    color: "#6A32E5",
    surface: "#F2EDFF",
  },
  viu: {
    name: "Viu",
    icon: "/brands/viu.svg",
    color: "#F5B919",
    surface: "#171717",
  },
  wetv: {
    name: "WeTV",
    icon: "/brands/wetv.svg",
    color: "#13C468",
    surface: "#F1FBF6",
  },
  iqiyi: {
    name: "iQIYI",
    icon: "/brands/iqiyi.svg",
    color: "#00DC5A",
    surface: "#EEFFF4",
  },
  monomax: {
    name: "MONOMAX",
    icon: "/brands/monomax.png",
    color: "#ED1C24",
    surface: "#151515",
  },
  appletv: {
    name: "Apple TV+",
    icon: "/brands/appletv.svg",
    color: "#111111",
    surface: "#F2F2F2",
  },
  mortgage: {
    name: "Home loan",
    lucide: Home,
    color: "#52606D",
    surface: "#EEF1F4",
  },
  carloan: {
    name: "Car payment",
    lucide: Car,
    color: "#316B83",
    surface: "#EAF5F8",
  },
  custom: {
    name: "Other",
    lucide: CreditCard,
    color: "#2785D8",
    surface: "#EAF4FF",
  },
} satisfies Record<string, BrandDefinition>;

const categoryColors = [
  "#111214",
  "#E76F51",
  "#F4A261",
  "#2A9D8F",
  "#2785D8",
  "#6C5CE7",
  "#D94D73",
  "#64748B",
];

const defaultCategories: Category[] = [
  { id: "breakfast", name: "Breakfast", icon: "food", color: "#111214" },
  { id: "lunch", name: "Lunch", icon: "food", color: "#111214" },
  { id: "dinner", name: "Dinner", icon: "food", color: "#111214" },
  { id: "coffee", name: "Coffee", icon: "coffee", color: "#111214" },
  { id: "transport", name: "Transportation", icon: "transport", color: "#111214" },
  { id: "shopping", name: "Shopping", icon: "shopping", color: "#111214" },
  { id: "bills", name: "Bills", icon: "bills", color: "#111214" },
  { id: "health", name: "Health", icon: "health", color: "#111214" },
  { id: "home", name: "Home", icon: "home", color: "#111214" },
  { id: "fuel", name: "Fuel", icon: "fuel", color: "#111214" },
  { id: "fun", name: "Entertainment", icon: "fun", color: "#111214" },
  { id: "travel", name: "Travel", icon: "travel", color: "#111214" },
];

const legacyDefaultCategoryColors: Record<string, string> = {
  breakfast: "#E76F51",
  lunch: "#F4A261",
  dinner: "#6C5CE7",
  coffee: "#8B5E3C",
  transport: "#2785D8",
  shopping: "#D94D73",
  bills: "#64748B",
  health: "#2A9D8F",
  home: "#52606D",
  fuel: "#E9A23B",
  fun: "#8B5CF6",
  travel: "#0EA5A8",
};

const cycleLabels: Record<Cycle, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Every 3 months",
  yearly: "Yearly",
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function dateKey(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseDate(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addDays(date: Date, days: number) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function defaultSubscriptions(): Subscription[] {
  const today = new Date();
  return [
    {
      id: "sample-chatgpt",
      name: "ChatGPT",
      amount: 699,
      cycle: "monthly",
      nextBillingDate: dateKey(addDays(today, 3)),
      brand: "openai",
    },
    {
      id: "sample-netflix",
      name: "Netflix",
      amount: 419,
      cycle: "monthly",
      nextBillingDate: dateKey(addDays(today, 8)),
      brand: "netflix",
    },
    {
      id: "sample-spotify",
      name: "Spotify",
      amount: 139,
      cycle: "monthly",
      nextBillingDate: dateKey(addDays(today, 13)),
      brand: "spotify",
    },
  ];
}

function formatMoney(amount: number, decimals = false) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  }).format(amount);
}

function categoryForeground(color: string) {
  const hex = color.replace("#", "");
  if (hex.length !== 6) return "#ffffff";
  const red = Number.parseInt(hex.slice(0, 2), 16);
  const green = Number.parseInt(hex.slice(2, 4), 16);
  const blue = Number.parseInt(hex.slice(4, 6), 16);
  return red * 0.299 + green * 0.587 + blue * 0.114 > 165
    ? "#111214"
    : "#ffffff";
}

function monthlyEquivalent(subscription: Subscription) {
  if (subscription.cycle === "weekly")
    return (subscription.amount * 52) / 12;
  if (subscription.cycle === "quarterly") return subscription.amount / 3;
  if (subscription.cycle === "yearly") return subscription.amount / 12;
  return subscription.amount;
}

function subscriptionOccursOn(subscription: Subscription, date: Date) {
  const anchor = parseDate(subscription.nextBillingDate);
  if (subscription.cycle === "weekly") {
    const diff = Math.round((date.getTime() - anchor.getTime()) / 86400000);
    return diff % 7 === 0;
  }
  if (date.getDate() !== anchor.getDate()) return false;
  const monthDiff =
    (date.getFullYear() - anchor.getFullYear()) * 12 +
    date.getMonth() -
    anchor.getMonth();
  if (subscription.cycle === "monthly") return true;
  if (subscription.cycle === "quarterly") return monthDiff % 3 === 0;
  return date.getMonth() === anchor.getMonth();
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function BrandLogo({
  brand,
  size = 22,
}: {
  brand: BrandKey;
  size?: number;
}) {
  const item = brandCatalog[brand];
  if ("icon" in item && item.icon) {
    return (
      <img
        aria-hidden="true"
        alt=""
        src={item.icon}
        width={size}
        height={size}
      />
    );
  }
  if ("lucide" in item && item.lucide) {
    const Logo = item.lucide;
    return <Logo aria-hidden="true" size={size} color={item.color} />;
  }
  return <span className="brand-glyph" style={{ color: item.color }}>{"glyph" in item ? item.glyph : "•"}</span>;
}

function SortableCategoryRow({
  category,
  onEdit,
  onDelete,
}: {
  category: Category;
  onEdit: (category: Category) => void;
  onDelete: (id: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id });
  const Icon = categoryIcons[category.icon];

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`category-sort-row ${isDragging ? "is-dragging" : ""}`}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        className="drag-handle"
        aria-label={`Reorder ${category.name}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical size={19} />
      </button>
      <span className="category-sort-icon" style={{ color: category.color }}>
        <Icon size={21} strokeWidth={1.8} />
      </span>
      <span className="category-sort-name">{category.name}</span>
      <button
        type="button"
        className="icon-button small"
        aria-label={`Edit ${category.name}`}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => onEdit(category)}
      >
        <Pencil size={17} />
      </button>
      <button
        type="button"
        className="icon-button small danger"
        aria-label={`Delete ${category.name}`}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => onDelete(category.id)}
      >
        <Trash2 size={17} />
      </button>
    </div>
  );
}

function AddCategoryForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: Category | null;
  onSave: (name: string, icon: CategoryIconKey, color: string) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [icon, setIcon] = useState<CategoryIconKey>(
    initial?.icon ?? "other",
  );
  const [color, setColor] = useState(initial?.color ?? categoryColors[0]);

  return (
    <div className="category-form">
      <div className="field-label">
        {initial ? "Edit category" : "New category"}
      </div>
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Category name"
        maxLength={24}
        autoFocus={Boolean(initial)}
      />
      <div className="icon-picker" aria-label="Choose an icon">
        {iconChoices.map((key) => {
          const Icon = categoryIcons[key];
          return (
            <button
              type="button"
              key={key}
              className={icon === key ? "active" : ""}
              onClick={() => setIcon(key)}
              aria-label={key}
              style={icon === key ? { background: color, borderColor: color } : undefined}
            >
              <Icon size={20} />
            </button>
          );
        })}
      </div>
      <div className="color-picker" aria-label="Choose a category color">
        {categoryColors.map((option) => (
          <button
            type="button"
            key={option}
            className={color === option ? "active" : ""}
            style={{ background: option }}
            onClick={() => setColor(option)}
            aria-label={`Use color ${option}`}
          />
        ))}
      </div>
      <div className="form-actions">
        {onCancel && (
          <button
            type="button"
            className="secondary-button"
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
        <button
          type="button"
          className="primary-button compact"
          disabled={!name.trim()}
          onClick={() => onSave(name.trim(), icon, color)}
        >
          {initial ? "Save" : "Add category"}
        </button>
      </div>
    </div>
  );
}

function MonthCalendar({
  month,
  expenses,
  subscriptions,
  categories,
  selectedDate,
  onSelect,
}: {
  month: Date;
  expenses: Expense[];
  subscriptions: Subscription[];
  categories: Category[];
  selectedDate: string;
  onSelect: (date: string) => void;
}) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: Array<Date | null> = Array.from(
    { length: firstWeekday + daysInMonth },
    (_, index) =>
      index < firstWeekday
        ? null
        : new Date(year, monthIndex, index - firstWeekday + 1),
  );
  while (cells.length % 7) cells.push(null);
  const categoryMap = new Map(
    categories.map((category) => [category.id, category]),
  );

  return (
    <div className="calendar-wrap">
      <div className="weekday-row">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="month-grid">
        {cells.map((date, index) => {
          if (!date)
            return (
              <span
                className="calendar-cell empty"
                key={`empty-${index}`}
              />
            );
          const key = dateKey(date);
          const dayExpenses = expenses.filter(
            (expense) => expense.date === key,
          );
          const due = subscriptions.filter((subscription) =>
            subscriptionOccursOn(subscription, date),
          );
          const total = dayExpenses.reduce(
            (sum, expense) => sum + expense.amount,
            0,
          );
          const active = key === selectedDate;
          const today = key === dateKey(new Date());
          return (
            <button
              type="button"
              className={`calendar-cell ${active ? "selected" : ""}`}
              key={key}
              onClick={() => onSelect(key)}
              aria-label={`${date.toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
              })}${total ? `, spent ${total} baht` : ""}`}
            >
              <span className={`day-number ${today ? "today" : ""}`}>
                {date.getDate()}
              </span>
              {total > 0 && (
                <span className="expense-total">
                  ฿{formatMoney(total)}
                </span>
              )}
              {due.length > 0 && (
                <span className="calendar-subscriptions">
                  {due.slice(0, 2).map((subscription) => (
                    <span key={subscription.id} title={subscription.name}>
                      <BrandLogo brand={subscription.brand} size={11} />
                    </span>
                  ))}
                  {due.length > 2 && <small>+{due.length - 2}</small>}
                </span>
              )}
              {dayExpenses.length > 0 && (
                <span className="sr-only">
                  {dayExpenses
                    .map(
                      (expense) =>
                        categoryMap.get(expense.categoryId)?.name,
                    )
                    .join(", ")}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function SpendApp() {
  const [tab, setTab] = useState<Tab>("add");
  const [dark, setDark] = useState(false);
  const [categories, setCategories] =
    useState<Category[]>(defaultCategories);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [subscriptions, setSubscriptions] =
    useState<Subscription[]>(defaultSubscriptions);
  const [amount, setAmount] = useState("0");
  const [selectedCategory, setSelectedCategory] = useState(
    defaultCategories[0].id,
  );
  const [expenseDate, setExpenseDate] = useState(dateKey(new Date()));
  const [categorySheetOpen, setCategorySheetOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [categoryFormOpen, setCategoryFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<Category | null>(null);
  const [subscriptionDialogOpen, setSubscriptionDialogOpen] =
    useState(false);
  const [editingSubscriptionId, setEditingSubscriptionId] =
    useState<string | null>(null);
  const [subDraft, setSubDraft] = useState({
    brand: "openai" as BrandKey,
    name: "ChatGPT",
    amount: "699",
    cycle: "monthly" as Cycle,
    nextBillingDate: dateKey(addDays(new Date(), 30)),
  });
  const [calendarMonth, setCalendarMonth] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(
    dateKey(new Date()),
  );
  const [hydrated, setHydrated] = useState(false);
  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const calendarSwipeStart = useRef<{ x: number; y: number } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 280, tolerance: 7 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useEffect(() => {
    try {
      const storedCategories = localStorage.getItem("spend.categories");
      const storedExpenses = localStorage.getItem("spend.expenses");
      const storedSubscriptions = localStorage.getItem(
        "spend.subscriptions",
      );
      if (storedCategories) {
        const parsed = JSON.parse(storedCategories) as Array<
          Omit<Category, "color"> & { color?: string }
        >;
        setCategories(
          parsed.map((category, index) => {
            const savedColor = category.color;
            const wasLegacyDefault =
              savedColor && legacyDefaultCategoryColors[category.id] === savedColor;
            return {
              ...category,
              color: wasLegacyDefault
                ? "#111214"
                : savedColor ?? categoryColors[index % categoryColors.length],
            };
          }),
        );
      }
      if (storedExpenses) setExpenses(JSON.parse(storedExpenses));
      if (storedSubscriptions) {
        const parsed = JSON.parse(storedSubscriptions) as Subscription[];
        setSubscriptions(
          parsed.map((subscription) => ({
            ...subscription,
            brand:
              subscription.brand in brandCatalog
                ? subscription.brand
                : "custom",
          })),
        );
      }
    } catch {
      toast.error("Your saved data could not be loaded.");
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("theme-dark", dark);
    return () => document.documentElement.classList.remove("theme-dark");
  }, [dark]);

  useEffect(() => {
    if (hydrated)
      localStorage.setItem(
        "spend.categories",
        JSON.stringify(categories),
      );
  }, [categories, hydrated]);

  useEffect(() => {
    if (hydrated)
      localStorage.setItem("spend.expenses", JSON.stringify(expenses));
  }, [expenses, hydrated]);

  useEffect(() => {
    if (hydrated)
      localStorage.setItem(
        "spend.subscriptions",
        JSON.stringify(subscriptions),
      );
  }, [subscriptions, hydrated]);

  const addExpense = (input?: {
    amount: number;
    categoryId: string;
    date?: string;
  }) => {
    const numericAmount = input?.amount ?? Number(amount);
    const categoryId = input?.categoryId ?? selectedCategory;
    if (
      !numericAmount ||
      numericAmount <= 0 ||
      !categories.some((category) => category.id === categoryId)
    )
      return false;

    setExpenses((current) => [
      ...current,
      {
        id: makeId("expense"),
        amount: numericAmount,
        categoryId,
        date: input?.date ?? expenseDate,
        createdAt: new Date().toISOString(),
      },
    ]);
    setAmount("0");
    if (!input) {
      navigator.vibrate?.(16);
      toast.success("Expense added");
    }
    return true;
  };

  const saveSubscription = () => {
    const numericAmount = Number(subDraft.amount);
    if (
      !subDraft.name.trim() ||
      !numericAmount ||
      !subDraft.nextBillingDate
    )
      return false;

    const next: Subscription = {
      id: editingSubscriptionId ?? makeId("subscription"),
      name: subDraft.name.trim(),
      amount: numericAmount,
      cycle: subDraft.cycle,
      nextBillingDate: subDraft.nextBillingDate,
      brand: subDraft.brand,
    };

    setSubscriptions((current) =>
      editingSubscriptionId
        ? current.map((item) =>
            item.id === editingSubscriptionId ? next : item,
          )
        : [...current, next],
    );
    setSubscriptionDialogOpen(false);
    setEditingSubscriptionId(null);
    toast.success(
      editingSubscriptionId
        ? "Subscription updated"
        : "Subscription added",
    );
    return true;
  };

  useEffect(() => {
    const doc = document as typeof document & {
      modelContext?: {
        registerTool: (
          tool: unknown,
          options?: { signal?: AbortSignal },
        ) => void | Promise<void>;
      };
    };
    if (!doc.modelContext?.registerTool) return;
    const lifecycle = new AbortController();
    const register = async () => {
      await doc.modelContext?.registerTool(
        {
          name: "add_expense",
          title: "Add expense",
          description:
            "Add an expense to JAI using an existing category ID.",
          inputSchema: {
            type: "object",
            properties: {
              amount: { type: "number", exclusiveMinimum: 0 },
              categoryId: { type: "string" },
              date: {
                type: "string",
                pattern: "^\\d{4}-\\d{2}-\\d{2}$",
              },
            },
            required: ["amount", "categoryId"],
            additionalProperties: false,
          },
          annotations: {
            readOnlyHint: false,
            untrustedContentHint: false,
          },
          execute(input: unknown) {
            const value = input as {
              amount?: number;
              categoryId?: string;
              date?: string;
            };
            if (
              typeof value.amount !== "number" ||
              typeof value.categoryId !== "string" ||
              !addExpense({
                amount: value.amount,
                categoryId: value.categoryId,
                date: value.date,
              })
            )
              throw new Error("Invalid expense");
            return {
              status: "added",
              amount: value.amount,
              categoryId: value.categoryId,
            };
          },
        },
        { signal: lifecycle.signal },
      );
    };
    void register().catch(() => undefined);
    return () => lifecycle.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories]);

  const monthlyTotal = useMemo(
    () =>
      subscriptions.reduce(
        (sum, subscription) => sum + monthlyEquivalent(subscription),
        0,
      ),
    [subscriptions],
  );
  const homeCategories = categories.slice(0, 8);
  const moreCategories = categories.slice(8);
  const selectedMoreCategory = moreCategories.find(
    (category) => category.id === selectedCategory,
  );
  const selectedDayExpenses = expenses.filter(
    (expense) => expense.date === selectedCalendarDate,
  );
  const selectedDaySubscriptions = subscriptions.filter((subscription) =>
    subscriptionOccursOn(
      subscription,
      parseDate(selectedCalendarDate),
    ),
  );

  function pressKey(key: string) {
    if (key === "backspace") {
      setAmount((current) =>
        current.length <= 1 ? "0" : current.slice(0, -1),
      );
      return;
    }
    if (key === "." && amount.includes(".")) return;
    setAmount((current) => {
      if (
        current.includes(".") &&
        current.split(".")[1]?.length >= 2
      )
        return current;
      if (current === "0" && key !== ".") return key;
      if (current.replace(".", "").length >= 8) return current;
      return `${current}${key}`;
    });
  }

  function handleCategoryDrag(event: DragEndEvent) {
    if (!event.over || event.active.id === event.over.id) return;
    setCategories((current) => {
      const from = current.findIndex(
        (category) => category.id === event.active.id,
      );
      const to = current.findIndex(
        (category) => category.id === event.over?.id,
      );
      return arrayMove(current, from, to);
    });
  }

  function changeCalendarMonth(offset: number) {
    setCalendarMonth((currentMonth) => {
      const nextMonth = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + offset,
        1,
      );
      setSelectedCalendarDate((currentDate) => {
        const currentDay = parseDate(currentDate).getDate();
        const lastDay = new Date(
          nextMonth.getFullYear(),
          nextMonth.getMonth() + 1,
          0,
        ).getDate();
        return dateKey(
          new Date(
            nextMonth.getFullYear(),
            nextMonth.getMonth(),
            Math.min(currentDay, lastDay),
          ),
        );
      });
      return nextMonth;
    });
  }

  function startCalendarSwipe(event: ReactPointerEvent<HTMLElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    calendarSwipeStart.current = { x: event.clientX, y: event.clientY };
  }

  function finishCalendarSwipe(event: ReactPointerEvent<HTMLElement>) {
    const start = calendarSwipeStart.current;
    calendarSwipeStart.current = null;
    if (!start) return;

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25)
      return;
    changeCalendarMonth(deltaX < 0 ? 1 : -1);
  }

  function openNewSubscription() {
    setEditingSubscriptionId(null);
    setSubDraft({
      brand: "openai",
      name: "ChatGPT",
      amount: "699",
      cycle: "monthly",
      nextBillingDate: dateKey(addDays(new Date(), 30)),
    });
    setSubscriptionDialogOpen(true);
  }

  function openEditSubscription(subscription: Subscription) {
    setEditingSubscriptionId(subscription.id);
    setSubDraft({
      brand: subscription.brand,
      name: subscription.name,
      amount: String(subscription.amount),
      cycle: subscription.cycle,
      nextBillingDate: subscription.nextBillingDate,
    });
    setSubscriptionDialogOpen(true);
  }

  function openCategoryEditor(category?: Category) {
    setEditingCategory(category ?? null);
    setCategoryFormOpen(true);
    requestAnimationFrame(() =>
      categoryScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" }),
    );
  }

  return (
    <main className={`app-shell ${dark ? "dark" : ""}`}>
      <section className="app-frame">
        <header className="topbar">
          <button
            className="brand"
            type="button"
            onClick={() => setTab("add")}
            aria-label="JAI home"
          >
            <img src="/jai-icon.svg" alt="" aria-hidden="true" />
            <span className="brand-copy">
              <strong>JAI</strong>
              <small>Money, made visible.</small>
            </span>
          </button>
          <div className="top-actions">
            <button
              type="button"
              className="icon-button"
              onClick={() => setDark((value) => !value)}
              aria-label={dark ? "Use light theme" : "Use dark theme"}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              type="button"
              className="icon-button"
              onClick={() => setCategorySheetOpen(true)}
              aria-label="Manage categories"
            >
              <Settings2 />
            </button>
          </div>
        </header>

        <div className="screen-scroll">
          {tab === "add" && (
            <section className="add-screen" aria-labelledby="add-title">
              <h1 id="add-title" className="sr-only">
                Add expense
              </h1>
              <label className="date-pill">
                <span>
                  {expenseDate === dateKey(new Date())
                    ? "Today"
                    : parseDate(expenseDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                </span>
                <ChevronDown size={18} />
                <input
                  type="date"
                  value={expenseDate}
                  onChange={(event) => setExpenseDate(event.target.value)}
                  aria-label="Expense date"
                />
              </label>

              <div className="amount-display">
                <span className="currency">฿</span>
                <span>
                  {formatMoney(Number(amount), amount.includes("."))}
                </span>
              </div>

              <div className="category-heading">
                <span>Category</span>
                <button
                  type="button"
                  onClick={() => setCategorySheetOpen(true)}
                >
                  Edit
                </button>
              </div>
              <div className="category-grid">
                {homeCategories.map((category) => {
                  const Icon = categoryIcons[category.icon];
                  const selected = selectedCategory === category.id;
                  return (
                    <button
                      type="button"
                      key={category.id}
                      className={`category-card ${selected ? "selected" : ""}`}
                      onClick={() => setSelectedCategory(category.id)}
                      style={{
                        color: selected
                          ? categoryForeground(category.color)
                          : category.color,
                        background: selected ? category.color : undefined,
                        borderColor: selected ? category.color : undefined,
                      }}
                    >
                      <Icon size={23} strokeWidth={1.8} />
                      <span>{category.name}</span>
                    </button>
                  );
                })}
                {(() => {
                  const MoreIcon = selectedMoreCategory
                    ? categoryIcons[selectedMoreCategory.icon]
                    : MoreHorizontal;
                  return (
                    <button
                      type="button"
                      className={`category-card more-card ${selectedMoreCategory ? "selected" : ""}`}
                      onClick={() => setMoreSheetOpen(true)}
                      aria-label={
                        selectedMoreCategory
                          ? `${selectedMoreCategory.name} selected. Open more categories`
                          : "Open more categories"
                      }
                      style={
                        selectedMoreCategory
                          ? {
                              color: categoryForeground(
                                selectedMoreCategory.color,
                              ),
                              background: selectedMoreCategory.color,
                              borderColor: selectedMoreCategory.color,
                            }
                          : undefined
                      }
                    >
                      <MoreIcon size={23} strokeWidth={1.8} />
                      <span>
                        {selectedMoreCategory?.name ?? "More"}
                      </span>
                      {selectedMoreCategory && (
                        <i className="more-card-marker" aria-hidden="true">
                          <MoreHorizontal size={13} strokeWidth={2.2} />
                        </i>
                      )}
                    </button>
                  );
                })()}
              </div>

              <div className="keypad" aria-label="Amount keypad">
                {[
                  "1",
                  "2",
                  "3",
                  "4",
                  "5",
                  "6",
                  "7",
                  "8",
                  "9",
                  ".",
                  "0",
                  "backspace",
                ].map((key) => (
                  <button
                    type="button"
                    key={key}
                    onClick={() => pressKey(key)}
                    aria-label={key === "backspace" ? "Delete digit" : key}
                  >
                    {key === "backspace" ? (
                      <Delete strokeWidth={1.8} />
                    ) : (
                      key
                    )}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="primary-button add-expense-button"
                disabled={Number(amount) <= 0 || !selectedCategory}
                onClick={() => addExpense()}
              >
                Add expense
              </button>
            </section>
          )}

          {tab === "subscriptions" && (
            <section className="subscription-screen">
              <div className="screen-title-row">
                <div>
                  <p>Subscriptions, loans & recurring bills</p>
                  <h1>Monthly payments</h1>
                </div>
                <button
                  type="button"
                  className="round-add"
                  onClick={openNewSubscription}
                  aria-label="Add subscription"
                >
                  <Plus />
                </button>
              </div>
              <div className="subscription-total-card">
                <span>Estimated monthly</span>
                <strong>฿{formatMoney(monthlyTotal)}</strong>
                <small>
                  {subscriptions.length} active payment
                  {subscriptions.length === 1 ? "" : "s"}
                </small>
              </div>
              <div className="section-label">
                <span>Upcoming</span>
                <button type="button" onClick={() => setTab("calendar")}>
                  View calendar
                </button>
              </div>
              <div className="subscription-list">
                {subscriptions.length === 0 ? (
                  <div className="empty-state">
                    <CreditCard />
                    <h2>No subscriptions yet</h2>
                    <p>
                      Add one once. We’ll keep the next payment visible.
                    </p>
                    <button
                      type="button"
                      className="primary-button compact"
                      onClick={openNewSubscription}
                    >
                      Add subscription
                    </button>
                  </div>
                ) : (
                  subscriptions
                    .slice()
                    .sort((a, b) =>
                      a.nextBillingDate.localeCompare(b.nextBillingDate),
                    )
                    .map((subscription) => {
                      const brand = brandCatalog[subscription.brand];
                      return (
                        <article
                          className="subscription-item"
                          key={subscription.id}
                        >
                          <span
                            className="brand-logo"
                            style={{ background: brand.surface }}
                          >
                            <BrandLogo
                              brand={subscription.brand}
                              size={25}
                            />
                          </span>
                          <div className="subscription-copy">
                            <strong>{subscription.name}</strong>
                            <span>
                              {parseDate(
                                subscription.nextBillingDate,
                              ).toLocaleDateString("en-US", {
                                day: "numeric",
                                month: "short",
                              })}{" "}
                              · {cycleLabels[subscription.cycle]}
                            </span>
                          </div>
                          <div className="subscription-price">
                            <strong>
                              ฿{formatMoney(subscription.amount)}
                            </strong>
                            <span>
                              {subscription.cycle === "monthly"
                                ? "/mo"
                                : cycleLabels[subscription.cycle]}
                            </span>
                          </div>
                          <button
                            type="button"
                            className="icon-button small"
                            onClick={() =>
                              openEditSubscription(subscription)
                            }
                            aria-label={`Edit ${subscription.name}`}
                          >
                            <Pencil size={17} />
                          </button>
                        </article>
                      );
                    })
                )}
              </div>
            </section>
          )}

          {tab === "calendar" && (
            <section
              className="calendar-screen calendar-swipe-area"
              onPointerDown={startCalendarSwipe}
              onPointerUp={finishCalendarSwipe}
              onPointerCancel={() => {
                calendarSwipeStart.current = null;
              }}
            >
              <div className="screen-title-row calendar-title">
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => changeCalendarMonth(-1)}
                  aria-label="Previous month"
                >
                  <ArrowLeft />
                </button>
                <h1>
                  {calendarMonth.toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric",
                  })}
                </h1>
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => changeCalendarMonth(1)}
                  aria-label="Next month"
                >
                  <ArrowRight />
                </button>
              </div>
              <div className="calendar-legend">
                <span>
                  <i className="expense-dot" />
                  Daily expense
                </span>
                <span>
                  <i className="subscription-dot" />
                  Subscription
                </span>
                <small>Swipe to change month</small>
              </div>
              <MonthCalendar
                month={calendarMonth}
                expenses={expenses}
                subscriptions={subscriptions}
                categories={categories}
                selectedDate={selectedCalendarDate}
                onSelect={setSelectedCalendarDate}
              />
              <div className="day-detail">
                <div className="day-detail-heading">
                  <h2>
                    {parseDate(selectedCalendarDate).toLocaleDateString(
                      "en-US",
                      {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                      },
                    )}
                  </h2>
                  <span>
                    {selectedCalendarDate === dateKey(new Date())
                      ? "Today"
                      : ""}
                  </span>
                </div>

                {selectedDayExpenses.length === 0 &&
                selectedDaySubscriptions.length === 0 ? (
                  <p className="quiet-empty">
                    Nothing planned or spent.
                  </p>
                ) : null}

                {selectedDaySubscriptions.map((subscription) => (
                  <div
                    className="day-row subscription-row"
                    key={subscription.id}
                  >
                    <span
                      className="brand-logo small"
                      style={{
                        background:
                          brandCatalog[subscription.brand].surface,
                      }}
                    >
                      <BrandLogo
                        brand={subscription.brand}
                        size={18}
                      />
                    </span>
                    <div>
                      <strong>{subscription.name}</strong>
                      <span>Subscription</span>
                    </div>
                    <b>฿{formatMoney(subscription.amount)}</b>
                  </div>
                ))}

                {selectedDayExpenses.map((expense) => {
                  const category = categories.find(
                    (item) => item.id === expense.categoryId,
                  );
                  const Icon = category
                    ? categoryIcons[category.icon]
                    : MoreHorizontal;
                  return (
                    <div className="day-row" key={expense.id}>
                      <span className="expense-icon">
                        <Icon size={19} />
                      </span>
                      <div>
                        <strong>{category?.name ?? "Expense"}</strong>
                        <span>
                          {new Date(expense.createdAt).toLocaleTimeString(
                            "en-US",
                            { hour: "numeric", minute: "2-digit" },
                          )}
                        </span>
                      </div>
                      <b>฿{formatMoney(expense.amount)}</b>
                      <button
                        type="button"
                        aria-label="Delete expense"
                        onClick={() =>
                          setExpenses((current) =>
                            current.filter(
                              (item) => item.id !== expense.id,
                            ),
                          )
                        }
                      >
                        <X size={18} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        <nav className="bottom-nav" aria-label="Primary navigation">
          <button
            type="button"
            className={tab === "add" ? "active" : ""}
            onClick={() => setTab("add")}
          >
            <Plus />
            <span>Add</span>
          </button>
          <button
            type="button"
            className={tab === "calendar" ? "active" : ""}
            onClick={() => setTab("calendar")}
          >
            <CalendarDays />
            <span>Calendar</span>
          </button>
          <button
            type="button"
            className={tab === "subscriptions" ? "active" : ""}
            onClick={() => setTab("subscriptions")}
          >
            <WalletCards />
            <span>Payments</span>
          </button>
        </nav>
      </section>

      <Sheet
        open={categorySheetOpen}
        onOpenChange={(open) => {
          setCategorySheetOpen(open);
          if (!open) {
            setEditingCategory(null);
            setCategoryFormOpen(false);
          }
        }}
      >
        <SheetContent side="bottom" className="category-sheet">
          <SheetHeader className="category-sheet-header">
            <SheetTitle>Categories</SheetTitle>
            <SheetDescription>
              Your first eight appear on Add. Hold the handle to reorder.
            </SheetDescription>
          </SheetHeader>
          <div className="category-sheet-scroll" ref={categoryScrollRef}>
            <div className="category-toolbar">
              <span>{categories.length} categories</span>
              <button type="button" onClick={() => openCategoryEditor()}>
                <Plus size={17} /> New category
              </button>
            </div>

            {categoryFormOpen && (
              <AddCategoryForm
                key={editingCategory?.id ?? "new-category"}
                initial={editingCategory}
                onCancel={() => {
                  setEditingCategory(null);
                  setCategoryFormOpen(false);
                }}
                onSave={(name, icon, color) => {
                  if (editingCategory) {
                    setCategories((current) =>
                      current.map((item) =>
                        item.id === editingCategory.id
                          ? { ...item, name, icon, color }
                          : item,
                      ),
                    );
                  } else {
                    const category = {
                      id: makeId("category"),
                      name,
                      icon,
                      color,
                    };
                    setCategories((current) => [...current, category]);
                    setSelectedCategory(category.id);
                  }
                  setEditingCategory(null);
                  setCategoryFormOpen(false);
                }}
              />
            )}

            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleCategoryDrag}
            >
              <SortableContext
                items={categories.map((category) => category.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="category-sort-list">
                  {categories.map((category) => (
                    <SortableCategoryRow
                      key={category.id}
                      category={category}
                      onEdit={openCategoryEditor}
                      onDelete={(id) => {
                        if (categories.length <= 1) return;
                        setCategories((current) =>
                          current.filter((item) => item.id !== id),
                        );
                        if (selectedCategory === id)
                          setSelectedCategory(
                            categories.find((item) => item.id !== id)
                              ?.id ?? "",
                          );
                      }}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={moreSheetOpen} onOpenChange={setMoreSheetOpen}>
        <SheetContent side="bottom" className="more-sheet">
          <SheetHeader className="category-sheet-header">
            <SheetTitle>More categories</SheetTitle>
            <SheetDescription>
              Categories outside your eight quick picks.
            </SheetDescription>
          </SheetHeader>
          <div className="more-sheet-scroll">
            {moreCategories.length > 0 ? (
              <div className="more-category-grid">
                {moreCategories.map((category) => {
                  const Icon = categoryIcons[category.icon];
                  const selected = selectedCategory === category.id;
                  return (
                    <button
                      type="button"
                      key={category.id}
                      className={selected ? "selected" : ""}
                      onClick={() => {
                        setSelectedCategory(category.id);
                        setMoreSheetOpen(false);
                      }}
                      style={{
                        color: selected
                          ? categoryForeground(category.color)
                          : category.color,
                        background: selected ? category.color : undefined,
                        borderColor: selected ? category.color : undefined,
                      }}
                    >
                      <Icon size={24} />
                      <span>{category.name}</span>
                      {selected && (
                        <i className="more-category-check" aria-hidden="true">
                          <Check size={13} strokeWidth={2.5} />
                        </i>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="quiet-empty">No extra categories yet.</p>
            )}
            <button
              type="button"
              className="manage-categories-button"
              onClick={() => {
                setMoreSheetOpen(false);
                setCategorySheetOpen(true);
              }}
            >
              <Settings2 size={18} /> Manage categories
            </button>
          </div>
        </SheetContent>
      </Sheet>

      <Dialog
        open={subscriptionDialogOpen}
        onOpenChange={setSubscriptionDialogOpen}
      >
        <DialogContent className="subscription-dialog">
          <DialogHeader>
            <DialogTitle>
              {editingSubscriptionId
                ? "Edit subscription"
                : "Add subscription"}
            </DialogTitle>
            <DialogDescription>
              Track subscriptions, loans and other repeating payments.
            </DialogDescription>
          </DialogHeader>

          <div className="subscription-dialog-scroll">
            <div className="brand-picker">
              {(Object.keys(brandCatalog) as BrandKey[]).map((key) => (
                <button
                  type="button"
                  key={key}
                  className={subDraft.brand === key ? "selected" : ""}
                  onClick={() =>
                    setSubDraft((current) => ({
                      ...current,
                      brand: key,
                      name:
                        key === "custom" ? "" : brandCatalog[key].name,
                    }))
                  }
                >
                  <span style={{ background: brandCatalog[key].surface }}>
                    <BrandLogo brand={key} size={30} />
                  </span>
                  <small>{brandCatalog[key].name}</small>
                </button>
              ))}
            </div>

            <label className="dialog-field">
              <span>Name</span>
              <input
                value={subDraft.name}
                onChange={(event) =>
                  setSubDraft((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                placeholder="Payment name"
              />
            </label>
            <div className="dialog-field-grid">
              <label className="dialog-field">
                <span>Amount</span>
                <div className="money-input">
                  <i>฿</i>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    value={subDraft.amount}
                    onChange={(event) =>
                      setSubDraft((current) => ({
                        ...current,
                        amount: event.target.value,
                      }))
                    }
                  />
                </div>
              </label>
              <label className="dialog-field">
                <span>Billing cycle</span>
                <select
                  value={subDraft.cycle}
                  onChange={(event) =>
                    setSubDraft((current) => ({
                      ...current,
                      cycle: event.target.value as Cycle,
                    }))
                  }
                >
                  {(Object.keys(cycleLabels) as Cycle[]).map((cycle) => (
                    <option key={cycle} value={cycle}>
                      {cycleLabels[cycle]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="dialog-field">
              <span>Next payment</span>
              <input
                type="date"
                value={subDraft.nextBillingDate}
                onChange={(event) =>
                  setSubDraft((current) => ({
                    ...current,
                    nextBillingDate: event.target.value,
                  }))
                }
              />
            </label>
            <div className="subscription-dialog-actions">
              {editingSubscriptionId && (
                <button
                  type="button"
                  className="delete-button"
                  onClick={() => {
                    setSubscriptions((current) =>
                      current.filter(
                        (item) => item.id !== editingSubscriptionId,
                      ),
                    );
                    setSubscriptionDialogOpen(false);
                    setEditingSubscriptionId(null);
                  }}
                >
                  Delete
                </button>
              )}
              <button
                type="button"
                className="primary-button compact"
                disabled={
                  !subDraft.name.trim() ||
                  Number(subDraft.amount) <= 0 ||
                  !subDraft.nextBillingDate
                }
                onClick={saveSubscription}
              >
                Save payment
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <Toaster position="top-center" richColors />
    </main>
  );
}
