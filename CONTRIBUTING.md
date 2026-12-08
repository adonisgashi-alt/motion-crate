# Adding an animation

Each animation is one object in `animations.js`:

```js
{
  slug: "my-thing",            // unique, kebab-case; also the URL: index.html#/my-thing
  name: "My Thing",
  category: "loaders",         // an id from window.CATEGORIES
  tags: ["spinner", "ai"],     // what people will search for
  cls: "am-mything",           // the root element's class
  html: `<div class="am-mything" role="status" aria-label="Loading"></div>`,
  css: `.am-mything { ... }`,
  js: `/* optional */ return () => {}; // cleanup`,
}
```

## Rules

1. **One root element** with class `cls`. Every selector starts with it, and keyframes are prefixed `am-<name>-` so nothing collides on a user's page.
2. **Color comes from `var(--c, <fallback>)`**, and text drawn on top of that color uses `var(--on-c, #111)`.
3. **Every duration and delay is multiplied by `var(--d, 1)`**, e.g. `calc(1.2s * var(--d, 1))`. That's what powers the speed slider.
4. **Accessibility:** loaders get `role="status"` and an `aria-label`. Decorative backgrounds get `aria-hidden="true"`. Interactive pieces must work with the keyboard.
5. **JS is optional.** It receives `root`, may only touch `root` and its children, and returns a cleanup function if it adds listeners or timers.
6. Make it original, not a copy of someone else's work.

Open `index.html`, check your animation in both themes and at 0.25× and 3× speed, then open a pull request.
