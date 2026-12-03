# Cyber Resilience Act

Regulation (EU) 2024/2847. It entered into force on 10 December 2024. The duty to report
actively exploited vulnerabilities and severe incidents (Art. 14) has applied to manufacturers
since 11 September 2026, through ENISA's Single Reporting Platform. Everything else, including
the essential requirements and CE marking, applies from 11 December 2027. Open-source software
stewards have their reporting duties from that date too.

## Who it covers

"Products with digital elements" placed on the EU market: software and hardware that people
install or run, plus the remote data processing those products cannot work without. In
practice that means npm packages, CLIs, desktop and mobile apps, firmware and libraries sold
or monetised in the EU.

The Commission's guidance of 27 July 2026 confirms what the Regulation's recitals say:

- A website or web app reached only through a browser is generally outside the CRA, unless it
  is the remote data processing of a product (the backend a mobile app needs to work, for
  example). It may still fall under NIS2.
- Free and open-source software is outside the CRA unless its publisher monetises it, for
  example by charging for it, requiring personal data for reasons other than security, or
  tying updates to payment. Taking donations does not by itself count.

euready decides scope from `package.json`: a package that is not `private` and has `bin`,
`main`, `exports` or `module` counts as distributed software, as does a project using
Electron, Tauri, React Native, Expo or Capacitor. Override with `--cra product` or
`--cra site` when it guesses wrong.

## What euready checks

| Check | Looks for | Legal basis |
| --- | --- | --- |
| `CRA-POLICY` | `SECURITY.md` in the root, `.github/` or `docs/`, and not GitHub's unfilled template | Annex I Part II(5): a coordinated vulnerability disclosure policy |
| `CRA-CONTACT` | An email address or reporting link in that file | Art. 13(17), Annex I Part II(6), Annex II(2): a single point of contact |
| `CRA-SUPPORT` | A supported-versions table or support end date in SECURITY.md or README.md | Art. 13(8), Annex II(7): at least five years unless the product is used for less |
| `CRA-SBOM` | An SBOM file, or a workflow that runs CycloneDX, SPDX or syft | Annex I Part II(1): at least the top-level dependencies, machine readable |
| `CRA-UPDATES` | Dependabot or Renovate configuration | Supports Annex I Part II(2): remediate vulnerabilities without delay |

These find the evidence a market surveillance authority would ask for first. They are not a
conformity assessment.

## Fixing

- `CRA-POLICY`, `CRA-CONTACT`, `CRA-SUPPORT`: copy `templates/SECURITY.md`. Ask the user for
  the reporting channel (GitHub private vulnerability reporting needs to be switched on in the
  repository settings, under Security) and the support period. Do not choose a support period
  for them. The CRA's floor is five years for products expected to be used that long.
- `CRA-SBOM`: add the step in `templates/sbom-release-step.yml` to the release workflow, so
  every release carries a CycloneDX SBOM. `npm sbom` (npm 10+) works too and needs no
  download.
- `CRA-UPDATES`: copy `templates/dependabot.yml` to `.github/dependabot.yml`. If the project
  already uses Renovate, leave it.

## Not checked

The risk assessment, technical documentation, secure-by-default configuration, the EU
declaration of conformity, CE marking, product classification (default, important, critical)
and the Art. 14 reporting process. Tell the user these exist if the product is in scope.

## Sources

- Regulation (EU) 2024/2847: https://eur-lex.europa.eu/eli/reg/2024/2847/oj
- Commission guidance on applying the CRA (27 July 2026, C(2026) 5252): https://digital-strategy.ec.europa.eu/en/library/commission-publishes-new-guidance-support-timely-cyber-resilience-act-implementation
- CRA reporting obligations: https://digital-strategy.ec.europa.eu/en/policies/cra-reporting
