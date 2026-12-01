/*
 * RAGStudio web widget — the script customers paste on their own website.
 *
 * It adds a chat bubble to the page. Clicking the bubble opens the chat page
 * of this app, /w/<widgetKey>, inside an iframe.
 *
 * Paste before </body>:
 *   <script src="https://app.example.com/widget.js"
 *           data-ragstudio-token="<widgetKey>" async></script>
 *
 * Options, all optional:
 *   data-color="#111111"          bubble colour
 *   data-position="bottom-left"   default is bottom-right
 *   data-label="Chat with us"     button label for screen readers
 *
 * Plain JavaScript on purpose: it runs on someone else's website, so it adds
 * no library, no global name and no CSS file. Everything is inline styles and
 * one shadow-free container, so the host page's CSS cannot move it.
 */
(function () {
  "use strict";

  // document.currentScript is the <script> tag being run right now. It is how
  // the script finds its own token and its own origin, so one file serves
  // every customer and every environment.
  //
  // Falling back to a search by attribute, because a framework may move the
  // tag or add it from JavaScript: React 19 hoists <script async src> into
  // <head> itself, and currentScript is null for a module or a callback.
  var script =
    document.currentScript || document.querySelector("script[data-ragstudio-token]");
  if (!script) {
    console.warn("[ragstudio] widget: could not find its own <script> tag");
    return;
  }

  var token = script.getAttribute("data-ragstudio-token");
  if (!token) {
    console.warn("[ragstudio] widget: data-ragstudio-token is missing");
    return;
  }

  // The chat page lives on the same host as this script.
  var origin;
  try {
    origin = new URL(script.src, window.location.href).origin;
  } catch (error) {
    console.warn("[ragstudio] widget: could not read the script URL", error);
    return;
  }

  // Twice on one page would mean two bubbles over each other.
  if (window.__ragstudioWidget) return;
  window.__ragstudioWidget = true;

  var chatUrl = origin + "/w/" + encodeURIComponent(token);
  var color = script.getAttribute("data-color") || "#111111";
  var left = script.getAttribute("data-position") === "bottom-left";
  var label = script.getAttribute("data-label") || "Chat with us";
  var side = left ? "left" : "right";

  var open = false;

  var root = document.createElement("div");
  root.style.cssText =
    "position:fixed;bottom:20px;" +
    side +
    ":20px;z-index:2147483000;font-family:inherit;";

  // The panel is built on the first click, so a page nobody chats on never
  // loads the chat at all.
  var panel = null;
  var iframe = null;

  var button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label", label);
  button.setAttribute("aria-expanded", "false");
  button.style.cssText =
    "width:56px;height:56px;border:0;border-radius:9999px;cursor:pointer;" +
    "display:flex;align-items:center;justify-content:center;" +
    "box-shadow:0 8px 24px rgba(0,0,0,.18);background:" +
    color +
    ";color:" +
    inkOn(color) +
    ";padding:0;";
  button.innerHTML = bubbleIcon();

  /*
   * Black or white, whichever can be seen on `background`.
   *
   * The mark and the close cross are drawn in `currentColor`, so a light
   * primary colour would otherwise paint a white logo on a pale bubble.
   * Anything it cannot read falls back to white, which suits the dark default.
   */
  function inkOn(background) {
    var hex = String(background).trim().replace("#", "");
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    if (!/^[0-9a-f]{6}$/i.test(hex)) return "#ffffff";
    var r = parseInt(hex.slice(0, 2), 16);
    var g = parseInt(hex.slice(2, 4), 16);
    var b = parseInt(hex.slice(4, 6), 16);
    // Rec. 601 brightness, the same rule the app uses for its own buttons.
    return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#111111" : "#ffffff";
  }

  // How long the panel takes to appear and disappear.
  var MOTION_MS = 180;
  // Set while the panel is fading out, so re-opening cancels the hide.
  var hideTimer = null;

  /** False when this visitor asked their system for less movement. */
  function wantsMotion() {
    try {
      return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (error) {
      // An old browser with no matchMedia: animate, as it always did.
      return true;
    }
  }

  function panelSize() {
    // On a phone the panel fills the screen apart from a small margin.
    var narrow = window.innerWidth < 480;
    return narrow
      ? {
          width: window.innerWidth - 24 + "px",
          height: window.innerHeight - 104 + "px",
        }
      : { width: "400px", height: "600px" };
  }

  function buildPanel() {
    panel = document.createElement("div");
    var size = panelSize();
    panel.style.cssText =
      "position:absolute;bottom:72px;" +
      side +
      ":0;width:" +
      size.width +
      ";height:" +
      size.height +
      ";border-radius:16px;overflow:hidden;background:#fff;" +
      "box-shadow:0 16px 48px rgba(0,0,0,.24);display:none;" +
      // The closed state the opening animation starts from: a little lower,
      // a little smaller and clear. It grows out of the bubble's corner.
      "opacity:0;transform:translateY(8px) scale(.96);" +
      "transform-origin:bottom " +
      side +
      ";will-change:opacity,transform;";

    iframe = document.createElement("iframe");
    iframe.src = chatUrl;
    iframe.title = label;
    iframe.setAttribute("allow", "clipboard-write; microphone");
    iframe.style.cssText = "width:100%;height:100%;border:0;display:block;";

    panel.appendChild(iframe);
    root.appendChild(panel);
  }

  function setOpen(next) {
    open = next;
    if (open && !panel) buildPanel();

    if (panel) {
      var size = panelSize();
      panel.style.width = size.width;
      panel.style.height = size.height;

      // Opening again while it is still fading out: keep the panel.
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }

      var motion = wantsMotion();
      panel.style.transition = motion
        ? "opacity " +
          MOTION_MS +
          "ms ease, transform " +
          MOTION_MS +
          "ms cubic-bezier(.2,.8,.3,1)"
        : "none";

      if (open) {
        panel.style.display = "block";
        // Reading a layout value puts the start state in a frame of its own.
        // Without it the browser applies both styles at once and the panel
        // simply appears, with no animation.
        void panel.offsetHeight;
        panel.style.opacity = "1";
        panel.style.transform = "none";
      } else {
        panel.style.opacity = "0";
        panel.style.transform = "translateY(8px) scale(.96)";
        // Stays in the page until the fade ends, then leaves it, so a closed
        // panel can never be reached with the Tab key.
        hideTimer = setTimeout(
          function () {
            panel.style.display = "none";
            hideTimer = null;
          },
          motion ? MOTION_MS : 0,
        );
      }
    }

    button.setAttribute("aria-expanded", open ? "true" : "false");
    button.innerHTML = open ? closeIcon() : bubbleIcon();
  }

  button.addEventListener("click", function () {
    setOpen(!open);
  });

  // The chat page's own close button asks the host page to hide the panel
  // (see CloseButton in widget-chat-view.tsx). Only our own iframe is heard.
  window.addEventListener("message", function (event) {
    if (event.origin !== origin) return;
    if (!event.data || event.data.type !== "ragstudio:widget:close") return;
    setOpen(false);
  });

  // Escape closes it, the way a dialog does.
  window.addEventListener("keydown", function (event) {
    if (open && event.key === "Escape") setOpen(false);
  });

  window.addEventListener("resize", function () {
    if (open) setOpen(true);
  });

  root.appendChild(button);

  function mount() {
    document.body.appendChild(root);
  }

  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);

  /*
   * The RAGStudio mark, drawn inline.
   *
   * Inline SVG on purpose, not an <img> from our server: this runs on someone
   * else's website, and a strict `img-src` policy there would block a
   * cross-origin image and leave an empty bubble. Markup in the page is not
   * subject to img-src, so the mark always shows. It takes `currentColor`, so
   * the button's own colour decides whether it is drawn light or dark.
   */
  function bubbleIcon() {
    return (
      '<svg width="26" height="30" viewBox="0 0 348 407" ' +
      'fill="currentColor" aria-hidden="true">' +
      '<path fill-rule="evenodd" d="M259.5 167 L267.5 174.0 L275.5 188.0 L283.5 210.0 L284.5 217.0 L288.5 225.0 L292.5 244.0 L296.5 252.0 L298.5 276.0 L295.5 286.0 L287.5 297.0 L276 306.5 L247 321.5 L202 337.5 L158 350.5 L129 355.5 L104 355.5 L95 353.5 L86 348.5 L77.5 339 L67.5 318 L63.5 301 L59.5 293 L55.5 273 L51.5 265 L49.5 239 L50.5 234 L58.5 221 L72.0 209.5 L96.0 196.5 L136.0 181.5 L152.0 177.5 L163.0 172.5 L180.0 169.5 L188.0 165.5 L209.0 161.5 L238.0 160.5 L248.0 161.5ZM286.5 141 L295.5 155.0 L302.0 170.5 L321.0 171.5 L327.0 174.5 L331.5 180.0 L338.5 197.0 L344.5 221.0 L347.5 227.0 L347.5 239.0 L345.5 243.0 L339 250.5 L331 254.5 L327.5 259.0 L331.5 274.0 L331.5 302.0 L326.5 319.0 L315.5 337.0 L296 355.5 L281 365.5 L246 382.5 L201 397.5 L164 405.5 L116 406.5 L95 401.5 L77 391.5 L61.5 376 L45 344.5 L26 344.5 L15.5 335 L8.5 318 L3.5 297 L0.5 291 L-0.5 278 L3.5 270 L19.5 258 L15.5 239 L15.5 217 L19.5 201 L25.5 188 L37.5 172 L50.0 160.5 L71.5 146 L71.5 127 L76.5 119 L86.0 111.5 L110.5 99 L111.5 93 L108.5 82 L96.5 72 L91.5 60 L92.5 51 L101.0 40.5 L107.0 37.5 L118.0 37.5 L129.5 45.0 L133.5 56.0 L132.5 66.0 L130.5 69.0 L130.5 77.0 L132.5 85.0 L137.0 90.5 L157.0 87.5 L175.0 87.5 L182.0 89.5 L189.5 96.0 L193.5 105.0 L197.0 108.5 L220.0 107.5 L251.0 113.5 L272.0 125.5ZM139.5 266 L147.5 289.0 L149.5 300.0 L147.5 307.0 L143 312.5 L130 313.5 L124.5 308 L119.5 298 L116.5 283 L112.5 275 L108.5 258 L104.5 249 L104.5 242 L106.5 238 L113.0 232.5 L120.0 231.5 L126.0 233.5 L132.5 242.0ZM239 20.5 L239.5 11 L237.5 3 L240.0 -0.5 L243.5 1.0 L249.5 13.0 L255.0 18.5 L259.0 20.5 L268.0 20.5 L274.0 18.5 L278.5 20.0 L278.5 23.0 L266 31.5 L260.5 38.0 L260.5 60.0 L259 61.5 L254.5 58 L250.5 49 L244 42.5 L221 42.5 L218.5 40 L221.0 36.5 L234.0 29.5 L238.5 24ZM199 211.5 L199.5 209 L207.0 202.5 L217.0 202.5 L224.5 210.0 L232.5 237.0 L235.5 242.0 L239.5 260.0 L243.5 268.0 L243.5 273.0 L236 283.5 L225 284.5 L217.5 279 L199.5 226Z"/>' +
      "</svg>"
    );
  }

  function closeIcon() {
    return (
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>' +
      "</svg>"
    );
  }
})();
