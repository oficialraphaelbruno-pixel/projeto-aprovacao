/** Componentes de interface no estilo shadcn/ui (Radix + Tailwind + CVA), adaptados à identidade do Projeto Aprovação. */
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { Slot } from '@radix-ui/react-slot';
import { Loader2, X, Inbox, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-fg shadow-sm hover:brightness-110',
        accent: 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-900/20 hover:brightness-110',
        outline: 'border border-border bg-surface hover:bg-surface-2',
        ghost: 'hover:bg-surface-2',
        danger: 'bg-danger text-white hover:brightness-110',
        gold: 'bg-gradient-to-r from-amber-400 to-yellow-600 text-navy hover:brightness-105',
        subtle: 'bg-surface-2 hover:bg-border/60',
      },
      size: { default: 'h-10 px-4', sm: 'h-8 px-3 text-xs', lg: 'h-12 px-6 text-base', icon: 'h-10 w-10', 'icon-sm': 'h-8 w-8' },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> { asChild?: boolean; loading?: boolean }
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild, loading, children, disabled, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button';
  return <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} disabled={disabled || loading} {...props}>{loading && !asChild ? <><Loader2 className="animate-spin" />{children}</> : children}</Comp>;
});
Button.displayName = 'Button';

export function Card({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) { return <div className={cn('rounded-2xl border border-border bg-surface shadow-soft', className)} {...p} />; }
export function CardHeader({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) { return <div className={cn('flex flex-col gap-1 p-5 pb-3', className)} {...p} />; }
export function CardTitle({ className, ...p }: React.HTMLAttributes<HTMLHeadingElement>) { return <h3 className={cn('font-bold text-base leading-tight', className)} {...p} />; }
export function CardDescription({ className, ...p }: React.HTMLAttributes<HTMLParagraphElement>) { return <p className={cn('text-sm text-muted', className)} {...p} />; }
export function CardContent({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) { return <div className={cn('p-5 pt-0', className)} {...p} />; }

export const badgeVariants = cva('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', {
  variants: { variant: {
    default: 'bg-primary/10 text-primary', muted: 'bg-surface-2 text-muted', success: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    danger: 'bg-red-500/15 text-red-700 dark:text-red-300', warning: 'bg-amber-500/15 text-amber-700 dark:text-amber-300', gold: 'bg-gold/15 text-amber-700 dark:text-gold-soft', navy: 'bg-navy text-white',
  } }, defaultVariants: { variant: 'default' },
});
export function Badge({ className, variant, ...p }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) { return <span className={cn(badgeVariants({ variant }), className)} {...p} />; }

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => (
  <input ref={ref} className={cn('h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60', className)} {...p} />
));
Input.displayName = 'Input';
export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, ref) => (
  <textarea ref={ref} className={cn('w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20', className)} {...p} />
));
Textarea.displayName = 'Textarea';
export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(({ className, ...p }, ref) => (
  <select ref={ref} className={cn('h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20', className)} {...p} />
));
Select.displayName = 'Select';
export function Label({ className, ...p }: React.LabelHTMLAttributes<HTMLLabelElement>) { return <label className={cn('text-sm font-semibold', className)} {...p} />; }
export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><label className="block space-y-1.5"><span className="block text-sm font-semibold">{label}</span>{children}</label>{error ? <p className="text-xs text-danger" role="alert">{error}</p> : hint ? <p className="text-xs text-muted">{hint}</p> : null}</div>;
}

export function Progress({ value, className, barClassName, color }: { value: number; className?: string; barClassName?: string; color?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return <div className={cn('h-2 w-full overflow-hidden rounded-full bg-surface-2', className)} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
    <div className={cn('h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-700', barClassName)} style={{ width: `${v}%`, background: color }} />
  </div>;
}

export function Ring({ value, size = 120, stroke = 10, children, color, track = 'var(--surface-2)' }: { value: number; size?: number; stroke?: number; children?: React.ReactNode; color?: string; track?: string }) {
  const gid = React.useId().replace(/:/g, '');
  const r = (size - stroke) / 2; const c = 2 * Math.PI * r; const v = Math.max(0, Math.min(100, value));
  return <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
    <svg width={size} height={size} className="-rotate-90">
      <defs><linearGradient id={gid} x1="0" x2="1"><stop offset="0" stopColor="#10b981" /><stop offset="1" stopColor="#0f766e" /></linearGradient></defs>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color ?? `url(#${gid})`} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (v / 100) * c} style={{ transition: 'stroke-dashoffset 1s ease' }} />
    </svg>
    <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
  </div>;
}

export function Spinner({ className }: { className?: string }) { return <Loader2 className={cn('size-5 animate-spin text-primary', className)} />; }
export function PageLoader() { return <div className="flex h-64 items-center justify-center"><Spinner className="size-7" /></div>; }
export function Skeleton({ className }: { className?: string }) { return <div className={cn('animate-pulse rounded-xl bg-surface-2', className)} />; }

export function EmptyState({ icon: Icon = Inbox, title, description, action }: { icon?: React.ComponentType<{ className?: string }>; title: string; description?: React.ReactNode; action?: React.ReactNode }) {
  return <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
    <div className="rounded-2xl bg-surface-2 p-3"><Icon className="size-6 text-muted" /></div>
    <div><p className="font-semibold">{title}</p>{description && <div className="mt-1 max-w-md text-sm text-muted">{description}</div>}</div>{action}
  </div>;
}
export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return <div className="flex flex-col items-center gap-3 rounded-2xl border border-danger/30 bg-danger/5 px-6 py-8 text-center">
    <AlertTriangle className="size-6 text-danger" /><p className="text-sm">{(error as Error)?.message ?? 'Erro inesperado'}</p>{retry && <Button variant="outline" size="sm" onClick={retry}>Tentar novamente</Button>}
  </div>;
}

export function PageHeader({ title, description, icon: Icon, actions }: { title: string; description?: React.ReactNode; icon?: React.ComponentType<{ className?: string }>; actions?: React.ReactNode }) {
  return <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between animate-fade-in">
    <div className="flex items-start gap-3">
      {Icon && <div className="mt-0.5 rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-600/15 p-2.5 text-primary"><Icon className="size-5" /></div>}
      <div><h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>{description && <p className="mt-1 text-sm text-muted">{description}</p>}</div>
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>;
}

export function Stat({ label, value, hint, icon: Icon, tone = 'default' }: { label: string; value: React.ReactNode; hint?: React.ReactNode; icon?: React.ComponentType<{ className?: string }>; tone?: 'default' | 'gold' | 'success' | 'danger' }) {
  const tones = { default: 'text-primary bg-primary/10', gold: 'text-amber-600 bg-gold/15', success: 'text-emerald-600 bg-emerald-500/10', danger: 'text-red-600 bg-red-500/10' };
  return <Card className="p-4"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p><p className="mt-1 text-2xl font-extrabold tabular-nums">{value}</p>{hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}</div>{Icon && <div className={cn('rounded-xl p-2', tones[tone])}><Icon className="size-5" /></div>}</div></Card>;
}

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;
export function DialogContent({ className, children, title, description }: { className?: string; children: React.ReactNode; title: string; description?: string }) {
  return <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-sm animate-fade-in" />
    <DialogPrimitive.Content className={cn('fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl animate-pop', className)}>
      <DialogPrimitive.Title className="pr-8 text-lg font-bold">{title}</DialogPrimitive.Title>
      {description ? <DialogPrimitive.Description className="mt-1 text-sm text-muted">{description}</DialogPrimitive.Description> : <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>}
      <div className="mt-4">{children}</div>
      <DialogPrimitive.Close className="absolute right-4 top-4 rounded-lg p-1 text-muted hover:bg-surface-2" aria-label="Fechar"><X className="size-4" /></DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>;
}

export const Tabs = TabsPrimitive.Root;
export function TabsList({ className, ...p }: React.ComponentProps<typeof TabsPrimitive.List>) { return <TabsPrimitive.List className={cn('inline-flex flex-wrap gap-1 rounded-xl bg-surface-2 p-1', className)} {...p} />; }
export function TabsTrigger({ className, ...p }: React.ComponentProps<typeof TabsPrimitive.Trigger>) { return <TabsPrimitive.Trigger className={cn('rounded-lg px-3 py-1.5 text-sm font-semibold text-muted transition data-[state=active]:bg-surface data-[state=active]:text-fg data-[state=active]:shadow-sm', className)} {...p} />; }
export const TabsContent = TabsPrimitive.Content;

/** Toast simples (sem dependência). */
type Toast = { id: number; title: string; description?: string; tone?: 'success' | 'error' | 'info' | 'gold' };
const toastListeners = new Set<(t: Toast[]) => void>();
let toasts: Toast[] = [];
export function toast(title: string, opts: { description?: string; tone?: Toast['tone'] } = {}) {
  const t = { id: Date.now() + Math.random(), title, ...opts };
  toasts = [...toasts, t].slice(-4); toastListeners.forEach((l) => l(toasts));
  setTimeout(() => { toasts = toasts.filter((x) => x.id !== t.id); toastListeners.forEach((l) => l(toasts)); }, 4500);
}
export function Toaster() {
  const [list, setList] = React.useState<Toast[]>([]);
  React.useEffect(() => { toastListeners.add(setList); return () => { toastListeners.delete(setList); }; }, []);
  const tone = { success: 'border-emerald-500/40', error: 'border-red-500/50', info: 'border-border', gold: 'border-gold/60 bg-gradient-to-r from-amber-50 to-surface dark:from-amber-950/30' };
  return <div className="pointer-events-none fixed bottom-4 left-1/2 z-[60] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2 sm:left-auto sm:right-4 sm:translate-x-0" aria-live="polite">
    {list.map((t) => <div key={t.id} className={cn('pointer-events-auto rounded-xl border bg-surface p-3 shadow-xl animate-pop', tone[t.tone ?? 'info'])}><p className="text-sm font-semibold">{t.title}</p>{t.description && <p className="text-xs text-muted">{t.description}</p>}</div>)}
  </div>;
}
