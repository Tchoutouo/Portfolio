import { Icon } from '@/components/ui/Icon';
import type { IconName } from '@/lib/icons';

export type StackLogoItem = { label: string; icon?: IconName; monogram?: string; pill?: boolean };

/** Couleur d'un logo : variable du thème courant (IconColorStyles), sinon la couleur du texte. */
export function iconFill(icon: IconName): string {
  return `var(--ic-${icon}, var(--fg))`;
}

/** Pastille ronde d'une technologie : logo coloré, monogramme ou rien (Home.dc.html, logos). */
export function StackCoin({ item, size = 32, iconSize = 16, monoSize = 11 }: { item: StackLogoItem; size?: number; iconSize?: number; monoSize?: number }) {
  return (
    <span
      className="flex items-center justify-center rounded-full bg-coin shadow-[inset_0_0_0_1px_var(--hair)]"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {item.icon ? (
        <Icon name={item.icon} size={iconSize} fill={iconFill(item.icon)} />
      ) : (
        <span className="font-display font-bold" style={{ fontSize: monoSize }}>
          {item.monogram}
        </span>
      )}
    </span>
  );
}

/** Pile technique en pastilles : logo et nom (fenêtre « Détails », page légère d'un projet). */
export function StackPills({ stack, className = '' }: { stack: readonly StackLogoItem[]; className?: string }) {
  return (
    <ul role="list" className={`m-0 flex list-none flex-wrap gap-2 p-0 ${className}`}>
      {stack.map((item) => (
        <li
          key={item.label}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-hair bg-[image:var(--card)] text-[14px]"
          style={{ padding: `0 14px 0 ${item.pill ? 14 : 6}px` }}
        >
          {item.pill ? null : <StackCoin item={item} size={28} iconSize={15} monoSize={10} />}
          {item.label}
        </li>
      ))}
    </ul>
  );
}
