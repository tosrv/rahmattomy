# CMS look: shadcn/ui

**Why:** the CMS at `/admin/` looks like plain HTML. The owner wants a standard, polished design pattern without designing screens in Figma.

**Goal:** restyle the CMS with real shadcn/ui components. **Non-goals:** the public site, the API, CMS behaviour, dark mode. **Anti-goal:** a custom look that needs its own design decisions.

## Approaches

- **Real shadcn/ui components through the shadcn CLI (chosen).** Standard components and tokens, accessible Radix parts, nothing to design.
- Imitate the shadcn look with hand-written Tailwind classes. Rejected: it is designing by hand, which is what the owner wants to avoid.

## Design (approved in conversation)

- `shadcn init` in `cms/`: neutral base colour, CSS variables, light mode. Components live in `cms/src/components/ui/`, with an `@/` alias to `cms/src`.
- Layout: shadcn Sidebar with Lucide icons per menu item, the signed-in email and Sign out at the bottom; a top bar with a breadcrumb.
- Lists: shadcn Table, status as Badge, icon buttons to reorder, "New" button top right.
- Forms: fields grouped in Cards; on wide screens two columns: main content left, Publishing, images and SEO right. shadcn Input, Textarea, Checkbox, RadioGroup, Label; dropdowns stay native selects styled like shadcn. Markdown uses Tabs (Write, Preview); case study sections use Accordion.
- Feedback: AlertDialog replaces `window.confirm`; Sonner toast replaces "Saved."; Alert for errors; Skeleton while loading.
- Media: grid of Cards; the picker uses shadcn Dialog. Dashboard: stat Cards and a "Recently edited" Card.

## Left to the builder

Exact component variants, spacing and icon choices, within shadcn defaults.
