# European Accessibility Act

Directive (EU) 2019/882. Each member state wrote it into its own law (BaFG in Austria, BFSG
in Germany, and so on), and those laws have applied since 28 June 2025.

## Who it covers

Services sold to consumers: e-commerce, consumer banking, e-books, electronic communications,
parts of passenger transport (websites, apps, e-tickets), and access to audiovisual media.
Products such as computers, phones, e-readers and self-service terminals are covered too, but
euready only looks at websites.

Two common reasons it does not apply:

- The service is business to business only. If a private person can complete an order, treat
  it as a consumer service.
- The provider is a microenterprise: fewer than 10 people and an annual turnover or balance
  sheet of at most €2 million. Microenterprises providing services are exempt. Products made by
  microenterprises are not exempt.

National laws can go further than the Directive, and public-sector sites fall under a
different law (the Web Accessibility Directive).

## What euready checks

`EAA-WCAG` runs [eaa-kit](https://github.com/likeBloodMoon/eaa-kit) on the built site
and reports each failing axe-core rule. EN 301 549, the European standard most often used to
show conformity, maps web content to WCAG 2.1 AA; eaa-kit tests against WCAG 2.2 AA, which
contains it. Critical and serious impacts are errors, the rest warnings.

`EAA-STATEMENT` looks for a page, or a link to one, whose name is an accessibility statement
in one of the EU languages (`/accessibility`, `/barrierefreiheit`, `/accessibilite`,
`/toegankelijkheid`, `/akadalymentesseg`, ...). Annex V asks service providers to publish how
the service meets the accessibility requirements; a statement page is how most sites do it.

## Fixing

- WCAG findings: run `npx eaa-kit audit` for the full report. Each finding names the element,
  who it blocks, and the corrected markup in the project's framework. Fix the shared component
  (header, button, form field) once, not each page.
- Statement: `npx eaa-kit statement` writes one for fifteen countries, in the country's
  language and English, naming the national law and the authority. Ask the user which country
  they are based in. Link the page from the footer of every page.

## Not checked

Automated tests find a minority of accessibility barriers. Keyboard use, screen reader
announcements, meaningful alt text, captions and plain-language content need a person.
`npx eaa-kit checklist` lists what to review by hand. Tell the user this whenever the WCAG
check passes.

## Sources

- Directive (EU) 2019/882, Art. 2, 4, 13 and Annex V: https://eur-lex.europa.eu/eli/dir/2019/882/oj
- Your Europe, accessibility requirements for businesses: https://europa.eu/youreurope/business/selling-in-eu/selling-goods-services/accessibility/index_en.htm
