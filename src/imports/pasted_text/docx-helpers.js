const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, VerticalAlign, PageNumber, PageBreak, LevelFormat,
  ExternalHyperlink, TabStopType, TabStopPosition
} = require('docx');
const fs = require('fs');

const BRAND_PURPLE = "6B21A8";
const BRAND_GOLD   = "F59E0B";
const BRAND_DARK   = "1E1B4B";
const LIGHT_BG     = "F5F3FF";
const LIGHT_GOLD   = "FEF3C7";
const LIGHT_GRAY   = "F8F7FF";
const BORDER_CLR   = "DDD6FE";
const TEXT_MUTED   = "6B7280";
const WHITE        = "FFFFFF";
const SUCCESS      = "065F46";
const SUCCESS_BG   = "D1FAE5";

const border = (color = BORDER_CLR) => ({ style: BorderStyle.SINGLE, size: 1, color });
const allBorders = (color) => ({ top: border(color), bottom: border(color), left: border(color), right: border(color) });
const noBorder = { style: BorderStyle.NONE, size: 0, color: WHITE };
const noBorders = { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder };

function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 400, after: 160 },
    children: [new TextRun({ text, font: "Arial", size: 36, bold: true, color: BRAND_DARK })]
  });
}
function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 320, after: 120 },
    children: [new TextRun({ text, font: "Arial", size: 28, bold: true, color: BRAND_PURPLE })]
  });
}
function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 240, after: 100 },
    children: [new TextRun({ text, font: "Arial", size: 22, bold: true, color: BRAND_DARK })]
  });
}
function body(text, opts = {}) {
  return new Paragraph({
    spacing: { before: 60, after: 100 },
    children: [new TextRun({ text, font: "Arial", size: 22, color: "374151", ...opts })]
  });
}
function note(text) {
  return new Paragraph({
    spacing: { before: 80, after: 80 },
    indent: { left: 480 },
    children: [
      new TextRun({ text: "📌 ", font: "Arial", size: 20 }),
      new TextRun({ text, font: "Arial", size: 20, italics: true, color: TEXT_MUTED })
    ]
  });
}
function bullet(text, level = 0) {
  return new Paragraph({
    numbering: { reference: "bullets", level },
    spacing: { before: 40, after: 40 },
    children: [new TextRun({ text, font: "Arial", size: 20, color: "374151" })]
  });
}
function divider() {
  return new Paragraph({
    spacing: { before: 160, after: 160 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_CLR, space: 1 } },
    children: [new TextRun("")]
  });
}
function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}
function space(before = 80, after = 80) {
  return new Paragraph({ spacing: { before, after }, children: [new TextRun("")] });
}

// Color swatch table
function colorTable(colors) {
  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [2340, 2340, 2340, 2340],
    rows: [
      new TableRow({
        children: colors.map(c => new TableCell({
          borders: allBorders(BORDER_CLR),
          width: { size: 2340, type: WidthType.DXA },
          shading: { fill: c.hex, type: ShadingType.CLEAR },
          margins: { top: 200, bottom: 200, left: 160, right: 160 },
          children: [
            new Paragraph({ children: [new TextRun({ text: c.name, font: "Arial", size: 18, bold: true, color: c.textColor || WHITE })] }),
            new Paragraph({ children: [new TextRun({ text: "#" + c.hex, font: "Arial", size: 16, color: c.textColor || WHITE })] }),
          ]
        }))
      })
    ]
  });
}

// Section card table (highlighted box)
function cardTable(label, content, bgColor = LIGHT_BG, labelColor = BRAND_PURPLE) {
  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [9360],
    rows: [
      new TableRow({
        children: [new TableCell({
          borders: allBorders(BORDER_CLR),
          width: { size: 9360, type: WidthType.DXA },
          shading: { fill: bgColor, type: ShadingType.CLEAR },
          margins: { top: 120, bottom: 120, left: 200, right: 200 },
          children: [
            new Paragraph({ children: [new TextRun({ text: label, font: "Arial", size: 20, bold: true, color: labelColor })] }),
            new Paragraph({ spacing: { before: 60 }, children: [new TextRun({ text: content, font: "Arial", size: 20, color: "374151" })] }),
          ]
        })]
      })
    ]
  });
}

// Two column table
function twoColTable(rows, col1W = 3000, col2W = 6360) {
  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [col1W, col2W],
    rows: rows.map((r, i) => new TableRow({
      children: [
        new TableCell({
          borders: allBorders(BORDER_CLR),
          width: { size: col1W, type: WidthType.DXA },
          shading: { fill: i === 0 ? BRAND_DARK : LIGHT_BG, type: ShadingType.CLEAR },
          margins: { top: 80, bottom: 80, left: 120, right: 120 },
          children: [new Paragraph({ children: [new TextRun({ text: r[0], font: "Arial", size: 20, bold: true, color: i === 0 ? WHITE : BRAND_PURPLE })] })]
        }),
        new TableCell({
          borders: allBorders(BORDER_CLR),
          width: { size: col2W, type: WidthType.DXA },
          shading: { fill: i === 0 ? BRAND_PURPLE : WHITE, type: ShadingType.CLEAR },
          margins: { top: 80, bottom: 80, left: 120, right: 120 },
          children: [new Paragraph({ children: [new TextRun({ text: r[1], font: "Arial", size: 20, color: i === 0 ? WHITE : "374151" })] })]
        })
      ]
    }))
  });
}

// Screen spec table
function screenTable(rows) {
  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [2400, 3480, 3480],
    rows: [
      new TableRow({
        children: ["Screen / State", "Figma Frame Name", "Key Elements"].map(h => new TableCell({
          borders: allBorders(BORDER_CLR),
          width: { size: 3120, type: WidthType.DXA },
          shading: { fill: BRAND_DARK, type: ShadingType.CLEAR },
          margins: { top: 80, bottom: 80, left: 120, right: 120 },
          children: [new Paragraph({ children: [new TextRun({ text: h, font: "Arial", size: 20, bold: true, color: WHITE })] })]
        }))
      }),
      ...rows.map((r, i) => new TableRow({
        children: r.map((cell, ci) => new TableCell({
          borders: allBorders(BORDER_CLR),
          width: { size: ci === 0 ? 2400 : 3480, type: WidthType.DXA },
          shading: { fill: i % 2 === 0 ? WHITE : LIGHT_GRAY, type: ShadingType.CLEAR },
          margins: { top: 80, bottom: 80, left: 120, right: 120 },
          children: [new Paragraph({ children: [new TextRun({ text: cell, font: "Arial", size: 19, color: ci === 0 ? BRAND_PURPLE : "374151", bold: ci === 0 })] })]
        }))
      }))
    ]
  });
}

const doc = new Document({
  numbering: {
    config: [
      {
        reference: "bullets",
        levels: [{
          level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 480, hanging: 240 } } }
        }, {
          level: 1, format: LevelFormat.BULLET, text: "–", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 240 } } }
        }]
      }
    ]
  },
  styles: {
    default: { document: { run: { font: "Arial", size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 36, bold: true, font: "Arial" },
        paragraph: { spacing: { before: 400, after: 160 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 28, bold: true, font: "Arial" },
        paragraph: { spacing: { before: 320, after: 120 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 22, bold: true, font: "Arial" },
        paragraph: { spacing: { before: 240, after: 100 }, outlineLevel: 2 } },
    ]
  },
  sections: [{
    properties: {
      page: {
        size: { width: 12240, height: 15840 },
        margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 }
      }
    },
    headers: {
      default: new Header({
        children: [new Paragraph({
          tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
          border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_CLR, space: 4 } },
          children: [
            new TextRun({ text: "🎬 CHITRAM — Family Movie App", font: "Arial", size: 18, bold: true, color: BRAND_PURPLE }),
            new TextRun({ text: "\tFigma Design System v1.0", font: "Arial", size: 16, color: TEXT_MUTED }),
          ]
        })]
      })
    },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
          border: { top: { style: BorderStyle.SINGLE, size: 4, color: BORDER_CLR, space: 4 } },
          children: [
            new TextRun({ text: "Confidential — Internal Use Only", font: "Arial", size: 16, color: TEXT_MUTED }),
            new TextRun({ text: "\tPage ", font: "Arial", size: 16, color: TEXT_MUTED }),
            new TextRun({ children: [PageNumber.CURRENT], font: "Arial", size: 16, color: BRAND_PURPLE }),
          ]
        })]
      })
    },
    children: [

      // ─────────────────────────────────────────
      // COVER
      // ─────────────────────────────────────────
      space(600),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 80 },
        children: [new TextRun({ text: "C H I T R A M", font: "Arial", size: 72, bold: true, color: BRAND_PURPLE })]
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 80 },
        children: [new TextRun({ text: "Family Movie App", font: "Arial", size: 32, color: BRAND_GOLD })]
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 240 },
        children: [new TextRun({ text: "Figma Design System  ·  UI Specification  ·  Developer Handoff Guide", font: "Arial", size: 22, color: TEXT_MUTED })]
      }),
      divider(),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 160, after: 40 },
        children: [new TextRun({ text: "Built for your family. Managed by one admin. Zero ads.", font: "Arial", size: 26, italics: true, color: BRAND_DARK })]
      }),
      space(400),
      new Table({
        width: { size: 9360, type: WidthType.DXA },
        columnWidths: [3120, 3120, 3120],
        rows: [new TableRow({
          children: [
            ["📱 Android APK", "No re-install updates", "Inspired by MovieRulz UI"].map((t, i) => new TableCell({
              borders: allBorders(BRAND_GOLD),
              width: { size: 3120, type: WidthType.DXA },
              shading: { fill: LIGHT_GOLD, type: ShadingType.CLEAR },
              margins: { top: 120, bottom: 120, left: 120, right: 120 },
              children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: t, font: "Arial", size: 22, bold: true, color: BRAND_DARK })] })]
            }))
          ]
        })]
      }),
      pageBreak(),

      // ─────────────────────────────────────────
      // 1. PROJECT BRIEF
      // ─────────────────────────────────────────
      h1("1. Project Brief"),
      body("Chitram is a private family movie library app delivered as an Android APK. It lets the admin post movie links once, and the app auto-refreshes without any reinstallation. Family members log in with just their name — no passwords, no friction."),
      space(),
      h2("1.1 Core Goals"),
      bullet("Clone the MovieRulz-style grid UI but simplified for family use only"),
      bullet("HD and DVD as top-level quality sections, each splitting into Family and Kids sub-sections"),
      bullet("An 'All Movies' feed sorted by upload time (newest first)"),
      bullet("Direct download to device Downloads folder — no redirects, no ads"),
      bullet("Auto-update: admin posts a link → app updates in real time via Firebase"),
      bullet("Movie request: family member types a name → admin sees it in panel"),
      bullet("Adobe Express Premium for poster/banner assets inside Figma"),
      space(),
      h2("1.2 Users"),
      twoColTable([
        ["Role", "Access & Permissions"],
        ["Admin", "Full panel: post movies, assign HD/DVD + Family/Kids tags, view requests, delete entries"],
        ["Family member", "Browse + download movies. Enter name to log in. Submit requests."],
        ["Kids (sub-group)", "Same family member login, but browsing Kids section only shows age-appropriate content"],
      ]),
      pageBreak(),

      // ─────────────────────────────────────────
      // 2. FIGMA FILE STRUCTURE
      // ─────────────────────────────────────────
      h1("2. Figma File Structure"),
      body("Organise your Figma file exactly as listed below. This keeps the developer handoff clean and lets Adobe Express assets slot in without reorganising."),
      space(),
      h2("2.1 Pages (Figma Pages Panel)"),
      twoColTable([
        ["Page name", "Purpose"],
        ["🎨 Design System", "Colors, typography, spacing, component library"],
        ["📱 User Flows", "Splash → Login → Home → Movie → Download"],
        ["🖼 Screens — Family", "All family-facing screens at 390×844 (iPhone 14 base)"],
        ["⚙️ Screens — Admin", "Admin panel screens"],
        ["📦 Assets", "Logos, icons, poster placeholders, Adobe Express banners"],
        ["📋 Specs", "Dev handoff notes, API payload examples, Firebase schema"],
      ], 2800, 6560),
      space(),
      note("Use Figma's 'Dev Mode' toggle on each frame when handing off to the developer. Group every screen by flow, not by visual similarity."),
      space(),
      h2("2.2 Frame Sizes"),
      twoColTable([
        ["Purpose", "Frame size"],
        ["Primary mobile screens", "390 × 844 (iPhone 14 / matches Android density)"],
        ["Tablet / landscape fallback", "768 × 1024"],
        ["Component library cards", "Auto-layout, Hug contents"],
        ["Adobe Express banner exports", "1080 × 1920 (Stories), 1200 × 630 (OG card)"],
      ], 3000, 6360),
      pageBreak(),

      // ─────────────────────────────────────────
      // 3. DESIGN TOKENS
      // ─────────────────────────────────────────
      h1("3. Design Tokens"),
      body("All tokens live in the Figma 'Design System' page as local styles. Name them exactly as shown so the dev can map them to Flutter/React Native theme variables."),
      space(),
      h2("3.1 Color Palette"),
      space(40, 100),
      colorTable([
        { name: "Brand Purple", hex: "6B21A8", textColor: WHITE },
        { name: "Brand Gold", hex: "F59E0B", textColor: BRAND_DARK },
        { name: "Deep Indigo (BG)", hex: "1E1B4B", textColor: WHITE },
        { name: "Surface White", hex: "FFFFFF", textColor: BRAND_DARK },
      ]),
      space(60, 60),
      colorTable([
        { name: "Purple Light", hex: "F5F3FF", textColor: BRAND_PURPLE },
        { name: "Gold Light", hex: "FEF3C7", textColor: "92400E" },
        { name: "Success Green", hex: "D1FAE5", textColor: SUCCESS },
        { name: "Error Red", hex: "FEE2E2", textColor: "991B1B" },
      ]),
      space(),
      note("In Figma: Styles panel → Color → '+' → paste hex. Prefix with 'chitram/' for clarity e.g. chitram/brand-purple"),
      space(),
      h2("3.2 Typography Scale"),
      twoColTable([
        ["Token name", "Spec (Figma Text Style)"],
        ["display/hero", "Font: Space Grotesk Bold, 40px, Line 48px — App title on splash"],
        ["heading/h1", "Space Grotesk SemiBold, 28px, Line 36px — Section titles"],
        ["heading/h2", "Space Grotesk SemiBold, 22px, Line 30px — Sub-section, card titles"],
        ["heading/h3", "Space Grotesk Medium, 18px, Line 26px — Movie card title"],
        ["body/regular", "Inter Regular, 16px, Line 24px — Description text"],
        ["body/small", "Inter Regular, 14px, Line 20px — Meta info (quality badge, upload date)"],
        ["label/bold", "Inter SemiBold, 13px, Line 18px — Buttons, tab labels, badges"],
        ["label/mono", "JetBrains Mono, 12px — Timestamps, file sizes"],
      ]),
      note("Install 'Space Grotesk' and 'Inter' from Google Fonts directly in Figma (Plugin: Google Fonts). Both are free."),
      space(),
      h2("3.3 Spacing System (8pt grid)"),
      twoColTable([
        ["Token", "Value & Use"],
        ["space-1", "4px — Icon padding, tight gaps"],
        ["space-2", "8px — Between badge and text"],
        ["space-3", "12px — Card inner padding"],
        ["space-4", "16px — Standard component gap"],
        ["space-5", "24px — Section gap"],
        ["space-6", "32px — Major section separation"],
        ["space-8", "48px — Screen top padding (below notch)"],
      ]),
      pageBreak(),

      // ─────────────────────────────────────────
      // 4. COMPONENT LIBRARY
      // ─────────────────────────────────────────
      h1("4. Component Library (Figma Components)"),
      body("Build each component as a Figma component with variants. The naming convention is: ComponentName/Variant/State. This way developers get a clean 1-to-1 mapping."),
      space(),

      h2("4.1 Movie Card"),
      cardTable("Component: MovieCard", "Used in the movie grid. This is the main repeating unit across all sections.", LIGHT_BG),
      space(60),
      screenTable([
        ["Property", "Variant", "Spec"],
        ["Size", "Default", "160 × 240px (2-column grid), 108 × 160px (3-column)"],
        ["Poster area", "—", "Full bleed image top, 68% of card height. Placeholder: brand purple gradient with film reel icon"],
        ["Quality badge", "HD / DVD", "Top-right chip: 'HD' = gold bg (#F59E0B) + dark text. 'DVD' = gray bg + white text. 8px radius pill"],
        ["Category badge", "Family / Kids", "Bottom-left chip: Family = purple, Kids = teal. Same pill style"],
        ["Movie title", "—", "heading/h3 style, max 2 lines, ellipsis. White text on dark overlay gradient at bottom of poster"],
        ["Upload date", "—", "label/mono, muted, bottom-right: '2d ago' format"],
        ["Download icon", "Default / Loading / Done", "ti-download icon button bottom right. On tap: loading spinner → green check"],
      ]),
      space(),
      note("In Figma: create 'MovieCard' as Component → add Variants: HD/Family, HD/Kids, DVD/Family, DVD/Kids. Each variant swaps badge color only — layout stays identical."),
      space(),

      h2("4.2 Section Tab Bar"),
      body("The primary navigation. Appears below the header on every main screen."),
      screenTable([
        ["Tab", "Icon (Tabler)", "Active state"],
        ["HD", "ti-sparkles", "Gold underline + bold label"],
        ["DVD", "ti-disc", "Gold underline + bold label"],
        ["All", "ti-layout-grid", "Gold underline + bold label"],
        ["Request", "ti-message-plus", "Gold underline + bold label"],
      ]),
      space(),

      h2("4.3 Sub-section Pills (HD/DVD screen)"),
      body("When user taps HD or DVD, two pills appear below the tab bar: Family and Kids."),
      twoColTable([
        ["Pill variant", "Style"],
        ["Selected/Family", "Brand Purple fill, white 'Family' label, 24px radius, 12px horizontal padding"],
        ["Unselected/Family", "Transparent, purple border 1px, purple label"],
        ["Selected/Kids", "Teal (#0D9488) fill, white 'Kids' label"],
        ["Unselected/Kids", "Transparent, teal border 1px, teal label"],
      ]),
      space(),

      h2("4.4 Buttons"),
      twoColTable([
        ["Button variant", "Spec"],
        ["Primary (Download)", "Brand Purple fill, white label, 14px radius, 48px height, full width"],
        ["Secondary (Request)", "Transparent, purple border, purple label"],
        ["Danger (Admin delete)", "Red (#DC2626) fill, white label"],
        ["Ghost (Cancel)", "No border, muted label, text-only"],
        ["Admin Post", "Gold fill, dark label — only in Admin panel"],
      ]),
      space(),

      h2("4.5 Input Fields"),
      twoColTable([
        ["Input variant", "Spec"],
        ["Family Name Field (Login)", "Single field, large 56px height, 'Enter your name' placeholder, no keyboard type restriction"],
        ["Movie Request Field", "Multiline off, 'Movie name…' placeholder, 48px height, send button inline right"],
        ["Admin URL Field", "Monospace font (JetBrains Mono), 48px, 'Paste Google Drive / direct link…'"],
        ["Admin Title Field", "Standard, 48px, 'Movie title'"],
      ]),
      space(),

      h2("4.6 Badges & Tags"),
      twoColTable([
        ["Badge", "Spec"],
        ["HD", "Gold #F59E0B bg, dark text, 6px radius, 8px×4px padding"],
        ["DVD", "Gray #6B7280 bg, white text, same sizing"],
        ["Family", "Purple #6B21A8 bg, white text, same sizing"],
        ["Kids", "Teal #0D9488 bg, white text, same sizing"],
        ["NEW", "Green #059669 bg, white text — shows on movies added in last 72h"],
        ["Requested", "Amber #D97706 bg, dark text — in admin panel only"],
      ]),
      pageBreak(),

      // ─────────────────────────────────────────
      // 5. SCREEN-BY-SCREEN SPECS
      // ─────────────────────────────────────────
      h1("5. Screen-by-Screen Specifications"),
      space(),

      h2("5.1 Splash Screen"),
      screenTable([
        ["Element", "Figma Layer Name", "Spec"],
        ["Background", "bg/splash", "Deep Indigo #1E1B4B full bleed"],
        ["Logo text", "txt/logo", "C H I T R A M — display/hero style, centered, Brand Purple (lighten 80%)"],
        ["Tagline", "txt/tagline", "'Your Family Cinema' — body/regular, Gold, centered below logo"],
        ["Family Login Button", "btn/family-login", "Primary button, 80% width, centered, label: 'Enter as Family'"],
        ["Admin Login Link", "link/admin-login", "Ghost button below, small: 'Admin Access' — opens modal overlay"],
        ["Version tag", "txt/version", "label/mono, bottom center: 'v1.0.0' — muted"],
      ]),
      note("Adobe Express: Create a cinematic film-strip background texture in Express Premium, export as PNG, place as bg/texture in Figma with 8% opacity over the Indigo background."),
      space(),

      h2("5.2 Family Login Screen"),
      screenTable([
        ["Element", "Figma Layer Name", "Spec"],
        ["Header", "txt/header", "'Who's watching?' — heading/h1, centered, dark"],
        ["Avatar row", "comp/avatar-row", "3 circular avatars (family member profile icons) as shortcuts. Each 64px circle, tap to pre-fill name"],
        ["Name input", "input/name", "Family Name Field component, centered, 90% width"],
        ["Enter button", "btn/enter", "Primary button, label 'Let's Go →'"],
        ["Back link", "link/back", "Ghost, '← Back', top left"],
      ]),
      note("No password. The 'profile' is just a display name stored locally. Privacy by design — nothing is saved on server for family members."),
      space(),

      h2("5.3 Admin Login Screen (Modal Overlay)"),
      screenTable([
        ["Element", "Figma Layer Name", "Spec"],
        ["Modal card", "modal/admin-login", "White card, 32px radius, bottom-sheet style, 80% screen height"],
        ["Username field", "input/admin-user", "Standard input, 'Username'"],
        ["Password field", "input/admin-pass", "Password type, 'Password', eye toggle icon"],
        ["Login button", "btn/admin-login", "Primary, 'Login as Admin'"],
        ["Lock icon", "ic/lock", "ti-lock, 48px, Gold, centered above title"],
      ]),
      space(),

      h2("5.4 Home Screen (Main Grid)"),
      screenTable([
        ["Element", "Figma Layer Name", "Spec"],
        ["Top app bar", "comp/app-bar", "App name left, search icon + notification bell right. 56px height. White bg."],
        ["Featured banner", "comp/banner", "Full-width horizontal scroll of 3–5 featured movies. 200px height. Created in Adobe Express."],
        ["Tab bar", "comp/tab-bar", "HD | DVD | All | Request — Section Tab Bar component"],
        ["Movie grid", "comp/movie-grid", "2-column MovieCard grid. Infinite scroll. 16px horizontal margin, 12px gap."],
        ["FAB (Request)", "comp/fab", "Floating Action Button: ti-message-plus icon, Gold fill, bottom-right, 56px circle. Appears on all tabs except Request tab."],
        ["Empty state", "state/empty", "Film reel SVG illustration (from Adobe Express), 'No movies yet' caption, centered"],
      ]),
      note("The Featured Banner is the best place to use Adobe Express Premium. Design a 390×200px cinematic strip with movie title overlays and bold typography — export as PNG → import to Figma → use as Component with content swappable via Figma prototype variable."),
      space(),

      h2("5.5 HD / DVD Section Screen"),
      screenTable([
        ["Element", "Figma Layer Name", "Spec"],
        ["Section header", "txt/section-title", "'HD Movies' or 'DVD Movies' — heading/h1, left-aligned"],
        ["Sub-section pills", "comp/sub-pills", "Family + Kids pill row — Sub-section Pills component. 16px top margin"],
        ["Active content", "comp/movie-grid", "Same 2-column grid. Filters by HD+Family OR HD+Kids depending on pill selection"],
        ["Sort control", "comp/sort-row", "Right-aligned: 'Newest First ▼' dropdown. Options: Newest, A–Z, Most Downloaded"],
      ]),
      space(),

      h2("5.6 All Movies Screen"),
      screenTable([
        ["Element", "Figma Layer Name", "Spec"],
        ["Timeline strip", "comp/timeline", "Left-side thin vertical line (1px, muted purple). Date chips on the line: 'Today', 'Yesterday', '14 Jun', etc."],
        ["Movie rows", "comp/timeline-row", "Each row: MovieCard (list variant, 100% width, 100px height) + right-side date and quality badge"],
        ["List card variant", "comp/movie-card/list", "Horizontal layout: 80×80 poster left, title + quality badge + section badge right"],
      ]),
      note("The timeline is the key differentiator of the All screen. In Figma, build it as a vertical Auto Layout frame with timeline-date separators as sticky labels."),
      space(),

      h2("5.7 Movie Detail Screen"),
      screenTable([
        ["Element", "Figma Layer Name", "Spec"],
        ["Hero poster", "img/poster", "Full width, 280px height. Blurred bottom gradient overlay for text legibility."],
        ["Back button", "btn/back", "Top-left over poster, white circle bg, ti-arrow-left icon"],
        ["Movie title", "txt/title", "heading/h1, white, over poster gradient"],
        ["Quality + Category badges", "comp/badges", "HD/DVD badge + Family/Kids badge side by side"],
        ["Description", "txt/description", "body/regular, dark, 16px margin"],
        ["Download button", "btn/download", "Primary button, full width, 'Download Movie', ti-download icon left"],
        ["Download progress", "comp/download-progress", "Linear progress bar below button, shows % while downloading"],
        ["Share button", "btn/share", "Secondary button, ti-share icon, 'Share Link'"],
      ]),
      space(),

      h2("5.8 Request Movie Screen"),
      screenTable([
        ["Element", "Figma Layer Name", "Spec"],
        ["Header", "txt/header", "'Request a Movie' — heading/h1"],
        ["Sub-text", "txt/sub", "'Type the movie name and we\'ll try to add it!' — body/regular, muted"],
        ["Name input", "input/movie-name", "Movie Request Field component, 90% width"],
        ["Submit button", "btn/submit", "Primary button, 'Send Request'"],
        ["Success state", "state/success", "Green check animation + 'Request sent! Admin will review.' toast message"],
        ["Past requests list", "comp/past-requests", "Light list below: previous requests this session with status chip (Pending / Added)"],
      ]),
      pageBreak(),

      // ─────────────────────────────────────────
      // 6. ADMIN PANEL SCREENS
      // ─────────────────────────────────────────
      h1("6. Admin Panel Screens"),
      space(),
      h2("6.1 Admin Dashboard"),
      screenTable([
        ["Element", "Figma Layer Name", "Spec"],
        ["Stats row", "comp/stats-row", "3 metric cards: Total Movies | Pending Requests | Last Updated. Gold borders."],
        ["Quick actions", "comp/quick-actions", "2 large buttons: '+ Add Movie' (Gold Primary) and 'View Requests' (Purple Secondary)"],
        ["Recent movies list", "comp/recent-list", "Last 5 movies posted, each with Edit and Delete icon buttons"],
        ["Logout", "btn/logout", "Ghost, top-right, 'Logout'"],
      ]),
      space(),
      h2("6.2 Add Movie Screen (Admin)"),
      screenTable([
        ["Element", "Figma Layer Name", "Spec"],
        ["Movie Title field", "input/title", "Admin Title Field component"],
        ["Quality selector", "comp/quality-select", "HD / DVD — segmented control, 2 options only"],
        ["Category selector", "comp/category-select", "Family / Kids — segmented control, 2 options only"],
        ["Direct link field", "input/link", "Admin URL Field component. Accepts Google Drive, Dropbox, direct CDN links"],
        ["Poster URL field", "input/poster", "Optional. URL of poster image. Shows preview thumbnail right."],
        ["Post button", "btn/post", "Admin Post Button (Gold), 'Post Movie — All devices update instantly'"],
        ["Post confirmation", "state/posted", "Full-screen success overlay: green checkmark, movie title, 'Live in ~2 seconds'"],
      ]),
      note("When admin taps Post, Firebase Realtime Database updates a /movies node. The app listens to this node and re-renders the grid. No APK update ever needed for content."),
      space(),
      h2("6.3 Movie Requests Screen (Admin)"),
      screenTable([
        ["Element", "Figma Layer Name", "Spec"],
        ["List", "comp/request-list", "Each row: requester name + movie name + timestamp. Status chip right."],
        ["Status chip states", "—", "Pending (Amber), Added (Green), Skipped (Gray)"],
        ["Quick add button", "btn/quick-add", "Per row: 'Add This →' secondary button. Opens Add Movie screen pre-filled with movie name."],
        ["Mark as skipped", "btn/skip", "Ghost, 'Skip' per row"],
      ]),
      pageBreak(),

      // ─────────────────────────────────────────
      // 7. ADOBE EXPRESS WORKFLOW
      // ─────────────────────────────────────────
      h1("7. Adobe Express Premium Workflow"),
      body("Adobe Express Premium gives you licensed stock footage, premium fonts, brand kit locking, and one-click resize. Here is exactly how to use it for Chitram."),
      space(),
      h2("7.1 Assets to Create in Adobe Express"),
      twoColTable([
        ["Asset", "Express task"],
        ["App splash background", "New design → 1080×1920 → use 'Cinema' stock video bg → extract a single frame as PNG. Add dark overlay 60%."],
        ["Featured movie banner strip", "1080×400 → use bold text overlay template → swap with movie title. Export 390×200 for Figma."],
        ["Section header banners (HD / DVD / All)", "800×200 → dark gradient with section title in Space Grotesk. 3 variants."],
        ["Admin post success illustration", "400×400 → use 'Celebration' motion graphic → export as animated GIF for in-app use."],
        ["App icon", "1024×1024 → Text 'C' in Space Grotesk, Brand Purple circle bg, Gold letter. Export PNG."],
        ["Movie poster placeholder", "300×450 → Dark purple gradient + film reel icon + 'Coming Soon' text. Use when admin hasn't added a poster URL."],
      ]),
      space(),
      h2("7.2 Importing Express Assets into Figma"),
      bullet("Export from Adobe Express as PNG (for static) or GIF/MP4 (for animated)"),
      bullet("In Figma: Assets panel → drag PNG into the 'Assets' page frame"),
      bullet("Right-click → 'Create Component' → name: chitram/asset/banner-featured"),
      bullet("For poster placeholder: apply as Fill → Image on any Rectangle in MovieCard component"),
      bullet("Use Figma's 'Replace Image' feature to swap poster art without breaking layout"),
      space(),
      note("Adobe Express Brand Kit tip: Save the Chitram color palette (#6B21A8, #F59E0B, #1E1B4B) and Space Grotesk font as a Brand Kit in Express. Every banner you create will auto-apply these — consistent look in under 30 seconds per banner."),
      pageBreak(),

      // ─────────────────────────────────────────
      // 8. FIREBASE & BACKEND SCHEMA
      // ─────────────────────────────────────────
      h1("8. Backend Schema (Firebase Realtime DB)"),
      body("This is the data structure the developer will implement. Share this page directly with them. The app listens to these nodes in real-time."),
      space(),
      cardTable("Firebase Node: /movies/{movieId}", 
        "quality: 'hd' | 'dvd'\ncategory: 'family' | 'kids'\ntitle: string\nposterUrl: string (optional)\ndownloadUrl: string\nuploadedAt: timestamp (Unix ms)\nuploadedBy: 'admin'",
        LIGHT_BG, BRAND_PURPLE),
      space(),
      cardTable("Firebase Node: /requests/{requestId}",
        "requestedBy: string (family member name)\nmovieTitle: string\nrequestedAt: timestamp\nstatus: 'pending' | 'added' | 'skipped'",
        LIGHT_GOLD, "92400E"),
      space(),
      body("The app subscribes to /movies with Firebase onValue() listener. Every time admin posts a new movie, the listener fires and the movie grid re-renders without any user action."),
      space(),
      h2("8.1 Download Mechanism"),
      bullet("Admin pastes a direct download link (Google Drive 'Anyone with link can download', or any CDN URL)"),
      bullet("App uses Android DownloadManager API — downloads go directly to /Downloads on device"),
      bullet("No in-app browser, no redirect pages, no ad injection — clean direct download"),
      bullet("Download progress is tracked via DownloadManager broadcast receiver"),
      space(),
      h2("8.2 APK Auto-Update Strategy"),
      bullet("Content (movies) — handled by Firebase Realtime DB. No update needed."),
      bullet("App features — use Firebase Remote Config to toggle features without APK update"),
      bullet("Critical updates — push notification via Firebase Cloud Messaging with in-app update prompt"),
      bullet("APK distribution — host on a private URL (Google Drive or your server). Firebase Remote Config stores the latest APK version number. If app version < latest, show update dialog with direct APK download."),
      note("This means family members install the APK once and effectively never need to reinstall — content and most config changes happen silently in the background."),
      pageBreak(),

      // ─────────────────────────────────────────
      // 9. FIGMA PROTOTYPE FLOWS
      // ─────────────────────────────────────────
      h1("9. Figma Prototype Flows"),
      body("Set up these prototype connections in Figma. Present each flow to the admin and family member for sign-off before development starts."),
      space(),
      h2("Flow 1 — Family: Login to Download"),
      twoColTable([
        ["Step", "Trigger & Destination"],
        ["Splash Screen → Family Login", "Tap 'Enter as Family' button → Navigate to Family Login"],
        ["Family Login → Home", "Tap 'Let's Go' → Navigate to Home Screen"],
        ["Home → HD Section", "Tap HD tab → Navigate to HD Screen with Family pill selected"],
        ["HD Screen → HD Kids", "Tap Kids pill → Same screen, grid changes (use component swap)"],
        ["HD Screen → Movie Detail", "Tap any MovieCard → Navigate to Movie Detail Screen"],
        ["Movie Detail → Downloading", "Tap Download → Progress bar appears inline (Smart Animate)"],
        ["Downloading → Done", "Progress hits 100% → Green check, 'Saved to Downloads' toast"],
      ]),
      space(),
      h2("Flow 2 — Family: Request a Movie"),
      twoColTable([
        ["Step", "Trigger & Destination"],
        ["Home → Request Screen", "Tap Request tab OR Gold FAB → Navigate to Request Screen"],
        ["Request Screen → Success", "Tap 'Send Request' → Success state overlay (Smart Animate fade in)"],
        ["Success → Request list updated", "After 1.5s → return to Request Screen, new item appears at top of past requests"],
      ]),
      space(),
      h2("Flow 3 — Admin: Post a Movie"),
      twoColTable([
        ["Step", "Trigger & Destination"],
        ["Splash → Admin Modal", "Tap 'Admin Access' → Admin Login modal slides up (Smart Animate)"],
        ["Admin Login → Admin Dashboard", "Tap 'Login as Admin' → Navigate to Admin Dashboard"],
        ["Dashboard → Add Movie", "Tap '+ Add Movie' → Navigate to Add Movie Screen"],
        ["Add Movie → Post Confirmation", "Tap 'Post Movie' → Full-screen success overlay"],
        ["Confirmation → Dashboard", "After 2s auto or tap → Returns to Dashboard, Recent list updated"],
      ]),
      space(),
      note("Tip: In Figma Prototype, set the default starting frame to the Splash Screen. Use 'Presentation URL' to share the prototype link with the family for review before building."),
      pageBreak(),

      // ─────────────────────────────────────────
      // 10. DEVELOPER HANDOFF CHECKLIST
      // ─────────────────────────────────────────
      h1("10. Developer Handoff Checklist"),
      body("When Figma is complete, hand off using this checklist. Being thorough here saves 10x back-and-forth during development."),
      space(),
      h2("Figma Checklist"),
      bullet("All screens at 390×844, named clearly"),
      bullet("All components use Auto Layout (no fixed frames inside grids)"),
      bullet("All colors use Figma Styles (not hex values directly on layers)"),
      bullet("All text uses Text Styles"),
      bullet("All interactive states defined as Variants"),
      bullet("Prototype flows for all 3 user flows connected"),
      bullet("Dev Mode enabled on all screen frames"),
      bullet("Export assets: App Icon 1024×1024 PNG, all badge icons @2x PNG"),
      space(),
      h2("Technical Spec for Developer"),
      twoColTable([
        ["Item", "Spec"],
        ["Platform", "Android (APK), minSdk 24 (Android 7.0+)"],
        ["Framework recommendation", "Flutter (single codebase, Material 3 widgets map well to these specs)"],
        ["State management", "Provider or Riverpod — Firebase stream-based"],
        ["Database", "Firebase Realtime Database (not Firestore — simpler for this use case)"],
        ["Auth", "Firebase Auth — Anonymous auth for family (display name only), Email/Password for admin"],
        ["Downloads", "Android DownloadManager API — downloads to Environment.DIRECTORY_DOWNLOADS"],
        ["Auto-update", "Firebase Remote Config + in-app update dialog + direct APK URL"],
        ["Font delivery", "Bundle Space Grotesk + Inter as assets in APK (no network font loading)"],
        ["Image loading", "Cached Network Image package — poster images from URL, cached locally"],
        ["APK signing", "Debug keystore for testing, create release keystore before sharing APK"],
      ]),
      space(),
      note("Give the developer access to the Figma file (Editor role) and the Firebase project. Set up Firebase project first — it takes 10 minutes and removes all blockers."),
      pageBreak(),

      // ─────────────────────────────────────────
      // 11. SENIOR DEV SHORTCUTS
      // ─────────────────────────────────────────
      h1("11. Senior Lazy Developer Tips"),
      body("Think of this section as 'how to build Chitram without burning weekends'. Prioritise ruthlessly."),
      space(),
      h2("Build Order (Day by Day)"),
      twoColTable([
        ["Phase", "What to build"],
        ["Day 1", "Firebase project setup + Admin Login + Add Movie screen. Get one movie posting and appearing in Firebase. Nothing else matters until this works."],
        ["Day 2", "Family Login + Home grid pulling from Firebase. MovieCard component. HD/DVD tab switching."],
        ["Day 3", "Family/Kids sub-sections. Movie Detail screen. Download button using DownloadManager."],
        ["Day 4", "All Movies timeline. Request screen. Admin requests panel."],
        ["Day 5", "Polish: loading states, empty states, error handling, toast messages."],
        ["Day 6–7", "APK build, testing on device, sign, distribute."],
      ]),
      space(),
      h2("What to NOT build (save time)"),
      bullet("No user accounts on Firebase for family — anonymous auth only, name stored locally"),
      bullet("No search in v1 — just browse. Add search in v2 if family asks."),
      bullet("No video player in-app — direct download only. Simpler, no codec headaches."),
      bullet("No push notifications in v1 — Firebase listeners give real-time updates silently"),
      bullet("No offline mode in v1 — requires significant extra work, low payoff for home WiFi use"),
      space(),
      h2("Adobe Express: Lazy Workflow"),
      bullet("Pick ONE Express template for banners and stick to it. Swap text/image only."),
      bullet("Generate all 3 section header banners in one session — 15 minutes max"),
      bullet("Use Express's 'Resize' feature to go from 390×200 → 1080×1920 in one click"),
      bullet("Export everything to a shared Google Drive folder. In Figma, link as external URL assets for now."),
      space(),
      cardTable("The only rule",
        "If a feature isn't in this document and the family didn't ask for it — don't build it. Ship the APK, get real feedback, iterate.",
        LIGHT_GOLD, "92400E"),
      space(),
      divider(),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 200, after: 80 },
        children: [new TextRun({ text: "Chitram — Built for Family. Managed with Love.", font: "Arial", size: 22, italics: true, color: BRAND_PURPLE })]
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 0 },
        children: [new TextRun({ text: "Design System v1.0 · Figma + Adobe Express + Firebase", font: "Arial", size: 18, color: TEXT_MUTED })]
      }),
    ]
  }]
});

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync('/mnt/user-data/outputs/Chitram_Figma_Design_System.docx', buf);
  console.log('Done!');
}).catch(e => { console.error(e); process.exit(1); });