// Shared engine: parameter values → CSS variables, live previews in Shadow DOM, and code export.
(function () {
  const kebab = (s) => s.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
  const pascal = (slug) => slug.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase());
  const varName = (p) => p.var || "--" + kebab(p.key);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const params = (a) => a.params || [];

  const defaults = (a) => Object.fromEntries(params(a).map((p) => [p.key, p.default]));
  const html = (a, vals) => (typeof a.html === "function" ? a.html({ ...defaults(a), ...vals }) : a.html);

  /** The CSS variables a param contributes, given its value. */
  function paramVars(p, v) {
    if (p.struct) return {};
    const name = varName(p);
    if (p.type === "range") return { [name]: `${v}${p.unit}` };
    if (p.type === "color") return { [name]: v };
    if (p.type === "toggle") {
      const out = v ? p.on : p.off;
      return typeof out === "object" ? out : { [name]: out };
    }
    if (p.type === "segment" || p.type === "select") {
      const o = p.options.find((o) => o.id === v) || p.options[0];
      if (o.value === undefined) return {};
      return typeof o.value === "object" ? o.value : { [name]: o.value };
    }
    return {};
  }

  function cssVars(a, vals, { color, duration, onColor }) {
    const out = { "--c": color, "--on-c": onColor, "--d": String(duration) };
    for (const p of params(a)) Object.assign(out, paramVars(p, vals[p.key] ?? p.default));
    return out;
  }

  // ── Live preview ───────────────────────────────────────────────────────
  const BASE = `
    :host { display: block; }
    .stage { display: grid; place-items: center; width: 100%; height: 100%; padding: 16px; box-sizing: border-box; }
    .stage.fill { place-items: stretch; padding: 0; }
    :host(.paused) *, :host(.paused) *::before, :host(.paused) *::after { animation-play-state: paused !important; }
  `;

  /** Renders an animation into host's shadow root. Call again when a struct param changes. */
  function mount(host, a, vals, look) {
    const shadow = host.shadowRoot || host.attachShadow({ mode: "open" });
    host._cleanup?.();
    host._cleanup = null;
    shadow.innerHTML = `<style>${BASE}\n${a.css}</style><div class="stage ${a.category === "backgrounds" ? "fill" : ""}">${html(a, vals)}</div>`;
    // The site always plays its previews; exported code still honors reduced motion.
    host.setAttribute("data-play", "");
    setVars(host, a, vals, look);
    if (a.js) {
      try {
        host._cleanup = new Function("root", a.js)(shadow.querySelector("." + a.cls)) || null;
      } catch (e) {
        console.error(a.slug, e);
      }
    }
    shadow.querySelectorAll("a[href='#']").forEach((el) => el.addEventListener("click", (e) => e.preventDefault()));
  }

  /** Updates CSS variables only: instant, no remount, the animation keeps its phase. */
  function setVars(host, a, vals, look) {
    for (const [k, v] of Object.entries(cssVars(a, vals, look))) host.style.setProperty(k, v);
  }

  // ── Export ─────────────────────────────────────────────────────────────
  function varsBlock(a, vals, look) {
    const vars = cssVars(a, vals, look);
    const body = Object.entries(vars)
      .map(([k, v]) => `  ${k}: ${v};`)
      .join("\n");
    return `/* Settings: change these to tune the animation. */\n.${a.cls} {\n${body}\n}\n\n`;
  }

  const css = (a, vals, look) => varsBlock(a, vals, look) + a.css + "\n";

  function vanillaJs(a) {
    if (!a.js) return "";
    return `// Runs once per element. The returned function cleans up.\ndocument.querySelectorAll(".${a.cls}").forEach((root) => {\n${a.js
      .split("\n")
      .map((l) => "  " + l)
      .join("\n")}\n});\n`;
  }

  function htmlToJsx(src) {
    const svgAttrs = ["stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-dasharray", "stroke-dashoffset", "fill-rule", "clip-rule"];
    let out = src
      .replace(/\bclass=/g, "className=")
      .replace(/\bfor=/g, "htmlFor=")
      .replace(/\btabindex=/g, "tabIndex=")
      .replace(/\baria-hidden="true"/g, "aria-hidden")
      .replace(/<input([^>]*?)\s+checked([\s>])/g, "<input$1 defaultChecked$2")
      .replace(/<input([^>]*?)\s*\/?>/g, "<input$1 />")
      .replace(/&nbsp;/g, "{\"\\u00a0\"}")
      .replace(/style="([^"]*)"/g, (_, s) => {
        const pairs = s
          .split(";")
          .filter(Boolean)
          .map((d) => {
            const [k, ...v] = d.split(":");
            const key = k.trim().startsWith("--") ? `"${k.trim()}"` : k.trim().replace(/-(\w)/g, (_, c) => c.toUpperCase());
            return `${key}: "${v.join(":").trim()}"`;
          });
        return `style={{ ${pairs.join(", ")} }}`;
      });
    for (const attr of svgAttrs) out = out.replaceAll(attr + "=", attr.replace(/-(\w)/g, (_, c) => c.toUpperCase()) + "=");
    return out;
  }

  const jsLiteral = (v) => (typeof v === "string" ? JSON.stringify(v) : String(v));

  /** React props: one per CSS-variable param, plus color and duration. Markup params are baked in. */
  function reactProps(a, look) {
    const props = [
      { name: "color", def: look.defaultColor, type: "string", cssVar: "--c", desc: "Main color. Any CSS color.", p: null },
      { name: "duration", def: 1, type: "number", cssVar: "--d", desc: "Multiplies every duration. 2 is half speed.", p: null },
    ];
    for (const p of params(a)) {
      if (p.struct) continue;
      const type =
        p.type === "range" ? "number" : p.type === "toggle" ? "boolean" : p.type === "color" ? "string" : p.options.map((o) => `"${o.id}"`).join(" | ");
      props.push({ name: p.key, def: p.default, type, cssVar: Object.keys(paramVars(p, p.default)).join(", "), desc: p.desc, p });
    }
    return props;
  }

  function react(a, vals, look) {
    const name = pascal(a.slug);
    const props = reactProps(a, look);
    const maps = [];
    const varLines = [`"--c": color`, `"--d": duration`];
    for (const { name: key, p } of props) {
      if (!p) continue;
      const v = varName(p);
      if (p.type === "range") varLines.push(`"${v}": ${p.unit ? `\`\${${key}}${p.unit}\`` : key}`);
      else if (p.type === "color") varLines.push(`"${v}": ${key}`);
      else if (p.type === "toggle") {
        if (typeof p.on === "object") varLines.push(`...(${key} ? ${JSON.stringify(p.on)} : ${JSON.stringify(p.off)})`);
        else varLines.push(`"${v}": ${key} ? ${JSON.stringify(p.on)} : ${JSON.stringify(p.off)}`);
      } else {
        const objectValues = typeof p.options[0].value === "object";
        const table = `const ${key.toUpperCase()} = {\n${p.options.map((o) => `  ${JSON.stringify(o.id)}: ${JSON.stringify(o.value)},`).join("\n")}\n};`;
        maps.push(table);
        varLines.push(objectValues ? `...${key.toUpperCase()}[${key}]` : `"${v}": ${key.toUpperCase()}[${key}]`);
      }
    }
    if (look.onColor) varLines.push(`"--on-c": ${JSON.stringify(look.onColor)}`);

    let jsx = htmlToJsx(html(a, vals));
    jsx = jsx.replace(/^<([\w-]+)([^>]*?)(\/?)>/, (m, tag, attrs, slash) => {
      let existing = "";
      attrs = attrs.replace(/\s*style=\{\{ (.*?) \}\}/, (_, s) => ((existing = s), ""));
      attrs = attrs.replace(`className="${a.cls}`, "className={`" + a.cls).replace(/className=\{`([^"]*)"/, "className={`$1 ${className}`}");
      const style = ["...vars", existing, "...style"].filter(Boolean).join(", ");
      return `<${tag}${attrs}${a.js ? " ref={ref}" : ""} style={{ ${style} }} {...rest}${slash}>`;
    });
    jsx = jsx
      .split("\n")
      .map((l) => "    " + l)
      .join("\n");

    const sig = props.map((p) => `  ${p.name} = ${jsLiteral(p.def)},`).join("\n");
    const imports = a.js ? `import { useEffect, useRef } from "react";\n` : "";
    const effect = a.js
      ? `  const ref = useRef(null);\n\n  useEffect(() => {\n    const root = ref.current;\n${a.js
          .split("\n")
          .map((l) => "    " + l)
          .join("\n")}\n  }, []);\n\n`
      : "";
    return `${imports}import "./${a.slug}.css";\n\n${maps.length ? maps.join("\n\n") + "\n\n" : ""}export function ${name}({\n${sig}\n  className = "",\n  style,\n  ...rest\n}) {\n${effect}  const vars = {\n${varLines
      .map((l) => "    " + l + ",")
      .join("\n")}\n  };\n\n  return (\n${jsx}\n  );\n}\n`;
  }

  /** <Component prop={…} /> listing only the props that differ from their defaults. */
  function reactUsage(a, vals, look) {
    const name = pascal(a.slug);
    const changed = reactProps(a, look)
      .map((pr) => {
        const v = pr.name === "color" ? look.color : pr.name === "duration" ? look.duration : vals[pr.name];
        if (v === undefined || v === pr.def) return null;
        if (typeof v === "boolean") return v ? pr.name : `${pr.name}={false}`;
        return typeof v === "string" ? `${pr.name}="${v}"` : `${pr.name}={${v}}`;
      })
      .filter(Boolean);
    const tag = changed.length > 2 ? `<${name}\n      ${changed.join("\n      ")}\n    />` : `<${name}${changed.length ? " " + changed.join(" ") : ""} />`;
    return `import { ${name} } from "./${name}";\n\nexport function Example() {\n  return (\n    ${tag}\n  );\n}\n`;
  }

  function file(a, vals, look) {
    const fill = a.category === "backgrounds";
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${a.name}</title>
<style>
body { margin: 0; min-height: 100vh; display: grid; ${fill ? "" : "place-items: center; "}background: ${look.pageBg}; }
${css(a, vals, look)}</style>
</head>
<body>
${html(a, vals)}
${a.js ? `<script>\n${vanillaJs(a)}</script>\n` : ""}</body>
</html>
`;
  }

  // ── Small highlighter: keywords bold, strings and comments muted. Monochrome to match the site. ──
  function highlight(code, lang) {
    let s = esc(code);
    if (lang === "css") {
      s = s
        .replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="tok-c">$1</span>')
        .replace(/(@keyframes|@media)/g, '<span class="tok-k">$1</span>')
        .replace(/^(\s*)(--?[\w-]+)(:)/gm, '$1<span class="tok-t">$2</span>$3');
    } else if (lang === "html") {
      s = s
        .replace(/(&lt;\/?)([\w-]+)/g, '$1<span class="tok-k">$2</span>')
        .replace(/([\w-]+)=(&quot;.*?&quot;)/g, '<span class="tok-t">$1</span>=<span class="tok-s">$2</span>');
    } else {
      s = s
        .replace(/(\/\/.*$)/gm, '<span class="tok-c">$1</span>')
        .replace(/(&quot;[^&]*?&quot;)/g, '<span class="tok-s">$1</span>')
        .replace(/\b(const|let|import|from|export|function|return|if|else|new)\b/g, '<span class="tok-k">$1</span>');
    }
    return s;
  }

  function toHex(c) {
    if (/^#[0-9a-f]{6}$/i.test(c)) return c;
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.fillStyle = c;
    return ctx.fillStyle;
  }

  /** Theme-aware defaults for color and the page background in exports. */
  function themeLook() {
    const cs = getComputedStyle(document.documentElement);
    const dark = document.documentElement.dataset.theme !== "light";
    return {
      defaultColor: toHex(cs.getPropertyValue("--dot").trim()),
      onColor: cs.getPropertyValue("--on-dot").trim(),
      pageBg: dark ? "#0c0c0f" : "#f4f4f5",
    };
  }

  window.Lib = { defaults, html, cssVars, mount, setVars, css, vanillaJs, react, reactUsage, reactProps, file, highlight, esc, toHex, pascal, themeLook, varName };
})();
