import { jsx as o, Fragment as B, jsxs as d } from "react/jsx-runtime";
import k, { forwardRef as L, createElement as _ } from "react";
import y from "react-markdown";
import m from "prismjs";
import "prismjs/components/prism-bash.min.js";
import "prismjs/components/prism-go.min.js";
import "prismjs/components/prism-java.min.js";
import "prismjs/components/prism-json.min.js";
import "prismjs/components/prism-python.min.js";
import "prismjs/components/prism-sql.min.js";
import "prismjs/components/prism-typescript.min.js";
import "prismjs/components/prism-yaml.min.js";
import C from "remark-gfm";
function A(t, e) {
  if (t && t !== "cloud-guides") return t;
  if (e) {
    if (/milvus\.io/i.test(e)) return "external-web";
    if (/github\.com/i.test(e)) return "external-github";
    if (/\/byoc[-/]/.test(e) || /docs-byoc/.test(e)) return "byoc-guides";
    if (/\/reference\//.test(e)) return "api-reference";
  }
  return t || "cloud-guides";
}
function x(t) {
  if (!t || t.startsWith("/")) return !1;
  try {
    return !new URL(t).hostname.endsWith("zilliz.com");
  } catch {
    return !1;
  }
}
const M = "_dot_4g0w8_1", $ = {
  dot: M
}, T = {
  high: "#22c55e",
  medium: "#eab308",
  low: "#ef4444"
}, I = {
  high: "High confidence — answer directly supported by documentation",
  medium: "Medium confidence — partially supported by documentation",
  low: "Low confidence — limited documentation available"
};
function H({ level: t, labels: e }) {
  if (!t) return null;
  const n = (e == null ? void 0 : e[t]) ?? I[t];
  return /* @__PURE__ */ o(
    "span",
    {
      className: $.dot,
      style: { backgroundColor: T[t] },
      title: n,
      "aria-label": n
    }
  );
}
const E = "_tag_10jgb_1", P = "_tagByoc_10jgb_13", U = "_tagCloud_10jgb_18", S = "_tagApi_10jgb_23", G = "_tagExternal_10jgb_28", p = {
  tag: E,
  tagByoc: P,
  tagCloud: U,
  tagApi: S,
  tagExternal: G
}, R = {
  "byoc-guides": { label: "BYOC", className: p.tagByoc },
  "cloud-guides": { label: "CLOUD", className: p.tagCloud },
  "api-reference": { label: "API", className: p.tagApi },
  "external-web": { label: "EXT", className: p.tagExternal },
  "external-github": { label: "GITHUB", className: p.tagExternal }
};
function O({ section: t, url: e }) {
  const n = A(t, e), a = R[n];
  return a ? /* @__PURE__ */ o("span", { className: `${p.tag} ${a.className}`, children: a.label }) : null;
}
const q = "_citationSup_1i14i_1", z = "_citationLink_1i14i_9", W = "_citationGroup_1i14i_22", h = {
  citationSup: q,
  citationLink: z,
  citationGroup: W
};
function Z(t) {
  const e = [];
  let n = "", a = !1;
  for (const i of t.split(`
`)) {
    if (i.trim().startsWith("```")) {
      a = !a, n += i + `
`;
      continue;
    }
    if (a) {
      n += i + `
`;
      continue;
    }
    i.trim() === "" && n.trim() ? (e.push(n.trim()), n = "") : n += i + `
`;
  }
  return n.trim() && e.push(n.trim()), e;
}
function N(t) {
  return (Array.isArray(t) ? t : [t]).map((e, n) => {
    if (typeof e == "string") return e;
    const a = ["token", e.type, ...e.alias ? [e.alias].flat() : []];
    return /* @__PURE__ */ o("span", { className: a.join(" "), children: N(e.content) }, n);
  });
}
const f = {
  code: ({ node: t, className: e, children: n, ...a }) => {
    var r, l;
    const i = (l = (r = e == null ? void 0 : e.match(/^language-([^\s]+)/)) == null ? void 0 : r[1]) == null ? void 0 : l.toLowerCase(), s = i && Object.prototype.hasOwnProperty.call(m.languages, i) ? m.languages[i] : void 0;
    return !s || typeof s != "object" || typeof n != "string" ? /* @__PURE__ */ o("code", { ...a, className: e, children: n }) : /* @__PURE__ */ o("code", { ...a, className: `${e} prism-code`, children: N(m.tokenize(n, s)) });
  },
  table: ({ children: t, ...e }) => {
    const n = k.Children.map(t, (a) => k.isValidElement(a) && a.type === "tr" ? /* @__PURE__ */ o("tbody", { children: a }) : a);
    return /* @__PURE__ */ o("table", { ...e, children: n });
  }
};
function D(t, e, n) {
  const a = t.map((s) => {
    var r, l;
    return /* @__PURE__ */ o("sup", { className: h.citationSup, children: /* @__PURE__ */ o(
      "a",
      {
        href: (r = e[s]) == null ? void 0 : r.url,
        className: h.citationLink,
        title: (l = e[s]) == null ? void 0 : l.title,
        onClick: () => {
          var u;
          return n == null ? void 0 : n(s, (u = e[s]) == null ? void 0 : u.url);
        },
        children: s + 1
      }
    ) }, `cite-${s}`);
  });
  return { ...f, p: ({ children: s, ...r }) => /* @__PURE__ */ d("p", { ...r, children: [
    s,
    /* @__PURE__ */ o("span", { className: h.citationGroup, children: a })
  ] }) };
}
function V({ text: t, sources: e, grounding: n, onCitationClick: a }) {
  if (!n || !e || n.length === 0)
    return /* @__PURE__ */ o(y, { remarkPlugins: [C], components: f, children: t });
  const i = /* @__PURE__ */ new Map();
  for (const r of n)
    i.set(r.paragraphIndex, r.sourceIndices);
  const s = Z(t);
  return /* @__PURE__ */ o(B, { children: s.map((r, l) => {
    const u = i.get(l), b = u && u.length > 0 ? D(u, e, a) : f;
    return /* @__PURE__ */ o(y, { remarkPlugins: [C], components: b, children: r }, l);
  }) });
}
/**
 * @license lucide-react v0.577.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const j = (...t) => t.filter((e, n, a) => !!e && e.trim() !== "" && a.indexOf(e) === n).join(" ").trim();
/**
 * @license lucide-react v0.577.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const K = (t) => t.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
/**
 * @license lucide-react v0.577.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const X = (t) => t.replace(
  /^([A-Z])|[\s-_]+(\w)/g,
  (e, n, a) => a ? a.toUpperCase() : n.toLowerCase()
);
/**
 * @license lucide-react v0.577.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const w = (t) => {
  const e = X(t);
  return e.charAt(0).toUpperCase() + e.slice(1);
};
/**
 * @license lucide-react v0.577.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
var Y = {
  xmlns: "http://www.w3.org/2000/svg",
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round"
};
/**
 * @license lucide-react v0.577.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const J = (t) => {
  for (const e in t)
    if (e.startsWith("aria-") || e === "role" || e === "title")
      return !0;
  return !1;
};
/**
 * @license lucide-react v0.577.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Q = L(
  ({
    color: t = "currentColor",
    size: e = 24,
    strokeWidth: n = 2,
    absoluteStrokeWidth: a,
    className: i = "",
    children: s,
    iconNode: r,
    ...l
  }, u) => _(
    "svg",
    {
      ref: u,
      ...Y,
      width: e,
      height: e,
      stroke: t,
      strokeWidth: a ? Number(n) * 24 / Number(e) : n,
      className: j("lucide", i),
      ...!s && !J(l) && { "aria-hidden": "true" },
      ...l
    },
    [
      ...r.map(([b, v]) => _(b, v)),
      ...Array.isArray(s) ? s : [s]
    ]
  )
);
/**
 * @license lucide-react v0.577.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const g = (t, e) => {
  const n = L(
    ({ className: a, ...i }, s) => _(Q, {
      ref: s,
      iconNode: e,
      className: j(
        `lucide-${K(w(t))}`,
        `lucide-${t}`,
        a
      ),
      ...i
    })
  );
  return n.displayName = w(t), n;
};
/**
 * @license lucide-react v0.577.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const F = [
  ["path", { d: "M15 3h6v6", key: "1q9fwt" }],
  ["path", { d: "M10 14 21 3", key: "gplh6r" }],
  ["path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6", key: "a6xqqp" }]
], tt = g("external-link", F);
/**
 * @license lucide-react v0.577.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const et = [
  [
    "path",
    {
      d: "M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z",
      key: "m61m77"
    }
  ],
  ["path", { d: "M17 14V2", key: "8ymqnk" }]
], nt = g("thumbs-down", et);
/**
 * @license lucide-react v0.577.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const at = [
  [
    "path",
    {
      d: "M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z",
      key: "emmmcr"
    }
  ],
  ["path", { d: "M7 10v12", key: "1qc93n" }]
], ot = g("thumbs-up", at), st = "_userBubble_1pbjm_1", rt = "_userLabel_1pbjm_8", ct = "_userText_1pbjm_17", it = "_assistantBubble_1pbjm_25", lt = "_assistantHeader_1pbjm_33", ut = "_assistantLabel_1pbjm_41", dt = "_assistantMeta_1pbjm_47", pt = "_assistantContent_1pbjm_55", bt = "_thinkingText_1pbjm_82", mt = "_sourcesSection_1pbjm_87", ht = "_sourcesLabel_1pbjm_91", _t = "_sourcesList_1pbjm_101", ft = "_sourceLink_1pbjm_110", gt = "_sourceIndex_1pbjm_128", kt = "_externalIcon_1pbjm_143", yt = "_feedbackRow_1pbjm_148", Ct = "_feedbackBtn_1pbjm_155", xt = "_feedbackBtnActive_1pbjm_173", c = {
  userBubble: st,
  userLabel: rt,
  userText: ct,
  assistantBubble: it,
  assistantHeader: lt,
  assistantLabel: ut,
  assistantMeta: dt,
  assistantContent: pt,
  thinkingText: bt,
  sourcesSection: mt,
  sourcesLabel: ht,
  sourcesList: _t,
  sourceLink: ft,
  sourceIndex: gt,
  externalIcon: kt,
  feedbackRow: yt,
  feedbackBtn: Ct,
  feedbackBtnActive: xt
};
function Pt({
  message: t,
  isStreaming: e = !1,
  isLast: n = !1,
  onFeedback: a
}) {
  if (t.role === "user")
    return /* @__PURE__ */ d("div", { className: c.userBubble, children: [
      /* @__PURE__ */ o("div", { className: c.userLabel, children: "User" }),
      /* @__PURE__ */ o("div", { className: c.userText, children: t.text })
    ] });
  const s = e && n && !t.text;
  return /* @__PURE__ */ d("div", { className: c.assistantBubble, children: [
    /* @__PURE__ */ d("div", { className: c.assistantHeader, children: [
      /* @__PURE__ */ o("div", { className: c.assistantLabel, children: t.agent ? `Agent · ${t.agent}` : "Agent" }),
      /* @__PURE__ */ o("div", { className: c.assistantMeta, children: t.toolCallCount !== void 0 && e && n && /* @__PURE__ */ d("span", { children: [
        "searching docs (",
        t.toolCallCount,
        " tool call",
        t.toolCallCount > 1 ? "s" : "",
        ")..."
      ] }) })
    ] }),
    /* @__PURE__ */ o("div", { className: c.assistantContent, children: s ? /* @__PURE__ */ o("span", { className: c.thinkingText, children: t.toolCallCount ? `searching docs (${t.toolCallCount} tool call${t.toolCallCount > 1 ? "s" : ""})...` : "thinking..." }) : /* @__PURE__ */ o(
      V,
      {
        text: t.text,
        sources: t.sources,
        grounding: t.grounding
      }
    ) }),
    t.sources && t.sources.length > 0 && /* @__PURE__ */ d("div", { className: c.sourcesSection, children: [
      /* @__PURE__ */ o("span", { className: c.sourcesLabel, children: "Sources" }),
      /* @__PURE__ */ o("ul", { className: c.sourcesList, children: t.sources.map((r, l) => /* @__PURE__ */ o("li", { children: /* @__PURE__ */ d(
        "a",
        {
          href: r.url,
          className: c.sourceLink,
          title: r.title,
          ...x(r.url) ? { target: "_blank", rel: "noopener noreferrer" } : {},
          children: [
            /* @__PURE__ */ o("span", { className: c.sourceIndex, children: l + 1 }),
            /* @__PURE__ */ o("span", { children: r.title }),
            /* @__PURE__ */ o(O, { section: r.section, url: r.url }),
            x(r.url) && /* @__PURE__ */ o(tt, { size: 12, className: c.externalIcon })
          ]
        }
      ) }, l)) })
    ] }),
    t.text && !e && a && /* @__PURE__ */ d("div", { className: c.feedbackRow, children: [
      /* @__PURE__ */ o(H, { level: t.confidence }),
      /* @__PURE__ */ o(
        "button",
        {
          type: "button",
          className: `${c.feedbackBtn} ${t.feedback === "up" ? c.feedbackBtnActive : ""}`,
          onClick: () => a("up"),
          "aria-label": "Helpful",
          title: "Helpful",
          children: /* @__PURE__ */ o(ot, { size: 12 })
        }
      ),
      /* @__PURE__ */ o(
        "button",
        {
          type: "button",
          className: `${c.feedbackBtn} ${t.feedback === "down" ? c.feedbackBtnActive : ""}`,
          onClick: () => a("down"),
          "aria-label": "Not helpful",
          title: "Not helpful",
          children: /* @__PURE__ */ o(nt, { size: 12 })
        }
      )
    ] })
  ] });
}
export {
  Pt as ChatMessageBubble,
  H as ConfidenceDot,
  V as GroundedMarkdown,
  O as SourceTag,
  x as isExternalUrl,
  A as resolveSection
};
