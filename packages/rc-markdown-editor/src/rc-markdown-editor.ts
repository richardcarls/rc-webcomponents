import { LitElement, html, nothing } from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { micromark } from 'micromark';
import { gfmStrikethrough } from 'micromark-extension-gfm-strikethrough';
import TurndownService from 'turndown';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmStrikethroughFromMarkdown } from 'mdast-util-gfm-strikethrough';
import { visit } from 'unist-util-visit';

import {
  MessagesController,
  cssZoom,
  isPhysicalReversed,
  nativeLabelText,
  resolveFlow,
} from '@rcarls/rc-common';
import type { RCTextarea, RCTextareaPluginAPI, DecorationInput } from '@rcarls/rc-textarea';
import type {
  ActiveFormats,
  EditorMode,
  EditorToolbarAction,
  EditorToolbarActionDetail,
  HeadingLevel,
} from './types.js';
import { getFormatsFromDecorations, setCodeBlockLanguage } from './formatting.js';

import { rmeStyles } from './rc-markdown-editor.styles.js';

// Syntax-highlight stylesheet for the source editor, injected into rc-textarea's
// shadow via adoptStyleSheet. CSS custom properties inherit through the shadow
// boundary so consumers can override individual colors.
const SOURCE_HIGHLIGHT_CSS = `
  .rme-heading-h1,
  .rme-heading-h2,
  .rme-heading-h3,
  .rme-heading-h4,
  .rme-heading-h5,
  .rme-heading-h6 {
    color: var(--rc-markdown-editor-src-heading-color, light-dark(#1d6fc4, #82b4f5));
  }

  .rme-code,
  .rme-code-block {
    color: var(--rc-markdown-editor-src-code-color, light-dark(#c94a1a, #f09060));
  }

  .rme-link {
    color: var(--rc-markdown-editor-src-link-color, light-dark(#0370b0, #60b8e8));
  }

  .rme-blockquote {
    color: var(--rc-markdown-editor-src-blockquote-color, light-dark(#2d7a42, #70b880));
  }

  .rme-list-bullet,
  .rme-list-ordered {
    color: var(--rc-markdown-editor-src-list-color, light-dark(#7a5c0a, #d4ac48));
  }

  .rme-strikethrough {
    text-decoration: line-through;
    color: var(--rc-markdown-editor-src-dim-color, GrayText);
  }

  .rme-underline {
    text-decoration: underline;
  }
`;

let sourceHighlightSheetInstance: CSSStyleSheet | undefined;

// Built on first use and shared by every instance. Constructing it lazily keeps
// the module importable where `CSSStyleSheet` does not exist (a server render).
function sourceHighlightSheet(): CSSStyleSheet | string {
  if (typeof CSSStyleSheet !== 'function' || !CSSStyleSheet.prototype.replaceSync) {
    return SOURCE_HIGHLIGHT_CSS;
  }

  if (!sourceHighlightSheetInstance) {
    sourceHighlightSheetInstance = new CSSStyleSheet();
    sourceHighlightSheetInstance.replaceSync(SOURCE_HIGHLIGHT_CSS);
  }

  return sourceHighlightSheetInstance;
}

// preserves <u> underline passthrough; renders ~~text~~ as <del>
const MICROMARK_OPTIONS = {
  allowDangerousHtml: true,
  extensions: [gfmStrikethrough()],
};

const MDAST_OPTIONS = {
  extensions: [gfmStrikethrough()],
  mdastExtensions: [gfmStrikethroughFromMarkdown()],
};

interface MarkdownTree {
  type: string;
}

const SAFE_RICH_ELEMENTS = new Set([
  'A',
  'BLOCKQUOTE',
  'BR',
  'CODE',
  'DEL',
  'EM',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'HR',
  'LI',
  'OL',
  'P',
  'PRE',
  'S',
  'STRONG',
  'U',
  'UL',
]);

function isSafeLinkHref(href: string): boolean {
  const trimmed = href.trim();

  if (/^(?:#|\/|\.\/|\.\.\/)/.test(trimmed)) {
    return true;
  }

  try {
    const url = new URL(trimmed, document.baseURI);

    return url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'mailto:';
  } catch {
    return false;
  }
}

function sanitizeRichMarkup(markup: string): string {
  const doc = new DOMParser().parseFromString(markup, 'text/html');

  for (const element of [...doc.body.querySelectorAll('*')]) {
    if (!SAFE_RICH_ELEMENTS.has(element.tagName)) {
      element.replaceWith(doc.createTextNode(element.textContent ?? ''));

      continue;
    }

    for (const attribute of [...element.attributes]) {
      const keepAttribute =
        (element.tagName === 'A' && attribute.name === 'href' && isSafeLinkHref(attribute.value)) ||
        (element.tagName === 'A' && attribute.name === 'title') ||
        (element.tagName === 'PRE' && attribute.name === 'data-lang');

      if (!keepAttribute) {
        element.removeAttribute(attribute.name);
      }
    }
  }

  return doc.body.innerHTML;
}

const _turndown = new TurndownService({
  headingStyle: 'atx',
  bulletListMarker: '-',
  codeBlockStyle: 'fenced',
  fence: '```',
  emDelimiter: '*',
  strongDelimiter: '**',
});

_turndown.addRule('inlineCode', {
  filter: (node) => node.nodeName === 'CODE' && node.parentElement?.nodeName !== 'PRE',
  replacement: (content) => '`' + content + '`',
});

// Underline: preserve <u> as HTML (no markdown equivalent)
_turndown.addRule('underline', {
  filter: ['u'],
  replacement: (content) => '<u>' + content + '</u>',
});

_turndown.addRule('strikethrough', {
  filter: (node) => ['S', 'DEL', 'STRIKE'].includes(node.nodeName),
  replacement: (content) => '~~' + content + '~~',
});

// Code blocks with language: read data-lang from <pre>, emit fenced block
_turndown.addRule('codeBlockWithLang', {
  filter: (node) => node.nodeName === 'PRE' && !!node.querySelector('code'),
  replacement: (_content, node) => {
    const $pre = node as HTMLElement;
    const $code = $pre.querySelector('code');
    const lang = $pre.dataset['lang'] ?? '';

    return '\n\n```' + lang + '\n' + ($code?.textContent ?? '') + '\n```\n\n';
  },
});

type PartialDecoration = Partial<Omit<DecorationInput, 'type' | 'from' | 'to'>>;

const DECORATION_MAP: Record<string, PartialDecoration> = {
  // className applied per depth in _setupSourcePlugin, not here
  heading: { bold: true },

  emphasis: { italic: true },
  strong: { bold: true },
  inlineCode: { className: 'rme-code' },
  link: { underline: 'solid', className: 'rme-link' },
  blockquote: { className: 'rme-blockquote' },

  // fenced code block (AST node.type === 'code')
  code: { className: 'rme-code-block' },

  // GFM ~~text~~ (AST node.type === 'delete')
  delete: { className: 'rme-strikethrough' },

  // list and html (underline) nodes are handled dynamically in _setupSourcePlugin
};

/** Built-in text of `rc-markdown-editor`, apart from its toolbar's. */
export interface RCMarkdownEditorMessages {
  /** Accessible name of the source-mode textarea. */
  source: string;
  /** Accessible name of the link popover. */
  linkPopover: string;
  /** Accessible name of the link URL input. */
  url: string;
  applyLink: string;
  openLink: string;
  removeLink: string;
  /** A tooltip with its keyboard shortcut, such as `Apply (Enter)`. */
  shortcut: (label: string, keys: string) => string;
}

export const DEFAULT_MARKDOWN_EDITOR_MESSAGES: Readonly<RCMarkdownEditorMessages> = Object.freeze({
  source: 'Markdown source',
  linkPopover: 'Link',
  url: 'URL',
  applyLink: 'Apply',
  openLink: 'Open link',
  removeLink: 'Remove link',
  shortcut: (label: string, keys: string) => `${label} (${keys})`,
});

declare module '@rcarls/rc-common' {
  interface RCMessageCatalog {
    'rc-markdown-editor': RCMarkdownEditorMessages;
  }
}

/**
 * Rich/source Markdown editor with a formatting toolbar, backed by rc-textarea.
 *
 * - **Rich mode (default)**: A `contenteditable` div shows micromark-rendered
 *   HTML. DOM mutations are converted back to markdown via turndown and
 *   written to the backing `<textarea>` for form participation.
 * - **Source mode**: An `<rc-textarea>` instance shows the markdown source
 *   with live decorations. Toggle via `source-mode` attribute or Ctrl+Shift+S.
 *
 * Consumer markup follows the same progressive-enhancement contract as
 * `<rc-textarea>`:
 *
 * ```html
 * <rc-markdown-editor>
 *   <label for="body">Content</label>
 *   <textarea id="body" name="body"></textarea>
 * </rc-markdown-editor>
 * ```
 *
 * Built-in text follows the element's own `lang`, else `<html lang>`: per
 * element through `messages`, or for every editor through
 * `registerMessages()` from `@rcarls/rc-common` under `rc-markdown-editor`
 * and, for the toolbar, `rc-editor-toolbar`. The toolbar takes the editor's
 * `lang`.
 *
 * @see {@link https://richardcarls.github.io/rc-webcomponents/components/rc-markdown-editor rc-markdown-editor docs}
 *
 * @slot - Accepts a native `<textarea>` element (and optional `<label>`) for form wiring.
 *
 * @fires rc-change - Value changed. Detail: `{ value: string }`.
 * @fires rc-mode-change - Mode toggled. Detail: `{ mode: EditorMode }`.
 * @fires rc-formatting-change - Active formats at cursor changed. Detail: `ActiveFormats`.
 *
 * @csspart toolbar - The `<rc-editor-toolbar>` element.
 * @csspart rich-view - The contenteditable rich-text view.
 *
 * @attr hide-toolbar - Hides the formatting toolbar.
 * @attr source-mode - Controlled: show the markdown source editor.
 * @attr default-source-mode - Uncontrolled initial source-mode state.
 * @attr read-only - Make the editor read-only.
 * @attr value - Current Markdown value.
 * @attr default-value - Initial uncontrolled Markdown value.
 *
 * @cssprop [--rc-markdown-editor-font-family=inherit] - Font family of the rich-text view
 * @cssprop [--rc-markdown-editor-font-size=inherit] - Font size of the rich-text view
 * @cssprop [--rc-markdown-editor-line-height=1.6] - Line height of the rich-text view
 * @cssprop [--rc-markdown-editor-padding=0.75em 1em] - Padding inside the rich-text view
 * @cssprop [--rc-markdown-editor-background=Canvas] - Background color of the rich-text view
 * @cssprop [--rc-markdown-editor-color=CanvasText] - Text color of the rich-text view
 * @cssprop [--rc-markdown-editor-border=1px solid ButtonBorder] - Border around the rich-text view
 * @cssprop [--rc-markdown-editor-border-radius=0 0 4px 4px] - Border radius of the rich-text view
 * @cssprop [--rc-markdown-editor-focus-outline=2px solid Highlight] - Focus ring outline on the rich-text view
 * @cssprop [--rc-markdown-editor-src-font-family='Cascadia Code', 'Fira Code', ui-monospace, monospace] - Font family of the source editor
 * @cssprop [--rc-markdown-editor-toolbar-gap=1px] - Gap between toolbar buttons
 * @cssprop [--rc-markdown-editor-toolbar-padding=4px] - Padding inside the toolbar
 * @cssprop [--rc-markdown-editor-toolbar-radius=4px 4px 0 0] - Toolbar border radius
 * @cssprop [--rc-markdown-editor-toolbar-border=1px solid ButtonBorder] - Toolbar border
 * @cssprop [--rc-markdown-editor-toolbar-background=Canvas] - Toolbar background
 * @cssprop [--rc-markdown-editor-toolbar-color=CanvasText] - Toolbar text color
 * @cssprop [--rc-markdown-editor-toolbar-button-size=2rem] - Minimum inline and block size of toolbar buttons
 * @cssprop [--rc-markdown-editor-toolbar-button-background=transparent] - Toolbar button background
 * @cssprop [--rc-markdown-editor-toolbar-button-color=ButtonText] - Toolbar button text color
 * @cssprop [--rc-markdown-editor-toolbar-button-border=1px solid transparent] - Toolbar button border
 * @cssprop [--rc-markdown-editor-toolbar-button-radius=3px] - Toolbar button border radius
 * @cssprop [--rc-markdown-editor-toolbar-button-hover-opacity=0.08] - Toolbar button hover state-layer opacity
 * @cssprop [--rc-markdown-editor-toolbar-button-focus-opacity=0.12] - Toolbar button focus state-layer opacity
 * @cssprop [--rc-markdown-editor-toolbar-button-pressed-opacity=0.12] - Toolbar button pressed state-layer opacity
 * @cssprop [--rc-markdown-editor-toolbar-button-active-background=Highlight] - Active toolbar button background
 * @cssprop [--rc-markdown-editor-toolbar-button-active-color=HighlightText] - Active toolbar button text color
 * @cssprop [--rc-markdown-editor-toolbar-button-active-border=1px solid Highlight] - Active toolbar button border
 * @cssprop [--rc-markdown-editor-toolbar-focus-outline=2px solid Highlight] - Toolbar control focus outline
 * @cssprop [--rc-markdown-editor-toolbar-focus-outline-offset=1px] - Toolbar control focus outline offset
 * @cssprop [--rc-markdown-editor-toolbar-select-border=1px solid ButtonBorder] - Toolbar select border
 * @cssprop [--rc-markdown-editor-toolbar-select-radius=3px] - Toolbar select border radius
 * @cssprop [--rc-markdown-editor-toolbar-select-background=ButtonFace] - Toolbar select background
 * @cssprop [--rc-markdown-editor-toolbar-select-color=ButtonText] - Toolbar select text color
 * @cssprop [--rc-markdown-editor-toolbar-select-active-background=Highlight] - Active toolbar select background
 * @cssprop [--rc-markdown-editor-toolbar-select-active-color=HighlightText] - Active toolbar select text color
 * @cssprop [--rc-markdown-editor-toolbar-select-active-border-color=Highlight] - Active toolbar select border color
 * @cssprop [--rc-markdown-editor-toolbar-input-border=1px solid ButtonBorder] - Toolbar input border
 * @cssprop [--rc-markdown-editor-toolbar-input-radius=3px] - Toolbar input border radius
 * @cssprop [--rc-markdown-editor-toolbar-input-background=Field] - Toolbar input background
 * @cssprop [--rc-markdown-editor-toolbar-input-color=FieldText] - Toolbar input text color
 * @cssprop [--rc-markdown-editor-src-heading-color=light-dark(#1d6fc4, #82b4f5)] - Source-mode heading token color
 * @cssprop [--rc-markdown-editor-src-code-color=light-dark(#c94a1a, #f09060)] - Source-mode inline/fenced code token color
 * @cssprop [--rc-markdown-editor-src-link-color=light-dark(#0370b0, #60b8e8)] - Source-mode link token color
 * @cssprop [--rc-markdown-editor-src-blockquote-color=light-dark(#2d7a42, #70b880)] - Source-mode blockquote token color
 * @cssprop [--rc-markdown-editor-src-list-color=light-dark(#7a5c0a, #d4ac48)] - Source-mode list marker token color
 * @cssprop [--rc-markdown-editor-src-dim-color=GrayText] - Source-mode strikethrough token color
 */
export class RCMarkdownEditor extends LitElement {
  static override styles = rmeStyles;

  /** Built-in text overrides; unset keys fall back to registered text, then English. */
  @property({ attribute: false })
  messages: Partial<RCMarkdownEditorMessages> | undefined;

  private readonly _messages = new MessagesController(
    this,
    'rc-markdown-editor',
    DEFAULT_MARKDOWN_EDITOR_MESSAGES,
    { overrides: () => this.messages },
  );

  private _value: string | undefined;
  private _defaultValue = '';
  private _valueInitialized = false;

  /** Initial uncontrolled Markdown value. */
  @property({ type: String, attribute: 'default-value' })
  get defaultValue(): string {
    return this._defaultValue;
  }

  set defaultValue(v: string) {
    this._defaultValue = v;

    if (!this._valueInitialized) {
      this.requestUpdate('defaultValue');
    }
  }

  /** Current Markdown value. Host writes are silent. */
  @property({ type: String })
  get value(): string {
    return this._value ?? this._defaultValue;
  }

  set value(v: string) {
    const old = this._value;

    this._value = v;
    this._valueInitialized = true;

    if (old !== v) {
      this._syncNativeTextarea();
      this.requestUpdate('value', old);
    }
  }

  private _sourceMode: boolean | undefined;
  private _defaultSourceMode = false;
  private _sourceModeInitialized = false;

  /** Initial uncontrolled source-mode state. */
  @property({ type: Boolean, attribute: 'default-source-mode' })
  get defaultSourceMode(): boolean {
    return this._defaultSourceMode;
  }

  set defaultSourceMode(v: boolean) {
    const old = this._defaultSourceMode;

    this._defaultSourceMode = v;

    if (!this._sourceModeInitialized && this._sourceMode === undefined) {
      this.requestUpdate('defaultSourceMode', old);
    }
  }

  /**
   * Controlled: show the markdown source editor instead of the rich view.
   * Host writes are silent; toolbar/keyboard toggles dispatch `rc-mode-change`.
   */
  @property({ type: Boolean, reflect: true, attribute: 'source-mode' })
  get sourceMode(): boolean {
    return this._sourceMode ?? this._defaultSourceMode;
  }

  set sourceMode(v: boolean) {
    const old = this._sourceMode;

    this._sourceMode = v;
    this._sourceModeInitialized = true;
    this.requestUpdate('sourceMode', old);
  }

  /** Hides the formatting toolbar. */
  @property({ type: Boolean, attribute: 'hide-toolbar', reflect: true }) hideToolbar = false;

  /** Make the editor read-only. */
  @property({ type: Boolean, reflect: true, attribute: 'read-only' }) readOnly = false;

  @query('#rich-view')
  protected _$richView!: HTMLDivElement;

  @query('#source-editor')
  protected _$sourceEditor!: RCTextarea;

  @query('rc-editor-toolbar')
  protected _$toolbar?: HTMLElement;

  protected _observer: MutationObserver | null = null;
  protected _$savedRange: Range | null = null;
  protected _activeFormats: ActiveFormats = {};
  protected _syncTimer: ReturnType<typeof setTimeout> | null = null;
  protected _pluginApi: RCTextareaPluginAPI | null = null;
  protected _ignoreRichMutations = false;
  protected _richViewRendered = false;
  protected _cachedTree: MarkdownTree | null = null;
  protected _renderedMode: EditorMode | null = null;

  // Lit calls updated() before firstUpdated() on the first cycle — guard
  // against mode switches before the initial content setup is done.
  protected _firstUpdatedDone = false;

  @query('.link-popover')
  protected _$linkPopover?: HTMLDivElement;

  @query('.link-popover-input')
  protected _$linkPopoverInput?: HTMLInputElement;

  @state()
  protected _linkPopoverOpen = false;

  @state()
  protected _linkPopoverHref = '';

  private _$labels: HTMLLabelElement[] = [];
  private _$formRoot: Node | null = null;

  override connectedCallback() {
    super.connectedCallback();
    document.addEventListener('selectionchange', this._onSelectionChange);
    document.addEventListener('click', this._onDocumentClick);
    this.addEventListener('keydown', this._onKeyDown);
    this.addEventListener('focusout', this._flushRichView);
    // On the root, to follow the textarea when its form owner changes. Capture
    // updates the textarea before the form's own handlers read it.
    this._$formRoot = this.getRootNode();
    this._$formRoot.addEventListener('submit', this._onFormSubmit, true);
    this._$formRoot.addEventListener('formdata', this._onFormData, true);

    if (this.hasUpdated) {
      this._connectLabel();
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('selectionchange', this._onSelectionChange);
    document.removeEventListener('click', this._onDocumentClick);
    this.removeEventListener('keydown', this._onKeyDown);
    this.removeEventListener('focusout', this._flushRichView);
    this._$formRoot?.removeEventListener('submit', this._onFormSubmit, true);
    this._$formRoot?.removeEventListener('formdata', this._onFormData, true);
    this._$formRoot = null;
    this._$richView?.removeEventListener('click', this._onRichViewClick);
    this._observer?.disconnect();
    this._disconnectLabels();

    if (this._syncTimer !== null) {
      clearTimeout(this._syncTimer);
    }
  }

  override firstUpdated() {
    // Read initial value from the slotted textarea BEFORE syncing it back.
    // Without this, _syncNativeTextarea() overwrites the authored content
    // with an empty string (the unset defaultValue).
    if (!this._valueInitialized) {
      const $textarea = this.querySelector<HTMLTextAreaElement>('textarea');

      if ($textarea?.value) {
        this._defaultValue = $textarea.value;
      }
    }

    this._observer = new MutationObserver(() => {
      if (!this._ignoreRichMutations) {
        this._scheduleMarkdownSync();
      }
    });

    this._observer.observe(this._$richView, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    this._$richView.addEventListener('click', this._onRichViewClick);
    this._setupSourcePlugin();

    // firstUpdated() handles the initial mode directly so updated() does not
    // switch modes on the first cycle.
    if (this.sourceMode) {
      this._$sourceEditor.value = this.value;
    } else {
      this._setRichViewContent(this.value);
    }

    this._renderedMode = this.sourceMode ? 'source' : 'rich';

    this._syncNativeTextarea();
    this._connectLabel();
    this._firstUpdatedDone = true;
  }

  override updated(changed: Map<string, unknown>) {
    if (changed.has('sourceMode') || changed.has('defaultSourceMode')) {
      if (this._firstUpdatedDone) {
        const nextMode: EditorMode = this.sourceMode ? 'source' : 'rich';

        if (nextMode !== this._renderedMode) {
          if (nextMode === 'source') {
            this._switchToSource();
          } else {
            this._switchToRich();
          }

          this._renderedMode = nextMode;
        }
      }

      // Keep source-button aria-pressed in sync for programmatic mode changes.
      this._pushToolbarState();
    }

    if (changed.has('value') && !this.sourceMode && this._richViewRendered) {
      this._setRichViewContent(this.value);
    }

    if (changed.has('_linkPopoverOpen') && this._linkPopoverOpen) {
      this._positionLinkPopover();
      this._$linkPopoverInput?.focus();
      this._$linkPopoverInput?.select();
    }
  }

  override render() {
    const m = this._messages.value;

    return html`
      <slot></slot>

      ${!this.hideToolbar
        ? html`<rc-editor-toolbar
            part="toolbar"
            lang=${this.getAttribute('lang') ?? nothing}
            @rc-toolbar-action=${this._onToolbarAction}
          ></rc-editor-toolbar>`
        : nothing}

      <div
        id="rich-view"
        part="rich-view"
        contenteditable=${this.readOnly ? 'false' : 'true'}
        role="textbox"
        aria-multiline="true"
        spellcheck="true"
        ?hidden=${this.sourceMode}
      ></div>

      <div id="source-wrapper" ?hidden=${!this.sourceMode}>
        <rc-textarea id="source-editor" word-wrap @rc-change=${this._onSourceChange}>
          <textarea aria-label=${m.source} ?readonly=${this.readOnly}></textarea>
        </rc-textarea>
      </div>

      ${this._linkPopoverOpen
        ? html`
            <div class="link-popover" role="dialog" aria-label=${m.linkPopover}>
              <input
                type="url"
                class="link-popover-input"
                .value=${this._linkPopoverHref}
                placeholder="https://"
                aria-label=${m.url}
                @input=${(e: Event) => {
                  this._linkPopoverHref = (e.target as HTMLInputElement).value;
                }}
                @keydown=${this._onLinkPopoverKeyDown}
              />
              <button
                type="button"
                class="link-popover-btn"
                aria-label=${m.applyLink}
                title=${m.shortcut(m.applyLink, 'Enter')}
                @click=${this._applyLink}
              >
                ↵
              </button>
              <button
                type="button"
                class="link-popover-btn"
                aria-label=${m.openLink}
                title=${m.openLink}
                ?disabled=${!this._linkPopoverHref}
                @click=${this._openLinkHref}
              >
                ↗
              </button>
              <button
                type="button"
                class="link-popover-btn"
                aria-label=${m.removeLink}
                title=${m.removeLink}
                @click=${this._removeLink}
              >
                ✕
              </button>
            </div>
          `
        : nothing}
    `;
  }

  protected _setRichViewContent(markdown: string) {
    if (!this._$richView) {
      return;
    }

    this._ignoreRichMutations = true;
    this._$richView.innerHTML = this._renderMarkdown(markdown);
    this._ignoreRichMutations = false;
    this._richViewRendered = true;
  }

  protected _renderMarkdown(markdown: string): string {
    const markup = micromark(markdown, MICROMARK_OPTIONS);
    const tree = fromMarkdown(markdown, MDAST_OPTIONS);
    const langs: (string | null)[] = [];

    visit(tree, 'code', (node: { lang?: string | null }) => {
      langs.push(node.lang ?? null);
    });

    if (langs.length === 0) {
      return sanitizeRichMarkup(markup);
    }

    const doc = new DOMParser().parseFromString(markup, 'text/html');
    const $pres = doc.querySelectorAll('pre');

    langs.forEach((lang, i) => {
      if ($pres[i] && lang) {
        $pres[i].dataset['lang'] = lang;
      }
    });

    return sanitizeRichMarkup(doc.body.innerHTML);
  }

  protected _scheduleMarkdownSync() {
    if (this.sourceMode) {
      return;
    }

    if (this._syncTimer !== null) {
      clearTimeout(this._syncTimer);
    }

    this._syncTimer = setTimeout(() => {
      this._syncMarkdownFromRichView();
      this._syncTimer = null;
    }, 150);
  }

  protected _syncMarkdownFromRichView() {
    if (!this._$richView || this.sourceMode) {
      return;
    }

    this._commitRichView();
  }

  private _commitRichView(): void {
    const md = _turndown.turndown(this._$richView.innerHTML);

    if (md === this.value) {
      return;
    }

    this._value = md;
    this._syncNativeTextarea();
    this._dispatchChange(md);
  }

  /**
   * Commits a rich edit that is still waiting for its delayed sync, including
   * one the observer has not reported yet.
   */
  private readonly _flushRichView = (): void => {
    const unreported = this._observer?.takeRecords().length;

    if (this._syncTimer !== null) {
      clearTimeout(this._syncTimer);
      this._syncTimer = null;
    } else if (!unreported) {
      return;
    }

    // Only an edit made in the rich view is pending, even when a mode change
    // has already set `sourceMode`.
    if (this._renderedMode === 'rich') {
      this._commitRichView();
    }
  };

  private readonly _onFormSubmit = (e: Event): void => {
    if (e.target === this.querySelector('textarea')?.form) {
      this._flushRichView();
    }
  };

  /**
   * Covers `form.submit()` and `new FormData(form)`, which fire no `submit`.
   * The entries were collected before this event, so update ours in place.
   */
  private readonly _onFormData = (e: Event): void => {
    const $textarea = this.querySelector('textarea');

    if (!$textarea || e.target !== $textarea.form) {
      return;
    }

    const { formData } = e as FormDataEvent;
    const { name, value } = $textarea;
    const entries = formData.getAll(name);
    const index = entries.indexOf(value);

    this._flushRichView();

    if (index < 0 || $textarea.value === value || $textarea.matches(':disabled')) {
      return;
    }

    entries[index] = $textarea.value;
    formData.delete(name);

    for (const entry of entries) {
      formData.append(name, entry);
    }
  };

  protected _switchToSource() {
    if (!this._$richView || !this._$sourceEditor) {
      return;
    }

    this._flushRichView();
    this._$sourceEditor.value = this.value;
    // Reset undo history so the first Ctrl+Z undoes to the pre-edit state
    // rather than to the end of a previous source-mode session.
    this._$sourceEditor.clearHistory();
  }

  protected _switchToRich() {
    if (!this._$richView) {
      return;
    }

    const md = this._$sourceEditor?.value ?? this.value;

    this._value = md;
    this._setRichViewContent(md);
    this._syncNativeTextarea();
  }

  protected _setupSourcePlugin() {
    this._$sourceEditor.usePlugin({
      mount: (api: RCTextareaPluginAPI) => {
        this._pluginApi = api;
        api.adoptStyleSheet(sourceHighlightSheet());

        api.onCursorMove((start: number, end: number) => {
          if (!this.sourceMode) {
            return;
          }

          const formats = getFormatsFromDecorations(api.getDecorations(), start, end);
          const lang =
            formats.codeBlock && this._cachedTree
              ? this._getCodeBlockLanguage(this._cachedTree, start)
              : null;

          this._activeFormats = { ...formats, codeLanguage: lang };
          this._pushToolbarState();
        });
      },
      destroy: () => {
        this._pluginApi = null;
        this._cachedTree = null;
      },
      update: (value: string, api: RCTextareaPluginAPI) => {
        const tree = fromMarkdown(value, MDAST_OPTIONS);
        const decorations: DecorationInput[] = [];

        this._cachedTree = tree;

        visit(
          tree,
          (node: {
            type: string;
            depth?: number;
            ordered?: boolean | null;
            position?: { start: { offset?: number }; end: { offset?: number } };
          }) => {
            const from = node.position?.start.offset;
            const to = node.position?.end.offset;

            if (from === undefined || to === undefined) {
              return;
            }

            if (node.type === 'list') {
              decorations.push({
                type: 'mark',
                from,
                to,
                className: node.ordered ? 'rme-list-ordered' : 'rme-list-bullet',
              } as DecorationInput);

              return;
            }

            const style = DECORATION_MAP[node.type];

            if (!style) {
              return;
            }

            const dec: DecorationInput = { type: 'mark', from, to, ...style };

            if (node.type === 'heading' && node.depth) {
              dec.className = `rme-heading-h${node.depth}`;
            }

            decorations.push(dec);
          },
        );

        api.setDecorations(decorations);
      },
    });
  }

  protected _getCodeBlockLanguage(tree: MarkdownTree, offset: number): string | null {
    let lang: string | null = null;

    visit(
      tree as ReturnType<typeof fromMarkdown>,
      'code',
      (node: {
        lang?: string | null;
        position?: { start: { offset?: number }; end: { offset?: number } };
      }) => {
        const from = node.position?.start.offset;
        const to = node.position?.end.offset;

        if (from !== undefined && to !== undefined && from <= offset && to >= offset) {
          lang = node.lang ?? '';
        }
      },
    );

    return lang;
  }

  protected _onSourceChange = (_e: Event) => {
    // The hidden source editor may emit while it initializes. Only the active
    // source surface is allowed to become the Markdown value; otherwise an
    // empty initialization event can erase controlled rich-view content.
    if (!this.sourceMode) {
      return;
    }

    const md = this._$sourceEditor?.value ?? '';

    if (md === this.value) {
      return;
    }

    this._value = md;
    this._syncNativeTextarea();
    this._dispatchChange(md);
  };

  protected _onToolbarAction = (e: CustomEvent<EditorToolbarActionDetail>) => {
    const { action, headingLevel, codeLanguage } = e.detail;

    if (action === 'source') {
      const nextSourceMode = !this.sourceMode;

      this.sourceMode = nextSourceMode;
      this._dispatchModeChange(nextSourceMode ? 'source' : 'rich');

      return;
    }

    if (action === 'code-block-language') {
      if (this.sourceMode) {
        this._setSourceCodeBlockLanguage(codeLanguage ?? '');
      } else {
        this._setRichCodeBlockLanguage(codeLanguage ?? '');
      }

      return;
    }

    if (action === 'heading' && headingLevel !== undefined) {
      if (this.sourceMode) {
        this._setSourceHeadingLevel(headingLevel);
      } else {
        document.execCommand('formatBlock', false, headingLevel ?? 'p');
      }

      return;
    }

    if (this.sourceMode) {
      this._applySourceFormat(action);
    } else {
      this._applyRichFormat(action);
    }
  };

  protected _applyRichFormat(action: EditorToolbarAction) {
    if (this.readOnly || !this._$richView) {
      return;
    }

    // Restore saved selection before applying command (toolbar click stole focus)
    this._$richView.focus();

    if (this._$savedRange) {
      const sel = window.getSelection();

      if (sel) {
        sel.removeAllRanges();
        sel.addRange(this._$savedRange.cloneRange());
      }
    }

    // For character-scope actions, expand a collapsed cursor to the word at cursor
    const CHAR_SCOPE = new Set<EditorToolbarAction>([
      'bold',
      'italic',
      'underline',
      'strikethrough',
      'code',
      'link',
    ]);

    if (CHAR_SCOPE.has(action)) {
      this._expandRichSelectionToWord();

      const sel = window.getSelection();

      if (sel?.rangeCount) {
        this._$savedRange = sel.getRangeAt(0).cloneRange();
      }
    }

    switch (action) {
      case 'bold':
        document.execCommand('bold');
        break;
      case 'italic':
        document.execCommand('italic');
        break;
      case 'underline':
        document.execCommand('underline');
        break;
      case 'strikethrough':
        this._wrapRichSelection('s');
        break;
      case 'code':
        this._wrapRichSelection('code');
        break;

      case 'blockquote': {
        const newTag = this._activeFormats.blockquote ? 'p' : 'blockquote';

        document.execCommand('formatBlock', false, newTag);
        break;
      }

      case 'bullet-list':
        document.execCommand('insertUnorderedList');
        break;
      case 'ordered-list':
        document.execCommand('insertOrderedList');
        break;
      case 'code-block':
        this._toggleRichCodeBlock();
        break;

      case 'link': {
        const sel = window.getSelection();
        const $anchor = sel?.rangeCount ? sel.getRangeAt(0).commonAncestorContainer : null;
        const $el = $anchor
          ? $anchor.nodeType === Node.TEXT_NODE
            ? ($anchor as Text).parentElement
            : ($anchor as Element)
          : null;

        this._linkPopoverHref = $el?.closest<HTMLAnchorElement>('a[href]')?.href ?? '';
        this._linkPopoverOpen = true;
        break;
      }
    }
  }

  protected _applySourceFormat(action: EditorToolbarAction) {
    const editor = this._$sourceEditor;
    const api = this._pluginApi;

    if (!editor) {
      return;
    }

    // For character-scope wraps with a collapsed cursor, expand to word at cursor
    const WORD_WRAP: Partial<Record<EditorToolbarAction, [string, string]>> = {
      bold: ['**', '**'],
      italic: ['*', '*'],
      strikethrough: ['~~', '~~'],
      code: ['`', '`'],
    };
    const wrap = WORD_WRAP[action];

    if (wrap && api && api.selectionStart === api.selectionEnd) {
      const wordInfo = api.getWordAtCursor();

      if (wordInfo) {
        const [pre, suf] = wrap;

        editor.value =
          api.value.slice(0, wordInfo.from) +
          pre +
          wordInfo.word +
          suf +
          api.value.slice(wordInfo.to);

        return;
      }
    }

    switch (action) {
      case 'bold':
        editor.wrapSelection('**', '**');
        break;
      case 'italic':
        editor.wrapSelection('*', '*');
        break;
      case 'underline':
        editor.wrapSelection('<u>', '</u>');
        break;
      case 'strikethrough':
        editor.wrapSelection('~~', '~~');
        break;
      case 'code':
        editor.wrapSelection('`', '`');
        break;
      case 'link':
        editor.replaceSelection('[](url)');
        break;
      case 'blockquote':
        this._toggleLinePrefix('> ');
        break;
      case 'bullet-list':
        this._toggleLinePrefix('- ');
        break;
      case 'ordered-list':
        this._toggleLinePrefix('1. ');
        break;
      case 'code-block':
        this._toggleSourceCodeFence();
        break;
    }
  }

  /** Sets the heading level on the cursor's line in source mode. null = paragraph. */
  protected _setSourceHeadingLevel(level: HeadingLevel | null) {
    const api = this._pluginApi;
    const editor = this._$sourceEditor;

    if (!api || !editor) {
      return;
    }

    const { value, selectionStart } = api;
    const lineStart = value.lastIndexOf('\n', selectionStart - 1) + 1;

    const stripped = value.slice(lineStart).replace(/^#{1,6} /, '');
    const prefix = level ? '#'.repeat(Number(level.slice(1))) + ' ' : '';

    editor.value =
      value.slice(0, lineStart) +
      prefix +
      stripped +
      value.slice(lineStart + (value.slice(lineStart).length - stripped.length));
  }

  /** Updates the language of the code block at the cursor in source mode. */
  protected _setSourceCodeBlockLanguage(lang: string) {
    const api = this._pluginApi;
    const editor = this._$sourceEditor;

    if (!api || !editor) {
      return;
    }

    const nextValue = setCodeBlockLanguage(api.value, api.selectionStart, lang);

    if (nextValue === null) {
      return;
    }

    editor.value = nextValue;
  }

  /** Updates the `data-lang` attribute on the `<pre>` at the cursor in rich mode. */
  protected _setRichCodeBlockLanguage(lang: string) {
    const sel = window.getSelection();

    if (!sel || sel.rangeCount === 0) {
      return;
    }

    const $anchor = sel.getRangeAt(0).commonAncestorContainer;
    const $el: Element | null =
      $anchor.nodeType === Node.TEXT_NODE ? ($anchor as Text).parentElement : ($anchor as Element);

    const $pre = $el?.closest('pre');

    if (!$pre) {
      return;
    }

    if (lang) {
      $pre.dataset['lang'] = lang;
    } else {
      delete $pre.dataset['lang'];
    }
  }

  /** Toggles a line prefix (e.g. `'> '`, `'- '`) on the cursor's line. */
  protected _toggleLinePrefix(prefix: string) {
    const api = this._pluginApi;
    const editor = this._$sourceEditor;

    if (!api || !editor) {
      return;
    }

    const { value, selectionStart } = api;
    const lineStart = value.lastIndexOf('\n', selectionStart - 1) + 1;

    if (value.startsWith(prefix, lineStart)) {
      editor.value = value.slice(0, lineStart) + value.slice(lineStart + prefix.length);
    } else {
      editor.value = value.slice(0, lineStart) + prefix + value.slice(lineStart);
    }
  }

  /** Wraps the current selection (or cursor line) with a fenced code block. */
  protected _toggleSourceCodeFence() {
    const api = this._pluginApi;
    const editor = this._$sourceEditor;

    if (!api || !editor) {
      return;
    }

    const { value, selectionStart, selectionEnd } = api;
    const fence = '```';

    const lineStart = value.lastIndexOf('\n', selectionStart - 1) + 1;
    const lineEndIdx = value.indexOf('\n', selectionEnd);
    const lineEnd = lineEndIdx === -1 ? value.length : lineEndIdx;

    const prevNewline = value.lastIndexOf('\n', lineStart - 2);
    const prevLine = prevNewline === -1 ? '' : value.slice(prevNewline + 1, lineStart - 1);
    const afterEnd = lineEnd + 1;
    const nextNewline = value.indexOf('\n', afterEnd);
    const nextLine = value.slice(afterEnd, nextNewline === -1 ? undefined : nextNewline);

    if (prevLine.trim() === fence && nextLine.trim() === fence) {
      const unwrapStart = prevNewline === -1 ? 0 : prevNewline + 1;
      const unwrapEnd = nextNewline === -1 ? value.length : nextNewline + 1;
      const inner = value.slice(lineStart, lineEnd);

      editor.value = value.slice(0, unwrapStart) + inner + '\n' + value.slice(unwrapEnd);

      return;
    }

    const selected = value.slice(lineStart, lineEnd);

    editor.value =
      value.slice(0, lineStart) + fence + '\n' + selected + '\n' + fence + value.slice(lineEnd);
  }

  protected _wrapRichSelection(tag: string) {
    const sel = window.getSelection();

    if (!sel || sel.rangeCount === 0) {
      return;
    }

    const range = sel.getRangeAt(0);

    if (range.collapsed) {
      return;
    }

    const $el = document.createElement(tag);

    try {
      range.surroundContents($el);
    } catch {
      // surroundContents fails when the range partially overlaps existing elements
      const fragment = range.extractContents();

      $el.appendChild(fragment);
      range.insertNode($el);
    }

    sel.removeAllRanges();
    sel.addRange(range);
  }

  protected _toggleRichCodeBlock() {
    const sel = window.getSelection();

    if (!sel || sel.rangeCount === 0) {
      return;
    }

    const range = sel.getRangeAt(0);
    const $anchor = range.commonAncestorContainer;
    const $el: Element | null =
      $anchor.nodeType === Node.TEXT_NODE ? ($anchor as Text).parentElement : ($anchor as Element);

    const $existingPre = $el?.closest('pre');

    if ($existingPre) {
      const $p = document.createElement('p');

      $p.textContent = $existingPre.textContent ?? '';
      $existingPre.replaceWith($p);

      const unwrapRange = document.createRange();

      unwrapRange.selectNodeContents($p);
      unwrapRange.collapse(false);
      sel.removeAllRanges();
      sel.addRange(unwrapRange);

      return;
    }

    const $pre = document.createElement('pre');
    const $code = document.createElement('code');

    $pre.appendChild($code);

    try {
      const fragment = range.extractContents();

      $code.appendChild(fragment);
      range.insertNode($pre);
    } catch {
      if ($el && $el !== this._$richView) {
        $code.textContent = $el.textContent ?? '';
        $el.replaceWith($pre);
      }
    }

    // insertNode leaves the selection spanning <pre>; collapse cursor into <code>
    // so the next keystroke types inside the block rather than replacing it.
    const innerRange = document.createRange();

    innerRange.selectNodeContents($code);
    innerRange.collapse(false);
    sel.removeAllRanges();
    sel.addRange(innerRange);
  }

  protected _onKeyDown = (e: KeyboardEvent) => {
    if (!e.ctrlKey && !e.metaKey) {
      return;
    }

    if (e.shiftKey && e.key === 'S') {
      e.preventDefault();

      const nextSourceMode = !this.sourceMode;

      this.sourceMode = nextSourceMode;
      this._dispatchModeChange(nextSourceMode ? 'source' : 'rich');

      return;
    }

    if (e.shiftKey) {
      return;
    }

    let action: EditorToolbarAction | null = null;

    switch (e.key) {
      case 'b':
        action = 'bold';
        break;
      case 'i':
        action = 'italic';
        break;
      case 'u':
        action = 'underline';
        break;
      case '`':
        action = 'code';
        break;
      case 'k':
        action = 'link';
        break;
    }

    if (action) {
      e.preventDefault();

      if (this.sourceMode) {
        this._applySourceFormat(action);
      } else {
        this._applyRichFormat(action);
      }
    }
  };

  protected _onSelectionChange = () => {
    // Chrome shadow-adjusts window.getSelection() to the nearest light-DOM ancestor
    // for selections inside a shadow root — use shadowRoot.getSelection() when available.
    const sel =
      (this.shadowRoot as unknown as { getSelection?: () => Selection | null }).getSelection?.() ??
      window.getSelection();

    if (!sel || sel.rangeCount === 0) {
      return;
    }

    const range = sel.getRangeAt(0);
    const $anchor = range.commonAncestorContainer;
    const $el: Element | null =
      $anchor.nodeType === Node.TEXT_NODE ? ($anchor as Text).parentElement : ($anchor as Element);

    if (!this._$richView?.contains($el)) {
      return;
    }

    this._$savedRange = range.cloneRange();

    if (this.sourceMode) {
      return;
    }

    const $pre = $el?.closest('pre');

    this._activeFormats = {
      bold: !!$el?.closest('strong, b'),
      italic: !!$el?.closest('em, i'),
      underline: !!$el?.closest('u'),
      strikethrough: !!$el?.closest('s, del, strike'),
      code: !$pre && !!$el?.closest('code'),
      link: !!$el?.closest('a'),
      heading: ($el?.closest('h1,h2,h3,h4,h5,h6')?.tagName.toLowerCase() ??
        null) as HeadingLevel | null,
      blockquote: !!$el?.closest('blockquote'),
      bulletList: !!$el?.closest('ul'),
      orderedList: !!$el?.closest('ol'),
      codeBlock: !!$pre,
      codeLanguage: $pre ? ($pre.dataset['lang'] ?? '') : null,
    };

    this._pushToolbarState();
  };

  protected _pushToolbarState() {
    const $toolbar = this._$toolbar as
      | (HTMLElement & {
          activeBold?: boolean;
          activeItalic?: boolean;
          activeUnderline?: boolean;
          activeStrikethrough?: boolean;
          activeCode?: boolean;
          activeLink?: boolean;
          activeHeading?: HeadingLevel | null;
          activeBlockquote?: boolean;
          activeBulletList?: boolean;
          activeOrderedList?: boolean;
          activeCodeBlock?: boolean;
          codeLanguage?: string | null;
          sourceMode?: boolean;
        })
      | undefined;

    if ($toolbar) {
      $toolbar.activeBold = !!this._activeFormats.bold;
      $toolbar.activeItalic = !!this._activeFormats.italic;
      $toolbar.activeUnderline = !!this._activeFormats.underline;
      $toolbar.activeStrikethrough = !!this._activeFormats.strikethrough;
      $toolbar.activeCode = !!this._activeFormats.code;
      $toolbar.activeLink = !!this._activeFormats.link;
      $toolbar.activeHeading = this._activeFormats.heading ?? null;
      $toolbar.activeBlockquote = !!this._activeFormats.blockquote;
      $toolbar.activeBulletList = !!this._activeFormats.bulletList;
      $toolbar.activeOrderedList = !!this._activeFormats.orderedList;
      $toolbar.activeCodeBlock = !!this._activeFormats.codeBlock;
      $toolbar.codeLanguage = this._activeFormats.codeLanguage ?? null;
      $toolbar.sourceMode = this.sourceMode;
    }

    this.dispatchEvent(
      new CustomEvent<ActiveFormats>('rc-formatting-change', {
        bubbles: true,
        composed: true,
        detail: { ...this._activeFormats },
      }),
    );
  }

  protected _syncNativeTextarea() {
    const $textarea = this.querySelector<HTMLTextAreaElement>('textarea');

    if ($textarea) {
      $textarea.value = this.value;
    }
  }

  protected _connectLabel() {
    this._disconnectLabels();

    const $textarea = this.querySelector<HTMLTextAreaElement>('textarea');

    if (!$textarea) {
      return;
    }

    // Name the rich view from every label of the native textarea, wherever the label sits.
    const label = nativeLabelText($textarea);

    if (label) {
      this._$richView?.setAttribute('aria-label', label);
    } else {
      this._$richView?.removeAttribute('aria-label');
    }

    // Forward label clicks to the active editor surface
    this._$labels = Array.from($textarea.labels ?? []);

    for (const $label of this._$labels) {
      $label.addEventListener('click', this._onLabelClick);
    }
  }

  private _disconnectLabels(): void {
    for (const $label of this._$labels) {
      $label.removeEventListener('click', this._onLabelClick);
    }

    this._$labels = [];
  }

  protected _onLabelClick = () => {
    if (this.sourceMode) {
      this._$sourceEditor?.focus();
    } else {
      this._$richView?.focus();
    }
  };

  protected _onRichViewClick = (e: MouseEvent) => {
    if (!e.ctrlKey && !e.metaKey) {
      return;
    }

    const $a = (e.target as Element).closest<HTMLAnchorElement>('a[href]');

    if (!$a) {
      return;
    }

    e.preventDefault();
    window.open($a.href, '_blank', 'noopener,noreferrer');
  };

  protected _onDocumentClick = (e: MouseEvent) => {
    if (!this._linkPopoverOpen) {
      return;
    }

    const $popover = this.shadowRoot?.querySelector('.link-popover');

    if ($popover && e.composedPath().includes($popover)) {
      return;
    }

    this._linkPopoverOpen = false;
  };

  protected _expandRichSelectionToWord(): void {
    const sel = window.getSelection();

    if (!sel?.isCollapsed) {
      return;
    }

    const modify = (
      sel as unknown as { modify?: (alter: string, dir: string, unit: string) => void }
    ).modify;

    if (typeof modify !== 'function') {
      return;
    }

    modify.call(sel, 'move', 'backward', 'word');
    modify.call(sel, 'extend', 'forward', 'word');
  }

  protected _positionLinkPopover(): void {
    if (!this._$savedRange || !this._$linkPopover) {
      return;
    }

    const rangeRect = this._$savedRange.getBoundingClientRect();
    const hostRect = this.getBoundingClientRect();
    const popoverZoom = cssZoom(this._$linkPopover);

    // Aligned to the selection's inline start: its right edge in RTL.
    const startsRight = isPhysicalReversed('x', resolveFlow(this));
    const leftViewportPx = startsRight
      ? rangeRect.right - hostRect.left - this._$linkPopover.offsetWidth * popoverZoom
      : rangeRect.left - hostRect.left;

    this._$linkPopover.style.top = `${(rangeRect.bottom - hostRect.top) / popoverZoom + 4}px`;
    this._$linkPopover.style.left = `${Math.max(0, leftViewportPx / popoverZoom)}px`;
  }

  protected _applyLink = () => {
    this._linkPopoverOpen = false;

    if (!this._linkPopoverHref) {
      return;
    }

    this._$richView?.focus();

    if (this._$savedRange) {
      const sel = window.getSelection();

      if (sel) {
        sel.removeAllRanges();
        sel.addRange(this._$savedRange.cloneRange());
      }
    }

    document.execCommand('createLink', false, this._linkPopoverHref);
  };

  protected _removeLink = () => {
    this._linkPopoverOpen = false;
    this._$richView?.focus();

    if (this._$savedRange) {
      const sel = window.getSelection();

      if (sel) {
        sel.removeAllRanges();
        sel.addRange(this._$savedRange.cloneRange());
      }
    }

    document.execCommand('unlink');
  };

  protected _openLinkHref = () => {
    if (this._linkPopoverHref) {
      window.open(this._linkPopoverHref, '_blank', 'noopener,noreferrer');
    }
  };

  protected _onLinkPopoverKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      this._applyLink();
    } else if (e.key === 'Escape') {
      this._linkPopoverOpen = false;
      this._$richView?.focus();
    }
  };

  protected _dispatchChange(value: string) {
    this.dispatchEvent(
      new CustomEvent<{ value: string }>('rc-change', {
        bubbles: true,
        composed: true,
        detail: { value },
      }),
    );
  }

  protected _dispatchModeChange(mode: EditorMode) {
    this.dispatchEvent(
      new CustomEvent<{ mode: EditorMode }>('rc-mode-change', {
        bubbles: true,
        composed: true,
        detail: { mode },
      }),
    );
  }
}
