<p align="center">
  <img src="static/KleriUiLogo.svg" alt="KleriUI Logo" width="406" height="306" />
</p>

# @kleri/ui

A Svelte 5 component library built with Tailwind CSS 4, bits-ui, and motion-sv. Features brand-consistent theming, animated effects, and accessible primitives.

## Prerequisites

- **Node.js** >= 20
- **Package manager**: [bun](https://bun.sh) (recommended) or npm/pnpm/yarn
- A **SvelteKit** project

## Installation

### 1. Install the package

```bash
bun add @kleri/ui
```

> npm / pnpm / yarn work too — just replace `bun add` with your package manager's install command.

### 2. Install peer dependencies

`@kleri/ui` requires these packages in your project:

```bash
bun add tailwindcss @tailwindcss/vite bits-ui @lucide/svelte daisyui
```

| Package             | Version   | Why                                         |
| ------------------- | --------- | ------------------------------------------- |
| `svelte`            | `^5.20.0` | The component runtime                       |
| `tailwindcss`       | `^4.2.0`  | Styling engine                              |
| `@tailwindcss/vite` | `^4.2.0`  | Vite integration for Tailwind CSS 4         |
| `bits-ui`           | `^2.18.0` | Accessible UI primitives (tooltips, etc.)   |
| `@lucide/svelte`    | `^1.14.0` | Icon components                             |
| `daisyui`           | `^5.5.0`  | Component base styles (button, input, etc.) |

Runtime dependencies (`clsx`, `tailwind-merge`, `motion-sv`, etc.) are installed automatically.

### 3. Create a CSS entry point

Create `src/app.css` (or your preferred path) with these directives:

```css
/* src/app.css */
@import 'tailwindcss';
@source '../src';
@import '@kleri/ui/styles.css';
@plugin 'daisyui/index.js' {
	themes: false;
}
```

- **`@source '../src'`** — tells Tailwind to scan your app's source files for class names. Adjust the path if your `app.css` lives somewhere other than `src/`.
- **`@import '@kleri/ui/styles.css'`** — pulls in the kleri theme, fonts, color tokens, and utility classes.
- **`@plugin 'daisyui/index.js'`** — enables daisyUI component base styles (buttons, inputs, cards, etc.).
- **`themes: false`** — disables daisyUI's default theme stylesheets. This is critical for Tauri apps and any project using a transparent window background — daisyUI themes inject solid background colors on `body` and root elements that will cover your window's transparency. If you _want_ daisyUI themes (e.g. for a standard web app), you can omit this or set `themes: ["light", "dark"]` to pick specific ones.

> **Note for local `file:` dependencies:** If you're using a local path like `"@kleri/ui": "file:../kleri-ui"`, Vite may block font files in `kleri-ui/dist/styles/fonts/` with the error `outside of Vite serving allow list`. Add the kleri-ui dist directory to your `vite.config.js`:
>
> ```js
> // vite.config.js
> export default defineConfig({
> 	server: {
> 		fs: {
> 			// Include kleri-ui dist for font files
> 			allow: ['../../kleri-ui/dist']
> 		}
> 	}
> });
> ```
>
> Adjust the relative path to match your project structure. See the [Vite server.fs.allow docs](https://vite.dev/config/server-options.html#server-fs-allow) for details.

### 4. Import the CSS in your root layout

Create or update `src/routes/+layout.svelte`:

```svelte
<!-- src/routes/+layout.svelte -->
<script>
	import '../app.css';
</script>

<slot />
```

This ensures the stylesheet is loaded before any component renders.

### That's it

You can now import and use any component:

```svelte
<script>
	import { KleriButton } from '@kleri/ui';
</script>

<KleriButton>Click me</KleriButton>
```

## Components

### Buttons

#### KleriButton

Primary action button with success state support.

```svelte
<script>
	import { KleriButton } from '@kleri/ui';
	let success = $state(false);
</script>

<KleriButton
	showSuccess={success}
	successMessage="Done!"
	successTimeout={2000}
	onSuccessComplete={() => (success = false)}
>
	Submit
</KleriButton>
```

| Prop                | Type         | Default      | Description                        |
| ------------------- | ------------ | ------------ | ---------------------------------- |
| `showSuccess`       | `boolean`    | `false`      | Show checkmark + success message   |
| `successMessage`    | `string`     | `"Success!"` | Message shown on success           |
| `successTimeout`    | `number`     | `2000`       | Milliseconds before callback fires |
| `onSuccessComplete` | `() => void` | —            | Callback after success timeout     |
| `class`             | `ClassValue` | —            | Additional CSS classes             |

---

#### KleriUtilityButton

Secondary button with optional tooltip.

```svelte
<KleriUtilityButton tooltip="Save changes">Save</KleriUtilityButton>
```

| Prop      | Type         | Default | Description                 |
| --------- | ------------ | ------- | --------------------------- |
| `tooltip` | `string`     | —       | Tooltip text shown on hover |
| `class`   | `ClassValue` | —       | Additional CSS classes      |

---

#### KleriMagicButton

Button with animated gradient border spotlight that follows the cursor.

```svelte
<script>
	import { KleriMagicButton } from '@kleri/ui';
</script>

<KleriMagicButton gradientSize={150} gradientColor="rgb(132, 204, 184)" gradientOpacity={0.1}>
	Hover me
</KleriMagicButton>
```

| Prop              | Type         | Default         | Description                     |
| ----------------- | ------------ | --------------- | ------------------------------- |
| `gradientSize`    | `number`     | `150`           | Radius of gradient circle in px |
| `gradientColor`   | `string`     | `KLERI_COLOR_2` | Inner glow overlay color        |
| `gradientOpacity` | `number`     | `0.1`           | Inner glow opacity              |
| `gradientFrom`    | `string`     | `KLERI_COLOR_2` | Border spotlight start color    |
| `gradientTo`      | `string`     | `KLERI_COLOR_1` | Border spotlight end color      |
| `class`           | `ClassValue` | —               | Additional CSS classes          |

---

### Inputs

Every field shares one label and error treatment. Errors sit on their own lines under the label, in a polite live region, and the control points at them with `aria-describedby` (merged with any ids you pass). An errored field keeps a solid focus ring outside its Ember border. `KleriSlider` reads each thumb's value through `valueFormatter` as `aria-valuetext`, and `KleriDragNDrop` is named by its visible `label` (or "Upload files" without one); its default `mainText` is "Drop files here or click to browse".

#### KleriInput

Text input with label, error display, icon, and password toggle.

```svelte
<script>
	import { KleriInput } from '@kleri/ui';
	import { KeyRound } from '@lucide/svelte';
	let value = $state('');
	let errors = $state([]);
</script>

<KleriInput
	bind:value
	label="Email"
	bind:errors
	placeholder="you@example.com"
	InputIcon={KeyRound}
	type="text"
	withBorder={true}
	required={true}
/>
```

| Prop          | Type                  | Default  | Description                                                        |
| ------------- | --------------------- | -------- | ------------------------------------------------------------------ |
| `value`       | `any` (bindable)      | —        | Input value                                                        |
| `label`       | `string`              | —        | Label text                                                         |
| `errors`      | `string[]` (bindable) | `[]`     | Error messages, shown under the label and announced (shakes input) |
| `placeholder` | `string`              | `""`     | Placeholder text                                                   |
| `type`        | `string`              | `"text"` | Input type (`"password"` enables toggle)                           |
| `InputIcon`   | `Component`           | —        | Icon component (lucide-svelte compatible)                          |
| `withBorder`  | `boolean`             | `true`   | Show border                                                        |
| `required`    | `boolean`             | —        | HTML required attribute                                            |
| `shake`       | `boolean`             | `false`  | Trigger shake animation                                            |
| `class`       | `ClassValue`          | —        | Additional CSS classes                                             |

#### KleriTextarea

Multi-line text box with label, error display, optional icon, and shake animation.

```svelte
<script>
	import { KleriTextarea } from '@kleri/ui';
	import { FileText } from '@lucide/svelte';
	let value = $state('');
	let errors = $state([]);
</script>

<KleriTextarea
	bind:value
	label="Bio"
	bind:errors
	placeholder="Tell us about yourself"
	InputIcon={FileText}
	rows={4}
	resize="none"
	withBorder={true}
	required={true}
/>
```

| Prop          | Type                             | Default  | Description                                                           |
| ------------- | -------------------------------- | -------- | --------------------------------------------------------------------- |
| `value`       | `string` (bindable)              | `""`     | Textarea value                                                        |
| `label`       | `string`                         | —        | Label text                                                            |
| `errors`      | `string[]` (bindable)            | `[]`     | Error messages, shown under the label and announced (shakes textarea) |
| `placeholder` | `string`                         | `""`     | Placeholder text                                                      |
| `InputIcon`   | `Component`                      | —        | Icon component (lucide-svelte compatible)                             |
| `rows`        | `number`                         | `4`      | Visible rows                                                          |
| `resize`      | `'none' \| 'y' \| 'x' \| 'both'` | `'none'` | CSS resize behavior                                                   |
| `withBorder`  | `boolean`                        | `true`   | Show border                                                           |
| `required`    | `boolean`                        | —        | HTML required attribute                                               |
| `shake`       | `boolean`                        | `false`  | Trigger shake animation                                               |
| `class`       | `ClassValue`                     | —        | Additional CSS classes                                                |

---

#### KleriSwitch

Toggle switch with brand checked state.

```svelte
<script>
	import { KleriSwitch } from '@kleri/ui';
	let checked = $state(false);
</script>

<KleriSwitch bind:value={checked} />
```

| Prop               | Type                       | Default           | Description                                                             |
| ------------------ | -------------------------- | ----------------- | ----------------------------------------------------------------------- |
| `value`            | `boolean` (bindable)       | `false`           | Checked state                                                           |
| `label`            | `string`                   | —                 | Text shown above the switch                                             |
| `errors`           | `string[]`                 | —                 | Error messages, shown under the label and announced (shakes the switch) |
| `onValueChange`    | `(value: boolean) => void` | —                 | Called whenever the switch toggles                                      |
| `disabled`         | `boolean`                  | `false`           | Disabled state                                                          |
| `required`         | `boolean`                  | `false`           | HTML required attribute                                                 |
| `name`             | `string`                   | —                 | Name for native form submission                                         |
| `shake`            | `boolean`                  | `false`           | Trigger shake animation                                                 |
| `ariaLabel`        | `string`                   | `"Toggle switch"` | Accessible name (unlabelled switches)                                   |
| `aria-describedby` | `string`                   | —                 | Extra description ids, merged with the switch's own error id            |
| `id`               | `string`                   | auto              | Control id, also used by the label                                      |
| `class`            | `ClassValue`               | —                 | Additional CSS classes                                                  |

---

#### KleriSelect

Keyboard-navigable option picker for short lists, sharing the Kleri field shell.

```svelte
<script>
	import { KleriSelect, type KleriSelectItem } from '@kleri/ui';
	import { Moon, Sun } from '@lucide/svelte';
	let theme = $state('dark');
	const items: KleriSelectItem[] = [
		{ value: 'light', label: 'Light', icon: Sun },
		{ value: 'dark', label: 'Dark', icon: Moon, action: () => console.log('dark') }
	];
</script>

<KleriSelect bind:value={theme} label="Theme" {items} />
```

`KleriSelectItem` is generic over the value type (`KleriSelectItem<Theme>`), and each item may carry a `label`, an `icon`, an `avatarUrl`, a per-option `action`, and `disabled`.

| Prop             | Type                      | Default              | Description                                                                                                                      |
| ---------------- | ------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `items`          | `KleriSelectItem[]`       | —                    | Options to pick from                                                                                                             |
| `value`          | `string` (bindable)       | `""`                 | Selected value                                                                                                                   |
| `open`           | `boolean` (bindable)      | `false`              | Whether the options list is open                                                                                                 |
| `label`          | `string`                  | —                    | Label text                                                                                                                       |
| `placeholder`    | `string`                  | `"Select an option"` | Text shown while nothing is selected                                                                                             |
| `persistentIcon` | `Component`               | —                    | Icon always shown in the trigger, ahead of an item's own icon                                                                    |
| `errors`         | `string[]`                | `[]`                 | Error messages, shown under the label and announced (shakes the field)                                                           |
| `name`           | `string`                  | —                    | Hidden input name, for native form submission                                                                                    |
| `required`       | `boolean`                 | `false`              | HTML required attribute                                                                                                          |
| `disabled`       | `boolean`                 | `false`              | Disabled state                                                                                                                   |
| `withBorder`     | `boolean`                 | `true`               | Show border                                                                                                                      |
| `shake`          | `boolean`                 | `false`              | Trigger shake animation                                                                                                          |
| `onValueChange`  | `(value: string) => void` | —                    | Called when the selection changes                                                                                                |
| `onOpenChange`   | `(open: boolean) => void` | —                    | Called when the options list opens or closes                                                                                     |
| `ariaLabel`      | `string`                  | —                    | Accessible name. Without it a labelled select is named by its label plus the selected option, an unlabelled one by `placeholder` |
| `id`             | `string`                  | auto                 | Control id, also used to link the label                                                                                          |
| `class`          | `ClassValue`              | —                    | Additional CSS classes                                                                                                           |

---

#### KleriDatePicker

Single-date picker: a Kleri field that opens a calendar in a popover. Dates are `@internationalized/date` values (a peer dependency), so there is no timezone drift between what is shown and what is stored.

```svelte
<script>
	import { KleriDatePicker } from '@kleri/ui';
	import { CalendarDate, getLocalTimeZone, today, type DateValue } from '@internationalized/date';
	let hearing = $state<DateValue | undefined>(new CalendarDate(2026, 11, 12));
</script>

<KleriDatePicker
	bind:value={hearing}
	label="Next hearing"
	minValue={today(getLocalTimeZone())}
	isDateDisabled={(date) => [0, 6].includes(date.toDate(getLocalTimeZone()).getDay())}
/>
```

| Prop              | Type                                                             | Default                 | Description                                                                       |
| ----------------- | ---------------------------------------------------------------- | ----------------------- | --------------------------------------------------------------------------------- |
| `value`           | `DateValue` (bindable)                                           | —                       | Selected date                                                                     |
| `open`            | `boolean` (bindable)                                             | `false`                 | Whether the calendar popover is open                                              |
| `label`           | `string`                                                         | —                       | Label text                                                                        |
| `placeholder`     | `string`                                                         | `"Pick a date"`         | Text shown while no date is picked                                                |
| `errors`          | `string[]`                                                       | `[]`                    | Error messages, shown under the label and announced (shakes the field)            |
| `name`            | `string`                                                         | —                       | Hidden input name; submits the ISO date (`2026-11-12`)                            |
| `disabled`        | `boolean`                                                        | `false`                 | Disabled state                                                                    |
| `withBorder`      | `boolean`                                                        | `true`                  | Show border                                                                       |
| `shake`           | `boolean`                                                        | `false`                 | Trigger shake animation                                                           |
| `minValue`        | `DateValue`                                                      | —                       | Earliest selectable date                                                          |
| `maxValue`        | `DateValue`                                                      | —                       | Latest selectable date                                                            |
| `isDateDisabled`  | `(date: DateValue) => boolean`                                   | —                       | Return `true` to disable a date                                                   |
| `locale`          | `string`                                                         | `"en-US"`               | BCP 47 locale for the trigger text and the calendar                               |
| `formatOptions`   | `Intl.DateTimeFormatOptions`                                     | `{ dateStyle: "long" }` | How the selected date reads in the trigger                                        |
| `captionLayout`   | `"label" \| "dropdown" \| "dropdown-months" \| "dropdown-years"` | `"label"`               | Month/year header: plain text, or dropdowns for fast jumps                        |
| `weekStartsOn`    | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 6`                                | locale                  | First day of the week (`0` = Sunday)                                              |
| `preventDeselect` | `boolean`                                                        | `false`                 | Keep the date selected when it is clicked again, instead of clearing it           |
| `onValueChange`   | `(value?: DateValue) => void`                                    | —                       | Called when the selection changes                                                 |
| `onOpenChange`    | `(open: boolean) => void`                                        | —                       | Called when the popover opens or closes                                           |
| `ariaLabel`       | `string`                                                         | —                       | Accessible name. Without it a labelled picker is named by its label plus the date |
| `id`              | `string`                                                         | auto                    | Control id, also used to link the label                                           |
| `class`           | `ClassValue`                                                     | —                       | Additional CSS classes                                                            |

---

### Headings

#### PrimaryHeading

Large animated gradient heading (Poppins, 5xl, bold).

```svelte
<PrimaryHeading>Welcome to Kleri</PrimaryHeading>
```

| Prop    | Type         | Default | Description            |
| ------- | ------------ | ------- | ---------------------- |
| `class` | `ClassValue` | —       | Additional CSS classes |

---

#### SecondaryHeading

Bold heading with Space Mono font and brand shadow (4xl).

```svelte
<SecondaryHeading>Dashboard</SecondaryHeading>
```

| Prop    | Type         | Default | Description            |
| ------- | ------------ | ------- | ---------------------- |
| `class` | `ClassValue` | —       | Additional CSS classes |

---

#### SubHeading

Medium heading (Poppins, 2xl) with optional info and warning banners.

```svelte
<SubHeading info="This is a note" warning="Be careful">Settings</SubHeading>
```

| Prop      | Type         | Default | Description                     |
| --------- | ------------ | ------- | ------------------------------- |
| `info`    | `string`     | —       | Info text with InfoIcon         |
| `warning` | `string`     | —       | Warning text with TriangleAlert |
| `class`   | `ClassValue` | —       | Additional CSS classes          |

---

### Cards & Containers

#### KleriMagicCard

Card with animated gradient border spotlight that follows the cursor.

```svelte
<script>
	import { KleriMagicCard } from '@kleri/ui';
</script>

<KleriMagicCard gradientSize={200}>
	<h2 class="text-lg font-bold">Card Title</h2>
	<p class="mt-2">Card content goes here.</p>
</KleriMagicCard>
```

| Prop              | Type         | Default         | Description                     |
| ----------------- | ------------ | --------------- | ------------------------------- |
| `gradientSize`    | `number`     | `200`           | Radius of gradient circle in px |
| `gradientColor`   | `string`     | `KLERI_COLOR_2` | Inner glow overlay color        |
| `gradientOpacity` | `number`     | `0.15`          | Inner glow opacity              |
| `gradientFrom`    | `string`     | `KLERI_COLOR_2` | Border spotlight start color    |
| `gradientTo`      | `string`     | `KLERI_COLOR_1` | Border spotlight end color      |
| `class`           | `ClassValue` | —               | Additional CSS classes          |

---

#### KleriTooltip

Accessible tooltip powered by bits-ui.

```svelte
<script>
	import { KleriTooltip } from '@kleri/ui';
</script>

<KleriTooltip side="top" sideOffset={5} arrow={true}>
	{#snippet trigger(props)}
		<button {...props}>Hover me</button>
	{/snippet}
	Tooltip content here
</KleriTooltip>
```

| Prop           | Type                                     | Default    | Description                |
| -------------- | ---------------------------------------- | ---------- | -------------------------- |
| `open`         | `boolean` (bindable)                     | `false`    | Open state                 |
| `trigger`      | `Snippet<[{ props }]>`                   | —          | Trigger element snippet    |
| `children`     | `Snippet`                                | —          | Tooltip content            |
| `side`         | `"top" \| "right" \| "bottom" \| "left"` | `"bottom"` | Tooltip placement          |
| `sideOffset`   | `number`                                 | —          | Offset from trigger        |
| `arrow`        | `boolean`                                | `false`    | Show arrow                 |
| `disabled`     | `boolean`                                | `false`    | Disable tooltip            |
| `triggerProps` | `Tooltip.TriggerProps`                   | `{}`       | Props forwarded to trigger |

---

#### SettingsOption

Settings row with label and control in a 3-column grid.

```svelte
<script>
	import { SettingsOption, KleriSwitch } from '@kleri/ui';
	let enabled = $state(true);
</script>

<SettingsOption>
	{#snippet name()}
		Enable feature
	{/snippet}
	{#snippet option()}
		<KleriSwitch bind:value={enabled} />
	{/snippet}
</SettingsOption>
```

| Prop          | Type         | Default | Description            |
| ------------- | ------------ | ------- | ---------------------- |
| `name`        | `Snippet`    | —       | Label content          |
| `option`      | `Snippet`    | —       | Control content        |
| `optionAtEnd` | `boolean`    | `false` | Align option to end    |
| `class`       | `ClassValue` | —       | Additional CSS classes |

---

### Animation

#### MeteorAnimation

Shooting meteors background effect with brand-colored tails.

```svelte
<script>
	import { MeteorAnimation } from '@kleri/ui';
</script>

<div class="relative overflow-hidden">
	<MeteorAnimation number={100} />
</div>
```

| Prop     | Type     | Default | Description                     |
| -------- | -------- | ------- | ------------------------------- |
| `number` | `number` | `100`   | Number of meteors per direction |

---

#### AnimatedGridPattern

Animated SVG grid with fading squares using motion-sv.

```svelte
<script>
	import { AnimatedGridPattern } from '@kleri/ui';
</script>

<div class="relative overflow-hidden">
	<AnimatedGridPattern width={40} height={40} numSquares={50} maxOpacity={0.5} duration={4} />
</div>
```

| Prop              | Type     | Default | Description                     |
| ----------------- | -------- | ------- | ------------------------------- |
| `width`           | `number` | `40`    | Grid cell width in px           |
| `height`          | `number` | `40`    | Grid cell height in px          |
| `x`               | `number` | `-1`    | Pattern X offset                |
| `y`               | `number` | `-1`    | Pattern Y offset                |
| `strokeDasharray` | `number` | `0`     | Grid line dash pattern          |
| `numSquares`      | `number` | `50`    | Number of animated squares      |
| `maxOpacity`      | `number` | `0.5`   | Maximum square opacity          |
| `duration`        | `number` | `4`     | Animation duration in seconds   |
| `repeatDelay`     | `number` | `0.5`   | Delay between animation repeats |
| `class`           | `string` | —       | Additional CSS classes          |

---

### Preview Utilities

Exported from `@kleri/ui/preview` for documentation and playground use.

#### CodePreview

Shows a copyable usage snippet: an import line, a `$state` declaration for each bound prop, then the component tag. Nested values print as valid JS.

```svelte
<script>
	import { CodePreview } from '@kleri/ui/preview';
</script>

<CodePreview
	component="KleriInput"
	props={{ value, label: 'Client name', withBorder: true }}
	bindings={['value']}
	defaults={{ withBorder: true }}
/>
```

| Prop          | Type                      | Default       | Description                                                     |
| ------------- | ------------------------- | ------------- | --------------------------------------------------------------- |
| `component`   | `string`                  | —             | Component name, used in the tag and the import line             |
| `props`       | `Record<string, any>`     | —             | Props to print. A string `children` becomes the tag's content   |
| `symbols`     | `Map<unknown, string>`    | —             | Values printed as bare identifiers or expressions, e.g. icons   |
| `defaults`    | `Record<string, unknown>` | —             | Props equal to their default here are left out                  |
| `bindings`    | `string[]`                | —             | Props written as `bind:name`, backed by a `$state` declaration  |
| `from`        | `string`                  | `'@kleri/ui'` | Module the component is imported from                           |
| `importNames` | `string[]`                | —             | Other names imported from `from`, e.g. a group's item component |
| `imports`     | `string[]`                | —             | Extra import lines, e.g. for the icons named in `symbols`       |
| `code`        | `string`                  | —             | Replaces the generated snippet entirely                         |

---

#### PropControls

Dynamic form controls generated from a schema.

```svelte
<script>
	import { PropControls } from '@kleri/ui/preview';
	import type { PropSchema } from '@kleri/ui/preview';

	const schema = $derived({
		label: { type: 'string', label: 'Label' },
		enabled: { type: 'boolean', label: 'Enabled' },
		count: { type: 'number', label: 'Count' },
		size: { type: 'choice', label: 'Size', options: ['sm', 'default', 'lg'] }
	} as PropSchema);
	let values = $state({ label: '', enabled: false, count: 0, size: 'default' });
</script>

<PropControls {schema} bind:values />
```

Each schema entry takes a `type` (`boolean`, `string`, `number` or `choice`), a `label`, an optional `description` shown under the control, and `options` for a `choice`. Up to four options render as a toggle group, more as a `KleriSelect`.

---

### Calendar

`KleriCalendar` is a full scheduling surface: day, week, month and agenda
views, drag to create/move/resize, recurring events, time zones, guest
availability with suggested times, RSVP, video conferencing and calendar
integrations. Everything lives behind its own entry point:

```svelte
<script lang="ts">
	import { CalendarStore, KleriCalendar, createMemoryProvider } from '@kleri/ui/calendar';

	const store = new CalendarStore({
		providers: [createMemoryProvider({ calendars: [{ id: 'work', name: 'Work' }] })],
		persistKey: 'my-app-calendar' // remembers visibility and colors
	});

	let view = $state('week');
	let date = $state(new Date());
</script>

<div class="h-[720px]">
	<KleriCalendar {store} bind:view bind:date self={{ email: 'me@example.com' }} />
</div>
```

The calendar fills its container, so give the parent a height.

| Prop                                                   | Type                             | Default                  | Description                                           |
| ------------------------------------------------------ | -------------------------------- | ------------------------ | ----------------------------------------------------- |
| `store`                                                | `CalendarStore`                  | —                        | Data source aggregating every provider                |
| `view`                                                 | `string` (bindable)              | `'week'`                 | Active view id                                        |
| `date`                                                 | `Date` (bindable)                | today                    | Focus date                                            |
| `views`                                                | `CalendarViewDefinition[]`       | day, week, month, agenda | Views in the switcher; add your own                   |
| `locale`                                               | `string`                         | browser                  | Drives all date/time formatting                       |
| `timeZone`                                             | `string`                         | system                   | IANA zone to display times in                         |
| `weekStartsOn`                                         | `number`                         | from locale              | `0` = Sunday                                          |
| `hideWeekends`                                         | `boolean`                        | `false`                  | Hide Sat/Sun in multi-day views                       |
| `hour12`                                               | `boolean`                        | from locale              | 12- or 24-hour clock                                  |
| `workingHours`                                         | `WorkingHours \| null`           | Mon–Fri 9–17             | Shading and "find a time" window                      |
| `slotDuration`                                         | `number`                         | `15`                     | Snap step (minutes) for dragging and time lists       |
| `hourHeight`                                           | `number`                         | `52`                     | Pixel height of an hour                               |
| `dayStartHour` / `dayEndHour`                          | `number`                         | `0` / `24`               | Hours rendered by time grids                          |
| `defaultEventDuration`                                 | `number`                         | `30`                     | Minutes for click-created events                      |
| `readOnly`                                             | `boolean`                        | `false`                  | Disable every edit                                    |
| `showWeekNumbers`                                      | `boolean`                        | `false`                  | ISO week numbers                                      |
| `dimPastEvents`                                        | `boolean`                        | `true`                   | De-emphasise finished events                          |
| `self`                                                 | `CalendarPerson`                 | —                        | Organizer of new events, RSVP target                  |
| `contacts`                                             | `CalendarPerson[]`               | `[]`                     | Suggestions in the guest field                        |
| `integrations`                                         | `CalendarIntegration[]`          | `[]`                     | Accounts offered in "Add calendar" (your OAuth)       |
| `conferenceProviders`                                  | `ConferenceProvider[]`           | `[]`                     | Extra conferencing, e.g. Zoom                         |
| `icsProxy`                                             | `(url) => string`                | —                        | Route iCalendar feed URLs through your backend (CORS) |
| `labels`                                               | `Partial<CalendarLabels>`        | English                  | Override any string                                   |
| `filter`                                               | `(occurrence) => boolean`        | —                        | Hide occurrences                                      |
| `eventContent`                                         | `Snippet`                        | —                        | Custom content inside every event                     |
| `eventDetails`                                         | `Snippet`                        | —                        | Extra section in the details popover                  |
| `onEventCreated` / `onEventUpdated` / `onEventDeleted` | callbacks                        | —                        | Mutation hooks                                        |
| `onRangeChange`                                        | `({ start, end, view }) => void` | —                        | Visible range changed                                 |
| `onReconnect`                                          | `(source) => void`               | —                        | A provider's credentials expired                      |

**Integrations.** Each source is a `CalendarProvider`. Google Calendar,
Microsoft Graph (Outlook) and iCalendar feeds are built in, with token
refresh on 401, retries with backoff (honouring `Retry-After`) and abort
support. Your app keeps ownership of OAuth — adapters only need a token getter:

```ts
import {
	createGoogleCalendarProvider,
	createMicrosoftCalendarProvider,
	createIcsFeedProvider
} from '@kleri/ui/calendar';

store.addProvider(
	createGoogleCalendarProvider({
		account: user.email,
		getAccessToken: ({ forceRefresh }) => auth.token(forceRefresh)
	})
);
store.addProvider(createMicrosoftCalendarProvider({ getAccessToken: () => msalToken() }));
store.addProvider(
	createIcsFeedProvider({
		url: 'webcal://example.com/team.ics',
		proxy: (u) => `/api/ics?url=${encodeURIComponent(u)}`
	})
);
```

Implement the interface for anything else (your backend, CalDAV…): only
`listCalendars` and `listEvents` are required; writes, RSVPs and free/busy are
optional and advertised through `capabilities`.

**Custom views.** Views are plain definitions — a timeline or chart view slots
in next to the built-ins and reuses the data, popovers and scheduling flows via
`getCalendarContext()`:

```ts
const timelineView: CalendarViewDefinition = {
	id: 'timeline',
	label: 'Timeline',
	component: TimelineView,
	range: (date, ctx) => ({
		start: startOfWeek(date, ctx.weekStartsOn),
		end: addDays(startOfWeek(date, ctx.weekStartsOn), 14)
	}),
	step: (date, dir) => addDays(date, 14 * dir),
	title: (range, ctx) => formatDateRange(ctx.locale, range.start, addDays(range.end, -1))
};
// <KleriCalendar views={[...defaultCalendarViews, timelineView]} />
```

**Keyboard.** `T` today · `J`/`K` next/previous · `D` `W` `M` `A` views · `C`
create · `E` edit · `/` search · `?` all shortcuts. On a focused event:
`Alt+↑/↓` moves by a slot, `Alt+Shift+↑/↓` changes the end, `Alt+←/→` moves
a day, `Delete` removes it.

The core is also exported for standalone use: RRULE parsing/expansion
(`parseRRule`, `expandRecurrence`, `describeRecurrence`), iCalendar
import/export (`parseICS`, `serializeICS`), time zones (`createZonedClock`),
free-slot search (`findAvailableSlots`) and layout algorithms.

---

### Chat

Import `KleriDirectChat` for one-to-one messaging or `KleriChat` for an agent.
Both fill a parent with a defined height and are available from `@kleri/ui`
and `@kleri/ui/chat`.

#### Direct messages

`KleriDirectChat` renders a single conversation. This example appends text
locally. Your app owns message history, uploads, delivery, presence and typing
events. The [interactive demo](https://ui.kleri.org/components/chat#kleri-direct-chat)
lets you switch sides to try both ends.

```svelte
<script lang="ts">
	import { KleriDirectChat, type DirectMessage } from '@kleri/ui/chat';

	let messages = $state<DirectMessage[]>([
		{ id: '1', sender: 'contact', sentAt: Date.now(), text: 'Free at 3?' }
	]);
</script>

<div class="h-[560px]">
	<KleriDirectChat
		contact={{ name: 'Anika Rao', online: true }}
		{messages}
		onSubmit={({ text }) =>
			messages.push({ id: crypto.randomUUID(), sender: 'me', sentAt: Date.now(), text })}
	/>
</div>
```

| Prop                    | Type                           | Default           | Description                                                |
| ----------------------- | ------------------------------ | ----------------- | ---------------------------------------------------------- |
| `contact`               | `DirectChatContact`            | —                 | Name, optional avatar URL and optional `online` boolean    |
| `messages`              | `readonly DirectMessage[]`     | —                 | Oldest first, with stable unique IDs                       |
| `onSubmit`              | `({ text, files }) => void`    | —                 | Receives trimmed text and selected `File` objects          |
| `onRetry`               | `(messageId: string) => void`  | —                 | Adds Retry to failed outgoing messages                     |
| `typing`                | `boolean`                      | `false`           | Show the contact typing in the header                      |
| `value` / `files`       | `string` / `File[]` (bindable) | `''` / `[]`       | Draft text and attachments                                 |
| `allowFiles` / `accept` | `boolean` / `string`           | `false` / all     | Enable file picker, drop and paste with an optional filter |
| `disabled`              | `boolean`                      | `false`           | Disable the composer                                       |
| `autoScroll`            | `boolean`                      | `true`            | Follow new messages while at the end                       |
| `locale` / `timeZone`   | `string` / `string`            | `en-US` / runtime | Date and time formatting and day boundaries                |
| `labels`                | `Partial<DirectChatLabels>`    | English           | Override visible and accessible strings                    |
| `headerActions`         | `Snippet`                      | —                 | Extra controls beside the contact                          |
| `class`                 | `ClassValue`                   | —                 | Root styles                                                |

Each message has `id`, `sender` (`'me'` or `'contact'`) and `sentAt` (Date, ISO
timestamp or Unix milliseconds). Supply plain `text`, `files` or both. Each
file uses `ChatFilePart` with `type: 'file'`, `mediaType`, `url` (HTTP, HTTPS,
root-relative or blob) and optional `filename`. Revoke local object URLs
when they leave your history.

Both chats show image previews and native audio and video controls. For any
file, include `size` in bytes to show it alongside the format. Supply
`previewText` for a plain-text excerpt or `thumbnailUrl` for a document image
such as the first page of a PDF. Readers can expand either preview and still
download the original. The chat does not fetch document text or generate
thumbnails. The local demos read up to 4 KB from text attachments.

Set outgoing `status` to `sending`, `sent`, `delivered`, `read` or `failed` as
your transport reports changes. Omit it to hide receipts. Consecutive messages
within five minutes share a timestamp when sender, day and receipt match.
Failures stay separate. Use `{#key conversationId}` when changing threads and
bind drafts per conversation to restore them when switching back.

#### Agent chat

An agent chat in the Kleri theme, modelled on shadcn-svelte's AI Elements
chat: a streaming thread with reasoning and tool traces, markdown replies,
message actions and a composer with Stop, attachments and a toolbar for model
pickers. It lives behind its own entry point (`KleriChat`, `KleriMarkdown` and
the core types are also re-exported from `@kleri/ui`).

`KleriChat` takes AI SDK-shaped messages (`{ id, role, parts }`), so
`@ai-sdk/svelte` plugs straight in. The SDK is not a dependency: any source
that builds the same plain objects works.

```svelte
<script lang="ts">
	import { Chat } from '@ai-sdk/svelte';
	import { KleriChat, PromptInput } from '@kleri/ui/chat';

	const chat = new Chat({});
	let model = $state('sonnet');
	const models = [
		{ value: 'opus', label: 'Opus 5.5', group: 'Anthropic' },
		{ value: 'sonnet', label: 'Sonnet 5.5', group: 'Anthropic' }
	];
</script>

<div class="h-[640px]">
	<KleriChat
		messages={chat.messages}
		status={chat.status}
		error={chat.error?.message}
		onSubmit={({ text, files }) => chat.sendMessage({ text, files })}
		onStop={() => chat.stop()}
		onRetry={(messageId) => chat.regenerate({ messageId })}
		onReset={() => (chat.messages = [])}
		title="New thread"
		suggestions={['Add a save button', 'Compare the brand colors']}
		allowFiles
	>
		{#snippet toolbar()}
			<PromptInput.Select label="Model" items={models} bind:value={model} />
		{/snippet}
	</KleriChat>
</div>
```

The chat fills its container, so give the parent a height.

| Prop                    | Type                                               | Default   | Description                                                  |
| ----------------------- | -------------------------------------------------- | --------- | ------------------------------------------------------------ |
| `messages`              | `ChatMessage[]`                                    | —         | The conversation, oldest first                               |
| `status`                | `'ready' \| 'submitted' \| 'streaming' \| 'error'` | `'ready'` | Request status; busy states show progress and Stop           |
| `onSubmit`              | `({ text, files }) => void`                        | —         | The user sent a message or picked a suggestion               |
| `onStop`                | `() => void`                                       | —         | Turns Send into Stop while busy                              |
| `onRetry`               | `(messageId) => void`                              | —         | Retry on the last reply and in the error banner              |
| `onReset`               | `() => void`                                       | —         | Reset button in the header                                   |
| `value` / `files`       | `string` / `File[]` (bindable)                     | `''`/`[]` | Draft text and attachments                                   |
| `title` / `description` | `string`                                           | —         | Header text                                                  |
| `suggestions`           | `string[]`                                         | `[]`      | Starter prompts in the empty state                           |
| `onSuggestion`          | `(suggestion) => void`                             | sends it  | Override what picking a suggestion does                      |
| `emptyIcon`             | `Component \| null`                                | Sparkles  | Icon in the empty state                                      |
| `allowFiles` / `accept` | `boolean` / `string`                               | `false`   | Attach, drop and paste files                                 |
| `error`                 | `string \| null`                                   | `null`    | Detail shown in the banner when `status` is `error`          |
| `autoScroll`            | `boolean`                                          | `true`    | Follow streamed text while the reader is at the end          |
| `showActions`           | `boolean`                                          | `true`    | Copy and retry under messages                                |
| `toolTitle`             | `(part, status) => string`                         | —         | Title of a tool step (default "Running/Ran/Failed to run …") |
| `labels`                | `Partial<ChatLabels>`                              | English   | Override any string                                          |
| `header`                | `Snippet`                                          | —         | Replaces the default header                                  |
| `toolbar`               | `Snippet`                                          | —         | Extra composer controls, e.g. `PromptInput.Select`           |
| `footer`                | `Snippet`                                          | —         | Text under the composer                                      |
| `message`               | `Snippet<[{ message, streaming }]>`                | —         | Draw whole messages yourself                                 |
| `part`                  | `Snippet<[{ part, message, index }]>`              | —         | Draw parts the chat doesn't know (`data-*`, custom tool UIs) |

**Parts.** Text renders as markdown, `reasoning` as a "Thinking / Thought"
step, `tool-*` and `dynamic-tool` as "Running / Ran / Failed to run" steps
whose input and output expand, `file` as an image or file chip and
`source-url` as source links. Unknown parts are skipped unless `part` draws them.

**Markdown.** `KleriMarkdown` parses replies into a tree and renders elements,
never `{@html}`, so model output cannot inject markup; links keep only
`http(s)`, `mailto`, `#` and root-relative targets. It handles headings, lists,
quotes, GFM tables, fenced code (with copy), emphasis and autolinks, and an
unclosed fence or `**` mid-stream renders sensibly.

**Primitives.** Build your own layout from the compound components:

| Namespace         | Parts                                                                                                                       |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `MessageScroller` | `Root`, `Viewport`, `Content`, `Item` (`messageId`, `scrollAnchor`), `Button`                                               |
| `Message`         | `Root` (`align`, `animate`), `Content`, `Header`, `Footer`, `Action`, `CopyAction`                                          |
| `Bubble`          | `Root` (`variant`: default, secondary, muted, tinted, brand, outline, ghost, destructive; `align`), `Group`                 |
| `Trace`           | `Root`, `Line`, `Collapsible`, `CollapsibleTrigger`, `CollapsibleContent`, `Icon`, `Title` (`status`: running, done, error) |
| `PromptInput`     | `Root`, `Textarea`, `Toolbar`, `Submit`, `Action`, `Attach`, `Attachments`, `Select`                                        |

Plus `KleriMarkdown`, `CodeBlock`, `ChatEmpty`, `Suggestions` and `Shimmer`.

```svelte
<PromptInput.Root bind:value status={chat.status} onSubmit={send} onStop={stop}>
	<PromptInput.Textarea placeholder="Ask anything…" />
	<PromptInput.Toolbar>
		<PromptInput.Select label="Model" items={models} bind:value={model} />
		<PromptInput.Submit />
	</PromptInput.Toolbar>
</PromptInput.Root>
```

Enter sends and Shift+Enter adds a line (never mid-IME composition). The
thread is a labelled, focusable region with a `log` live region; pass
`aria-busy` on `MessageScroller.Content` while streaming. Motion (message
entry, the shimmer) is off under `prefers-reduced-motion`.

---

### Tauri-only components

These import `@tauri-apps/*`, which are **optional** peer dependencies, so they
live behind a separate entry point and are not re-exported from `@kleri/ui`:

```svelte
<script>
	import { KleriWindowsControls, KleriDragNDrop } from '@kleri/ui/tauri';
</script>
```

Install the Tauri peers only if you use them:

```bash
bun add @tauri-apps/api @tauri-apps/plugin-dialog @tauri-apps/plugin-os
```

---

## Theme

### Brand Colors

Exported as constants and CSS variables:

| Token           | Value                | CSS Variable      |
| --------------- | -------------------- | ----------------- |
| `KLERI_COLOR_1` | `rgb(25, 96, 114)`   | `--color-kleri-1` |
| `KLERI_COLOR_2` | `rgb(132, 204, 184)` | `--color-kleri-2` |
| `KLERI_COLOR_3` | `rgb(35, 145, 144)`  | `--color-kleri-3` |

### Fonts

| Family     | Weights            |
| ---------- | ------------------ |
| Poppins    | 400, 500, 600, 700 |
| Space Mono | 400, 700           |

### CSS Utilities

| Utility                | Description                                                                        |
| ---------------------- | ---------------------------------------------------------------------------------- |
| `kleri-bg`             | Brand fill, Lagoon → Sea Glass. Pair with `text-kleri-ink` (≥ 5.2:1 throughout)    |
| `kleri-text`           | Gradient text; stops chosen per theme so every point clears 3:1 for large text     |
| `kleri-text-animation` | Animated `kleri-text` (500% background size; still under reduced motion)           |
| `kleri-border`         | Animated gradient border on a masked `::before`; leaves the background transparent |
| `kleri-border-dark`    | Dark-theme stops for `kleri-border`; use as `dark:kleri-border-dark` alongside it  |
| `kleri-hit`            | Grows a compact control's hit area to 44px on touch screens (uses `::after`)       |
| `bg-kleri_blur`        | 30% background with 40px blur                                                      |
| `kleri-calendar`       | Calendar surface tokens (grid lines, today…)                                       |
| `kleri-event`          | Event tinted by `--event-color`, RSVP states                                       |
| `kleri-message-in`     | Rise-and-fade entry for a new chat turn (off under reduced motion)                 |
| `kleri-shimmer`        | Muted text with a teal glint sweeping across: "Thinking…" labels                   |

`kleri-border` and `kleri-border-dark` make their element a positioning context (`position: relative`) and draw the ring over the element's own border, so give the host a 2px border (`border-2`), as the field shell does.

### Colour Tokens

Besides the shadcn-style semantic tokens (`background`, `primary`, `accent`, `muted`, `border`, `ring`, …), Kleri adds:

| Token       | Light        | Dark      | Use                                                            |
| ----------- | ------------ | --------- | -------------------------------------------------------------- |
| `brand`     | Deep Harbour | Sea Glass | Brand-coloured text and icons on the page (links, today, done) |
| `kleri-ink` | near-black   | same      | Text and edges on brand fills (`kleri-bg`, `bg-primary`)       |

`ring` is a solid teal (Lagoon on light, Sea Glass on dark), and every element without its own focus style gets a 2px `:focus-visible` outline in it.

### Border Radius

The `rounded-kleri` utility maps to `--radius-xl` (default `0.625rem + 4px = 14px`).

---

## Utilities

### `cn(...inputs: ClassValue[])`

Merges Tailwind classes using clsx + tailwind-merge.

```ts
import { cn } from '@kleri/ui';
const classes = cn('p-4', true && 'bg-red-500', 'text-lg');
```

### `WithElementRef<T, U>`

Extends a props type with an optional `ref?: U | null`.

### `WithoutChild<T>` / `WithoutChildren<T>` / `WithoutChildrenOrChild<T>`

Omits `child`, `children`, or both from a type.

---

## Dark Mode

The library supports a `.dark` class on any ancestor element. All color variables swap automatically. The `@custom-variant dark` selector (`&:is(.dark *)`) is configured in the CSS.

---

## Development

```bash
bun install
bun run dev          # Start dev server
bun run test:unit    # Run unit tests (vitest)
bun run test:e2e     # Run e2e tests (playwright)
bun run build        # Build library
bun run format       # Format with prettier
```

## License

See [LICENSE](./LICENSE) file.
