import { tv, type VariantProps } from 'tailwind-variants';

/**
 * The bubble surface. Every fill names its ink (DESIGN.md, The Ink Rule):
 * neutral fills use the foreground, `brand` sits on the gradient with
 * `kleri-ink`, and `tinted` mixes Sea Glass into the page so it adapts to
 * both themes (The Mixed Tint Rule). The corner nearest the sender is
 * tightened, so a run of bubbles reads as coming from one side.
 */
export const bubbleVariants = tv({
	base: 'relative w-fit max-w-[80%] min-w-0 rounded-kleri px-3.5 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap',
	variants: {
		variant: {
			default: 'border border-border/50 bg-card text-card-foreground',
			secondary: 'bg-secondary text-secondary-foreground',
			muted: 'bg-muted/60 text-foreground',
			tinted:
				'bg-[color-mix(in_oklab,var(--color-kleri-2)_24%,var(--color-background))] text-foreground',
			brand: 'kleri-bg text-kleri-ink',
			outline: 'border border-border bg-transparent text-foreground',
			ghost: 'max-w-full rounded-none bg-transparent px-0 py-0 text-foreground',
			destructive: 'border border-destructive/40 bg-destructive/10 text-destructive'
		},
		align: {
			start: 'rounded-bl-md',
			end: 'rounded-br-md'
		}
	},
	compoundVariants: [{ variant: 'ghost', class: 'rounded-none' }],
	defaultVariants: { variant: 'default', align: 'start' }
});

export type BubbleVariant = NonNullable<VariantProps<typeof bubbleVariants>['variant']>;
