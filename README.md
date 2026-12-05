# Bolti Khata

Build a polished, submission-ready hackathon web app named "Vernacular AI Khata" — tagline: "A zero-typing, conversational ledger for local Indian vendors, powered by WhatsApp and voice AI."

This is a product demo for Homingo Hack Days. Do NOT make it a generic finance dashboard or a Khatabook/Vyapar clone. The standout narrative is: local vendors speak naturally in Gujarati/Hindi/Hinglish with Indian shop slang; the system extracts a transaction, shows a clear review card, and only records it after explicit vendor confirmation. Also show two-way payment commitments and inventory transformation.

Design direction:
- Premium, warm, grounded Indian small-business product, not AI-generated generic SaaS.
- Preserve exact palette: warm ivory #F3EEE8, deep teal #17645F, coral #FF6845, card #FAF8F3, main text #202624, secondary #737B77.
- Strong typography, generous but purposeful layout, subtle paper/ledger motifs, refined iconography, crisp spacing, responsive desktop/tablet/mobile.
- Avoid excessive empty whitespace, gradients everywhere, glassmorphism, huge rounded cards, neon, random decorative charts.
- Motion should feel deliberate and visibly useful: staggered dashboard entrance, button press feedback, stateful voice recording pulse/waveform, processing → review → confirmed flow, modal/dropdown follow-through, gentle progress arcs. Respect prefers-reduced-motion and keep animations short and performant.
- Make the UI visually impressive in screenshot and live demo; include a compact "Demo mode" indicator so no one mistakes seeded sample data for real vendor data.

Core screens/navigation:
1. Overview dashboard: today's collections, outstanding udhaar, due today, recent activity, clear action to add by voice; compact business insights and due reminders. Seed realistic Indian shop demo data and label it sample/demo.
2. Voice Khata: large accessible mic button, recording state, live waveform (Web Speech API if browser supports it; graceful typed fallback), Gujarati/Hindi/Hinglish example phrases. Build a deterministic local parser for common demo phrases such as "Rameshbhai ne 2 peti tel 1800 udhaar" and "Sita ben e 500 jama karya"; never claim Gemini is connected. Show extracted customer, amount, type, item, date in editable preview. Require explicit Confirm to append to ledger; Cancel discards. Provide a few clickable sample phrases for reliable live demo.
3. Payment Ledger: searchable/filterable entries, customer, date, debit/credit, status, payment action, detail drawer/modal; functional local state.
4. Customers: customer list, balances, profile/history, explainable sample risk score and upcoming commitments; do not present score as credit/financial advice.
5. Inventory: stock list and a "Transform stock" workflow. Example garlic: raw 20 kg @ ₹80/kg transforms into peeled garlic 16 kg @ ₹170/kg plus garlic skin 3 kg @ ₹10/kg and 1 kg process loss. Explain quantities/yield and show a clear before/after result. This is a demo simulation; do not claim database transactions or real inventory accounting.
6. Reminder center: upcoming/overdue reminders with Gujarati/Hindi/English message previews and customer reply chips ("Paid", "Pay Friday", "Partial payment"). Simulate statuses locally and label as demo; do not send real WhatsApp messages.

Functional requirements:
- All nav routes and main buttons work; no dead buttons.
- Use local state and localStorage persistence for demo transactions, inventory changes, reminder statuses; seed sample data on first load only. Include Reset demo data in a clearly placed menu.
- Make data flows consistent between dashboard, ledger, customer balances and activity list.
- Use INR formatting, dates appropriate for India, sensible empty/loading/error states.
- Do not require API keys, external credentials, or paid integrations to run the demo.
- Keep implementation clean and TypeScript-safe. Check for build/runtime errors and fix them.
- Include a compelling short in-app demo guide or "Try the demo" flow that walks through voice phrase → review → confirm → ledger, then payment reply and garlic transformation.
- Do not falsely label simulated AI/WhatsApp/backend actions as live. Clearly show "Local demo" where appropriate.
- Prioritize a coherent, reliable end-to-end hackathon presentation over adding many incomplete features.
- Finish by reporting exactly what is implemented, what is simulated, and any limitations.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/1f08982d-a27c-4045-972e-6bf60ade3efa).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
