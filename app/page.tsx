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
  ChartNoAxesCombined,
  ChevronDown,
  Coffee,
  CreditCard,
  Dog,
  Dumbbell,
  GraduationCap,
  Fuel,
  Gamepad2,
  Gift,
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
  ShoppingBasket,
  Sun,
  Utensils,
  UtilityPole,
  Zap,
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
import { dateKey, parseDate, validDate, validMoney, sumMoney, formatMoney, subscriptionOccursOn, nextOccurrence, budgetCycle, type Cycle } from "@/lib/jai";

type Tab = "add" | "subscriptions" | "calendar" | "dashboard";
type CategoryIconKey = keyof typeof categoryIcons;
type BrandKey = keyof typeof brandCatalog;

type Category = {
  id: string;
  name: string;
  icon: CategoryIconKey;
  color: string;
  archived?: boolean;
};

type Expense = {
  id: string;
  amount: number;
  categoryId: string;
  date: string;
  createdAt: string;
  subscriptionId?: string;
  dueDate?: string;
  paymentName?: string;
};

type Subscription = {
  id: string;
  name: string;
  amount: number;
  cycle: Cycle;
  nextBillingDate: string;
  brand: BrandKey;
  stoppedAt?: string;
  interval?: number;
  intervalUnit?: "days" | "weeks" | "months" | "years";
  reminderDays?: number;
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
  donation: Gift,
  ev: Zap,
  utilities: UtilityPole,
  groceries: ShoppingBasket,
  pets: Dog,
  education: GraduationCap,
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
  { id: "donation", name: "Donation", icon: "donation", color: "#111214" },
  { id: "ev", name: "EV charging", icon: "ev", color: "#111214" },
  { id: "utilities", name: "Utilities", icon: "utilities", color: "#111214" },
  { id: "groceries", name: "Groceries", icon: "groceries", color: "#111214" },
  { id: "pets", name: "Pets", icon: "pets", color: "#111214" },
  { id: "education", name: "Education", icon: "education", color: "#111214" },
];

const cycleLabels: Record<Cycle, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Every 3 months",
  yearly: "Yearly",
  custom: "Custom",
};

function addDays(date: Date, days: number) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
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
  if (subscription.cycle === "custom") {
    const step = subscription.interval ?? 1;
    return subscription.amount * (subscription.intervalUnit === "days" ? 365.25 / 12 / step : subscription.intervalUnit === "weeks" ? 52 / 12 / step : subscription.intervalUnit === "years" ? 1 / 12 / step : 1 / step);
  }
  if (subscription.cycle === "weekly")
    return (subscription.amount * 52) / 12;
  if (subscription.cycle === "quarterly") return subscription.amount / 3;
  if (subscription.cycle === "yearly") return subscription.amount / 12;
  return subscription.amount;
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

type Profile = {name: string; spendingBudget: number; cycleStartDay: number; remindersEnabled: boolean};
const defaultProfile: Profile = {name:"", spendingBudget:0, cycleStartDay:1, remindersEnabled:false};
type AppData = { categories: Category[]; expenses: Expense[]; subscriptions: Subscription[]; dark: boolean; profile: Profile };
function validateData(raw: unknown): AppData {
  const fail = () => { throw new Error("Invalid backup data. No changes were made."); };
  const record = (x: unknown): Record<string, unknown> => {
    if (!x || typeof x !== "object" || Array.isArray(x)) return fail();
    return x as Record<string, unknown>;
  };
  const text = (x: unknown, max = 200): string => typeof x === "string" && x.trim() && x.length <= max ? x : fail();
  const list = (x: unknown): unknown[] => Array.isArray(x) && x.length <= 50000 ? x : fail();
  const unique = (items: {id: string}[]) => { if (new Set(items.map(x => x.id)).size !== items.length) fail(); };
  const root = record(raw);
  const categories = list(root.categories).map(value => {
    const c = record(value);
    if (c.archived !== undefined && typeof c.archived !== "boolean") fail();
    const color = c.color ?? "#111214";
    if (typeof color !== "string" || !/^#[0-9a-f]{6}$/i.test(color)) fail();
    return {id: text(c.id), name: text(c.name, 100), icon: Object.hasOwn(categoryIcons, String(c.icon)) ? c.icon as CategoryIconKey : "other", color, archived: Boolean(c.archived)} as Category;
  });
  if (!categories.length || !categories.some(c => !c.archived)) fail();
  unique(categories);
  // Existing device data predates these six presets; add only missing IDs.
  for (const preset of defaultCategories.slice(-6)) {
    if (!categories.some(c => c.id === preset.id)) categories.push({...preset});
  }
  const subscriptions = list(root.subscriptions).map(value => {
    const s = record(value);
    if (typeof s.amount !== "number" || !validMoney(s.amount) || !validDate(s.nextBillingDate) || !["weekly","monthly","quarterly","yearly","custom"].includes(String(s.cycle))) fail();
    if (s.stoppedAt !== undefined && !validDate(s.stoppedAt)) fail();
    if (s.cycle === "custom" && (!Number.isInteger(s.interval) || Number(s.interval) < 1 || Number(s.interval) > 365 || !["days","weeks","months","years"].includes(String(s.intervalUnit)))) fail();
    if (s.reminderDays !== undefined && (!Number.isInteger(s.reminderDays) || Number(s.reminderDays) < 0 || Number(s.reminderDays) > 365)) fail();
    return {id: text(s.id), name: text(s.name), amount: s.amount, cycle: s.cycle, nextBillingDate: s.nextBillingDate,
      brand: Object.hasOwn(brandCatalog, String(s.brand)) ? s.brand : "custom", ...(s.stoppedAt ? {stoppedAt:s.stoppedAt} : {}),
      ...(s.cycle === "custom" ? {interval:s.interval,intervalUnit:s.intervalUnit} : {}), reminderDays:s.reminderDays ?? 0} as Subscription;
  });
  unique(subscriptions);
  const expenses = list(root.expenses).map(value => {
    const e = record(value);
    if (typeof e.amount !== "number" || !validMoney(e.amount) || !validDate(e.date) || typeof e.createdAt !== "string" || !Number.isFinite(Date.parse(e.createdAt))) fail();
    if (e.subscriptionId !== undefined && (!validDate(e.dueDate) || !subscriptions.some(s => s.id === e.subscriptionId))) fail();
    const categoryId = text(e.categoryId);
    // Older versions allowed deleting categories: keep those receipts recoverable.
    if (!categories.some(c => c.id === categoryId)) categories.push({id:categoryId,name:"Archived category",icon:"other",color:"#111214",archived:true});
    return {id: text(e.id), categoryId, amount:e.amount, date:e.date, createdAt:e.createdAt,
      ...(e.subscriptionId !== undefined ? {subscriptionId:text(e.subscriptionId),dueDate:e.dueDate,paymentName:text(e.paymentName)} : {})} as Expense;
  });
  unique(expenses);
  const paid = expenses.filter(e => e.subscriptionId).map(e => JSON.stringify([e.subscriptionId,e.dueDate]));
  if (new Set(paid).size !== paid.length) fail();
  const p = root.profile === undefined ? defaultProfile : record(root.profile);
  if (p.name !== undefined && (typeof p.name !== "string" || p.name.length > 60)) fail();
  if (p.spendingBudget !== undefined && (typeof p.spendingBudget !== "number" || (p.spendingBudget !== 0 && !validMoney(p.spendingBudget)))) fail();
  if (p.cycleStartDay !== undefined && (!Number.isInteger(p.cycleStartDay) || Number(p.cycleStartDay) < 1 || Number(p.cycleStartDay) > 31)) fail();
  if (p.remindersEnabled !== undefined && typeof p.remindersEnabled !== "boolean") fail();
  return {categories, expenses, subscriptions, dark: root.dark === true, profile:{name:p.name as string ?? "",spendingBudget:p.spendingBudget as number ?? 0,cycleStartDay:p.cycleStartDay as number ?? 1,remindersEnabled:p.remindersEnabled === true}};
}

function BrandLogo({
  brand,
  size = 22,
}: {
  brand: BrandKey;
  size?: number;
}) {
  const item: BrandDefinition = brandCatalog[brand];
  const [failedBrand, setFailedBrand] = useState<BrandKey | null>(null);
  if ("icon" in item && item.icon && failedBrand !== brand) {
    return (
      <img
        aria-hidden="true"
        alt=""
        src={item.icon}
        width={size}
        height={size}
        onError={() => setFailedBrand(brand)}
      />
    );
  }
  if ("lucide" in item && item.lucide) {
    const Logo = item.lucide;
    return <Logo aria-hidden="true" size={size} color={item.color} />;
  }
  return <span className="brand-glyph" style={{ color: item.color }}>{item.name.slice(0, 1)}</span>;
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
      <span className="category-sort-icon" style={{ color: category.color.toLowerCase() === "#111214" ? "var(--foreground)" : category.color }}>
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
        aria-label={`Hide ${category.name}`}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => onDelete(category.id)}
      >
        <X size={17} />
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

function ExpenseEditor({expense,categories,onSave}: {expense: Expense; categories: Category[]; onSave: (expense: Expense)=>void}) {
  const [value,setValue] = useState(String(expense.amount));
  const [date,setDate] = useState(expense.date);
  const [categoryId,setCategoryId] = useState(expense.categoryId);
  return <div className="expense-editor">
    <label className="dialog-field"><span>Amount (฿)</span><input autoFocus inputMode="decimal" type="number" min="0.01" step="0.01" value={value} onChange={e=>setValue(e.target.value)} /></label>
    <label className="dialog-field"><span>Category</span><select value={categoryId} onChange={e=>setCategoryId(e.target.value)}>{categories.filter(c=>!c.archived||c.id===expense.categoryId).map(c=><option key={c.id} value={c.id}>{c.name}{c.archived?" (hidden)":""}</option>)}</select></label>
    <label className="dialog-field"><span>Date paid</span><input type="date" value={date} onChange={e=>setDate(e.target.value)} /></label>
    <button className="primary-button" disabled={!validMoney(Number(value))||!validDate(date)||!categories.some(c=>c.id===categoryId)} onClick={()=>onSave({...expense,amount:Number(value),date,categoryId})}>Save changes</button>
  </div>;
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
          const total = sumMoney(dayExpenses.map(expense => expense.amount));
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
  const [profile, setProfile] = useState<Profile>(defaultProfile);
  const [categories, setCategories] =
    useState<Category[]>(defaultCategories);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [subscriptions, setSubscriptions] =
    useState<Subscription[]>([]);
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
    amount: "",
    cycle: "monthly" as Cycle,
    interval: 2,
    intervalUnit: "months" as "days" | "weeks" | "months" | "years",
    reminderDays: 1,
    nextBillingDate: dateKey(new Date()),
  });
  const [calendarMonth, setCalendarMonth] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(
    dateKey(new Date()),
  );
  const [hydrated, setHydrated] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [storageBlocked, setStorageBlocked] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [restoreDraft, setRestoreDraft] = useState<AppData | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [brandPickerOpen, setBrandPickerOpen] = useState(false);
  const [brandQuery, setBrandQuery] = useState("");
  const [daySheetOpen, setDaySheetOpen] = useState(false);
  const [resumeSubscription, setResumeSubscription] = useState<Subscription | null>(null);
  const [resumeDate, setResumeDate] = useState(dateKey(new Date()));
  const [dashboardMode, setDashboardMode] = useState<"spending" | "recurring" | "all">("spending");
  const [calendarDirection, setCalendarDirection] = useState(1);
  const [today, setToday] = useState(dateKey(new Date()));
  const dayRef = useRef(today);
  const heldDelete = useRef(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const calendarSwipeStart = useRef<{ x: number; y: number } | null>(null);
  const calendarSwiped = useRef(false);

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
      const current = localStorage.getItem("jai.data.v2");
      const storedCategories = localStorage.getItem("spend.categories");
      const data = validateData(current ? JSON.parse(current) : {
        categories: storedCategories ? JSON.parse(storedCategories) : defaultCategories,
        expenses: JSON.parse(localStorage.getItem("spend.expenses") ?? "[]"),
        subscriptions: JSON.parse(localStorage.getItem("spend.subscriptions") ?? "[]"),
        dark: false,
        profile: defaultProfile,
      });
      queueMicrotask(()=>{
        setCategories(data.categories); setExpenses(data.expenses);
        setSubscriptions(data.subscriptions); setDark(data.dark); setProfile(data.profile);
        setSelectedCategory(data.categories.find(c => !c.archived)?.id ?? "");
      });
    } catch {
      queueMicrotask(()=>{
        setStorageBlocked(true);
        setStorageError("Saved data could not be read. Nothing has been overwritten. Restore a valid backup to continue.");
      });
    } finally { queueMicrotask(()=>setHydrated(true)); }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("theme-dark", dark);
    return () => document.documentElement.classList.remove("theme-dark");
  }, [dark]);

  useEffect(() => {
    if (!hydrated || storageBlocked) return;
    try {
      localStorage.setItem("jai.data.v2", JSON.stringify({version: 2, categories, expenses, subscriptions, dark, profile}));
      queueMicrotask(()=>setStorageError(""));
    } catch {
      queueMicrotask(()=>setStorageError("Changes are not saved to this device. Download a backup now before closing JAI."));
    }
  }, [categories, expenses, subscriptions, dark, profile, hydrated, storageBlocked]);

  useEffect(() => {
    const refresh = () => {
      const next = dateKey(new Date());
      if (next !== dayRef.current) {
        const previous = dayRef.current; dayRef.current = next; setToday(next);
        setExpenseDate(current => current === previous ? next : current);
      }
    };
    const timer = setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => { clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, []);

  useEffect(() => () => { if (holdTimer.current) clearTimeout(holdTimer.current); }, []);

  function removeExpense(expense: Expense) {
    setExpenses(current => current.filter(item => item.id !== expense.id));
    toast("Entry removed", {action: {label: "Undo", onClick: () => setExpenses(current =>
      current.some(item => item.id === expense.id) ? current : [...current, expense])}});
  }

  function markPaid(subscription: Subscription, dueDate: string) {
    if (dueDate > today || !validDate(dueDate)) return;
    const receipt: Expense = {
      id: `paid-${subscription.id}-${dueDate}`, amount: subscription.amount,
      categoryId: categories.find(c => c.id === "bills")?.id ?? categories[0].id,
      date: today, createdAt: new Date().toISOString(), subscriptionId: subscription.id,
      dueDate, paymentName: subscription.name,
    };
    setExpenses(current => current.some(e => e.subscriptionId === subscription.id && e.dueDate === dueDate)
      ? current : [...current, receipt]);
    toast.success(`${subscription.name} marked paid · ฿${formatMoney(subscription.amount)}`, {
      action: {label: "Undo", onClick: () => setExpenses(current => current.filter(e => e.id !== receipt.id))}
    });
  }

  function downloadBackup() {
    const blob = new Blob([JSON.stringify({app: "JAI", version: 2, exportedAt: new Date().toISOString(), categories, expenses, subscriptions, dark, profile}, null, 2)], {type: "application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `jai-backup-${today}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function readBackup(file?: File) {
    if (!file) return;
    try {
      if (file.size > 10_000_000) throw Error("Backup is too large (maximum 10 MB).");
      const raw = JSON.parse(await file.text());
      if (raw.app !== "JAI" || raw.version !== 2) throw Error("Choose a JAI version 2 backup.");
      setRestoreDraft(validateData(raw));
    } catch (error) { toast.error(error instanceof Error ? error.message : "Invalid backup"); }
    if (importRef.current) importRef.current.value = "";
  }

  function confirmRestore() {
    if (!restoreDraft) return;
    try {
      const previous = localStorage.getItem("jai.data.v2");
      if (previous) localStorage.setItem("jai.before-restore", previous);
      localStorage.setItem("jai.data.v2", JSON.stringify({version: 2, ...restoreDraft}));
      setCategories(restoreDraft.categories); setExpenses(restoreDraft.expenses);
      setSubscriptions(restoreDraft.subscriptions); setDark(restoreDraft.dark); setProfile(restoreDraft.profile);
      setSelectedCategory(restoreDraft.categories.find(c => !c.archived)?.id ?? "");
      setStorageBlocked(false); setStorageError(""); setRestoreDraft(null);
      toast.success("Backup restored");
    } catch { toast.error("Restore failed. Existing data has not been replaced."); }
  }

  const addExpense = (input?: {
    amount: number;
    categoryId: string;
    date?: string;
  }) => {
    const numericAmount = input?.amount ?? Number(amount);
    const categoryId = input?.categoryId ?? selectedCategory;
    if (
      !hydrated || storageBlocked || !validMoney(numericAmount) ||
      !validDate(input?.date ?? expenseDate) ||
      !categories.some((category) => category.id === categoryId && !category.archived)
    )
      return false;

    const expense: Expense = {
      id: makeId("expense"), amount: numericAmount, categoryId,
      date: input?.date ?? expenseDate, createdAt: new Date().toISOString(),
    };
    setExpenses(current => [...current, expense]);
    setAmount("0");
    if (!input) {
      setExpenseDate(today);
      navigator.vibrate?.(16);
      toast.success(`${categories.find(c => c.id === categoryId)?.name} · ฿${formatMoney(numericAmount)} saved`, {
        action: {label: "Undo", onClick: () => setExpenses(current => current.filter(e => e.id !== expense.id))}
      });
    }
    return true;
  };

  const saveSubscription = () => {
    const numericAmount = Number(subDraft.amount);
    if (
      !subDraft.name.trim() ||
      !validMoney(numericAmount) ||
      !validDate(subDraft.nextBillingDate)
    )
      return false;

    const next: Subscription = {
      ...subscriptions.find(s => s.id === editingSubscriptionId),
      id: editingSubscriptionId ?? makeId("subscription"),
      name: subDraft.name.trim(),
      amount: numericAmount,
      cycle: subDraft.cycle,
      nextBillingDate: subDraft.nextBillingDate,
      brand: subDraft.brand,
      ...(subDraft.cycle === "custom" ? {interval:subDraft.interval,intervalUnit:subDraft.intervalUnit} : {}),
      reminderDays: subDraft.reminderDays,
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
        ? "Payment updated"
        : "Payment added",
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
  }, [categories, hydrated, storageBlocked]);

  const monthlyTotal = useMemo(
    () =>
      subscriptions.filter(s => !s.stoppedAt).reduce(
        (sum, subscription) => sum + monthlyEquivalent(subscription),
        0,
      ),
    [subscriptions],
  );
  const activeCategories = categories.filter(c => !c.archived);
  const homeCategories = activeCategories.slice(0, 8);
  const moreCategories = activeCategories.slice(8);
  const upcoming = subscriptions.filter(s => !s.stoppedAt).map(subscription => {
    let due = nextOccurrence(subscription, today);
    for (let i=0; due && i<=expenses.length; i++) {
      if (!expenses.some(e => e.subscriptionId === subscription.id && e.dueDate === due)) break;
      due = nextOccurrence(subscription, dateKey(addDays(parseDate(due), 1)));
    }
    return {subscription, due};
  }).sort((a,b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"));
  useEffect(() => {
    if (!hydrated || !profile.remindersEnabled || storageBlocked) return;
    const check = () => {
      const now = dateKey(new Date());
      for (const subscription of subscriptions.filter(s=>!s.stoppedAt)) {
        const due = nextOccurrence(subscription,now);
        if (!due) continue;
        const days = Math.round((parseDate(due).getTime()-parseDate(now).getTime())/86400000);
        if (days > (subscription.reminderDays ?? 0)) continue;
        const key=`jai.reminder.${subscription.id}.${due}`;
        try { if (localStorage.getItem(key)) continue; localStorage.setItem(key,now); } catch { continue; }
        const message=`${subscription.name} · ฿${formatMoney(subscription.amount)} ${days === 0 ? "due today" : `due in ${days} day${days===1?"":"s"}`}`;
        toast(message);
        if (typeof Notification !== "undefined" && Notification.permission === "granted") new Notification("JAI · Recurring",{body:message,tag:key});
      }
    };
    check();
    const timer=setInterval(check,60000);
    window.addEventListener("focus",check);
    return ()=>{clearInterval(timer);window.removeEventListener("focus",check);};
  },[subscriptions,profile.remindersEnabled,hydrated,storageBlocked]);
  const monthKey = dateKey(calendarMonth).slice(0,7);
  const monthSpent = sumMoney(expenses.filter(e => e.date.startsWith(monthKey) && !e.subscriptionId).map(e => e.amount));
  const monthPaid = sumMoney(expenses.filter(e => e.date.startsWith(monthKey) && e.subscriptionId).map(e => e.amount));
  const monthScheduled = sumMoney(subscriptions.flatMap(s => {
    const amounts: number[] = [];
    const count = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth()+1, 0).getDate();
    for(let day=1;day<=count;day++) if(subscriptionOccursOn(s,new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),day))) amounts.push(s.amount);
    return amounts;
  }));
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
  const currentCycle = budgetCycle(parseDate(today), profile.cycleStartDay);
  const cycleSpent = sumMoney(expenses.filter(e => !e.subscriptionId && e.date >= currentCycle.start && e.date <= currentCycle.end).map(e => e.amount));
  const budgetRemaining = Math.max(0, profile.spendingBudget - cycleSpent);
  const dailyAllowance = currentCycle.daysRemaining ? budgetRemaining / currentCycle.daysRemaining : 0;
  const dashboardMonths = Array.from({length:6},(_,i)=>new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()-5+i,1));
  const dashboardSeries = dashboardMonths.map(month => {
    const key=dateKey(month).slice(0,7);
    const spend=sumMoney(expenses.filter(e=>e.date.startsWith(key) && !e.subscriptionId).map(e=>e.amount));
    const recurring=sumMoney(expenses.filter(e=>e.date.startsWith(key) && e.subscriptionId).map(e=>e.amount));
    return {label:month.toLocaleDateString("en-US",{month:"short"}), spending:spend, recurring};
  });
  const dashboardExpenses = expenses.filter(e=>e.date.startsWith(monthKey) && (dashboardMode === "all" || (dashboardMode === "recurring" ? Boolean(e.subscriptionId) : !e.subscriptionId)));
  const dashboardTotal = sumMoney(dashboardExpenses.map(e=>e.amount));
  const previousMonthKey=dateKey(new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()-1,1)).slice(0,7);
  const comparisonDay=monthKey===today.slice(0,7) ? parseDate(today).getDate() : 31;
  const previousTotal=sumMoney(expenses.filter(e=>e.date.startsWith(previousMonthKey) && parseDate(e.date).getDate()<=comparisonDay && (dashboardMode === "all" || (dashboardMode === "recurring" ? Boolean(e.subscriptionId) : !e.subscriptionId))).map(e=>e.amount));
  const comparison=previousTotal>0 ? Math.round((dashboardTotal-previousTotal)/previousTotal*100) : null;
  const categoryTotals = Array.from(dashboardExpenses.reduce((map,e)=>{
    const id=e.subscriptionId ? `recurring:${e.subscriptionId}` : e.categoryId;
    map.set(id,(map.get(id)??0)+e.amount); return map;
  },new Map<string,number>())).map(([id,total])=>({id,total,name:id.startsWith("recurring:") ? subscriptions.find(s=>s.id===id.slice(10))?.name ?? "Recurring" : categories.find(c=>c.id===id)?.name ?? "Other"})).sort((a,b)=>b.total-a.total);
  const chartColors=["#ad7955","#d5a76b","#806c5f","#b5a089","#ded0ba","#6b645e","#c8b9ab"];
  const donut = dashboardTotal ? `conic-gradient(${categoryTotals.map((c,i)=>`${chartColors[i%chartColors.length]} ${sumMoney(categoryTotals.slice(0,i).map(c=>c.total))/dashboardTotal*100}% ${sumMoney(categoryTotals.slice(0,i+1).map(c=>c.total))/dashboardTotal*100}%`).join(",")})` : "var(--line)";
  const maxTrend=Math.max(1,...dashboardSeries.map(s=>dashboardMode === "all" ? s.spending+s.recurring : s[dashboardMode]));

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
    setCalendarDirection(offset);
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
    calendarSwiped.current = true;
    setTimeout(()=>{calendarSwiped.current=false;},250);
    changeCalendarMonth(deltaX < 0 ? 1 : -1);
  }

  function openNewSubscription() {
    setEditingSubscriptionId(null);
    setSubDraft({
      brand: "openai",
      name: "ChatGPT",
      amount: "",
      cycle: "monthly",
      interval: 2,
      intervalUnit: "months",
      reminderDays: 1,
      nextBillingDate: dateKey(new Date()),
    });
    setBrandPickerOpen(true); setBrandQuery("");
    setSubscriptionDialogOpen(true);
  }

  function openEditSubscription(subscription: Subscription) {
    setBrandPickerOpen(false); setBrandQuery("");
    setEditingSubscriptionId(subscription.id);
    setSubDraft({
      brand: subscription.brand,
      name: subscription.name,
      amount: String(subscription.amount),
      cycle: subscription.cycle,
      interval: subscription.interval ?? 2,
      intervalUnit: subscription.intervalUnit ?? "months",
      reminderDays: subscription.reminderDays ?? 1,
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
            <img src="/jai-icon-v2.svg" alt="" aria-hidden="true" />
            <span className="brand-copy">
              <strong>JAI</strong>
              <small>{profile.name.trim() && tab !== "add" ? `${new Date().getHours()<12?"Good morning":new Date().getHours()<17?"Good afternoon":"Good evening"}, ${profile.name.trim().split(" ")[0]}` : "Money, made visible."}</small>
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
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings and backup"
            >
              <Settings2 />
            </button>
          </div>
        </header>

        {storageError && <div role="alert" className="storage-warning">{storageError} <button onClick={() => setSettingsOpen(true)}>Open backup & restore</button></div>}
        <div className="screen-scroll">
          {(!hydrated || storageBlocked) && <p className="quiet-empty">{storageBlocked ? "Restore your data in Settings to continue." : "Loading saved data…"}</p>}
          <fieldset className="app-content" disabled={!hydrated || storageBlocked}>
          {tab === "add" && (
            <section className="add-screen" aria-labelledby="add-title">
              <h1 id="add-title" className="sr-only">
                Add expense
              </h1>
              <label className={`date-pill ${expenseDate !== today ? "backdated" : ""}`}>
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

              {expenseDate !== today && <button className="return-today" onClick={() => setExpenseDate(today)}>Backdated entry · Reset to today</button>}
              <div className="amount-display">
                <span className="currency">฿</span>
                <span>
                  {formatMoney(Number(amount), amount.includes("."))}
                </span>
              </div>
              {profile.spendingBudget > 0 && <div className="add-allowance" aria-label={`Daily allowance ${formatMoney(dailyAllowance)} baht`}>Today’s room <strong>฿{formatMoney(dailyAllowance)}</strong></div>}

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
                          : category.color.toLowerCase() === "#111214" ? "var(--app-text)" : category.color,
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
                    onPointerDown={() => {
                        if (key !== "backspace") return;
                        heldDelete.current = false;
                        holdTimer.current = setTimeout(() => { heldDelete.current = true; setAmount("0"); }, 500);
                      }}
                      onPointerUp={() => { if (holdTimer.current) clearTimeout(holdTimer.current); }}
                      onPointerCancel={() => { if (holdTimer.current) clearTimeout(holdTimer.current); }}
                      onPointerLeave={() => { if (holdTimer.current) clearTimeout(holdTimer.current); }}
                      onContextMenu={key === "backspace" ? event => event.preventDefault() : undefined}
                      onClick={() => {
                        if (key === "backspace" && heldDelete.current) { heldDelete.current = false; return; }
                        pressKey(key);
                      }}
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
                disabled={!validMoney(Number(amount)) || !selectedCategory || !validDate(expenseDate)}
                onClick={() => addExpense()}
              >
                {Number(amount) > 0 ? `Add ฿${formatMoney(Number(amount))} · ${categories.find(c => c.id === selectedCategory)?.name ?? "Choose category"}` : "Add expense"}
              </button>
            </section>
          )}

          {tab === "subscriptions" && (
            <section className="subscription-screen">
              <div className="screen-title-row">
                <div>
                  <h1>Recurring</h1>
                </div>
                <button
                  type="button"
                  className="round-add"
                  onClick={openNewSubscription}
                  aria-label="Add recurring payment"
                >
                  <Plus />
                </button>
              </div>
              <div className="subscription-total-card">
                <span>Estimated monthly</span>
                <strong>฿{formatMoney(monthlyTotal)}</strong>
                <small>
                  {upcoming.length} active payment
                  {upcoming.length === 1 ? "" : "s"}
                </small>
              </div>
              <div className="section-label">
                <span>Upcoming</span>
                <button type="button" onClick={() => setTab("calendar")}>
                  View calendar
                </button>
              </div>
              <div className="subscription-list">
                {upcoming.length === 0 ? (
                  <div className="empty-state">
                    <CreditCard />
                    <h2>No recurring payments yet</h2>
                    <p>
                      Add one once. We’ll keep the next payment visible.
                    </p>
                    <button
                      type="button"
                      className="primary-button compact"
                      onClick={openNewSubscription}
                    >
                      Add recurring
                    </button>
                  </div>
                ) : (
                  upcoming.map(({subscription, due}) => {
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
                                due ?? subscription.nextBillingDate,
                              ).toLocaleDateString("en-US", {
                                day: "numeric",
                                month: "short",
                              })}{" "}
                              · {subscription.cycle === "custom" ? `Every ${subscription.interval} ${subscription.intervalUnit}` : cycleLabels[subscription.cycle]}
                            </span>
                          </div>
                          <div className="subscription-price">
                            {due === today && <button className="paid-action" onClick={() => markPaid(subscription,due)}>Mark paid</button>}
                            <strong>
                              ฿{formatMoney(subscription.amount)}
                            </strong>
                            <span>
                              {subscription.cycle === "monthly"
                                ? "/mo"
                                : subscription.cycle === "custom" ? "custom" : cycleLabels[subscription.cycle]}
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
              {subscriptions.some(s => s.stoppedAt) && <details className="stopped-list"><summary>Paused</summary>{subscriptions.filter(s => s.stoppedAt).map(s => <div className="paused-row" key={s.id}><span>{s.name}</span><button onClick={() => {setResumeSubscription(s);setResumeDate(today);}}>Resume</button></div>)}</details>}
            </section>
          )}

          {tab === "calendar" && (
            <section className="calendar-screen">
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
              <div className="month-summary">
                <div><span>Actual spent</span><strong>฿{formatMoney(monthSpent+monthPaid)}</strong></div>
                <div><span>Scheduled</span><strong className="scheduled-total">฿{formatMoney(monthScheduled)}</strong></div>
              </div>
              <div className="calendar-legend">
                <span>
                  <i className="expense-dot" />
                  Actual
                </span>
                <span>
                  <i className="subscription-dot" />
                  Due
                </span>
                <button onClick={() => { setCalendarMonth(new Date(new Date().getFullYear(),new Date().getMonth(),1)); setSelectedCalendarDate(today); }}>Today</button>
              </div>
              <div className="calendar-gesture" onPointerDown={startCalendarSwipe} onPointerUp={finishCalendarSwipe} onPointerCancel={()=>{calendarSwipeStart.current=null;}}>
              <div key={monthKey} className={`calendar-transition ${calendarDirection>0?"forward":"backward"}`}><MonthCalendar
                month={calendarMonth}
                expenses={expenses}
                subscriptions={subscriptions}
                categories={categories}
                selectedDate={selectedCalendarDate}
                onSelect={date => {if (calendarSwiped.current) return;setSelectedCalendarDate(date);setDaySheetOpen(true);}}
              /></div></div>

            </section>
          )}
          {tab === "dashboard" && (
            <section className="dashboard-screen">
              <div className="screen-title-row dashboard-heading"><div><h1>Dashboard</h1></div></div>
              <div className="dashboard-period"><button onClick={()=>changeCalendarMonth(-1)} aria-label="Previous month"><ArrowLeft size={18}/></button><strong>{calendarMonth.toLocaleDateString("en-US",{month:"long",year:"numeric"})}</strong><button onClick={()=>changeCalendarMonth(1)} aria-label="Next month"><ArrowRight size={18}/></button></div>
              {profile.spendingBudget > 0 && monthKey === today.slice(0,7) && <div className="budget-card">
                <div className="budget-card-head"><span>Spending budget</span><strong>฿{formatMoney(profile.spendingBudget)}</strong></div>
                <div className="budget-track"><span style={{width:`${Math.min(100,cycleSpent/profile.spendingBudget*100)}%`}} /></div>
                <div className="budget-stats"><div><span>Remaining</span><b>฿{formatMoney(budgetRemaining)}</b></div><div><span>Daily allowance</span><b>฿{formatMoney(dailyAllowance)}</b></div></div>
                <small>{parseDate(currentCycle.start).toLocaleDateString("en-US",{month:"short",day:"numeric"})} – {parseDate(currentCycle.end).toLocaleDateString("en-US",{month:"short",day:"numeric"})} · Spending only</small>
              </div>}
              {profile.spendingBudget === 0 && <button className="budget-setup" onClick={()=>setSettingsOpen(true)}>Set a spending budget <ArrowRight size={18}/></button>}
              <div className="dashboard-segment" role="group" aria-label="Expense type">{(["spending","recurring","all"] as const).map(mode=><button key={mode} className={dashboardMode===mode?"active":""} onClick={()=>setDashboardMode(mode)}>{mode === "all" ? "All" : mode === "spending" ? "Spending" : "Recurring"}</button>)}</div>
              <div className="insight-card"><span className="insight-eyebrow">Actual spent</span><strong className="insight-total">฿{formatMoney(dashboardTotal)}</strong>
                {comparison!==null && monthKey<=today.slice(0,7) && <span className="month-comparison">{comparison===0?"Same as":`${comparison>0?"+":""}${comparison}% vs`} previous month{monthKey===today.slice(0,7)?" to date":""}</span>}
                <div className="donut-and-list"><div className="donut" role="img" aria-label={categoryTotals.map(c=>`${c.name}: ${formatMoney(c.total)} baht`).join(", ") || "No expenses"} style={{background:donut}}><div>{dashboardExpenses.length}<small>entries</small></div></div>
                  <div className="category-breakdown">{categoryTotals.length ? categoryTotals.slice(0,5).map((item,i)=><div key={item.id}><i style={{background:chartColors[i]}}/><span>{item.name}</span><b>{Math.round(item.total/dashboardTotal*100)}%</b></div>) : <p>No entries this month</p>}</div>
                </div>
              </div>
              <div className="insight-card trend-card"><div className="trend-heading"><strong>Last 6 months</strong><span>Actual payments</span></div><div className="trend-bars">{dashboardSeries.map((point,i)=>{const value=dashboardMode==="all"?point.spending+point.recurring:point[dashboardMode];return <div key={i} className="trend-column" title={`${point.label}: ฿${formatMoney(value)}`}><span>฿{formatMoney(value)}</span><div className="trend-slot"><i style={{height:`${Math.max(value?5:0,value/maxTrend*100)}%`}}/></div><small>{point.label}</small></div>})}</div></div>
            </section>
          )}
          </fieldset>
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
            <span>Recurring</span>
          </button>
          <button type="button" className={tab === "dashboard" ? "active" : ""} onClick={()=>setTab("dashboard")}>
            <ChartNoAxesCombined />
            <span>Dashboard</span>
          </button>
        </nav>
      </section>

      <Sheet open={daySheetOpen} onOpenChange={setDaySheetOpen}>
        <SheetContent side="bottom" className="day-sheet">
          <SheetHeader className="category-sheet-header"><SheetTitle>{parseDate(selectedCalendarDate).toLocaleDateString("en-US",{weekday:"long",day:"numeric",month:"long"})}</SheetTitle><SheetDescription>Spending and recurring payments</SheetDescription></SheetHeader>
          <div className="day-sheet-scroll">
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
                      <span>{expenses.some(e => e.subscriptionId === subscription.id && e.dueDate === selectedCalendarDate) ? "Paid · included in spending" : selectedCalendarDate < today ? "Past due · not confirmed" : "Scheduled"}</span>
                    </div>
                    <b>฿{formatMoney(subscription.amount)}</b>
                    {selectedCalendarDate <= today && !expenses.some(e => e.subscriptionId === subscription.id && e.dueDate === selectedCalendarDate) && <button className="paid-action" onClick={() => markPaid(subscription, selectedCalendarDate)}>Mark paid</button>}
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
                        <strong>{expense.paymentName ?? category?.name ?? "Expense"}</strong>
                        <span>
                          {new Date(expense.createdAt).toLocaleTimeString(
                            "en-US",
                            { hour: "numeric", minute: "2-digit" },
                          )}
                        </span>
                      </div>
                      <b>฿{formatMoney(expense.amount)}</b>
                      <button type="button" aria-label={`Edit ${expense.paymentName ?? category?.name ?? "expense"}`} onClick={() => setEditingExpense(expense)}><Pencil size={18} /></button>
                      <button
                        type="button"
                        aria-label="Delete expense"
                        onClick={() => removeExpense(expense)}
                      >
                        <X size={18} />
                      </button>
                    </div>
                  );
                })}
              </div>
          </div>
        </SheetContent>
      </Sheet>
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
                items={activeCategories.map((category) => category.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="category-sort-list">
                  {activeCategories.map((category) => (
                    <SortableCategoryRow
                      key={category.id}
                      category={category}
                      onEdit={openCategoryEditor}
                      onDelete={(id) => {
                        if (activeCategories.length <= 1) { toast.error("Keep at least one visible category."); return; }
                        if (id === selectedCategory) setSelectedCategory(activeCategories.find(c=>c.id!==id)?.id ?? "");
                        setCategories(current => current.map(item => item.id === id ? {...item, archived: true} : item));
                        toast("Category hidden. History is unchanged.", {action:{label:"Undo",onClick:()=>setCategories(current=>current.map(c=>c.id===id?{...c,archived:false}:c))}});
                      }}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
            {categories.some(c => c.archived) && <details className="stopped-list"><summary>Hidden categories</summary>{categories.filter(c => c.archived).map(c => <button key={c.id} onClick={() => setCategories(current => current.map(item => item.id === c.id ? {...item,archived:false} : item))}>Show {c.name}</button>)}</details>}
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
                ? "Edit recurring"
                : "Add recurring"}
            </DialogTitle>
            <DialogDescription>Subscriptions, loans and regular bills.</DialogDescription>
          </DialogHeader>

          <div className="subscription-dialog-scroll">
            <button className="service-choice" onClick={() => setBrandPickerOpen(open => !open)}>
              <BrandLogo brand={subDraft.brand} size={26} /><span>{brandCatalog[subDraft.brand].name}</span><span>Change</span>
            </button>
            {brandPickerOpen && <>
            <input className="service-search" aria-label="Search payment services" placeholder="Search services or loans" value={brandQuery} onChange={e => setBrandQuery(e.target.value)} />
            <div className="brand-picker">
              {(Object.keys(brandCatalog) as BrandKey[]).filter(key => brandCatalog[key].name.toLowerCase().includes(brandQuery.toLowerCase())).map((key) => (
                <button
                  type="button"
                  key={key}
                  className={subDraft.brand === key ? "selected" : ""}
                  onClick={() => {
                    setSubDraft(current => ({...current,brand:key,name:key === "custom" ? "" : brandCatalog[key].name}));
                    setBrandPickerOpen(false);
                  }}
                >
                  <span style={{ background: brandCatalog[key].surface }}>
                    <BrandLogo brand={key} size={30} />
                  </span>
                  <small>{brandCatalog[key].name}</small>
                </button>
              ))}
            </div>
            {!Object.values(brandCatalog).some(b => b.name.toLowerCase().includes(brandQuery.toLowerCase())) && <p className="quiet-empty">No match. Choose Other for a custom payment.</p>}
            <button className="return-today" onClick={() => { setSubDraft(current => ({...current,brand:"custom",name:brandQuery})); setBrandPickerOpen(false); }}>Use a custom payment</button>
            </>}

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
            {subDraft.cycle === "custom" && <div className="dialog-field-grid"><label className="dialog-field"><span>Every</span><input type="number" min="1" max="365" inputMode="numeric" value={subDraft.interval} onChange={e=>setSubDraft(current=>({...current,interval:Number(e.target.value)}))}/></label><label className="dialog-field"><span>Unit</span><select value={subDraft.intervalUnit} onChange={e=>setSubDraft(current=>({...current,intervalUnit:e.target.value as "days"|"weeks"|"months"|"years"}))}><option value="days">Days</option><option value="weeks">Weeks</option><option value="months">Months</option><option value="years">Years</option></select></label></div>}
            <label className="dialog-field">
              <span>First tracked due date</span>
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
            <label className="dialog-field"><span>Remind me</span><select value={[0,1,3].includes(subDraft.reminderDays)?String(subDraft.reminderDays):"custom"} onChange={e=>setSubDraft(current=>({...current,reminderDays:e.target.value==="custom"?7:Number(e.target.value)}))}><option value="0">On the day</option><option value="1">1 day before</option><option value="3">3 days before</option><option value="custom">Custom</option></select></label>
            {![0,1,3].includes(subDraft.reminderDays) && <label className="dialog-field"><span>Days before</span><input type="number" inputMode="numeric" min="0" max="365" value={subDraft.reminderDays} onChange={e=>setSubDraft(current=>({...current,reminderDays:Number(e.target.value)}))}/></label>}
            <div className="subscription-dialog-actions">
              {editingSubscriptionId && (
                <button
                  type="button"
                  className="delete-button"
                  disabled={Boolean(subscriptions.find(s => s.id === editingSubscriptionId)?.stoppedAt)}
                  onClick={() => {
                    const id = editingSubscriptionId;
                    const before = subscriptions.find(s => s.id === id);
                    if (!before) return;
                    setSubscriptions(current => current.map(s => s.id === id ? {...s,stoppedAt:today} : s));
                    setSubscriptionDialogOpen(false);
                    toast("Tracking stopped. Existing receipts are kept.", {action:{label:"Undo",onClick:()=>setSubscriptions(current=>current.map(s=>s.id===id?before:s))}});
                  }}
                >
                  {subscriptions.find(s => s.id === editingSubscriptionId)?.stoppedAt ? "Stopped" : "Stop tracking"}
                </button>
              )}
              <button
                type="button"
                className="primary-button compact"
                disabled={
                  !subDraft.name.trim() ||
                  !validMoney(Number(subDraft.amount)) ||
                  !validDate(subDraft.nextBillingDate) ||
                  !Number.isInteger(subDraft.reminderDays) || subDraft.reminderDays < 0 || subDraft.reminderDays > 365 ||
                  (subDraft.cycle === "custom" && (!Number.isInteger(subDraft.interval) || subDraft.interval < 1 || subDraft.interval > 365))
                }
                onClick={saveSubscription}
              >
                Save recurring
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="subscription-dialog">
          <DialogHeader><DialogTitle>Settings</DialogTitle><DialogDescription>Make JAI yours.</DialogDescription></DialogHeader>
          <div className="subscription-dialog-scroll settings-actions">
            <label className="dialog-field"><span>Your name</span><input maxLength={60} value={profile.name} placeholder="First name" onChange={e=>setProfile(p=>({...p,name:e.target.value}))}/></label>
            <label className="dialog-field"><span>Spending budget</span><div className="money-input"><i>฿</i><input type="number" min="0" inputMode="decimal" value={profile.spendingBudget || ""} placeholder="No budget" onChange={e=>{const value=Number(e.target.value);if (value===0 || validMoney(value)) setProfile(p=>({...p,spendingBudget:value}));}}/></div></label>
            <label className="dialog-field"><span>Cycle starts on</span><select value={profile.cycleStartDay} onChange={e=>setProfile(p=>({...p,cycleStartDay:Number(e.target.value)}))}>{Array.from({length:31},(_,i)=><option value={i+1} key={i+1}>{i+1}{[11,12,13].includes((i+1)%100)?"th":(i+1)%10===1?"st":(i+1)%10===2?"nd":(i+1)%10===3?"rd":"th"} of each month</option>)}</select></label>
            <div className="setting-toggle"><div><strong>Reminders</strong><small>Alerts while JAI is open</small></div><button type="button" role="switch" aria-checked={profile.remindersEnabled} className={profile.remindersEnabled?"on":""} onClick={async()=>{if(!profile.remindersEnabled && typeof Notification!=="undefined" && Notification.permission==="default") await Notification.requestPermission();setProfile(p=>({...p,remindersEnabled:!p.remindersEnabled}));}}><span/></button></div>
            <p className="settings-caption">Background push alerts require a future sync service. Reminders appear when you open JAI.</p>
            <button className="secondary-button" disabled={storageBlocked || !hydrated} onClick={() => {setSettingsOpen(false);setCategorySheetOpen(true);}}>Manage categories</button>
            <button className="primary-button" disabled={storageBlocked || !hydrated} onClick={downloadBackup}>Download backup</button>
            <button className="secondary-button" onClick={() => importRef.current?.click()}>Restore from backup</button>
            <input ref={importRef} hidden type="file" accept=".json,application/json" onChange={e => void readBackup(e.target.files?.[0])} />
            <p className="settings-caption">Data lives on this device. Restore replaces its current data.</p>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(resumeSubscription)} onOpenChange={open=>{if(!open)setResumeSubscription(null);}}><DialogContent><DialogHeader><DialogTitle>Resume {resumeSubscription?.name}</DialogTitle><DialogDescription>Choose the next due date. No missed payments will be created.</DialogDescription></DialogHeader><label className="dialog-field"><span>Next due date</span><input type="date" min={today} value={resumeDate} onChange={e=>setResumeDate(e.target.value)}/></label><div className="form-actions"><button className="secondary-button" onClick={()=>setResumeSubscription(null)}>Cancel</button><button className="primary-button compact" disabled={!validDate(resumeDate) || resumeDate<today} onClick={()=>{if(!resumeSubscription || !validDate(resumeDate) || resumeDate<today)return;const id=resumeSubscription.id;setSubscriptions(current=>current.map(s=>s.id===id?{...s,nextBillingDate:resumeDate,stoppedAt:undefined}:s));setResumeSubscription(null);toast.success("Recurring resumed");}}>Resume</button></div></DialogContent></Dialog>
      <Dialog open={Boolean(restoreDraft)} onOpenChange={open => {if(!open)setRestoreDraft(null);}}>
        <DialogContent>
          <DialogHeader><DialogTitle>Replace device data?</DialogTitle><DialogDescription>This backup contains {restoreDraft?.expenses.length} expenses, {restoreDraft?.subscriptions.length} payments and {restoreDraft?.categories.length} categories. Download your current data first if you want to keep it.</DialogDescription></DialogHeader>
          <button className="secondary-button" disabled={storageBlocked} onClick={downloadBackup}>Back up current data</button>
          <div className="form-actions"><button className="secondary-button" onClick={() => setRestoreDraft(null)}>Cancel</button><button className="primary-button" onClick={confirmRestore}>Replace & restore</button></div>
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(editingExpense)} onOpenChange={open => {if(!open)setEditingExpense(null);}}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit expense</DialogTitle><DialogDescription>Change the amount, category or payment date. A linked payment keeps its original billing cycle.</DialogDescription></DialogHeader>
          {editingExpense && <ExpenseEditor key={editingExpense.id} expense={editingExpense} categories={categories}
            onSave={next => {
              const before = expenses.find(e => e.id === next.id);
              if (!before) return;
              setExpenses(current => current.map(e => e.id === next.id ? next : e));
              setEditingExpense(null);
              toast.success("Expense updated", {action:{label:"Undo",onClick:()=>setExpenses(current=>current.map(e=>e.id===before.id?before:e))}});
            }} />}
        </DialogContent>
      </Dialog>
      <Toaster position="top-center" richColors />
    </main>
  );
}
