import { Fragment, createElement, type ReactElement } from "react";

/**
 * LaTeX formulas as MathML, drawn by the browser itself (the app uses
 * flutter_math_fork). Covers what school formulas use: fractions, roots,
 * powers and indexes, upright text and units, Greek letters, functions,
 * accents, sums and the usual signs.
 */

const THIN = "0.1667em";

/** Letters: italic like any variable, except the capital Greek ones. */
const LETTERS: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ϵ", varepsilon: "ε", zeta: "ζ", eta: "η", theta: "θ",
  vartheta: "ϑ", iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", rho: "ρ", sigma: "σ",
  tau: "τ", upsilon: "υ", phi: "ϕ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω", ell: "ℓ",
};

const UPRIGHT: Record<string, string> = {
  Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
  infty: "∞", partial: "∂", nabla: "∇", emptyset: "∅", varnothing: "∅", hbar: "ℏ", degree: "°", "%": "%", $: "$",
  "#": "#", "&": "&", _: "_",
};

/** At the end of a part of a broken formula a sign would lose the space around it. */
const INFIX = { form: "infix" };

/** Relations and binary signs: an inline formula may break after them. */
const BREAKING: Record<string, string> = {
  times: "×", div: "÷", pm: "±", mp: "∓", ast: "∗", neq: "≠", ne: "≠", leq: "≤", le: "≤", geq: "≥",
  ge: "≥", ll: "≪", gg: "≫", lt: "<", gt: ">", approx: "≈", cong: "≅", sim: "∼", simeq: "≃", equiv: "≡",
  propto: "∝", to: "→", rightarrow: "→", longrightarrow: "⟶", leftarrow: "←", leftrightarrow: "↔",
  rightleftharpoons: "⇌", Rightarrow: "⇒", implies: "⟹", Leftarrow: "⇐", Leftrightarrow: "⇔", iff: "⟺", in: "∈",
  notin: "∉", subset: "⊂", subseteq: "⊆", supset: "⊃", cup: "∪", cap: "∩", land: "∧", wedge: "∧", lor: "∨",
  vee: "∨", mid: "∣", parallel: "∥", perp: "⊥",
};

const SIGNS: Record<string, string> = {
  cdot: "·", circ: "∘", ldots: "…", dots: "…", cdots: "⋯", neg: "¬", forall: "∀", exists: "∃", therefore: "∴", angle: "∠",
  triangle: "△", uparrow: "↑", downarrow: "↓", int: "∫", oint: "∮", prime: "′", setminus: "∖", bullet: "∙",
};

/** Signs whose limits go under and over them. */
const LIMITS: Record<string, string> = { sum: "∑", prod: "∏" };

/** Function names; the value tells whether their `_` goes under them. */
const FUNCTIONS: Record<string, boolean> = {
  sin: false, cos: false, tan: false, cot: false, sec: false, csc: false, arcsin: false, arccos: false, arctan: false,
  sinh: false, cosh: false, tanh: false, sen: false, tg: false, log: false, ln: false, lg: false, exp: false,
  det: true, dim: false, gcd: true, arg: false, lim: true, max: true, min: true, sup: true, inf: true,
};

const DELIMITERS: Record<string, string> = {
  "{": "{", "}": "}", "|": "‖", lbrace: "{", rbrace: "}", langle: "⟨", rangle: "⟩", lfloor: "⌊", rfloor: "⌋",
  lceil: "⌈", rceil: "⌉", lvert: "|", rvert: "|", vert: "|",
};

const SPACES: Record<string, string> = {
  ",": THIN, ":": "0.2222em", ";": "0.2778em", " ": "0.25em", "!": `-${THIN}`, quad: "1em", qquad: "2em",
};

const ACCENTS: Record<string, string> = {
  bar: "‾", overline: "‾", hat: "^", widehat: "^", vec: "→", overrightarrow: "→", dot: "˙", ddot: "¨", tilde: "~",
};

const ROMAN: Record<string, true> = { mathrm: true, mathsf: true, mathtt: true };
const TEXT: Record<string, true> = { text: true, textrm: true, textnormal: true, textbf: true, textit: true, mbox: true };
/** Only change the size: the default one is fine. */
const IGNORED: Record<string, true> = {
  displaystyle: true, textstyle: true, limits: true, nolimits: true, big: true, Big: true, bigg: true, Bigg: true,
  bigl: true, bigr: true, Bigl: true, Bigr: true, biggl: true, biggr: true, Biggl: true, Biggr: true,
};

class UnsupportedTex extends Error {}

interface Piece {
  node: ReactElement;
  /** Its `_` and `^` go under and over it. */
  limits?: boolean;
  breakAfter?: boolean;
}

function mathNode(tag: string, props: Record<string, unknown> | null, ...children: (ReactElement | string)[]): ReactElement {
  return createElement(tag, props, ...children);
}

function row(pieces: Piece[]): ReactElement {
  return pieces.length === 1 ? pieces[0].node : mathNode("mrow", null, ...pieces.map((piece) => piece.node));
}

class TexParser {
  private at = 0;

  constructor(private readonly source: string) {}

  parse(): Piece[] {
    const pieces = this.pieces(false);
    if (this.at < this.source.length) throw new UnsupportedTex();
    return pieces;
  }

  /** Everything up to the end, a closing brace or `\right`. */
  private pieces(roman: boolean): Piece[] {
    const pieces: Piece[] = [];
    for (;;) {
      this.skipSpaces();
      if (this.at >= this.source.length || this.source[this.at] === "}" || this.nextIsRight()) return pieces;
      const piece = this.atom(roman, pieces.length === 0);
      if (piece) pieces.push(this.withScripts(piece, roman));
    }
  }

  private skipSpaces() {
    while (/\s/.test(this.source[this.at] ?? "")) this.at += 1;
  }

  private nextIsRight(): boolean {
    return /^\\right(?![A-Za-z])/.test(this.source.slice(this.at, this.at + 7));
  }

  /** Text matched by `pattern` (sticky) at the current position, consumed. */
  private take(pattern: RegExp): string | null {
    pattern.lastIndex = this.at;
    const match = pattern.exec(this.source);
    if (!match) return null;
    this.at += match[0].length;
    return match[0];
  }

  private withScripts(piece: Piece, roman: boolean): Piece {
    let sub: ReactElement | null = null;
    let sup: ReactElement | null = null;
    let primes = "";
    for (;;) {
      this.skipSpaces();
      const char = this.source[this.at];
      if (char === "'") {
        this.at += 1;
        primes += "′";
      } else if (char === "_" && !sub) {
        this.at += 1;
        sub = this.argument(roman);
      } else if (char === "^" && !sup) {
        this.at += 1;
        sup = this.argument(roman);
      } else {
        break;
      }
    }
    if (primes) {
      const mark = mathNode("mo", null, primes);
      sup = sup ? mathNode("mrow", null, mark, sup) : mark;
    }
    if (!sub && !sup) return piece;
    const [under, over, both] = piece.limits ? ["munder", "mover", "munderover"] : ["msub", "msup", "msubsup"];
    const node =
      sub && sup
        ? mathNode(both, null, piece.node, sub, sup)
        : sub
          ? mathNode(under, null, piece.node, sub)
          : mathNode(over, null, piece.node, sup!);
    return { ...piece, node };
  }

  /** What a command or a script applies to: a group, a command or a single character. */
  private argument(roman: boolean): ReactElement {
    this.skipSpaces();
    const char = this.source[this.at];
    if (char === undefined || char === "}") throw new UnsupportedTex();
    if (char === "{") return this.group(roman);
    if (/\d/.test(char)) {
      this.at += 1;
      return mathNode("mn", null, char);
    }
    if (/\p{L}/u.test(char)) {
      this.at += 1;
      return mathNode("mi", roman ? { mathvariant: "normal" } : null, char);
    }
    const piece = this.atom(roman, true);
    if (!piece) throw new UnsupportedTex();
    return piece.node;
  }

  private group(roman: boolean): ReactElement {
    this.at += 1;
    const pieces = this.pieces(roman);
    if (this.source[this.at] !== "}") throw new UnsupportedTex();
    this.at += 1;
    return row(pieces);
  }

  private atom(roman: boolean, first: boolean): Piece | null {
    const char = this.source[this.at];
    if (char === "\\") return this.command(roman, first);
    if (char === "{") return { node: this.group(roman) };
    const number = this.take(/\d+(?:[.,]\d+)*/y);
    if (number) return { node: mathNode("mn", null, number) };
    const word = roman ? this.take(/\p{L}+/uy) : this.take(/\p{L}/uy);
    if (word) return { node: mathNode("mi", roman && word.length === 1 ? { mathvariant: "normal" } : null, word) };
    this.at += 1;
    switch (char) {
      case "+":
      case "=":
      case "<":
      case ">":
        return { node: mathNode("mo", INFIX, char), breakAfter: true };
      case "-":
      case "−":
        // A leading minus is a sign of the number next to it.
        return first
          ? { node: mathNode("mo", null, "−") }
          : { node: mathNode("mo", INFIX, "−"), breakAfter: true };
      case "/":
        return { node: mathNode("mo", { lspace: "0", rspace: "0" }, char) };
      case "(":
      case ")":
      case "[":
      case "]":
      case "|":
        return { node: mathNode("mo", { stretchy: "false" }, char) };
      case "~":
        return { node: mathNode("mspace", { width: "0.25em" }) };
      case "%":
      case "°":
      case "º":
      case "ª":
        return { node: mathNode("mi", { mathvariant: "normal" }, char) };
      // Scripts without a base, tables and comments.
      case "^":
      case "_":
      case "&":
      case "#":
      case "$":
        throw new UnsupportedTex();
      default:
        return { node: mathNode("mo", null, char) };
    }
  }

  private command(roman: boolean, first: boolean): Piece | null {
    this.at += 1;
    const name = this.take(/[A-Za-z]+|[^A-Za-z]/y);
    if (!name) throw new UnsupportedTex();
    if (Object.hasOwn(IGNORED, name)) return null;
    if (Object.hasOwn(LETTERS, name)) return { node: mathNode("mi", null, LETTERS[name]) };
    if (Object.hasOwn(UPRIGHT, name)) return { node: mathNode("mi", { mathvariant: "normal" }, UPRIGHT[name]) };
    if (Object.hasOwn(BREAKING, name)) return { node: mathNode("mo", INFIX, BREAKING[name]), breakAfter: true };
    if (Object.hasOwn(SIGNS, name)) return { node: mathNode("mo", null, SIGNS[name]) };
    if (Object.hasOwn(LIMITS, name)) return { node: mathNode("mo", null, LIMITS[name]), limits: true };
    if (Object.hasOwn(DELIMITERS, name)) return { node: mathNode("mo", { stretchy: "false" }, DELIMITERS[name]) };
    if (Object.hasOwn(SPACES, name)) return { node: mathNode("mspace", { width: SPACES[name] }) };
    if (Object.hasOwn(ACCENTS, name)) {
      return { node: mathNode("mover", { accent: "true" }, this.argument(roman), mathNode("mo", null, ACCENTS[name])) };
    }
    const functionName = name === "operatorname" ? this.take(/\s*\{\p{L}+\}/uy)?.replace(/[\s{}]/g, "") : name;
    if (functionName === undefined) throw new UnsupportedTex();
    if (name === "operatorname" || Object.hasOwn(FUNCTIONS, name)) {
      const limits = FUNCTIONS[functionName] === true;
      const spacing = { lspace: first ? "0" : THIN, rspace: THIN };
      return { node: mathNode("mo", limits ? { ...spacing, movablelimits: "true" } : spacing, functionName), limits };
    }
    if (Object.hasOwn(ROMAN, name)) return { node: this.argument(true) };
    if (name === "mathbf" || name === "boldsymbol") {
      return { node: mathNode("mrow", { style: { fontWeight: 700 } }, this.argument(true)) };
    }
    if (Object.hasOwn(TEXT, name)) return { node: this.text(name) };
    switch (name) {
      case "frac":
      case "tfrac":
        return { node: mathNode("mfrac", null, this.argument(roman), this.argument(roman)) };
      case "dfrac":
        return {
          node: mathNode(
            "mstyle",
            { displaystyle: "true" },
            mathNode("mfrac", null, this.argument(roman), this.argument(roman)),
          ),
        };
      case "sqrt":
        return { node: this.root(roman) };
      case "left":
        return { node: this.fenced(roman) };
      default:
        throw new UnsupportedTex();
    }
  }

  /** `\text{…}`: plain words, with their spaces. */
  private text(name: string): ReactElement {
    this.skipSpaces();
    const group = this.take(/\{(?:[^{}\\]|\\[%$&#_ ,])*\}/y);
    if (!group) throw new UnsupportedTex();
    const words = group.slice(1, -1).replace(/\\(.)/g, (_, char: string) => (char === "," ? " " : char));
    const style =
      name === "textbf" ? { style: { fontWeight: 700 } } : name === "textit" ? { style: { fontStyle: "italic" } } : null;
    // MathML drops the spaces at the ends.
    return mathNode("mtext", style, words.replace(/\s/g, "\u00a0"));
  }

  private root(roman: boolean): ReactElement {
    this.skipSpaces();
    const index = this.take(/\[[^\]{}]*\]/y);
    const body = this.argument(roman);
    return index
      ? mathNode("mroot", null, body, row(new TexParser(index.slice(1, -1)).parse()))
      : mathNode("msqrt", null, body);
  }

  private fenced(roman: boolean): ReactElement {
    const open = this.delimiter("prefix");
    const pieces = this.pieces(roman);
    if (!this.nextIsRight()) throw new UnsupportedTex();
    this.at += "\\right".length;
    const close = this.delimiter("postfix");
    return mathNode("mrow", null, ...open, ...pieces.map((piece) => piece.node), ...close);
  }

  /** Grows with what it holds; `.` draws nothing. */
  private delimiter(form: "prefix" | "postfix"): ReactElement[] {
    this.skipSpaces();
    const token = this.take(/\\(?:[A-Za-z]+|[{}|])|[()[\]|/.]/y);
    if (token === ".") return [];
    const char = token?.startsWith("\\") ? DELIMITERS[token.slice(1)] : token;
    if (!char) throw new UnsupportedTex();
    return [mathNode("mo", { form, stretchy: "true" }, char)];
  }
}

/** The formula in parts an inline text may break between, or null when it uses something unsupported. */
function parseTex(tex: string): ReactElement[][] | null {
  try {
    // `3{,}5` is LaTeX for a decimal comma.
    const pieces = new TexParser(tex.replaceAll("{,}", ",")).parse();
    const parts: ReactElement[][] = [[]];
    pieces.forEach((piece, index) => {
      parts[parts.length - 1].push(piece.node);
      if (piece.breakAfter && index < pieces.length - 1) parts.push([]);
    });
    return pieces.length === 0 ? null : parts;
  } catch (error) {
    if (error instanceof UnsupportedTex) return null;
    throw error;
  }
}

/** Formula inside a sentence; one with unsupported LaTeX shows its source. */
export function InlineFormula({ tex }: { tex: string }) {
  const parts = parseTex(tex);
  if (!parts) {
    return (
      <span
        className="mx-0.5 inline-block rounded-[4px] bg-surface-container px-1.5 py-0.5 font-mono text-[0.92em] text-foreground"
        title="Fórmula em LaTeX"
      >
        {tex}
      </span>
    );
  }
  return parts.map((part, index) => (
    <Fragment key={index}>
      {index > 0 && <wbr />}
      {mathNode("math", null, ...part)}
    </Fragment>
  ));
}

/** Formula on its own line: a long one scrolls sideways. */
export function DisplayFormula({ tex }: { tex: string }) {
  const parts = parseTex(tex);
  if (!parts) {
    return (
      <div className="overflow-x-auto rounded-[10px] border border-border bg-surface-container px-3 py-2 font-mono text-[14px] text-foreground">
        {tex}
      </div>
    );
  }
  return <div className="overflow-x-auto py-1">{mathNode("math", { display: "block" }, ...parts.flat())}</div>;
}
