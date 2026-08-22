package com.saidelhabhab.productservice.util;

import org.owasp.html.HtmlPolicyBuilder;
import org.owasp.html.PolicyFactory;
import org.springframework.stereotype.Component;

/**
 * Sanitizes rich-text product descriptions (and derives the plain-text
 * meta description) so nothing user-authored ever reaches the database — or
 * a shopper's browser — unsanitized. Applied server-side in
 * ProductService.create()/update(), before the value ever touches the
 * entity, so every consumer of Product.description (this API, any future
 * one, exports, etc.) gets already-safe HTML — never re-sanitizing on read.
 * <p>
 * The allowlist below is intentionally exactly as wide as what the admin
 * rich-text editor can produce (see frontend
 * shared/components/rich-text-editor/rich-text-editor.component.ts) and no
 * wider: {@code <script>}, {@code <style>}, {@code <iframe>}, event-handler
 * ("on*") attributes, and {@code javascript:} URLs are never reachable
 * regardless of what a request sends. Deliberately never allows
 * {@code <noscript>} or {@code <style>} elements — the combination that
 * CVE-2025-66021 (this same library) showed could be turned into an XSS
 * vector.
 */
@Component
public class ProductDescriptionSanitizer {

    private static final PolicyFactory RICH_TEXT_POLICY = new HtmlPolicyBuilder()
            .allowElements(
                    "p", "br", "span",
                    "strong", "em", "u", "s",
                    "h1", "h2", "h3", "h4", "h5", "h6",
                    "ol", "ul", "li",
                    "blockquote",
                    "a", "img"
            )
            // color / background-color / font-size / text-align — all
            // rendered by the editor as inline style="..." on <span>/<p>/<hN>,
            // never as CSS classes, so no separate stylesheet is needed
            // wherever the saved HTML is later rendered.
            .allowStyling()
            // href on <a>, src on <img> — restricted to http/https/mailto,
            // never javascript:.
            .allowStandardUrlProtocols()
            .allowAttributes("href").onElements("a")
            .requireRelNofollowOnLinks()
            .allowAttributes("src", "alt").onElements("img")
            .toFactory();

    // Strips every tag, keeping only text content — used to derive the
    // plain-text auto meta description from the rich HTML body (a <meta
    // name="description"> tag must never contain markup).
    private static final PolicyFactory PLAIN_TEXT_POLICY = new HtmlPolicyBuilder().toFactory();

    public String sanitize(String html) {
        if (html == null) {
            return null;
        }
        return RICH_TEXT_POLICY.sanitize(html);
    }

    public String toPlainText(String html) {
        if (html == null) {
            return null;
        }
        return PLAIN_TEXT_POLICY.sanitize(html);
    }
}
