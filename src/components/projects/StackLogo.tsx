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
