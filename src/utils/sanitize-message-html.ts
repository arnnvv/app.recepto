import DOMPurify from "dompurify";

/**
 * Cleans HTML content: removes empty spacer divs, normalizes inline styles,
 * and preserves tables, images, and other rich structures.
 */
export function cleanHtmlContent(html: string): string {
  if (!html) return "";

  const tempDiv = document.createElement("div");
  tempDiv.innerHTML = html;

  const emptyDivs = tempDiv.querySelectorAll("div");
  emptyDivs.forEach((div) => {
    const textContent = div.textContent?.trim() || "";
    const children = div.children;
    if (
      (textContent === "" && children.length === 0) ||
      (children.length === 1 && children[0].tagName === "BR" && textContent === "")
    ) {
      const style = div.getAttribute("style") || "";
      if (
        style.includes("background-color") ||
        style.includes("padding") ||
        style.includes("margin") ||
        style.includes("height: 0") ||
        style.includes("line-height: 0") ||
        style.includes("font-size: 0")
      ) {
        div.remove();
      }
    }
  });

  const brTags = tempDiv.querySelectorAll("br");
  brTags.forEach((br) => {
    const style = br.getAttribute("style") || "";
    if (style && (style.includes("font-size: 0") || style.includes("line-height: 0") || style.includes("height: 0"))) {
      br.remove();
    }
  });

  const allStyledElements = tempDiv.querySelectorAll("[style]");
  allStyledElements.forEach((el) => {
    const style = el.getAttribute("style") || "";
    if (!style) return;

    const cleanedStyle = style
      .split(";")
      .map((prop) => prop.trim())
      .filter((prop) => {
        if (!prop) return false;
        const lowerProp = prop.toLowerCase();
        if (
          lowerProp.includes("font-style:") ||
          lowerProp.includes("font-weight:") ||
          lowerProp.includes("font-family:") ||
          lowerProp.includes("font-size:") ||
          lowerProp.includes("-ms-text-size-adjust:")
        ) {
          return false;
        }
        if (
          lowerProp.includes("background-color:") &&
          (lowerProp.includes("rgb(255, 255, 255)") ||
            lowerProp.includes("#ffffff") ||
            lowerProp.includes("#fff") ||
            lowerProp.includes("white"))
        ) {
          return false;
        }
        if (lowerProp.includes("text-align:") && el.tagName !== "TD" && el.tagName !== "TH") {
          return false;
        }
        if (lowerProp.includes("color:") && el.tagName !== "SPAN" && el.tagName !== "A") {
          return false;
        }
        return true;
      })
      .join("; ");

    if (cleanedStyle) {
      el.setAttribute("style", cleanedStyle);
    } else {
      el.removeAttribute("style");
    }
  });

  const fontTags = tempDiv.querySelectorAll("font");
  fontTags.forEach((font) => {
    const parent = font.parentNode;
    if (parent) {
      while (font.firstChild) {
        parent.insertBefore(font.firstChild, font);
      }
      parent.removeChild(font);
    }
  });

  return tempDiv.innerHTML;
}

const MESSAGE_BODY_SANITIZE_CONFIG = {
  ALLOWED_TAGS: [
    "p",
    "br",
    "div",
    "span",
    "strong",
    "em",
    "b",
    "i",
    "u",
    "a",
    "ul",
    "ol",
    "li",
    "table",
    "tbody",
    "thead",
    "tfoot",
    "tr",
    "td",
    "th",
    "img",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "pre",
    "code",
    "blockquote",
  ],
  ALLOWED_ATTR: [
    "href",
    "target",
    "rel",
    "src",
    "alt",
    "width",
    "height",
    "style",
    "class",
    "border",
    "cellpadding",
    "cellspacing",
    "colspan",
    "rowspan",
    "align",
    "valign",
    "bgcolor",
  ],
  ALLOW_DATA_ATTR: false,
};

/**
 * Sanitizes message body for safe HTML display.
 * - Plain text: newlines are converted to <br />.
 * - HTML (e.g. contains tables): newline conversion is skipped to preserve structure.
 */
export function sanitizeMessageBodyHtml(raw: string): string {
  if (!raw) return "";
  const isHtml = /<(?:table|div|p|thead|tbody|tfoot|tr|td|th)[\s>]/i.test(raw);
  const withBreaks = isHtml ? raw : raw.replace(/\n\n+/g, "<br /><br />").replace(/\n/g, "<br />");
  return String(DOMPurify.sanitize(cleanHtmlContent(withBreaks), MESSAGE_BODY_SANITIZE_CONFIG));
}
