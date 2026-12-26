# NZ GST 15% & Prov Tax

Offline New Zealand IRD tax calculator for sole traders, freelancers, and small businesses:
- **15% GST Calculator**: Instant `3/23` GST extraction (`Incl. → Excl.`) and `+15%` addition (`Excl. → Incl.`), plus a **12-month taxable turnover tracker** against the compulsory **$60,000** NZ GST registration threshold (GST Act 1985 s 51).
- **IRD Provisional Tax Calculator**: Checks whether prior year Residual Income Tax (RIT) exceeds the **$5,000** threshold, calculates the **Standard Option (+5% uplift)** (or optional +10% prior-2-year fallback inside Help), splits instalments across standard **31 March balance date** schedules (**28 Aug / 15 Jan / 7 May**, or **28 Oct / 7 May** for 6-monthly GST filers) with exact cent reconciliation, and notes the **$60,000 RIT UOMI safe harbour**.

> **Disclaimer**: Local offline estimate only (NZ IRD 2025–2026 rules). Not official legal, tax, or financial advice. Verify figures in myIR or with your accountant.

- [Official Website](https://peterkuo.github.io/nz-gst-provisional/) *(pending GH publication)*
- [TaiOne Web Apps Directory](https://peterkuo.github.io/webApps/)

## Privacy and Page Views

All inputs and preferences are saved strictly in your browser (`localStorage` only) and never leave your device.

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/nz-gst-provisional/`. The request uses a fixed title and a random cache buster, excluding URL parameters, fragments, user input, and calculator actions. Local previews, offline launches, and downloaded HTML files skip counting.

## Updates and Offline Use

Browser tabs check for a new release when opened or reloaded. An installed app keeps a separate cached copy; use **? → Check for updates and install** inside the installed app to upgrade it.

To keep a fixed snapshot, press Ctrl+S, ⌘S, or **? → Download offline HTML** to save `nz-gst-provisional.html`.

For iPhone and iPad, use Safari's Share menu → **Add to Home Screen**. For Android, open Chrome's menu → **Install** or **Add to Home screen**.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and License

Written under the pen name **TaiOne** (sounds like Taiwan).

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
