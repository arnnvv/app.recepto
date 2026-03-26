/**
 * Shared utility for parsing intent summary text (Handlebars + Markdown + DOMPurify + link enrichment).
 * Used consistently across Summary, IntentSummary, ProspectsDetails, OutboxDetailDrawer.
 */

import { marked } from "marked";
import DOMPurify from "dompurify";
import Handlebars from "handlebars";
import LinkedinIcon from "@assets/icons/new/linkedin-dark-gray.svg";

const INTENT_SUMMARY_LINK_CLASS = "intent-summary-link";
const INTENT_SUMMARY_LINK_ICON_CLASS = "intent-summary-link-icon";
const INTENT_SUMMARY_LINK_ICON_IMG_CLASS = "intent-summary-link-icon-img";
const INTENT_SUMMARY_LINK_ICON_SVG_CLASS = "intent-summary-link-icon-svg";

const DOMPURIFY_CONFIG = {
  ADD_ATTR: ["data-label", "target", "rel"],
  ALLOWED_TAGS: ["span", "p", "strong", "em", "br", "ul", "ol", "li", "a", "div", "h1", "h2", "h3", "h4", "h5", "h6"],
  ALLOWED_ATTR: ["href", "target", "rel", "class", "data-label"],
};

function createGlobeIconSvg(): SVGSVGElement {
  const iconSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  iconSvg.setAttribute("width", "14");
  iconSvg.setAttribute("height", "14");
  iconSvg.setAttribute("viewBox", "0 0 24 24");
  iconSvg.setAttribute("fill", "none");
  iconSvg.setAttribute("stroke", "currentColor");
  iconSvg.setAttribute("stroke-width", "2");
  iconSvg.setAttribute("stroke-linecap", "round");
  iconSvg.setAttribute("stroke-linejoin", "round");
  iconSvg.setAttribute("class", INTENT_SUMMARY_LINK_ICON_SVG_CLASS);

  const circle1 = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  circle1.setAttribute("cx", "12");
  circle1.setAttribute("cy", "12");
  circle1.setAttribute("r", "10");

  const path1 = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path1.setAttribute("d", "M2 12h20");

  const path2 = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path2.setAttribute("d", "M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z");

  iconSvg.appendChild(circle1);
  iconSvg.appendChild(path1);
  iconSvg.appendChild(path2);
  return iconSvg;
}

/**
 * Parses intent summary text: compiles Handlebars, converts Markdown to HTML, sanitizes,
 * and enriches links with icons and display text.
 */
export function parseIntentSummary(text: string, leadParameters?: Record<string, string> | null): string {
  if (!text) return "";

  let parsedMessage = text;

  if (text.includes("{{")) {
    try {
      const template = Handlebars.compile(text);
      parsedMessage = template(leadParameters ?? {});
    } catch (error) {
      console.error("Failed to compile intent summary template:", error);
    }
  }

  let parsedHtmlContent = parsedMessage;

  try {
    parsedHtmlContent = marked(parsedMessage, { breaks: true, gfm: true }) as string;
  } catch (error) {
    console.error("Failed to parse intent summary markdown:", error);
  }

  const sanitizedHtml = DOMPurify.sanitize(parsedHtmlContent, DOMPURIFY_CONFIG);

  const tempDiv = document.createElement("div");
  tempDiv.innerHTML = sanitizedHtml;
  const links = tempDiv.querySelectorAll("a");

  links.forEach((link) => {
    link.setAttribute("target", "_blank");
    link.setAttribute("rel", "noopener noreferrer");
    link.classList.add(INTENT_SUMMARY_LINK_CLASS);

    const href = link.getAttribute("href") || "";
    const linkText = link.textContent || "";
    const isLinkedIn = href.includes("linkedin.com");

    let displayText = linkText;
    const wwwIndex = displayText.toLowerCase().indexOf("www.");
    if (wwwIndex !== -1) {
      displayText = displayText.substring(wwwIndex + 4);
    } else {
      try {
        const url = new URL(href.startsWith("http") ? href : `https://${href}`);
        displayText = url.hostname.replace(/^www\./i, "");
      } catch {
        displayText = linkText;
      }
    }

    if (isLinkedIn) {
      displayText = displayText.replace(/^linkedin\.com\/?/i, "");
    }

    const iconWrapper = document.createElement("span");
    iconWrapper.className = INTENT_SUMMARY_LINK_ICON_CLASS;

    if (isLinkedIn) {
      const iconImg = document.createElement("img");
      iconImg.src = LinkedinIcon;
      iconImg.alt = "LinkedIn";
      iconImg.className = INTENT_SUMMARY_LINK_ICON_IMG_CLASS;
      iconWrapper.appendChild(iconImg);
    } else {
      iconWrapper.appendChild(createGlobeIconSvg());
    }

    link.textContent = displayText;
    link.parentNode?.insertBefore(iconWrapper, link);
  });

  return tempDiv.innerHTML;
}
