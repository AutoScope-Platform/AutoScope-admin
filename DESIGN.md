# AutoScope Admin: design

The console uses the AutoScope mobile app's design. If the two disagree, the mobile app's `DESIGN.md` wins.

## World
- **Sidebar:** the logo at the top, the signed-in person and Sign out pinned at the bottom. The light/dark switch is a round button at the top right of every page header. It's the mobile app's purple brand field (`#6A2EF0 → #5A1FE2 → #4C17C9`, top to bottom). It is the only large block of colour.
- **Logo:** the mobile pin logo (`public/logo-mark.png`) with the word "AutoScope".
- **Pages:** a lavender-white ground (`#F7F6FB`) with white panes, soft purple-tinted shadows, and text in deep purple ink (`#221A3A`). No black, no teal.
- **Page header:** every page opens with a curved purple header (rounded bottom corners). It holds a Back button (the previous page, or Overview when there is none), the title and the page actions. On Overview it holds the greeting.

## Colour roles
- **Orange (`#DC500A`):** the one main action in a view: Approve, Open the inbox, Send. Never a surface.
- **Open page in the sidebar:** a tab cut out of the page. It's painted in the page colour, runs to the sidebar's edge, meets the page with inward curves above and below, and slides to the item you open. Every page header is the same compact height (`--head`: 140px, 124px on windows under 820px tall, 100px under 680px), the logo sits centred beside it, and the menu starts right at the header's lower edge, so the tab always joins the light page. When the first item is open, the tab meets the header line directly (no upper curve, and the page drops its rounded corner) so the two curves never pinch. Cards sit below the header; they never ride up over it. The whole menu always fits the window height, with no scrollbar. On phones the slide-out menu uses a peach highlight instead.
- **Peach (`#FFEFE4`, orange text `#B03F06`):** the open case in the inbox.
- **Red:** danger and SOS only.
- **Status tags:** soft fills, for example success `#E3F4EA` with `#12804A`, and warning `#FCF0DD` with `#B4690E`.

## Type and shape
- **Type:** Outfit 400/500/600; numbers in tabular figures.
- **Page titles:** 28px, -0.025em.
- **Corners:** panes 14px, buttons and fields 10px.
- **Fields:** filled with no outline (`#F3F1F8`); on focus, a lavender fill and a purple ring.

## Patterns
- **Inbox:** a list on the left, the case on the right with its decision bar pinned to the bottom. On narrow screens the list and the case are shown one at a time.
- **Confirmation:** a dialog for anything that changes a customer's account or moves money, with a reason box where the customer will see the reason.
- **States:** every list has a loading, an empty and an error state with "Try again".
- **Dark mode:** follows the mobile app's dark palette. Light is the default, and the switch is in the sidebar.

- **Tables on phones:** each row becomes a small stacked card; secondary columns fold into the first cell.
