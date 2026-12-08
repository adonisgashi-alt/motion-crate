# Adding an animation

Each animation is one object in `animations.js`:

```js
{
  slug: "my-thing",              // unique, kebab-case; page is component.html?a=my-thing
  name: "My Thing",
  category: "loaders",           // an id from CATEGORIES
  description: "One sentence on what it looks like and when to use it.",
  tags: ["spinner", "ai"],       // what people will search for
  cls: "am-mything",             // the root element's class
  params: [
    R("size", "Size", 16, 120, 1, 48, "px", "Width and height."),          // → --size: 48px
    SEG("ease", "Easing", EASE, "smooth", "How it accelerates."),          // → --ease: <option value>
    TOG("glow", "Glow", false, "Adds a soft glow."),                       // → --glow: 1 / 0
    COL("accent", "Accent", "#f43f5e", "Second color."),                   // → --accent: #f43f5e
    R("count", "Dots", 3, 12, 1, 6, "", "How many dots.", { struct: true }), // changes the markup
    TXT("label", "Label", "Loading", "Text shown."),                       // always markup
  ],
  html: (p) => `<div class="am-mything" style="--n:${p.count}">...</div>`, // or a plain string
  css: `.am-mything { width: var(--size, 48px); ... }`,
  js: `/* optional; receives root */ return () => {}; // cleanup`,
}
```

Each parameter becomes a control on the animation's page, a CSS variable in the exported CSS, and a prop on the exported React component. A parameter marked `struct` changes the HTML instead, so it's built into the copied code.

## Rules

1. **One root element** with class `cls`. Every selector starts with it, and keyframes are prefixed `am-<name>-`.
2. **Every variable has a fallback**: `var(--size, 48px)`. The CSS must work with no settings block at all.
3. **Color is `var(--c)`**. Text drawn on a `--c` background uses `var(--on-c, #111)`.
4. **Every duration and delay is multiplied by `var(--d, 1)`**.
5. **Smooth motion:** animate only `transform`, `translate`, `scale`, `rotate`, `opacity` and `filter` where possible, use considered easing curves (not `ease`), and add `will-change` on elements that animate constantly.
6. **Accessibility:** loaders get `role="status"` and an `aria-label`. Decorative backgrounds get `aria-hidden="true"`. Interactive pieces work with the keyboard.
7. Make it original.

Check your animation on its page in both themes, at the extremes of every parameter, then open a pull request.
