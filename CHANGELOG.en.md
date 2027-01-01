# What's new in RigTrack

English translation of `CHANGELOG.md`, shown in the app when the language is English. Versions without a translation
are shown in Slovak.

## What's new

### 14.21

- **Costs and profit in quotes.** For equipment hired from another company, enter what you pay and the app shows what you
  keep from the job. It calculates without VAT and warns you when an item has no cost. The client does not see it.

### 14.20

- **Tidy up purchased equipment.** In Orders, go through the equipment you bought item by item and confirm whether you
  have it, have less of it, no longer have it or it was not for you. The app shows the purchases and the pieces on a credit
  note. You can undo the last choice and continue any time later, on another device too.

### 14.19

- **Barcode labels.** On the QR label page for equipment and cases you can switch between QR code and Barcode. The app
  creates a short code and assigns it right away, so the scanner recognises it. Useful for readers that cannot read QR.

### 14.18

- **Assigning codes in bulk.** In Equipment, Assign codes lets you pick several kinds of gear, for example cables, and
  assign tags or barcodes to them one after another. Move to the next kind with the arrow or by scanning its QR label.
- **Gear from another company in a quote.** Add hired gear to the price, by hand or from the event. The client does not
  see the supplier in the quote. When you create an event from the quote, the hired gear is added there too.
- **Fix:** when the camera did not start, the button for taking a photo of a QR code was invisible in light mode.

### 14.17

- **Barcodes and RFID tags.** Assign a code or tag that is already on the equipment, a single piece or a case. The
  scanner then recognises it just like a QR label when searching, packing, moving, doing a stocktake or in the warehouse.
- **Scanning with a reader.** A barcode or RFID reader that types like a keyboard works as soon as the scanner opens.
  The camera reads QR codes and barcodes, and you can type a code too. A phone alone cannot read RFID tags, you need a reader.
- **Serial numbers.** The scanner also finds equipment by its serial or inventory number if only one item has it.

### 14.16

- **Several invoices and credit notes at once.** Drag several Thomann PDF invoices or a whole folder into a new order.
  The list shows what is ready, what needs a check and what is already in your orders. The selected documents are saved
  together and each credit note is added to its invoice.
- **Credit notes on purchases.** Add a credit note to an order from a PDF or by hand. The cost of the purchase goes down
  by the refunded amount; equipment quantities stay the same.
- **It was not for us.** With Edit you can mark a whole purchase or a single item as not bought for the company, even
  months later. Its gear leaves your equipment, the amount no longer counts towards your costs and the purchase keeps a
  note of who edited it and when. A mistake can be undone.
- **Who it was bought for.** Choose a company member, a company or a person from contacts, or type a name. A company from
  contacts also shows the purchases made for it on its own page.
- **Purchase statistics by year:** how much you spent, which shop you bought from most, what shipping cost, how much came
  back through credit notes and how much discounts saved. A summary is also in Statistics and in the yearly report.
  Clicking a number opens the purchases behind it.
- The order list can be filtered by shop, shipping, credit note and discount. Active filters stay visible when the panel
  is closed.
- Fixes: invoice import no longer skips any line, and the total matches the document to the cent even with a discount.
  Buying more pieces of numbered equipment raises its quantity. Self-hosted installs (NAS) now load the PDF reader.
- Database: migrations 0230 and 0231.

### 14.15

- **A company can no longer delete a person's own gear completely.** When an admin or CEO deletes equipment or a case
  that belongs to a team member, it disappears only from that company. The owner keeps it in My equipment and can add
  it to any of their companies or remove it for good.
- The same applies when the owner is changed, the person's card is deleted, the person leaves the company or the whole
  company is closed.
- Fix: deleting your own account no longer fails for people who have added equipment or a case to a company.
- Database: migration 0229.

### 14.14

- **Gear hired from another company, right on the event.** Events have a new Hired from other companies part: from
  whom, what, how many pieces and optionally the price, which is added to the event costs. When your own gear is not
  enough, a button next to the warning fills in the missing pieces.
- Hired items appear in the pack list, the return check, the printed sheet and the contract. After the event you tick
  off that they went back to the supplier.
- Fix: on phones, buttons no longer overlap section headings.
- Database: migration 0228.

### 14.13

- **Availability by day.** Equipment has a new Availability button: a table shows how many pieces are free on each day
  (2, 4 or 8 weeks), based on events, loans and service. Missing pieces are red, and clicking a number shows where the
  gear is.
- Database: migration 0227.

### 14.12

- **Discounts for longer rentals.** A company sets its steps in Settings, for example 10% from 3 days. The discount is
  filled in by the number of days into new loans, quote lines and the quick quote, and can be overridden. Changing the
  steps later does not change saved documents.
- **Invoice for items that did not come back.** One button on a loan or on the event return opens a prefilled invoice
  with the customer's details and purchase prices, where they are filled in. From a loan it lists everything lent
  (delete what came back), from an event only what is missing. It has no VAT as compensation for damage – check that
  with your accountant.
- Fix: the quote editor no longer stretches sideways on phones.
- Database: migration 0226.

### 14.11

- **Choose the language on first open.** Visitors who are not signed in and have not chosen a language yet are asked
  whether they want Slovak or English. The choice is remembered in the browser (even if optional storage is rejected)
  and saved to the account after signing in. Link pages for clients don't ask.

### 14.10

- **English screenshots.** The English home page and README now show the app in English, with sample data.
- Fix: **DJ gigs in the month calendar** appeared twice on the first day and as a regular event on the following
  days. Now they appear once per day, in the DJ colour.
- Fix: in English, deck names in the stage calculator, device types in the signal flow, the audience on the stage
  plot, shelf numbering and a few other labels are now translated.

### 14.9

- Fix: **Protection against flooding.** Sending the same answer to an invitation again no longer creates more
  notifications, one invitation sends at most 10 of them, and at most 10 bug reports per hour can be sent.
- Database: migration 0225. The more precise password-guessing lockout takes effect once the `login` function is
  deployed again.

### 14.8

- Fix: **Stricter access between companies.** Only the owner can really link their own equipment into another company,
  and an administrator can create a card with a person's account only for a member of their company.
- Fix: **After leaving a company** a person no longer sees or edits their former card, and their profile and equipment
  changes are no longer carried between companies.
- Database: migration 0224. If you upgrade with `supabase/update-all.sql`, run it again – the previous version of the
  file restored old rules during migration (including the two-factor requirement).

### 14.7

- **Only what you have free**: the input list does not let you choose a microphone or stand once all its pieces are
  used. In the table the extra fields are marked red and the list is not saved with them; a borrowed microphone can be
  typed as text.
- **Stand type**: for equipment of the type “Microphone stand” you choose tall, short or clip. If you have no short
  stand, it cannot be chosen in the input list. A company with no stands recorded is not limited.

### 14.6

- **Input list as a table**: the **Edit as a table** button opens all channels at once – you type straight into the
  fields, Enter and the arrows move like in Excel and everything is saved with one button. Outputs and the DMX patch
  can be edited the same way.
- **Paste from Excel and Google Sheets**: copied cells are pasted with Ctrl+V. A row with column names (for example
  Ch, Instrument, Mic) is recognised, and microphones and lights from your equipment are matched by name.
- **Sized like the desk**: in the table choose a desk from your equipment or a channel count and that many rows open.
  A desk added to the event is picked automatically and empty rows are not saved.
- **A microphone that is not in your equipment** (borrowed, the band's own) can be typed as text and shows in the list,
  in print, in the CSV and on the shared page.
- Database: migration 0223.

### 14.5

- **English throughout the app**: texts that stayed in Slovak in the English version are now translated – messages,
  sentences built from several parts, day and month names, the pay statement, sold equipment and the list of presets.
- **Link pages follow the recipient's language**: a shared document (stage plot, input list, RF plan…) and a rental
  request for a supplier are shown in English when the recipient's browser is set to English. Offers, contracts,
  invoices and other printed documents stay in Slovak.
- **English README** on GitHub, with the Slovak version in README.sk.md.

### 14.4

- **Christmas greeting**: from 20 to 26 December the app wishes you happy holidays when you open it, once per
  Christmas on each device, every year.

### 14.3

- **Edit several equipment items at once**: **Edit several at once** in Equipment adds checkboxes and changes the
  category, location or owner of everything selected in one step. Combined with filters you can, for example, select
  everything from one storage.
- **Next edition of an event without a template**: name a new event like the last one, tick the box and the gear and
  crew from last time are added after saving.

### 14.2

- **Less space taken at the top on mobile**: notices (profile, devices, two-factor sign-in) show only their title and the
  details are one tap away, so the page content starts higher.
- Fix: after tapping a link the new page opens at the top instead of being scrolled to where you were on the previous one.
  The back button behaves as before.

### 14.1

- **Clicking a number in the statistics shows exactly that**: **Cables** opens Equipment with cables only, "Equipment
  units (without cables)" without them, "In service" only what is in service, "Empty cases" only the empty ones and "My
  overdue tasks" only the overdue tasks. On the Statistics page you can also click a status, category, cable connector or
  a single item.
- **Equipment filters no longer cover the list**: the filter panel stays closed and active filters are shown as chips
  that you remove with one tap.
- **New filters**: "Equipment without cables" and, for cables, **Connector**. While filtering, the total number of pieces
  (and metres for cables) is shown under the heading.

### 14.0

- **Export for Shure Wireless Workbench**: the **WWB** button in the RF plan downloads the frequencies as a text file that
  you can import into an Inclusion Group in WWB. This import does not carry channel names.
- **Equipment database**: weights added for the Shure SM58 and Beta 58A, and new entries for the QSC K12.2 and KS118
  speakers.
- **Privacy policy** now states that the encrypted daily database backups are kept on GitHub for 14 days.

### 13.19

- **Who sees the review links**: in Settings → Client ratings the admin chooses whether the links to Google, Facebook and
  your website are shown to **every client** (default), or only to those who gave **4–5 stars**. Google prohibits
  deliberately asking only satisfied customers for reviews.
- **Client pages in English**: the rating page, the crew invitation and the client overview page are shown in English
  when the browser is set to English. Offers and contracts stay in Slovak.
- **Client names and contacts are erased**: at the latest 24 months after a rating, the name, company and contact are
  erased automatically, including from notifications; the stars and the text stay.
- Fix: when a signed-in user opens a client link (for example the rating page), the page no longer gets stuck on “Loading…”.
- Database: migrations 0220 and 0221.

### 13.18

- **Delete a client's rating**: the admin (and CEO) has a **Delete rating** button on the rating card of an event. It is
  deleted for good, the old link stops working and a new one can be sent. The history keeps who deleted it.
- **The client can edit the rating** through the same link for 30 days. The event then shows "edited" with the date and
  those who edit events are notified. The company cannot rewrite the client's text.
- **Who rated**: the client enters a name, an e-mail or phone and optionally a company. The name and company are shown
  with the rating, the contact is visible only to those who edit events.
- **A review elsewhere too**: after sending, the client sees that they can also leave a review on Google, Facebook or
  your website (only what you have set) – they write a new one or copy their text with the **Kopírovať text** button.
- **Security**: the rating link can no longer be read from the database by everyone who sees events, only by those who
  edit them. The privacy policy is updated.

### 13.17

- **Equipment on DHCP is skipped when assigning IPs**: a device set to DHCP ("DHCP" in the equipment form) gets no
  fixed address – the router assigns one. In the proposal each item can be ticked as **DHCP**; saving marks it so instead
  of assigning an IP.

### 13.16

- **Demo updated with 12.18–13.15**: the sample company has a light with two hour counters and readings, tracked firmware
  with a unit behind, MAC and IP addresses with custom network rules, case loading rules and loading order, an X32 console
  setup with a stagebox, a power distribution sheet (Socapex on the roof, a small distro at FOH) and an item that did not
  work at a past event waiting for a check. Existing sample companies were updated automatically.
- **DHCP warning in IP rules**: when a rule's range overlaps the addresses handed out by the router, the network rules say
  so – those addresses are skipped when assigning.

### 13.15

- **Assign IPs by rules** (Networks → IP table): equipment without an IP gets the first free address from the range for
  its type – by default consoles .10–.19, sound .20–.49, wireless .50–.69, DJ .70–.89, other .90–.99, lighting .100–.199,
  video .200–.229, IT .230–.249. Used addresses, the router and the DHCP range are skipped, existing IPs never change and
  nothing is saved until you confirm the proposal.
- **Network rules**: for each network the company can adjust the ranges, equipment type and name words
  (e.g. console|mix); without its own rules the defaults apply.

### 13.14

- **Serial number from label**: a button next to the equipment serial number and each unit photographs the label and fills in
  the value after “S/N”, “Serial No.” and similar (or from a barcode). Without such a label nothing is guessed.
- **Hours from a display photo**: when recording a counter, photograph the display (e.g. “Lamp hours 1234”) and RigTrack
  offers the numbers it found – you always pick one. A lower reading than the last one is still flagged.
- The photo is read entirely on the device and is never uploaded or stored. Segment LED displays read less reliably.

### 13.13

- **What did not work at the event** (event → Equipment): after the event, mark an item that did not work properly –
  even a specific unit and what happened (e.g. a light went dark after an hour). Equipment from the event is offered;
  anyone in the company can mark it.
- **Warehouse check**: the equipment shows a notice and Equipment has a “To check after events” button with a list by
  event. The warehouse notes what it found and chooses “Works” (the record is closed) or “To service” (it continues as
  a service request). The event shows what is waiting, checked or in service.

### 13.12

- **MAC from label**: the “MAC from label” button on equipment, member and guest devices photographs the label and finds
  the MAC address on it (also from barcodes where the browser supports it). With several addresses (Wi-Fi and LAN) you pick
  one. The text is read on the device itself – the photo is never uploaded or stored.
- **MAC from the router list** (Networks → IP / MAC): paste the router's list of connected devices or `arp -a` output and
  RigTrack suggests MACs for equipment by IP or name. Member and guest devices are recognised and not assigned.
- **Where to find the MAC**: when adding a device, a guide for the system the app is open on (iPhone, Android, Windows, Mac),
  including how to turn off the private (random) address for the event network. Device type and name are prefilled.

### 13.11

- **Cleaner look**: the About page no longer has a row of icon cards – the short points and the feature list are
  separated by lines. The home page lost the numbering of feature groups and the arrow on the button.
- Coloured left-edge stripes were replaced by the icon colour, a dot or a tint: calendar, tasks, event equipment
  import, picking equipment for a rack and obstacles in a vehicle's cargo space.
- Sparkle icons were replaced by icons that say what they do (news, suggesting frequencies, filling in details).

### 13.10

- **Equipment firmware** (Equipment → Firmware): tracked models with the latest version and manufacturer page,
  firmware version per item or per unit, how many units are behind and an “All units to …” button. The version shows
  in the equipment detail too.
- **Weekly manufacturer page check**: RigTrack looks at the page once a week (or right away with a button), sends a
  notification when it finds a higher version and proposes it – a person confirms it. Only https pages of known makers.
- Pages that load via JavaScript or block automated reading are not bypassed – for those RigTrack reminds you to check
  manually once a month.

### 13.9.1

- **Load on the distribution label**: below the phases the label shows its total load in kW and the most loaded phase
  in amps and percent (e.g. “Total 10.0 kW · highest on phase L1: 17.4 A (54 %)”). The place summary in Power shows kW
  too.

### 13.9

- **Small distro (“antoník”) in power distribution labels**: a small distro fed by **CEE 16 / 32 / 63 A** with **3, 6,
  9 or 12 230 V 16 A outlets**. No phase is loaded beyond the feed (on CEE 16 A at most 80 % of 16 A per phase) – when
  it is full, another distro is added. Label “Antoník 1, 2…” with the feed, phases and what is in each outlet.

### 13.8.1

- **Harting 16-pin** in power distribution labels: 6 circuits of 16 A like Socapex, labels “Harting 1, 2…”.

### 13.8

- **Power distribution labels**: each place in the event's Power section (roof, trusses…) can pick a distribution –
  **Socapex** (6 circuits of 16 A), **230 V 16 A outlets** or **400 V CEE 16 / 32 / 63 A** – and an optional distro
  name. RigTrack splits the lights over circuits and phases itself: largest load first onto the least loaded phase,
  each circuit up to 80 %.
- **Labels to print / PDF**: for every Socapex, splitter or CEE outlet a label with phases L1–L3 (load percentage),
  circuits (phase, amps out of 16 A, percentage) and what is on each circuit (“2× Sample wash”), free circuits marked.
- A warning for a light that does not fit one circuit and a list of lights on an external dimmer.
- The whole Power section is now in English too.

### 13.7

- **Daily database backups**: the encrypted backup (roles, schema, data) now runs every day instead of weekly and is
  kept for 14 days – 14 restore points instead of 4.
- Each backup is checked after it is made (companies, equipment, events and cases data, schema, size) – an empty or
  incomplete backup fails instead of passing. The Supabase CLI version is pinned.

### 13.6

- **Console wiring drawing and patch sheet**: once an X32 / M32 console setup is saved, the input list printout
  (also PDF) has a new **Console and stagebox wiring** part – a drawing of the console and stageboxes on AES50 A/B
  (Cat5e STP), P16 personal mixers on Ultranet, and how many inputs and outputs each device uses.
- Below it a **patch sheet** for the console and every stagebox: which input is which channel (with 48V) and what
  leaves each output – a stereo output as L and R. “Console setup” links straight to the printout.

### 13.5

- **Faster first load**: opening the app downloads about 16 % less (from 378 to 319 kB). The part of React needed only
  for the RF plan and synoptic PDF export is no longer downloaded up front, only when exporting.

### 13.4

- **Return in the loading plan**: the Loading section switches between **Trip to the event** and **Return**. On the
  return every item gets a “returned” tick (each vehicle shows “Returned X of Y”) – the same ticks as the pack list's
  Return phase.
- A warning **“Loaded for the event but not back yet”** lists the items and the vehicle they went in, so nothing is left
  behind at the venue.

### 13.3

- **Sharing the loading plan**: the Loading section has “Save version for sharing” and below it a link for the
  driver or crew (like the schedule or stage plot – recipient, expiry, revoking, who opened it and when). Without
  signing in the recipient sees each vehicle with a top and side drawing, the loading order with the place (“by the
  doors”, “by the cab”) and what did not fit. **Print / PDF** prints it or saves it as a PDF.
- Only someone who edits events can save a version; the server cleans the snapshot and limits its size.
- Migration `0214_loading_shares.sql`.

### 13.2

- **Loading rules on a case**: case editing has a new “When loading the vehicle” – **Nothing on top** (fragile,
  sloped lid), **Floor only** (heavy, on wheels) and **Do not rotate** (stays turned as the dimensions are entered).
  The loading plan follows them; “Edit all at once” copies them to the whole set.
- **Ticking off in loading order**: every item in the plan has a “loaded” box and each vehicle shows “Loaded X of Y”.
  These are the same ticks as in the pack list's Loading phase – the whole team sees them and the event crew can tick.
- Migration `0213_case_load_rules.sql`.

### 13.1

- **X32 / M32 console setup**: the input list has a new **Console setup** button – console model (X32, Compact,
  Producer, Rack, Core, M32 Live, M32R, M32C), stage boxes on AES50 A and B (S16, SD16, DL16, S32, DL32) named as in
  the Stagebox column, and P16 personal mixers. The setup is saved with the event for the whole team.
- **Input routing**: from the stage box and input number in the input list the console input routing (4 blocks of 8)
  and the source of each channel are worked out; phantom goes to the preamp of the stage box the mic is really on.
- **Output sockets**: every output from the output list can be put on a console or stage box output (stereo on two).
  The scene gets the output sources (Mix, Main, Matrix) and the AES50 routing – a stage box uses a free block of
  console outputs or P16 slots (those are left alone when personal mixers are connected).
- Before downloading the scene you see the resulting routing, the changed lines and warnings (socket used twice, input
  out of range, unknown mix). The format is checked against scenes from X32 and M32 consoles.
- Migration `0212_event_console_setups.sql`.

### 13.0

- **Loading order for the whole team**: every case and piece of gear on an event can be set to **By the doors** (loaded
  last and unloaded first on site or at the next event – e.g. stage or truss), **By the cab** (unloaded last) or
  Anywhere. The choices are saved with the event, the whole crew sees them and whoever edits events can change them.
- **Fixed vehicle**: an item can be assigned to a specific vehicle; if it does not fit, the plan says so instead of
  moving it elsewhere. The choice of vehicles to use is saved for the team too.
- **Side view** next to 3D and top view, and a **payload bar** for each vehicle.
- The loading order list marks items “By the doors” / “By the cab” and “fixed vehicle”.
- Migration `0211_event_loading_prefs.sql` (until then the choices are not saved; the older “unload first” from the
  browser is taken over as “By the doors”).

### 12.19.1

- **Unfinished verification shows in red**: whoever clicks **Verify** on a vehicle deadline but does not confirm it with
  **Verified** sees a red “Verification is not finished” warning at that deadline. It stays after a page reload and
  disappears only once the date is confirmed. The same warning with a list of such deadlines is on the Overview too.

### 12.19

- **Verifying vehicle deadlines**: for the MOT (STK), emissions check and liability insurance the **Verify** button
  opens the check on stkonline.sk with the vehicle's plate, for the motorway vignette the check on eznamka.sk (the plate
  is copied, just paste it). The sites have a CAPTCHA and no public API, so a person verifies.
- After checking, **Verified** confirms the expiry date and the deadline shows a small “verified 2. 12. 2026 · name”.
  Who and when is recorded by the server; after a manual date change the deadline is unverified again. Missing deadlines
  can be filled in right after verifying.
- Migration `0210_vehicle_deadline_checks.sql`.

### 12.18

- **More hour counters for any equipment** (lights, audio and others): when editing equipment you can name the main
  counter (e.g. Head hours) and add more with **Add column** (e.g. Lamp). An amplifier or a light with a single counter
  has just one column.
- **Read all counters at once**: each has its own column with the last reading, empty ones are skipped and a new column
  can be added right while reading. The same applies to Read hours for all. Either all readings are saved or none.
- With per-unit tracking, the last reading of every counter is shown for each unit; the chart can be switched to
  another counter.

### 12.17

- **Rack cables in the event pack list**: below the equipment there is a summary of cables from all racks of the event
  by type and length (e.g. 6× speakON NL4 1 m), so they are not forgotten when loading. Templates are not counted.
- Cables can be ticked off; the ticks are remembered on that device (cables have no stock units of their own).

### 12.16

- **A shared rack shows the cables too**: the link recipient sees the list of connections (from, to, cable type,
  length, label) and a packing summary (e.g. 4× speakON NL4 1 m) from the last saved version.
- Port names (Input, Output, Socket, Antenna, Network…) are in English in the English interface.
- Migration `0209_shared_rack_links.sql`.

### 12.15

- **Connect automatically** in the rack editor: free ports are connected the usual way – every device's power to
  the nearest PDU / distro socket, the antenna splitter to wireless receivers (A to A, B to B), in-ear transmitters to
  the combiner, receivers to mixer / stagebox inputs, mixer / stagebox to the processor and the processor to the
  amplifiers (without a processor straight to the amplifiers), remaining outputs to in-ears and network to the switch.
- Existing connections stay, only new ones are added; the count is shown and Undo removes them at once.

### 12.14

- **Connections and cables in the rack**: the selected device has a Connections part – pick its port and only free
  ports of other devices that can be connected are offered (output to input, power to socket, antenna to antenna…).
  Cable type (XLR, speakON NL4, power, network, BNC, DMX, video) and length from the distance in U are filled in and
  can be changed, with a label.
- **Cables drawn at the rear** coloured by type; the rack detail lists the cables with a packing summary
  (e.g. 4× speakON NL4 1 m). The rack PDF has the cables and the summary too.
- Connections are saved together with the fitting (one version, Undo / Redo includes cables); copying a rack to an
  event or a template keeps them. Removing a device removes its cables.
- Migration `0208_rack_links.sql`.

### 12.13

- **Devices in the rack are drawn**: front and rear panel by type – amplifiers with grille, LEDs and display,
  fans, speakON, XLR, etherCON and powerCON at the back; wireless receivers and in-ear transmitters with a display per
  channel and BNC antennas; stageboxes with rows of XLR; processors, mixers, antenna splitters, chargers, power,
  switches and DMX nodes. Accessories too (blank, vent, shelf, patch panel, PDU with sockets, drawer, lamp).
- **The rear view also shows the rear panels** of devices mounted at the front (mirrored), under what is mounted at
  the rear.
- The rack PDF has the panel drawings in light grey under the name, so it stays readable in black and white.

### 12.12

- **Device library in the rack editor**: a Library tab with categories (stageboxes, mixers, amplifiers, processors,
  wireless receivers, in-ear transmitters, antennas and splitters, chargers, power, network, video, lighting),
  a manufacturer filter and search. My equipment (the company's gear) on top, models from the equipment database below.
- **Rack data in the equipment database**: common amplifiers, wireless receivers, in-ear transmitters, stageboxes,
  processors, rack mixers, antenna splitters, chargers, power distros, switches and DMX nodes have height in U, width,
  weight, power draw and depth from the manufacturers (unverified – marked in the list).
- Company equipment without height in U, weight or power draw takes them in the rack from the same model in the
  database – values entered on the equipment take precedence.

### 12.11

- **Rack summary at the top**: the rack editor and detail show four figures – devices (and how many accessories),
  occupied U out of the full height, weight with contents and how many devices have no weight, power draw in W and
  current in A at 230 V.
- The current at 230 V is also in the summary of the rack PDF.

### 12.10.3

- **Cases and racks on one page**: no switch – 19" racks are in Cases & racks right below the list of cases with a
  New rack button. Going back from a rack returns to the racks.

### 12.10.2

- **Cases and racks together**: the menu has a single Cases & racks item. Its page switches between Cases and 19" racks,
  and the item stays highlighted in racks too. Members who can only see racks reach them through the same item.

### 12.10.1

- **2FA shows as RigTrack in the authenticator**: when you turn on two-factor sign-in, the account in the app
  (Google Authenticator, Microsoft Authenticator…) is saved under the name RigTrack instead of the site address.
  An account added earlier can be renamed in the authenticator, or 2FA can be turned off and on again.

### 12.10

- **Show password**: the password field at sign-in, sign-up and password change has an eye icon – it shows the typed
  password and hides it again on a second click.
- **New home page**: a short headline with the stage plot, features in four groups (warehouse and equipment, events,
  event paperwork, company), larger previews of the synoptic and RF plan and a three-step guide.
- **Rewritten README** and all screenshots retaken from the demo company in the new look.

### 12.9

- **A calmer look**: a neutral graphite colour scale in both light and dark mode – dark mode no longer has a blue tint,
  primary buttons are light in dark mode and amber stays on selection, links and things that matter. Amber text in light
  mode is darker so it reads well.
- Interface type is semibold instead of bold; group labels (equipment list, permissions, what's new, schedule) are no
  longer uppercase with wide tracking. Printed documents (invoices, contracts, prints) stay unchanged.
- Home page: features as a clear two-column list instead of a grid of cards, no highlighted part of the headline.
- Progress bars (packing, quote budget) move more smoothly on slower phones.

### 12.8.5

- Fix: while the page reloads itself after a new version, “Something went wrong” is no longer shown and no false error
  report is saved (e.g. when opening What's new in Safari) – “Loading the new version of RigTrack…” is shown instead.

### 12.8.4

- **Cables bought ready-made**: a new “Bought ready-made” option in “Who made the cables” – the detail shows “bought
  ready-made” and they do not count in the “who made the most cables” statistics.
- “Warn when only (pcs) left” is asked only for consumables (kind or a category marked as consumable); if the limit is
  already filled in, the field stays.
- Fix: after uploading or removing an equipment photo, the list and the “Complete the equipment details” notice refresh
  right away (it used to still report a missing photo).

### 12.8.3

- The rack height (U), rack width, rear support and depth are asked only for equipment that can go into a rack – not for
  truss, stage, cables and consumables. If U is already filled in, the fields stay.

### 12.8.2

- **Manufacturer from the brand list**: when editing equipment, “Choose from the brand list” no longer clears the
  manufacturer and model – it tries to find the brand itself (also from the name, e.g. “Avolites Quartz” → Avolites),
  keeps the model and adds a “Restore original” button.
- Fix: the Thomann product link by article number (correct address format).
- Fix: the “Complete the equipment details” notice reports a missing category only when the company uses categories.

### 12.8.1

- **Stronger passwords**: when creating an account and setting a new password, a list of requirements (at least 10
  characters, a lowercase and an uppercase letter, a digit, a symbol) is shown below the field with the met ones ticked.
  A weak password is not even sent and the error says exactly what is missing. The same rules apply in Supabase Auth.

### 12.8

- **Demo company with show documents**: the sample festival has a 19" rack, an input / output list with inserts and
  colours, a stage plot, signal flow, RF plan, site plan and a two-stage schedule (all at version 1), a tour with a
  second stop and a rental request answered by one rental company. Existing demo companies are filled in too.
- **Home page and README**: new features “Show documents” and “Rentals & tours”, stage plot, RF plan and signal flow
  screenshots, a new Show documents module in the README.
- Signal flow editor: the drawing fits the column width, the text is easier to read.
- Fix: running `update-all.sql` again no longer fails when the database already contains newer document types.
- Technical: migration 0206 (demo with show documents).

### 12.7

- **Schedule versions**: a “Save version” button in the event schedule – a numbered snapshot of the whole schedule.
- **Schedule sharing** by link for bands, the venue or production (like the other event documents): the recipient sees
  the latest saved version by day and stage, changed times are highlighted and removed items listed. The first share
  saves a version automatically.
- Technical: migration 0205 (schedule versions and sharing).

### 12.6

- **Event site plan**: a new Site plan section in the event detail (Equipment) – an OpenStreetMap map with place search.
  Markers (stage, FOH, distribution board, generator, unloading, entrance, tent, WC, bar, first aid, delay tower, label)
  can be dragged.
- **Cable routes** (power, audio, network, DMX, water): click points on the ground, the length is computed from the
  coordinates, with slack in percent. Pick a cable from your equipment (with its length) and the number of pieces is
  computed; **Cables to event equipment** adds them to the pack list.
- **PDF** (A4 landscape) with the company header, a sharp map, scale bar, legend and route lengths. Versions and sharing
  by link.
- Privacy: OpenStreetMap map tiles added (the browser loads map images for the shown area).
- Technical: migration 0204 (event site plans).

### 12.5

- **Event schedule**: a new Schedule section in the event overview – get-in, build, soundcheck, doors, performances,
  changeovers, breaks, curfew and teardown with start – end times per day (also past midnight). Warns about overlaps on
  a stage and short changeovers (under 15 min). A4 print.
- **Festival mode**: enter a stage for an item – stages are shown side by side in the schedule and the print.
- **Tours**: a new Tours page (from Events) – a series of events with stops by date. Each event can be assigned to a
  tour. **Copying documents** between stops: input / output list, stage plot, signal flow, RF plan (without frequencies
  – the venue differs) and schedule (shifted by the event date).
- Technical: migration 0203 (schedule, tours).

### 12.4

- **Rental requests**: a new Rental requests section in the event detail (Equipment) – pick what is missing (from the
  event equipment with the quantity pre-filled as the shortfall against your own pieces, or custom items), dates and a
  note, and add suppliers from contacts or new ones. Each gets their own link (also by e-mail).
- **Supplier answer without sign-in**: per line how many pieces they have and the price per piece for the whole period,
  with a note and a message; they can change it while the request is open. They see only your company, dates, venue and
  items – not the client or other suppliers.
- **Comparison**: an items × suppliers table, the cheapest per item, totals, coverage and the cheapest complete
  supplier. Each supplier shows a status (not opened / opened / answered), link revocation and closing the request.
- Technical: migration 0202 (rental requests).

### 12.3

- **Event RF frequency plan**: a new RF plan section in the event detail (Equipment) – wireless channels (microphones,
  IEM, other) with the transmitter band and frequency, optionally from the event equipment. Checks carrier spacing,
  3rd-order intermodulation (2 and 3 transmitters) and optionally 5th order, frequencies outside the band and in TV
  channels broadcast at the venue (UHF 21–48, 470–694 MHz, 8 MHz channels).
- **Frequency suggestion**: proposes compatible frequencies for channels without one (locked and entered ones stay),
  in 25 kHz steps. A spectrum view with TV channels, carriers and intermodulation products.
- **PDF** (A4 landscape) with the company header, spectrum and channel table, **CSV** export, versions and sharing by
  link. The calculation is an aid – always verify the spectrum with an on-site scan.
- Technical: migration 0201 (event RF plans).

### 12.2

- **Event signal flow**: a new Signal flow section in the event detail (Equipment) – a block diagram of the signal path.
  Nodes: console, stagebox, rack, amplifier, speaker, processor, source, network, power, video, lighting; they can also be
  added from the event equipment and racks. Connections with signal (analogue, AES50, Dante, MADI, AES/EBU, Ethernet,
  fibre, DMX, video, power), cable, length and count – each signal has its own line style, readable in black and white.
- **Cable summary** (pieces and metres by type) and warnings: a connection without length, a node without connections.
- **PDF A4 or A3** landscape with the company header from Settings, the diagram and the cable summary. Every save is a new
  version; the signal flow can be shared by link.
- Technical: migration 0200 (event signal flows).

### 12.1

- **Event stage plot**: a new Stage plot section in the event detail (Equipment) – a top view of the stage to scale
  (width and depth in metres, 1 m grid, audience at the bottom). Items: drums, riser, guitar and bass amp, keys, vocalist,
  microphone, monitor, sidefill, IEM, DI, stagebox, power, musician, DJ table and a text label. Drag with mouse or finger,
  arrow keys, rotation, size, duplicate.
- **Linked to the input list**: pick a channel for an item – the plot shows its name and “CH 5”, the PDF a channel legend.
- **PDF A4 or A3** landscape at an exact scale (1 : 25, 1 : 50…) with a scale bar, a header with the company logo, name and
  contact from Settings, version and note. Every save is a new version; the stage plot can be shared by link like racks
  and input lists.
- Sharing sections have their own title (rack / input list / stage plot).
- Technical: migration 0199 (event stage plots).

### 12.0

- **Sharing event documents**: a new Sharing section on racks and on the event input / output list – a read-only link
  for a specific recipient (e.g. a venue technician or rental company) with an optional expiry date. A link can be revoked
  at any time; each one shows how many times and when the recipient opened it and which version they saw.
- **Recipient page** (no sign-in): a header with the company logo, name and contact from Settings, the event, dates and
  venue, the latest saved version of the document and print / PDF. Rows changed since their last visit are highlighted
  and removed rows listed. The recipient sees only what is in the document – nothing else from the company.
- Technical: migration 0198 (document links and view log).

### 11.19

- **Behringer X32 / M32 scene**: a “X32 / M32 scene” button in the input list – pick a scene (.scn) saved from the
  console to USB and RigTrack writes channel 1–32 names and colours, 48 V phantom power according to the input routing
  (local inputs, stagebox on AES50 A / B) and bus names from the outputs (“Mix 3” → bus 3). The exact changed lines
  are shown before download; all other scene settings (gain, EQ, dynamics, routing) stay unchanged. Names are cut to 12
  characters without diacritics. The file is processed only in the browser and is not uploaded anywhere.

### 11.18

- **Event input / output lists**: the sound patch is now an input list – each channel also has an insert (e.g.
  gate, comp) and a console colour. A new **Outputs** section (wedge, IEM, sidefill, PA, sub, delay, fill, recording,
  effect) with mix, stagebox destination, equipment and stereo.
- **Warnings**: the same stagebox input on several channels, a condenser microphone without phantom power, more
  channels than the event console has, more pieces in the list than the company owns. A stand summary by type.
- **CSV and rider**: CSV export of inputs and outputs (opens in Excel), CSV import and an input list suggestion from a
  PDF rider – always a preview first, then “Replace” or “Append”. Microphones are matched to your equipment.
- **To event equipment** adds microphones, DIs and monitors from the list to the pack list; **Save version** keeps
  numbered snapshots of the list. The printed input list shows the version, an Insert column and the outputs table.
- Technical: migration 0197 (event outputs, channel insert and colour, input list versions).

### 11.17

- **19" racks (part 3) – PDF**: a PDF button in the rack detail – A4 portrait, header with the company logo, name
  and contact from Settings, event, date and version, front and rear to scale side by side, a table (U, side, device,
  serial number, kg, W), summary, warnings and notes. Readable in black and white too (accessories hatched).
- **Rack templates**: “Save as template” (e.g. FOH rack, amp rack) and “Insert into event” on a template – a copy of
  the rack is created for the event and its pieces are added to the event equipment (pack list, reserved for the
  dates). A new Racks section on the event with the list and adding from a template; “Add pieces to the event pack
  list” on a rack for an event.
- Technical: migration 0196 (rack templates and event link).

### 11.16

- **19" racks (part 2) – fitting editor**: “Edit fitting” in the rack detail. On the left equipment from the
  warehouse (also by piece #1, #2), models from the equipment database with a height in U and accessories (blank,
  shelf, vent, patch panel, PDU, drawer, lamp) with search and filters sound / light / video / power / network. Tap
  to add it to the first free place, or drag it with the mouse. Move by dragging (long-press on touch screens), front
  and rear, half and third width devices side by side, duplicate, remove, undo / redo (also Ctrl+Z / Ctrl+Y). Colour by
  kind.
- **Warnings** (never blocking): overlap, overhang, device deeper than the rack, front and rear together too deep,
  contents over the max load, heavy items high up (centre of gravity), rear support, power without a PDU or over the
  PDU, empty U without a blank.
- **Summary**: used and free U, contents weight and total with the rack, power, number of items – also in the rack
  detail.
- Saving creates a new version; if someone else saved in the meantime, the app warns instead of overwriting.

### 11.15

- **Advance 25 % or 50 %**: an advance invoice from an accepted quote lets you pick the amount – 25 %, 50 % or a
  custom percentage.
- **Complete the details of equipment you added**: whoever added equipment missing a photo, make and model or
  category sees a prompt at the top with links to edit it (e.g. newly added microphones). “Later” hides it for 3
  days.

### 11.14

- **19" racks (part 1)**: new Racks menu item – a rack with a name, type (shock-mount flight case, open, desk),
  height in U, depth, rails, max load and own weight, optionally for an event and a physical rack from the warehouse,
  also as a template. The detail shows front and rear by U (numbered from the bottom). Every save of the fitting will
  be a version (change history). New Racks permissions (view / edit / delete).
- **Equipment for racks**: height in U, width (full, 1/2, 1/3), depth and whether it needs rear support; the
  equipment database can prefill them.
- Technical: migration 0195 (racks, fitting, document version history).

### 11.13

- **Two-factor sign-in (2FA)**: turn it on in Settings → Account – a QR code for an app on your phone (Google
  Authenticator, Microsoft Authenticator…) and confirmation with the first code. After that a 6-digit code is also
  required at sign-in. The database enforces it too: without the code nobody gets to the data, not even with your
  password and not outside the app. Nothing changes for those without 2FA. Admins and CEOs without 2FA get a
  recommendation to turn it on (the notice can be hidden).
- Technical: migration 0194 (2FA in the database).

### 11.12

- **Equipment unused for 12 months** (Statistics → Equipment): what was not on any event or loan in the last year –
  most expensive first, with purchase price and when it was last used. Candidates for sale; new equipment and
  consumables are not counted.
- **Client link**: “Create link” on an event – one page with the logo, name, date and place of the event and the
  quotes and contracts you shared with the client, after the event also the rating. The link can be revoked anytime.
- **Photos of damage after an event**: when reporting “Damaged” in the event return you can photograph the damage;
  photos are with the incident in Damage & injuries and only those who see the incident see them.
- Technical: migrations 0192 (incident photos) and 0193 (client link).

### 11.11

- **Scan feedback**: success = a short beep and vibration, error (not in the pack list, foreign QR) = two low beeps
  and a longer vibration, info = a light vibration. Sound can be muted in the scanner. (iPhone does not support
  vibration from the browser, there is only sound.)
- **Damage photos when a loan is returned**: “Photograph the damage” on a damaged piece – photos are saved as
  attachments to the service record that opens.
- **Quote from an event template**: pick a template (e.g. Ukážková svadba) in a new quote – the place is prefilled
  and the gear is added to a quote section with “Add gear from event”.

### 11.10

- **Company logo on the rating page**: the client sees your logo at the top (adapted to light and dark mode) instead
  of the name; without a logo the name stays. Only the current logo of a company that uses ratings is made available –
  the storage stays private.
- Technical: migration 0191 (logo on the rating page).

### 11.9

- **Same layout for other cases in the set**: in layout editing, a set of identical cases (e.g. Blinder case #1, #2,
  #3) shows “Do you want to pack them the same way?”. Pick the cases and the layout is copied – sections,
  compartments and notes, gear by name in the same order (#1–#4 in the first → #5–#8 in the second).

### 11.8.3

- **The case layout is in the edit page above the Save button** (not below it). Layout changes are saved right away
  and Enter in its fields does not submit the case form.

### 11.8.2

- **“Last” on accounts is the last activity**: until now it was the last password sign-in – someone who stayed
  signed in showed an old date (e.g. a demo created a day after the “last sign-in”). Applies to demo invitations,
  accounts in Developer and member account status in Settings.
- Technical: migration 0190 (last account activity).

### 11.8.1

- **Sheet by layout with photos**: each compartment shows the photo of the gear in it below the name (several side
  by side). “Photos without white background” applies too.

### 11.8

- **Automatic database backup**: every Sunday night a GitHub Action downloads the whole database, encrypts it
  (AES-256) and keeps it for 30 days. It is never stored in the public repository. Setup is in the README (two
  secrets in GitHub).

### 11.7

- **Demo company with what is new in 8.x–11.x**: software and licences, a certificate, an event template, a DJ gig,
  event costs, a client rating, an advance and final invoice, a case layout, an itemised case check and who made the
  cables. Existing demo companies were updated.
- **Home page**: new sections Quotes & invoices, Clients & freelancers, People & pay, Service & checks and new
  screenshots (case layout, invoice, client rating).
- **README**: updated modules and new screenshots.
- Technical: migration 0189 (demo 11.7).

### 11.6

- **Weekly summary by e-mail**: everyone turns it on in Settings → Account → E-mail notifications. On Monday
  morning an e-mail arrives with events for the coming week, my tasks, overdue invoices and service / inspections –
  only what the person may see in the company. When there is nothing, no e-mail is sent.
- Technical: migration 0188 (weekly e-mail) and Edge Function weekly-digest.

### 11.5

- **Thomann in orders**: when you pick equipment with a Thomann number in an item, it is filled in as the product
  code. An order from “Needs buying” has it right away, and if all items have one, the supplier is Thomann (codes
  become links).
- **Faster start**: the connection to the server opens as soon as the page loads, and the QR scanner, sign-in and
  menu editing are downloaded only when needed – the initial bundle is smaller.

### 11.4

- **Software and licences as an IT subcategory**: in Equipment they are no longer a separate block below the list.
  They are in the filter Kind IT → Type “Software and licences”, via the “IT › Software and licences” link above the
  list and in search. Add a new program also via Add → Kind IT → Type “Program / licence”.
- **Thomann – article number on equipment**: can be entered in the equipment form even if not bought at Thomann;
  the detail has a link to the product. It is prefilled from the equipment database.
- **Mobile – Equipment**: Scan is just an icon, so Scan, Inventory poster and Add fit in one row.

### 11.3

- **Who made the cables – pick from staff**: instead of typing a name there is a list of people from the team
  (employees and casual workers). For someone outside the team pick “Other person…” and type the name. Works for
  “All one person” and “Different people”; old entries with a name outside the team stay as another person.

### 11.2.1

- **Mobile – page headers**: buttons (Scan, Poster, Add…) are in a row below the title, not in a column next to it.
- **Mobile – equipment list**: the name gets up to two lines, the status is below the text and “Available” is not
  shown on mobile, so the name has room.

### 11.2

- **Printed items leave the print queue by themselves**: after printing or downloading (PDF, ZIP, PNG), what was
  just printed is removed from the queue – case labels and contents, QR labels (equipment, cases, places), tape,
  posters, IP / MAC tables and patch lists. Everything else stays in the queue; “Printed – empty” works as before.

### 11.1

- **Print all at once → ZIP**: downloads a ZIP with separate PDFs – case labels, A4 contents and A5 contents.
  Everything is on A4: two A5 sheets side by side (or one above the other) on one A4. Added crop marks (lines at the
  label corners and in line with the cut between A5 sheets). The sheet format from the print queue applies to each
  case separately.
- **Case label size in %**: 100 % is the current label; make it smaller or larger with a slider or a number
  (20–145 %) and see the size in cm right away (e.g. 15.6 × 12.7 cm). As many fit on A4 as the size allows. The
  label page has a new “PDF on A4” button.

### 11.0

- **Privacy policy updated** (Slovak and English): event rating by the client, a freelancer's reply to a crew
  invitation and invoices – what data is stored, why and for how long. Effective from 22 November 2026.

### 10.19

- **Quick case split**: when adding or editing a layout section there are buttons with a preview – no split, half
  side by side, half front and back, thirds, 2 × 2 and 2 × 3. Rows and columns can still be set by hand.

### 10.18

- **Itemised case check**: “Checked” now shows the content list – tracked gear is ticked off, other gear has a
  count with − and + (e.g. 8 / 10). What is missing is written into the note (“Missing: PAR #2, 2× SM58”) and saved
  with the check.
- **Case checks on a staff card**: which cases a member checked, when, where they stand in the warehouse and what
  was missing.
- **The case layout is edited in the case edit page**: the detail only shows it (and only when it is set).
- **Content sheet by layout**: a case with a layout can print the “Full list” or “By layout (drawers,
  compartments)” – the sheet then shows the grid with compartment numbers and what is in them.
- Pages for clients (rating, date confirmation) use the app colours in dark mode too, without a white strip.
- After a new version, the app recovers from “Failed to fetch dynamically imported module” by itself, including the
  offline cache, and no longer reports it as an error. Fixed the photo buttons on a staff card and a needless error
  in devices.
- Technical: migration 0187 (itemised case check).

### 10.17

- **Case layout – drawers and quantities**: compartments now come in sections. A case or rack with drawers has
  each drawer as its own section (e.g. “Drawer 1 – SM 57, 58”); a foam drawer works as 1 × 1 with a list. Gear
  without per-piece tracking is placed with a quantity (e.g. 6 of 10 microphones in drawer 1, the rest in drawer 2)
  and the app shows how many are not placed yet. A section can be renamed, re-gridded or removed; compartments
  recorded so far are kept.

### 10.16

- **Case compartments**: case detail has a “Compartments” section – split the case into a grid (e.g. 2 × 3 for a
  case of six lights) and tap a compartment to record what is in it (tracked gear piece by piece, e.g. PAR #3) and a
  note (e.g. cables). “Spread unplaced into empty ones” puts the pieces one by one into free compartments. You also
  see what is not placed yet; the grid can be changed later.
- Technical: migration 0186 (case compartments).

### 10.15

- **Invoices**: an accepted quote has “Advance invoice” and “Invoice” buttons – supplier, customer and price are filled
  in from the quote (a VAT-inclusive price is converted to the base), the advance is 50 % and the final invoice
  deducts paid advances by itself. Lines, dates and the due date can be edited. The number (also the variable symbol)
  is assigned by the system in order for the year. The printable invoice / PDF has the company ID, tax ID, VAT ID,
  register entry, IBAN, base and VAT by rate. Once issued it does not change – you mark it as paid or cancel it. A new
  “Invoices” list (in Quotes) shows unpaid and overdue ones; a notification arrives the day after the due date. The
  issuer in Settings now has an IBAN and register entry.
- Technical: migration 0185 (invoices).

### 10.14

- **Client rating and reviews on Google / Facebook**: after an event ends, its overview has “Create rating link” –
  copy the link or e-mail it to the organizer. Without signing in, the client gives 1–5 stars and a note once. Those
  who give 4–5 see “Rate us on Google / Facebook / our website” buttons (an admin sets the links in Settings); others
  are thanked and the rating stays with you. A notification arrives, the rating shows in the event detail and the
  average in Statistics.
- Technical: migration 0184 (client rating, review links).

### 10.13

- **External crew confirm through a link**: next to an external crew member (e.g. a DJ or technician without an
  account) there is a “Date confirmation link” button. Without signing in, they see only the event name, dates,
  times, venue and their role and tap “I can” or “I can't” with a reason. The answer shows next to them in the crew
  and those who edit events get a notification. The answer can be changed until the event ends.
- Technical: migration 0183 (date confirmation through a link).

### 10.12

- **Stocktake by scanning**: Cases and racks has a “Stocktake” button. Walk through the warehouse with your phone
  and scan the labels of cases and gear (tracked gear piece by piece); the app shows as you go what was found, what is
  missing, what is extra and what is out right now (on a running event or an issued loan). You can check the whole
  warehouse or one spot (also by scanning the spot's label). The browser remembers a stocktake in progress, and the
  result downloads to Excel.

### 10.11

- **Consumables – notification and order**: when stock with a set threshold (“Warn at quantity”, e.g. gaffer tape or
  batteries) drops to the threshold, those who record orders get a notification – only once until it is restocked.
  The “Need to buy” list has an “Order” button that opens a new order with prefilled lines (added to the existing
  gear, in a quantity that puts the stock above the threshold).
- Technical: migration 0182 (restock notification).

### 10.10

- **Monthly pay statement**: Rewards has a “Monthly statement” button – a member's rewards, bonuses and advances for
  the chosen month with the event and note, totals (earned, already paid, advances) and what is left to pay, with
  room for signatures. It can be printed or saved as a PDF. An admin picks the member, others see only their own.

### 10.9

- **Gear payback**: equipment detail with a purchase price has a “Payback” row – how much the piece earned on played
  events and loans by estimate (by the rental price; for a loan with an agreed price its share) and when it paid for
  itself, or how much is still missing. Statistics has a new “Gear payback” ranking (top 10 by % of the purchase
  price). Only those who edit gear can see it.

### 10.8

- **Event templates**: “Save as template” in an event's detail saves its gear (whole cases too), crew, times, venue
  and power under a name, e.g. “Wedding – basic”. When creating a new event, pick “From template” – the details are
  filled in and after saving the gear and crew are added; you only add the date, name and client. A template with the
  same name is overwritten, and an unneeded one is deleted right in the picker.
- Technical: migration 0181 (event templates).

### 10.7

- **Replacement from stock for missing gear**: when gear is short in an event's dates (it is on another event, on a
  loan or in service), the warning shows up to 3 replacements from your own stock – same type and category, free in
  those dates, the same model first. One tap adds them to the event in the missing quantity.

### 10.6

- **Sold gear for the accountant**: in Statistics, the sold gear link “For the accountant (print, Excel)” opens an
  overview for the chosen year – date, gear, serial and inventory number, buyer, purchase and sale price, difference
  and totals. It can be printed or saved as a PDF and downloaded to Excel. Only those who edit gear can see it.

### 10.5

- **Gear return reminder**: the day after an event that had gear ends and its return is not closed yet, the event
  crew and those who edit events get a notification. Each event is reminded only once.
- Technical: migration 0180 (gear return reminder).

### 10.4

- **DJ profile on a person's card**: whoever plays at DJ gigs has a DJ section in Staff – how many gigs this year
  and in total, how much they earned for playing (from Rewards) and a list of upcoming and played gigs.
- **Their gear for the gig in one tap**: next to a DJ in “Who plays” there is an “Add their gear” button – their own
  controller, headphones and other gear not yet on the event are added at once.

### 10.3

- **Loading by what is unloaded first**: in an event's Loading you mark the cases and gear that are unloaded first
  on site (e.g. the stage or truss). They are loaded last, so they end up by the doors. The browser remembers the
  choice for each event.

### 10.2

- **Client signs the contract through a link**: on a saved contract, “Signing link for the client” creates a secret
  link. Without signing in, the client reads the contract, prints it or saves it as a PDF and signs it once with a
  finger or mouse. The signature is saved with the contract and whoever saved it gets a notification. Nothing else
  from the company is visible through the link.
- **Contract from an accepted quote**: an accepted quote for an event has a “Prepare contract” button – the price,
  VAT and client details are filled in automatically.
- Technical: migration 0179 (contract signing through a link).

### 10.1

- **Sold gear in statistics**: Statistics → Gear has a “Sold gear – gain / loss” tile (how many items, bought for
  and sold for) and a list of sold gear with date, buyer, gain or loss and a comparison with the value after
  depreciation on the sale date. Visible to those who edit gear.
- The gear value in statistics no longer counts retired or sold gear.

### 10.0

- **Pay for DJ gigs**: in a DJ gig's “Who plays” part, each DJ from the company shows their pay – how much is
  entered and how much is still unpaid – and a field to enter it. The pay is saved to Pay (as a reward for this gig)
  and counts in Event profit. Only those who manage pay see and enter it.

### 9.19

- **The app remembers what was printed**: a case shows when its content sheet was printed, gear shows when its QR
  label (and tape label) was printed. It is recorded on print and PDF – from the case, batch printing and the queue.
- **Reprint warning**: when a case's content changes after the sheet was printed (gear added or removed, another
  quantity or piece numbers), the case shows a warning with a “Print sheet” button and Print lists “Print again”
  with an “All to the print queue” button.
- Technical: migration 0178 (date and content fingerprint of printed labels).

### 9.18

- **Lighting cheat sheet**: the “Lighting cheat sheet” button at the event's DMX patch list prepares an A4 with every
  light of the event – mode, patch addresses, channel layout with icons and defaults, wheel colours and gobos with
  pictures and DMX values. Print it or save it as a PDF (also from a phone).

### 9.17

- **Contracts with history and signatures**: you can now save an event contract – it gets a number (e.g. Z2026-001)
  and stays with the event exactly as saved, even if the event changes later. Saved contracts are listed above the
  form, can be opened, printed and signed with a finger on a phone – for the client and for us. Signatures appear
  right in the contract.
- The price is pre-filled from the event's quote (the accepted one, otherwise the latest), including the VAT mode.
- Technical: migration 0177 (saved event contracts).

### 9.16

- **Request archived gear**: anyone who edits events can ask the CEO for archived gear at the event's gear (quantity
  and why). The CEO gets a notification and approves or rejects it with one tap – approved gear is added to the event
  automatically and the requester is notified. A pending request can be cancelled by the requester.
- **Software and licences are in Gear** as their own group below the list (search narrows them), not a separate
  page. A computer shows the software installed on it.
- A finished or cancelled event no longer offers a quick quote or a quote.
- Technical: migration 0176 (archived gear requests).

### 9.15

- **More accurate van loading**: a case weighs the empty case plus the gear packed in it. Gear outside cases that has
  box sizes (speakers, subs…) is included too – each piece separately. The total kg and m³ are shown at the top.
- Fixed: since 9.10 the case size fields (Width, Depth, Height) were saved to different columns than the warehouse
  and loading use. They match everywhere now; please check case sizes entered after 9.10.

### 9.14

- **Sold gear**: a new “Sold” status with date, buyer and price. It is hidden from the gear list but still in Gear
  under “Sold gear (N)”, and is no longer offered anywhere (events, loans, posters…).
- **Archived gear**: a new “Archived” status – visible in Gear, but only the company CEO (or an admin when the
  company has no CEO) can add it to an event or loan. The database enforces this too.
- Technical: migration 0175 (sold and archived statuses, check on events and loans).

### 9.13

- **Event contract**: the “Contract” button in the event detail prepares a template of an event technical services
  or equipment rental contract. The supplier comes from the quote issuer, the client from the organizer (legal name,
  address, company ID, director), the subject from the event (dates, venue, times, power, gear). Fill in the price,
  VAT, deposit, due date, cancellation and other terms and print it or save it as a PDF (also from a phone). It is a
  template – check it before signing. Nothing is saved.

### 9.12

- **Truss inventory poster by series**: pieces are grouped by series (e.g. F34 and F34 P) – first all straight
  lengths together, then corners, T pieces and crosses of the same series, and finally adapters, bases and
  couplers. Before, every length was its own part.

### 9.11

- **Colours and gobos right at the channels**: in the channel table the Color Wheel or Gobo row expands to list the
  wheel colours (palette colour or photo, name, DMX value e.g. “10–19”) and the gobos (picture – photo or from the
  manual, name and DMX value). A light with several gobo wheels has gobos for each.
- The light detail shows wheel colours and gobos as pictures with their DMX values.
- The separate “Colours” part with R, G, B… chips is gone from the form – colour mixing comes from the channels
  (Red, Green, Blue…).
- A GDTF file also fills in the gobos from its gobo wheels.

### 9.10

- **Case and speaker sizes with a picture**: Width (left to right), Depth (front to back) and Height (floor up)
  with a picture of how to measure and a reminder to measure the whole outer size including ball corners and
  wheels – for packing the van. For cases and speakers you can note whether the sizes include the corners and
  where the wheels are (underneath, at the back, on the side); for speakers also the box bottom above the floor.
- **Total gear weight on an event** (gear × quantity plus empty cases). The case weight is now explicitly the
  empty case weight.
- An event after its dates no longer shows as “Planned” but as “Done”.
- Technical: migration 0174 (case corners and wheels).

### 9.9

- **DMX mode channels as a table**: after entering the number of channels (e.g. 10) a table with 10 rows appears –
  what each channel does and its default value. Both are picked from a drop-down list (Dimmer, Pan, Shutter, Open,
  50 %…) or typed via “Other – type…”; the icon follows the name. The whole list from the manual can be pasted at
  once with “Paste a list”.
- Fixed: the gear form no longer overflows sideways on a phone.

### 9.8

- **Printing from a phone or tablet**: on a phone the print page shows as a whole A4 page (scaled down) instead of
  being squeezed to the screen width. On phones and tablets the Print button prepares a PDF and opens sharing –
  from there it can be printed (AirPrint), saved or sent. This covers event, loan, patch list, DMX, quote,
  inventory poster, case sheets, QR labels, Wi-Fi, IP/MAC addresses and batch printing.
- For subwoofers, “horn” and “folded horn” are one option: Horn (folded).

### 9.7

- **DJ gigs**: an event can be a regular event or a DJ gig of someone from the company. Start a new DJ gig with the
  “DJ gig” button in Events. Instead of the crew it has a “Who plays” part (people are added as DJ).
- In the calendar, DJ gigs have their own colour and icon, can be shown or hidden separately and show who plays.
  The events list and detail mark them with a DJ label.
- The “DMX modes and colours” section is also on gear with several pieces (e.g. 10 heads in cases). A light without
  DMX modes offers to fill them in.
- Technical: migration 0173 (event kind).

### 9.6

- **DMX modes on the light detail**: a new “DMX modes and colours” section with mode switching and a clear channel
  table. Each channel has an icon for what it does (intensity, shutter, colour, position, gobo, prism, zoom, effects,
  speed, control), and colour channels (Red, Green, Blue…) show a dot in their colour.
- A channel can also have a default value – after a vertical bar, e.g. “Pan | 50 %” or “Shutter | Open”. While
  entering channels there is a table preview and a warning when the number of lines does not match the mode.
- **Light colours**: which colours the light mixes (R, G, B, W, A, UV, lime, CMY, CTO) and whether it has a colour
  wheel – how many colours and their names with the colour. The colour is filled in from the name (e.g. Dark blue,
  CTO, Congo blue), can be picked from a palette or added with one tap from a list of common colours. For lights
  without colours entered, the app guesses them from the channel names.
- A GDTF file also fills in the colour wheel with its colours, colour mixing and channel default values.
- In the event DMX patch, each light can expand its channel layout with the actual DMX addresses.

### 9.5

- **Software licences**: Equipment has a new “Software licences” button. Record which programs you have bought, the
  edition, number of installs, the account, purchase date, validity (or perpetual), price and which computer from your
  equipment they run on. Licences that are about to end or have ended are highlighted at the top.
- Only people who can edit equipment can see and change licence keys. Everyone else sees just the list of programs.
- **Certificates for people**: the person detail in Staff has a new Certificates section (e.g. work at height,
  electrical qualification) with the issuer, card number and validity. The team manager or the person can add them.
- Technical: migration 0172 (software licences and certificates).

### 9.4

- **Event profit**: a new page in the menu shows income without VAT, costs and profit of every event for a year or
  month, with the margin and clients ranked by profit. Only people who manage company money can see it.
- On the event (Travel and money tab) there is a **profit breakdown**: income (from recorded payments, otherwise from
  the accepted or sent quote) minus crew rewards, travel (km × rate), expenses, rentals from partners, subcontracts and
  equipment wear. Extra costs can be added, including the company they come from.
- Calculation settings: cost per 1 km of a vehicle and how many days a year equipment is at events (for wear from the
  purchase price).
- Technical: migration 0171 (event costs and profit settings).

### 9.3

- **Event detail in tabs**: Overview, Equipment, Crew, Travel and money, and Documents – you always see one part
  instead of a long page with every section.
- **Travel: more cars on one day** – the "Another car on this day" button. Each car has a label (e.g. van or the
  driver's name), the number of trips and its own "where we slept" – for example one car went home and the other stayed.
- A clearer calendar: the main way is "Calendar on your phone" (a subscription that updates itself). The one-time .ics
  download is a small link in the same section, and the Google Calendar button on the event detail is gone so the event
  does not show up twice.
- Technical: migration 0170 (more travel records on one day).

### 9.2

- **Day-by-day programme right when adding an event**: after entering the dates from–to you choose for each day what
  happens (build, event, teardown, travel, day off), times from–to and a note. The app suggests build on the first day,
  then the event and teardown on the last day. Who goes on which day is set with the crew.
- The event detail no longer shows “Times (first day)” at the top – the times are in the day-by-day programme (events
  without a programme keep them).
- On a computer **Place and power sit next to Organiser and companies** (a narrower and a wider column), on mobile
  they are below each other.
- A person's date of birth is no longer saved with a nonsense year (e.g. 19999 from a typo).

### 9.1.2

- The demo company no longer counts as another company: a person from the demo sample events is no longer “in the crew
  of another company” and equipment is not “on another company's event”.
- Companies and contacts are aligned: cards stack without gaps, company details are under the name and each person has
  the name and number on the left and the buttons on the right in one row (on mobile “Add to contacts” is just an icon).

### 9.1.1

- Calendar on your phone: the “Add to Google Calendar” button opens the subscription prompt in a form Google accepts.
- The link shows which company it is for (with several companies it is made for the one currently selected).
- A note that Google Calendar picks up changes more slowly (up to once a day); iPhone and TickTick within about an hour.

### 9.1

- **Calendar on your phone** (Calendar → Calendar on your phone): create a link and add it to Google or Apple
  Calendar, Outlook or TickTick (Notion Calendar via Google). Events where you are in the crew – or all company
  events – appear there on their own and a changed date shows up on your phone too. You can cancel the link or
  create a new one at any time.

### 9.0

- **Power by places**: in the event detail you split the equipment by places (roof, front and rear truss, stage
  lights, front light, main PA, monitors, band…). For each place the app balances the load over the phases and
  recommends a feed – minimum and optimal (with 20 % reserve), single and three phase – and Socapex circuits for lights.
- **External dimmer**: for a light without DMX (halogen fresnel, PAR, blinder) tick “Dimmed by an external dimmer”.
  The event power section then recommends a 230 V or 400 V dimmer, the number of channels and its feed.
- **Generators**: add generators to an event – your own or rented from a company in Contacts. The app works out how
  many kVA you need (minimum and with reserve) and whether the added generators are enough.
- **Availability check when planning**: when you add more pieces to an event than are free in that term, the app
  shows how many are missing, where the equipment is (another event, a loan, service) and which linked companies have it.
- **Bulk move by scanning** (Cases → Bulk move): scan several cases and pieces in a row and with one tap store them
  in a warehouse spot, add them to an event or send them to service. Scanning a spot label sets the destination.
- The app loads faster on mobile the first time.

### 8.19

- **What's new in English**: with the app in English, all versions of the changes are in English (with English dates).
- **Legal pages in English**: Privacy, Cookies and storage and Terms of use have an English version (if they differ,
  the Slovak version applies).

### 8.18.1

- In Developer → Catalogue suggestions and in the Equipment database, a model's technical data is separated by dots
  ("Amplifier · 2 Ω 3500 W · …") – before, it ran together into one word.

### 8.18

- **"The data from the equipment database is correct in my opinion"**: for equipment with a database model that is not
  verified yet, you can tick that the data is right. The developer sees it at the top of the Equipment database and
  verifies it with one click.
- **Changed data goes for review**: when you change or add technical data of a database model, the change is sent to
  the developer after saving – they see the original and the new value and accept the change into the database for
  everyone or reject it.
- **What to verify first**: the developer sees for each model how many companies and pieces use it and can sort by
  "Most used in companies".
- **The equipment list remembers its sorting**, even after closing the app and on other devices.

### 8.17.2

- **Lighting consoles in the equipment database**: MA Lighting (grandMA2 / grandMA3), Avolites, ChamSys, ETC, High End
  Systems (Hog), Obsidian (ONYX), Martin, Zero 88, LightShark, LSC, Strand, Jands, ADJ and ENTTEC, plus lighting software.

### 8.17.1

- **More models in the equipment database**: amplifiers (Powersoft, Lab.gruppen, Crown, Yamaha, QSC, d&b, L-Acoustics,
  MC² Audio, Linea Research, Electro-Voice, Behringer) with channel count and often power, DI and reamp boxes (Radial,
  BSS, Klark Teknik, Palmer, Behringer, Whirlwind, Countryman, ART), K&M and Gravity stands, NovaStar (LED processors,
  cards, fibre converters) and Blackmagic Design (ATEM switchers, converters, Videohub, HyperDeck).
- **IT**: all iPads and MacBooks, best-selling phones, tablets and laptops.

### 8.17

- **Linking a company in contacts without a company ID**: with "They already have a company in RigTrack" you can enter
  their link code (they find it in Settings → Linked companies). Search by name now ignores diacritics, dots and legal
  forms like "s.r.o." or "a.s." – but the whole name still has to match.
- **DJ equipment in the equipment database**: Pioneer DJ (CDJ, XDJ, DJM, DDJ, PLX, RMX, HDJ headphones, monitors and
  XPRS PA speakers), AlphaTheta, Denon DJ (SC, Prime, MC, X and older DN) and Technics (SL-1200 / SL-1210 including
  limited editions, SH mixers).
- **Digital consoles with data**: DiGiCo, Allen & Heath, Midas, Yamaha and Soundcraft – channel count, weight, faders,
  slots and expansion cards (DMI, MY, CM-1, DN32).
- **Microphones with frequency range** (Shure, Sennheiser, AKG, Audix, Neumann, DPA, Audio-Technica, Electro-Voice,
  Beyerdynamic, Røde), **wireless and in-ear** with receiver + transmitters (Shure, Sennheiser, Wisycom,
  Audio-Technica), **stageboxes** with inputs / outputs and protocol, and **processors** from dbx, Lake, XTA and Klark
  Teknik.
- **Technics Hi-Fi** (amplifiers, receivers, CD, decks, tuners, speakers, headphones) and **cartridges** (Ortofon,
  Shure, Audio-Technica, JICO, Stanton and others).

### 8.16.1

- **"Unknown" brand in the equipment database** for unbranded equipment: common beams (7R, 9R…), LED spots, washes, pars,
  bars, blinders, strobes, fog machines, spark machines and other effects, speakers, subs, monitors, amplifiers,
  microphones, wireless, stageboxes, stands, truss, DI boxes, DJ and video equipment. Pick it as the manufacturer and at
  least the type is filled in.

### 8.16

- **Brand and model from the database for every kind of equipment**: besides sound, lights, truss and stage also for DJ
  equipment, video, IT, appliances, cables (DI boxes), consumables and "Other".
- **Over 550 new models in the equipment database**: digital and analogue consoles (with channel count), microphones
  (dynamic / condenser), wireless and in-ear, stageboxes, amplifiers, processors, stands, DI boxes, DJ equipment
  (players, mixers, turntables, controllers), cameras, gimbals, tripods, lenses, video switchers, LED processors,
  projectors, phones, tablets, laptops, network devices, coffee machines, heaters and batteries, gaffer tape or fog
  fluids.
- These models have basic data for now (mainly the type) – the rest is added gradually.

### 8.15

- **L-Acoustics in the shared equipment database**: X, S (Syva, Soka), A, K (Kiva II, Kara II, K3, K2, K1), L2 / L2D
  and subs (SB, KS) with frequencies, max SPL, coverage, drivers, weight and dimensions, and the LA12X, LA7.16 (i), LA4X,
  LA2Xi and LA1.16i amplifiers.
- **Which amplifiers drive a speaker**: for an L-Acoustics speaker you can see (when picking the model and in the
  equipment detail) that it runs only on their amplifiers, which ones, and how many speakers one output and the whole
  amplifier can handle (e.g. K2: LA12X 3 / 3, LA7.16 1 / 4, LA4X 1 / 1).
- **Reminder on events and loans**: when they include L-Acoustics speakers and their amplifier is missing – or there
  are too few for the number of speakers – a warning appears. It works on its own, no rule needed.
- With L-Acoustics, "Active" means bi-amp (2 amplifier channels), not a built-in amplifier – so they are stored as
  passive with bi-amp.

### 8.14

- **The equipment database loads all models** – before, at most 1,000 were loaded, so some brands and models were
  missing when picking equipment.
- **Editing a model (Developer)**: all data belonging to the kind, even empty, in a grid side by side; types, sources
  and similar are picked from a list; DMX modes row by row (name, channel count, channel layout) instead of raw text.
  The Edit button is the same size as Verify, "Verify shown" is gone.
- In the Developer window, the Equipment database section only has suggestions from companies and a link to the whole
  database.
- **After a new version the page reloads itself** when the old open version cannot find another page's file (until
  now the error "Something went wrong" appeared).

### 8.13

- **Developer → Whole equipment database** (a separate page): filters by kind, brand, verification and whether the
  model has technical data, search and pages of 100 models. For each model you can edit the kind, brand, model and
  individual technical data (add, change, remove), the "Data is verified" flag, and delete it. "Verify shown" verifies
  everything the filters show at once.
- Each model shows **what is missing** (by kind – e.g. for a speaker the power, frequencies, weight, dimensions), with
  an "Incomplete / Complete" filter.
- **Thomann code** (article number) for a model – it links straight to the product at Thomann.
- The page is for the developer only: anyone the app does not allow is redirected away, even with a typed address.

### 8.12

- **RCF in the shared equipment database** from the Touring 2026 and Portable catalogues: HDL line arrays (50-A 4K,
  30-A, 28-A) and their subs, KX, NXL / NXW, NX (also NX-SMA monitors), ART 9 and ART MK5, EVOX, SUB 9000 / 8000 / AX /
  MK3 subs and DX processors – type, power, frequencies, max SPL, coverage, drivers, crossover, weight and dimensions.

### 8.11

- **Verified / unverified data in the shared equipment database**: when picking a model you can see whether the
  developer verified the data ("data is verified") or it needs checking. Everything taken from manufacturers'
  catalogues and the Open Fixture Library is unverified for now.
- **Developer → Equipment database**: filter Unverified / Verified / All, each model with its data and a Verify
  button; "Verify shown" verifies everything the search shows (e.g. a whole brand). An approved suggestion from a
  company is verified straight away.
- **Global Truss from the 2023 catalogue** (Germany): straight sections F14 to F54 including black and P versions with
  code (e.g. F34200), length and weight. Sections from the US catalogue (other codes) were removed.
- **Global Truss couplers**: half couplers, swivel couplers and selflock hooks with tube diameter and load – under
  lights, type Clamps.
- **JBL EON700, EON ONE and PRX900**: type, power, drivers, max SPL, frequencies and coverage from the 2026 catalogue.

### 8.10.1

- Fog machines (hazers) are under lights in the shared equipment database, not under appliances – under light → type
  Hazer you find them among the brands.

### 8.10

- **Global Truss and Duratruss in the equipment database**: straight sections F14, F23, F24, F31, F32, F33, F34, DT34P
  and DT44P with code, length and weight (e.g. Global Truss → "F34 – 2 m (SQ-4112)").
- **JBL 2026**: VRX900 (also the active VRX932LAP and VRX918SP), VTX A, V, F and M, VTX subs (B15, B18, B28, S25,
  S28), SRX900 and PRX400 – type, active / passive, power, drivers, frequencies, sensitivity, impedance and coverage
  from the catalogue.
- **Shure wireless systems**: BLX, GLX-D+, SLX-D, QLX-D and ULX-D – receiver and frequency band.

### 8.9

- **TAF truss in the shared equipment database**: over 300 straight sections (FT, HT, PT, TT, TC, FTR, GS…) with type
  (1–4-point, ground support), length and weight from the manufacturer's catalogue – pick e.g. TAF → FT34-200 and it
  fills in by itself.
- **Nivtec stage in the equipment database**: decks, top steps, legs 20–200 cm (fixed, adjustable, steel), stairs and
  railings with size and weight. For stage you now also pick a brand and model.
- For truss, the section length is also filled in from the database.

### 8.8

- **Over 650 lights in the shared equipment database** (Open Fixture Library, 138 manufacturers – Robe, Chauvet, ADJ,
  Cameo, Martin, Clay Paky and more): pick the brand and model of a light and the type, light source, power, weight
  and DMX modes with channel layout are filled in. Data already in the database stayed.
- About the app shows the source of the lighting data.

### 8.7

- **Upload a GDTF file for a light**: the light's file from gdtf-share.com (the same as for grandMA or Vectorworks)
  fills in the manufacturer, model, all DMX modes with channel layout, power, weight and light source. The file is read
  only in your browser and sent nowhere; a model not in the database goes for verification to the shared equipment
  database after saving.

### 8.6.2

- **Shared equipment database – data from manufacturer spec sheets**: JBL VRX932LA-1, VRX928LA, VRX915M, SRX712M and
  VT4880 (power, SPL, sensitivity, impedance, frequencies, coverage, crossover, drivers, connectors, weight and
  dimensions) and Crown I-Tech 4000 / 6000 / 8000 amplifiers. When you pick the model, the data fills in by itself.
- For amplifiers, the power at 2, 4 and 8 Ω and in bridge is also filled in from the database.

### 8.6.1

- **A new version is offered on every page** – also at sign-in, company selection, the Guide or printing (until now
  only inside a company). The window is above everything else, nothing covers it, and it does not get into prints.

### 8.6

- **English where it was missing**: Overview (statistics), module descriptions, Office, save messages, weather, stage
  and more – over 400 extra texts. Whatever the dictionary knows is translated into English everywhere it appears.
- **The Update button** for a new version worked badly when two versions came out right after each other – now it
  always switches (and if not, it reloads the page by itself).
- **Database equipment without data**: when a model from the shared database has no technical data yet (or only a
  few), the top shows that its data is not known yet and has to be filled in by hand.

### 8.5

- **The whole app in English**: after switching to EN all screens are in English – equipment, cases, events,
  warehouse, loans, orders, vehicles, service, networks, calculators, statistics, settings, Guide and tips, and
  messages. The English dictionary is downloaded only for English, it does not slow Slovak down. Print sheets, labels,
  posters and price offers for clients stay in Slovak.
- **Equipment: manufacturer and model right at the top** below the kind and name – a model from the shared database
  fills in the data below before you get to it.

### 8.4

- **Language SK / EN** (part 1): a switch in Settings → Account, on the home page and at sign-in; the language is saved
  to the account (the same on every device). In English so far: the menu, Overview, Search everywhere, scanning,
  sign-in, home page and footer; other parts of the app follow gradually and stay in Slovak until then. Print sheets
  and labels are always in Slovak.
- A new browser without a chosen language: Slovak for a Slovak and Czech browser, otherwise English.

### 8.3

- **Shared equipment database**: when adding equipment (sound, lights, video, DJ, truss, IT, appliances) first the
  brand (e.g. JBL), then its model – a model from the database fills in the technical data. At the end of the list
  "Other brand / Other model": type your own, the equipment is saved to the company and the model goes as a suggestion
  to the database. About 100 well-known brands and models to start with.
- **Developer → Equipment database – suggestions for verification**: the same model from several companies is one row
  with the number of companies; approve (also with corrected brand, model and kind) or reject with a reason; search and
  delete in the catalogue.
- Only the model's technical data goes to the database – never serial numbers, prices, notes or anything about the
  company.

### 8.2

- **RigTrack home page** for everyone: what the app can do, examples from the demo company and how to start, with Sign
  in and I have an invitation buttons (opens account creation directly). Without sign-in it shows on the main address,
  otherwise on /home; the "Home" link is in the footer.

### 8.1

- **Inventory poster – a small detail with equipment**: in small grey text next to the count, speaker active /
  passive, wireless system and in-ear frequency (e.g. 470–790 MHz), and light LED, discharge, halogen or laser.
- **Inventory poster – whose equipment**: tick whether the poster should also include employees' equipment and
  equipment of shared (linked) companies; a shared company's equipment has its own tile with the company name.

### 8.0

- **Search everywhere** at the top of the Overview: one field across equipment, cases, events, companies, contacts,
  tasks, notes and warehouse places. Ignores diacritics, more words narrow the results, "#7" finds piece number 7 and
  which case it is in. Enter opens the first result.
- **Scan QR** at the top of the Overview: the camera straight away; the label of equipment, a case or a place opens its
  detail.
- **Guide and tips**: a new page with short how-tos (warehouse, case sets, accessories, return after an event,
  printing) with search – link in the footer and in Settings → About.

### 7.19.1

- Accessories in a set's contents: changes are saved only with the **Save** button (or Cancel). The order is right in
  the list – accessories at the top numbered 1., 2., 3. with arrows, the rest of the contents below.

### 7.19

- **Accessories for a whole set of cases at once**: on the set page (e.g. K10 Case #1–#5) the "Accessories in
  contents" button – tick what is an accessory on the contents sheet (safety cable, hook, omega…) and it applies to all
  cases of the set at once.
- **Order of accessories** on the contents sheet can be changed with arrows (on the set page and on the case sheet);
  it applies to the sheets of all cases.
- **Piece numbers on the contents sheet**: for equipment tracked by piece (e.g. lights), below the name it shows which
  pieces belong in the case – e.g. "#3, #4".

### 7.18.1

- Equipment split into cases: the parts are sorted by case (#1, #2, #3…), the ones outside a case at the end.

### 7.18

- **Put into several cases at once**: for equipment counted in pieces (e.g. hooks, clamps), on the page with all parts
  the "Put into several cases" button – tick the cases, enter the count for each, and the pieces outside cases are
  split with one click. It suggests cases from the set where the equipment is not yet, with the same count as in the
  others; where it already is, the pieces are added to it.

### 7.17

- **Return after an event** in the event detail: what was loaded on departure and not ticked off on return. For each
  item **Lost** or **Damaged** – recorded straight into Damage and injuries (with the event and a note). The **Close
  return** button saves who closed it and when, and what was missing; the event then disappears from "Still out" on
  the Overview. The event crew or anyone who edits events can close it; only someone who edits events can reopen it.
- Overview: clicking an event in "Still out and returned" opens the return in the event detail directly.
- Damage and injuries: a new kind **Lost**.

### 7.16

- **Truss lies in a Place together with cases**: the separate "Truss" kind is gone, there is only Place. A place has a
  "Truss is in this place" button and then "Open truss" with the truss stacks; cases are stored on it as before.
  Existing places with truss became a Place by themselves.
- **Place dimensions in metres**: in Edit plan for a place, room, wall and pillar you enter length and width in m.
- **Store a case on a rack without choosing a shelf**: the "Store here" button is no longer grey – without a chosen
  shelf the case goes to the first shelf with room (a case without dimensions counts as 60 cm). Also when scanning.
- **Inventory poster on A4 and A5**, portrait and landscape (also in the print queue).

### 7.15

- **Faster database**: access rules check the signed-in user once per query instead of for every row, reading checks
  one rule instead of two, and new indexes for table links – lists of equipment, cases and events load faster,
  especially as data grows. Permissions do not change.
- Security tidy-up: internal database functions cannot be called from outside, the extension for sending push
  notifications is in its own schema.
- Development: tests run about 3.5× faster, the site build uses a fixed system version.

### 7.14

- **Check that you are not a robot** (Cloudflare Turnstile) at sign-in, registration and password reset – protects
  accounts also against password guessing outside the app. Usually it asks for nothing, just briefly checks the
  browser.
- The privacy and cookies policies now include Cloudflare Turnstile.

### 7.13

- **Demo company extended**: warehouse plan (racks with shelves and pallets, pallets on the floor, truss, office, gate,
  window, pillar), cases stored on a rack and a pallet, truss in stacks, activities before / at / after an event and a
  wireless system with transmitters. Existing demo companies were extended by themselves.
- README: new screenshots (warehouse plan, rack from the front, truss, inventory poster, IP table), old ones removed.

### 7.12

- **Registration**: confirmation "I am at least 16 years old and agree to the terms of use" (with links to the terms and
  privacy policy).
- **Terms of use**: an Age section and the procedure for reporting illegal content or copyright infringement.
- Additional legal audit (age, tracking, e-mails, subscription, copyright) – `docs/AUDIT-2026-11-doplnok.md`.

### 7.11

- **Custom warehouse colours** (Settings → Warehouse → Colours in plan): rack, place, truss, room, door, window, pillar
  and wall; "Default" restores the original colour.
- **Pallet type colour**: each pallet type has its own colour in the plan (otherwise wooden brown, plastic black).

### 7.10.1

- **Case set**: QR labels, Contents and Labels of all; the "to print" buttons are only on the print page. "Add another to
  the set" is a grey row below the last case. Back from printing returns to the set.
- **Print everything at once**: for contents, choose A4 / A5 and portrait / landscape; contents and labels can be added
  to the print queue (contents with the chosen format).
- From Print → "Open and print" (contents, case label, poster, IP table), the Back button returns you to Print.

### 7.10

- **Networks – nice print of the IP table and MAC addresses**: header with company, network and count, a clear table
  (duplicate IPs in red), generation date; A4 or A5, portrait or landscape; Print, PDF, PNG and to the print queue
  (with format).

### 7.9

- **The print queue remembers the format**: case contents and the poster are added with the paper and orientation you
  currently have set (e.g. A5 landscape); the queue shows it and printing from the queue uses it (also bulk, if they
  have the same format).
- The app no longer shows the label printer manufacturer's name – just "Labels" everywhere.

### 7.8.1

- Case set (e.g. 8× Beam 7R Case): **Contents of all** and **Labels of all** at once (one print / PDF), and both to the
  print queue with one click.

### 7.8

- **Generation date** on every case contents sheet, case label and inventory poster (in PDF, PNG and when printing).
- Bulk printing of labels and contents without the browser's header and footer (date, page address, page number).

### 7.7.3

- **"Network (IP / MAC)" tape label**: IP address with prefix (e.g. 2.1.0.1/8), MAC and name. From Networks → IP table
  this label opens directly (before, a DMX address was offered by mistake).

### 7.7.2

- **Without a QR label** clearer and without mistakes: a checkbox for each item, "select all" per column, search; "To
  print" and "Already labelled" work only with the selected (labelled is confirmed once more). Equipment shows which
  case it is in; sorted naturally (#1, #2 … #10).

### 7.7.1

- Note → tasks: tasks get a number by the order of lines (1., 2., 3. …) and are sorted that way in Tasks (2 before 10
  too).

### 7.7

- **Wireless system – suggested name and model**: from the receiver, transmitters and capsules the app suggests a name
  (e.g. "Maker RX – 2× transmitter + capsule, bodypack") and a model; clicking the suggestion uses it, otherwise nothing
  changes.
- The equipment detail has separate **Receiver** and **Transmitters** rows (next to Capsules).

### 7.6

- **Networks – printing**: the IP table and MAC addresses can be printed (with a title, company, network and date; what
  is filtered gets printed).
- **Label in the IP table**: a label icon for equipment – tape with IP / MAC; "Tape labels" for all filtered equipment
  at once.
- **Wi-Fi QR codes for printing** (Networks → Network QR codes for printing): A4, choice of networks, optional password
  below the code.

### 7.5.3

- Fix: in Print → Without a QR label, the lists of cases and equipment showed as dots.

### 7.5.2

- Privacy and Terms of use now include the operator and a contact for personal data requests.

### 7.5.1

- Activities: an **Edit** button (pencil) – rename with a Save button and who / which roles the activity belongs to;
  Close.

### 7.5

- **Printing patch lists**: patch list templates (sound and DMX) can be printed or saved to PDF (printer icon by the
  template). An event's patch list and DMX patch can be added to the print queue (Print → Event patch lists).

### 7.4

- **Task kanban**: you can scroll sideways by dragging with the mouse also on an empty column or gap (cards move as
  before).

### 7.3

- **Note → tasks** (like in TickTick): turn the lines of a long note into tasks with one click – pick the lines, the
  category is prefilled from the heading, the people from the note. Converted lines disappear from the note (an empty
  one can be deleted).
- A note has an **Edit** button (no need to click the text).

### 7.2

- **Who an activity belongs to**: in Settings → Reminders and limits, choose people or roles for each activity (e.g.
  "Photos for social media" → a specific person, "Cabling check" → warehouse staff). On an event they are offered with
  one click.

### 7.1.1

- Privacy, Cookies and Terms of use are shown wide on a PC (not narrow like on mobile).

### 7.1

- **Wireless system – transmitters as a list**: "Add transmitter" – handheld and bodypack, each with a model and count;
  a system can also be just a receiver without a transmitter. The previous single transmitter was moved into the list.

### 7.0

- **Sign-in protection**: after 5 failed attempts, signing in is locked for 5 minutes (handled by the server, the
  countdown continues after reloading the page or in a new tab). It also protects against trying many accounts from
  one network.
- **Privacy, Cookies, Terms of use**: new public pages (links in the footer).
- **Consent to browser storage**: RigTrack uses no cookies, analytics or advertising; your display settings (theme,
  filters, layout) are stored only with consent. Change it in the footer under "Storage settings".
- **My data** (Settings → Account): download all your personal data and delete the account.
- Security: checks of links entered by users, a stricter Content-Security-Policy, security headers on the server. The
  audit report is in `docs/AUDIT-2026-11.md`.

### 6.12.2

- **My responsibilities** on the Overview: clicking a single kind of equipment (e.g. only Beam 7R) opens the equipment
  searched by name, otherwise Checks; without the responsibility name and without repeating the same names.
- Operating hours you have in "My responsibilities" are no longer repeated in the notifications at the top.
- Permissions: the Helper column is before "Read only".

### 6.12.1

- **QR labels** in the app's colours; labels are on white "paper" the width of A4, so the size on screen matches the
  print.
- QR labels of warehouse places without walls, windows, doors, pillars and rooms.
- From Print → "Print on A4", the Back button returns you to Print, not to the equipment.
- **Without a QR label**: without cables and consumables; cases and equipment side by side.
- The "QR to print" / "In print" buttons are as tall as the others.

### 6.12

- **Edit plan → Add**: at the top Rack, Place, Pallet and separately Building (room, door, window, pillar, wall). For a
  place you choose what it is for – cases and other things, or truss.
- Whatever is selected can be **drawn by dragging** in the plan (a rack of the chosen type, a pallet, a place, a
  window…), or added to the middle with a button.
- **Doors and windows** have a fixed thickness – they can only be stretched along the wall.
- A selected place no longer has Kind or Levels (added at the top; the rack's shelves are in the bays).

### 6.11

- **Activities before, during and after an event**: each activity has when it is done – before the event (loading),
  at the event, or after the event (unloading, checking and storing truss, cabling check). In Settings and on the event
  they are grouped that way; existing ones were set by name and can be changed.

### 6.10

- **Wireless system** (e.g. Wisycom MRK960 + MTH410): besides frequency and capsules also the **receiver model**,
  **transmitter** (handheld / bodypack / both) and **transmitter model**. Shown in the detail and in the equipment list.
- The equipment detail shows the **capsules** that fit the microphone.

### 6.9.1

- Inventory poster: all buttons (print queue, Print, PDF, PNG) in the same colour.
- QR labels: "QR to print" is readable on the white page also in the dark theme.
- Tape labels opened from the QR labels page return to the QR labels with the Back button, not to the equipment.

### 6.9

- **Settings → Reminders and limits**: event reminders, activities, check levels and hour limits and inspections are on
  one tab.
- **Responsible persons** no longer have their own "read hours / check case every … days" – when to remind is set by
  Check levels (hour level for equipment, check level for cases).

### 6.8

- **Edit plan → Add**: one place to choose what to add – a rack (by type), a pallet (by type), a place / zone, truss,
  a room, door, window, pillar or wall. It is added to the middle and you move it by dragging.
- **Doors and windows on the warehouse perimeter**: added to a wall and when moved to another warehouse wall they snap
  to it.
- **Room** (office, workshop…): an outline with a name in the plan, not clickable – like a pillar, wall, door and
  window.
- **Truss as a place in the plan**: clicking it opens the truss stacks (the Truss button at the top is gone).
- **Pallet types** in Settings → Warehouse (default EUR 120 × 80 wooden and plastic): a pallet is added by type; wooden
  is brown in the plan, plastic black.
- "Warehouse settings" are only in Edit plan (with the permission to manage the warehouse).
- Reminders to responsible persons (read hours, check a case) follow the Check levels.

### 6.7

- **Inventory poster** reworked: A4 **portrait** or landscape, black and grey on white paper (no blue). It is drawn as
  an image, so the preview always fits the screen and print, **PDF** and **PNG** look the same. A lot of equipment
  continues on the next page.
- The poster can be added to the **print queue** (Print → Inventory posters).
- Lights on the poster are split into moving, static, effects, machines and accessories; sound, video, DJ, IT and
  appliances by type, the rest by category.

### 6.6.2

- Fix: picking from the browser's autocomplete (e.g. a saved text in a field) made the app report an error – it was
  caught by the error reporting in Developer.

### 6.6.1

- The inventory poster always has a white background (for printing on white paper); a light logo is recoloured black
  on it.

### 6.6

- **Truss in the warehouse** (Warehouse → Truss): a place for trusses as a grid seen from above – on each cell a stack
  of sections standing upright. From above you see the stacks in the section's colour with the count, from the front
  the sections on top of each other (colour by length, back rows paler) with the height in metres. Clicking a cell
  shows the stack: add sections on top (several at once too), order up / down, take out, move the whole stack. The
  truss list shows how many pieces are stored out of how many. The number of columns, rows and the cell size can be
  set (manage warehouse).

### 6.5

- **Inventory poster** (Equipment → Inventory poster): one kind of equipment on A4 landscape – a large piece count,
  size, name and photo. Stage is split into decks and legs / railings / stairs, truss into straight sections (separately
  by series), corners / T / crosses and bases. The same equipment split into several cases is counted together, retired
  is not counted. Title, subtitle, notes at the bottom, dark or light look and which parts to show; print or PDF.

### 6.4

- **Pallets on the floor** in Warehouse → Edit plan: "Add pallet" with a size (EUR 120 × 80, industrial 120 × 100, half
  80 × 60, quarter 60 × 40 or custom) and material (wooden / plastic). It is added to the middle, then you move it by
  dragging and rotate it by 90°. For a selected pallet you can change the size and material.

### 6.3

- **Cases on pallets**: in the front view cases stand on pallets, not next to them. Without a choice they stack by
  themselves – onto the first pallet with room, and when a row is full, on top of each other (if the shelf height
  allows). What does not fit goes next to the pallets or lights up red.
- **Clicking a pallet** selects it: you see what is on it and store a case straight onto it. For each case on a shelf
  you can choose the pallet by hand or leave it on "auto".
- **Case dimensions right in the warehouse** (ruler icon): width, depth and height – without them the app does not know
  how much space the case takes.

### 6.2.1

- Updated libraries (React, React Router, Supabase, Vite, icons, PDF and Excel reading) – bug fixes, no changes in
  features.

### 6.2

- **App errors** for the developer: when a page crashes for someone or an unhandled error occurs, the app saves it by
  itself – who, on which page, in which version and how many times. The developer sees them at company selection in
  Developer → App errors, grouped, and can mark them as resolved.

### 6.1

- **Rack types** in Settings → Warehouse: the racks you use – name, depth, bays with width, shelves with height and
  pallets. The "Place racks in the warehouse" button opens plan editing directly.
- **Plan editing**: "Add rack of type…" adds it to the middle of the warehouse, then you move it by dragging. A selected
  place can be **rotated by 90°** and a rack already drawn can be set by type.
- **Pallets on a shelf**: spread out, tight to the left or tight to the right – the free space stays at one end. A shelf
  without pallets = 0 pallets.
- **Front view next to the panel**: on a wide screen the rack is on the left and the shelf (what is on it, store a
  case) or bay editing on the right.
- Pillars, walls, doors and windows cannot be clicked in the floor plan (they are edited in Edit plan).
- QR labels of warehouse places can be added to the print queue.

### 6.0.1

- The rack from the front as a technical drawing: thin uprights and beams, dimensions of shelf heights and bay widths,
  small text the same size for every rack, colours by light / dark theme.
- Pillars, walls, doors and windows no longer have "Store a case here".

### 6.0

- **Settings → Warehouse**: warehouse dimensions and all racks in one place – for each rack the bays (width), shelves
  (height of each separately), pallets and depth. The rack length in the plan is set from the bays by itself. The
  Warehouse page has a "Warehouse settings" button.
- **New permission "Manage warehouse"** (dimensions, racks, shelves, pallets) – can be given to a role, a group or a
  single person. Until now it was under "Manage categories"; whoever had an exception there has it for the warehouse
  too.

### 5.19

- **Rack from the front**: clicking a rack in the floor plan switches to the front view – uprights, beams, shelves,
  pallets and cases as boxes by their dimensions. Each shelf shows its height and how many cm are left free; what does
  not fit in height is red.
- **Rack bays**: a rack consists of bays (e.g. 267 cm) and each bay has its own shelves – each a different height, 3 in
  some places, 4 in others. For a shelf you can enter the number of pallets; the app shows how many euro pallets fit
  (267 cm = 3 pallets + 27 cm). Set with the "Edit bays and shelves" button (copy a bay with one click).
- A case is stored on a specific shelf of a specific bay (by clicking the shelf, choosing or scanning); in the floor
  plan the rack's bays are shown as dividing uprights.

### 5.18

- **Print everything at once**: one button in the print queue for all labels and case contents – labels two per A4,
  contents sheets by your sheet choices (A4/A5, portrait/landscape). Print or download as one PDF.
- **Without a QR label**: the print queue shows equipment and cases that do not have a printed QR yet – add them to
  printing with one click, or mark them as already labelled. Printed ones are remembered on "Printed – clear".

### 5.17

- **A returned case needs counting**: when a case comes back from an event (scanned or ticked off in the pack list –
  Return), the app reminds you to count and check the contents (e.g. a cable case). The case page shows a warning and
  **Checks** has a "Returned from an event – count the contents" section until someone clicks Checked.
- **Still out**: in Checks and on the Overview (new block "Still out and returned") is what was loaded for events that
  have already ended but not returned – with a link straight to the pack list.

### 5.16

- **Hour limits**: e.g. Lamp 1,500 h or service every 500 operating hours. Warns at the set % (default 90 %). After a
  replacement or service, the counter reading is recorded and the limit counts again (also works with a reset counter).
- **Inspections**: electrical inspection of cables, appliances or any regular check – interval in months and how many
  days ahead to warn. An inspection is recorded per piece or for all at once, with the result passed / failed.
- Everything is set in **Settings → Limits and inspections** (one-click presets) – for kinds of equipment, categories or
  selected equipment. Optionally a task is created too.
- The status is with the equipment (Limits and inspections section, also in the group overview) and in **Checks**. Once
  a day, a notification goes to those allowed to set limits and to those responsible for that kind of equipment.
- New permissions: **Set hour limits and inspections** and **Record replacements, service and inspections**.

### 5.15.1

- **Text below the QR code on A4 as you choose**: checkboxes Name, Which case, Number / inventory, Company – without all
  of them only the QR remains. The choice is saved to the account.

### 5.15

- **To print right where you print**: QR labels (equipment and cases) – "QR to print" on the QR labels page, tape –
  "Tape to print" on the tape labels page, **case label** – "Label to print" and **case contents** – "Contents to
  print". The button disappeared from equipment and case details.
- The print queue has new groups Case labels and Case contents (each opens and prints separately).
- Settings show numeric codes for @todo and @toprint too (31121800, 01001800).

### 5.14.1

- **Custom QR size on A4**: "Custom (mm)" – enter the QR side in millimetres (15–180 mm), the text adapts and as many
  labels fit on the page as will go. Can be set in Settings and right when printing.
- **@toprint in a number and date**: in a number field 01001800, in a date 1. 1. 1800.

### 5.14

- **Print** (new menu item): a print queue for labels. Equipment, split equipment, a case and a case set have a **To
  print** button, lights also **Tape to print**. In the queue the labels are grouped (equipment QR, case QR, tapes)
  and printed with one click; "Printed – clear" empties the queue.
- **QR labels on A4 or tape** (Settings → Lists → Printing and keywords) and **QR size on A4**: 20, 12, 6 or 2 per
  page – large labels with large text scan well even with an iPhone. The size can also be changed right when printing.
  Addresses, modes and pickup always go on tape.
- **@toprint**: type @toprint into a field (e.g. the case number) – a task "Print: …" is created and the QR label of
  that equipment or case is added to the print queue. In a number field 01001800, in a date 1. 1. 1800.
- **Who sees @todo and @toprint**: in settings choose the people the tasks are assigned to (otherwise whoever typed the
  keyword).

### 5.13

- **New top view of the warehouse**: concrete floor with a 1 m grid, thick perimeter walls, warehouse dimensions and a
  scale; a rack as shelves with posts, number of levels and an occupancy bar, a pallet with boards, a zone with a dashed
  line, a hatched pillar, doors with an inward opening arc and a window as a double line. The selected place is
  highlighted.

### 5.12.1

- **Company logo with Ctrl+V** (Settings → Company → Logo and case labels): just paste a copied logo, it uploads the
  same as with the button (including removal of a single-colour background).

### 5.12

- **Amplifier presets – print and Excel**: for a digital amplifier (e.g. Crown) "Print / download" in the detail – a
  table of all presets (free ones too), speaker and note; print on A4 or download to Excel (CSV).
- **Notes** (new menu item): shared company notes – title, text, pin to the top, search and tagging people from the
  company; a tagged person gets a notification and finds them via "Where I'm tagged". Any member can edit, the author or
  an admin can delete.
- **Warehouse**: pillars, walls / partitions, doors / gates and windows can be drawn on the plan; a rack has a level
  height and each place a note. For a level, the app shows from case dimensions the floor occupancy, how many m² are
  still free and which cases do not fit in height.
- **Developer → Users** as a clear table (account · last in the app · companies and roles).

### 5.11

- **Developer → Users**: all accounts – name, e-mail, since when they have an account, when they were last in the app
  (today, yesterday, X days ago), whether they confirmed their e-mail and in which companies they are with which role
  (demo companies marked). Search by e-mail, name and company. Only the developer sees it.

### 5.10

- **Faster app loading**: the main file is 4× smaller (Settings and company selection download only when opened,
  libraries separately – with a new version the browser does not download them again).
- **Ctrl+V with an image works the same everywhere** (photo of equipment, case, set, label).
- README: new screenshots of the case contents sheet.

### 5.9

- **Case contents sheet: Print, PDF and PNG** – print straight from the app (page by A4 / A5 and orientation, without
  margins), PDF with all sheets and PNG as before.
- **Sheet choices are saved to the account** (size, orientation, cable type layout, order, what to show, DMX) – the same
  on PC and mobile.
- **Read hours for all, also for other counters** (e.g. Lamp): choose the counter and "Add counter".
- **Pack list as a contents sheet**: a case with its number (Beam 7R Case #3) and below it what should be in it,
  accessories separately.

### 5.8

- **More hour counters** (e.g. operation and lamp): one counter by default; when recording a reading, the **Add
  counter** button adds another with a name (e.g. Lamp) and you choose which one you are reading. The last reading of
  each counter is in the Operating hours section, the counter name in the history of readings. Operating hours (and
  reading reminders) follow only the main counter.

### 5.7.2

- The **DMX addresses** button at the top of the detail is on every light – also without "Track each piece
  separately" (pieces 1…count). The event's DMX patch list also takes such addresses.

### 5.7.1

- **Piece DMX addresses are no longer in the equipment form** (not even when editing). They are entered in the light's
  detail with the **DMX addresses** button, or for split equipment via "DMX for all".

### 5.7

- **Channel layout for DMX modes** (optional): for a light, "+ Channel layout" under each mode – one row = one channel
  (Dimmer, Red, Green…). In the equipment detail the layout expands with the mode.
- **DMX on the case contents sheet**: when a case holds a light (not an accessory), a DMX part can be switched on – just
  the modes (e.g. A – 6 ch, D – 8 ch), or modes with channel layout. The choice is remembered.
- A **Contents** button on a case (instead of "Contents A4" – the sheet is also A5 and landscape).

### 5.6

- **Landscape case contents sheet**: Portrait / Landscape choice above the preview (also for A5). The choice is
  remembered.
- **Edit all cases of a set at once – the name too**: all cases of the set get the new name and each keeps its number
  (e.g. "Blinder 2×100 W #3" → "Blinder 2×100 W Case #3").
- **Patch lists – DMX addresses from equipment**: an overview of all light pieces with a recorded address (by line and
  address, overlaps in red) and "Save as template".

### 5.5

- **DMX patch list – Take addresses from equipment**: lines, addresses and modes recorded with light pieces (also
  later, after the patch list was created) are transferred to the patch list with one button. "Fill in missing
  addresses" first takes the addresses from equipment and only then numbers consecutively.
- **Statistics** (instead of "Numbers"): "Equipment pieces" excludes cables; new tiles **Cables (pcs)** and **Cable
  metres**.

### 5.4

- **A photo for a whole set of cases**: on the set page (e.g. 8× Wash 19×15W Case) click the photo at the top or paste
  an image with Ctrl+V – every case of the set gets the same photo.
- **Easier putting pieces into a case** on the equipment page: each piece outside a case has a "put into…" choice (moves
  at once) and the **Spread over the set** button splits the free pieces into other cases of the same set evenly (e.g.
  Wash Case #4 – #8, 2 pcs each). Pieces in the same case are merged into one row.

### 5.3

- **Sorting equipment "By category / kind"**: equipment in groups (Light, Sound, Truss…) with a heading, alphabetical
  within a group. Everyone sets the group order in Settings → Account → **Equipment order (my focus)**.
- **Into a case straight from the equipment page**: for pieces outside a case tick the pieces (or "Select all outside a
  case"), choose a case and "Put into case". The "Outside a case" part is at the bottom of the parts list.

### 5.2.1

- **New equipment without piece DMX addresses**: line, address and mode for individual pieces are only in the edit of
  added equipment (or in bulk via "DMX for all"), not when adding.

### 5.2

- **Software version** for a lighting console (e.g. Titan v17.1, grandMA3 2.0) and firmware version for a converter –
  also shown in the list and the equipment detail.
- **The category of equipment** is shown in the form only when the company uses categories (or the equipment already
  has one). Categories are created in Settings → Lists.
- **Labels on black tape**: the labels explain why the downloaded PNG is black on white (the printer prints it white on
  black tape).

### 5.1

- **Colours of equipment kinds** (Settings → Lists → Equipment kind colours): you set the colour bar in the list for
  Light, Sound, Stage, Truss… yourself (or "No colour"). Applies to equipment without a category; the category colour
  takes priority.
- **Photos on the case contents sheet without a white background**: product photos on white are "cut out" and the
  product sits right on the card. Can be switched off with "Photos without white background".
- Fix: the sheet shows photos for accessories too.

### 5.0

- **Accessories with any equipment in a case**: all items in a case's contents have an **Accessory** button (plug), not
  just cables – e.g. safety cables with lights. The contents sheet then has a **Contents** part (e.g. Beam 7R) and below
  it **Accessories**. It is set only in the case (the equipment form no longer has the field).
- **A photo for all parts at once**: on the page of split equipment (e.g. B-EYE K10 in 5 cases, XLR in all lengths)
  just click the photo or paste an image with Ctrl+V.
- **Category colours** are in Settings → Lists → **Equipment categories and their colours** (section renamed, with a
  description).
- **Cards on the sheet**: with few items they are larger and centred (2 side by side, 1 across the full width with the
  photo on the left and the count on the right); without a cable table the cards have large photos.
- **The sheet on A5 too**: A4 / A5 choice above the preview, PNG downloads in the chosen size (A5 at 300 dpi).
- **What will be on the sheet**: checkboxes above the preview – Case number, QR code, Total pieces, Weight, Checked by,
  Date. E.g. only the QR without the number, or without the summary at the bottom. The choice is remembered.
- **The equipment list** no longer shows "made by …" – it is with the individual cable lengths (expanded row and cable
  page) and in the detail. Expanded parts always show the count, even "1 pc".

### 4.20

- **Cable variant** (e.g. stereo, silent jack): a new **Variant** field when editing a cable (empty = regular). On the
  case contents sheet the cable stays in the column of its type (Jack) and below the count there is a breakdown, e.g.
  "7 PCS – of which 2× STEREO, 1× SILENT". The variant is also in the cable detail.

### 4.19

- **Cable as an accessory on the sheet**: in a case's contents every cable has an **Accessory** button (plug). A marked
  cable (e.g. a jack in an XLR case) is not in the length table but at the bottom among accessories as a card with a
  photo and count. The same can be ticked when editing a cable.

### 4.18.1

- **Case contents sheet**: light colours (yellow, beige, light green) no longer have an outline – the name and length
  are in a darker shade of the same colour, the colour bar stays in the exact colour.
- **Order of cable types** with "Each type separately below each other" and "Each type on its own sheet": use arrows
  to set what is at the top and what at the bottom (or which sheet is first). The order is remembered.

### 4.18

- **New look of the case contents sheet (Flightcase content)**: a header with the logo, case name and a box with the
  case number and QR code; the heading "Cables by length", a colour bar and colour name for each length, alternating
  rows and counts "20 PCS"; accessories as cards; at the bottom a summary – total pieces, weight and empty Checked by
  and Date fields.
- **Several cable types in one case** (e.g. XLR and Jack): on the sheet choose **In one table**, **Each type separately
  below each other** (each type its own table with its own colours) or **Each type on its own sheet** (several PNGs are
  downloaded). The choice is remembered.
- A custom cable type the database does not know yet shows a clear message (`supabase/update-all.sql` needs to be run).

### 4.17.1

- **Custom case label content – photo with Ctrl+V**: just paste a copied image (from the web, a screenshot) on the
  label page, it uploads as the label photo.

### 4.17

- **Custom cable types with colours** (Settings → Lists → Cable length colours): besides XLR / DMX, powerCON and 230 V
  you add your own type, e.g. "Multicore" – it applies to cables whose "Connector / type" contains this text.
- **When entering a cable**, below the length colour it says which cables the colour applies to (all of that length, or
  only that type).

### 4.16

- **Cable length colours – shared as the default**: they apply to all cables. If you want different ones for some type,
  add its own with the "Other colours for: XLR / DMX, powerCON, 230 V" button – just set the lengths that should differ
  ("Copy shared colours" prepares them for editing). "Cancel" returns the type to the shared colours.
- **Colour template**: "Fill in template" sets 1 m green, 2 m yellow, 3 m red, 5 m purple, 8 m beige, 10 m blue, 15 m
  orange. The same colour is offered when entering a cable of that length.
- **Case contents sheet – accessories as cards**: adapters and other contents are below the cable table as cards with a
  name, photo and piece count (a list with more than 18 items).

### 4.15

- **Cable length colours** (Settings → Lists → Cable length colours): a switch **Same for all cables** or **Different for
  XLR / DMX, powerCON and 230 V**. With different ones, each type has its own lengths with a colour and colour name; the
  type is set by the connector, and lengths the type does not have get the shared colour. The colour by type is used
  when entering a cable and on the case contents sheet.
- **Cables – edit all lengths at once** (e.g. add a photo to all XLR): photo, manufacturer, connector, category and note
  are carried over; the name with length, length, price and who made the cable stay with each length.
- **A new case** no longer offers "Put equipment in them right away" – you add equipment in the case detail.

### 4.14

- **Developer is at company selection** (a "Developer" tile below the companies) – no longer in company Settings, so it
  is available without an open company.
- **Demo invitations with status**: for each e-mail you can see whether they have registered, when they last signed in
  and whether they created a demo company.

### 4.13.1

- **Flash when scanning QR codes**: a "Flash" button at the top next to "Close" turns on the phone's torch – labels are
  easier to read in the dark. Shown where the phone and browser allow it (Android Chrome; mostly not on iPhone yet).

### 4.13

- **Invite to the demo only** (Settings → Developer): the invited e-mail may register but sees no company – after
  signing in they open their own demo company.
- **Push notifications – setup** is checked automatically; when everything is set, the key steps are hidden.
- **Equipment labels in a case**: the label also shows the case the piece is in (e.g. #3 and #4 → "Beam case #2") – on
  tape and on QR labels. On tape it can be switched off in "Edit label contents".
- **The "Outside cases" filter** also shows the remaining pieces of equipment that is partly in a case (e.g. 4 of 8
  outside a case).
- **Hooks, clamps and other lighting accessories** no longer have "Matches Capture" or "Copy of".

### 4.12.2

- **Tape labels – new look** in the app's style (dark mode too): options in one card, "How to print" collapsed, tape
  previews with the name of who the label belongs to, length and PNG.
- **Case labels** without equipment options (DMX address, modes, power draw, weight) and sorted #1, #2 … #8.
- **QR code only** without empty space after it – the label is exactly as long as the QR.

### 4.12.1

- **Art-Net / sACN node**: each port has a universe for Art-Net and for sACN separately (e.g. port 1 = Art-Net 0, sACN
  9); "Same for all" and "Consecutive from" for the chosen protocol. In the detail "Art-Net 1–4 → U0 · sACN 1 → U9 …".

### 4.12

- **Art-Net / sACN node** (lights → type "Converters (DMX / network)"): currently enabled protocols (Art-Net, sACN or
  both), number of outputs and which port sends which universe – also per port with both protocols. Quick buttons "Same
  for all" (splitter, e.g. ports 1–4 = universe 0) and "Consecutive from" (9, 10, 11 …). In the detail "1–4 → U0"; the
  printed DMX patch list shows for each line which node and port it comes from.

### 4.11

- **Taking out of a case = merging back**: when you take pieces out of a case (cross), they merge with the same
  equipment outside a case (e.g. 2 pcs into a case by mistake and back → again 10 pcs in one row).
- **Merge parts outside a case**: in the equipment group overview a button merges split parts outside a case into one
  – pieces, piece numbers and history (events, loans, service, hours) are carried over.
- **Case set**: in a case's contents the label's main item is bold, the secondary one normal, and equipment without a
  mark smaller and grey.

### 4.10

- **DIP switches on lights**: in the light form "The DMX address is set" – by display / in the menu, or by DIP switches
  (8, 9, 10 or 12) with a note (e.g. "switch 10 = mode"). For such a light the app shows **which switches to turn on**:
  for each piece in "DMX for all", on the printed DMX patch list (DIP ON column) and on the "My DMX address" label (DIP
  ON: 1, 5).

### 4.9.1

- **Database update with one file**: `supabase/update-all.sql` – all migrations from 0086 to the latest plus the
  repair ones 0071 and 0072; paste it whole into Supabase → SQL Editor and run (repeatedly too, without errors).
- **Repair 0070** no longer exposes Wi-Fi passwords or addresses when run again.
- **Pack list**: scanned individual pieces (piece QR) are saved **without signal** too and sent once there is a network.
- **README**: new screenshots – equipment by piece, task kanban, DMX patch list, tape labels.

### 4.9

- **Equipment in its own cover** (e.g. a speaker in a cover): "Has its own cover (not a case)" and which cover in the
  form. Such a piece is not in cases but is not reported as "outside a case" either; "in a cover" in the list, a Cover
  row in the detail.
- **Bag** with cases (next to case and rack) – e.g. a bag for stands; filters "Bags only", "Bag is empty".

### 4.8

- **IP and MAC addresses are guarded by the database** (permission "See IP and MAC addresses"): equipment IP and MAC are
  in a protected table, Wi-Fi network addresses (IP range, gateway, DHCP) are read only with the permission, guest
  devices too. Whoever lacks the permission does not see the addresses and does not delete them when editing equipment
  or a network.
- **Tape labels**: when printing from a PC each label has **its own length** (no empty tape at the end).
- **Companies and contacts**: the list shows the legal form (civic association, s.r.o. …) and the statutory body /
  director.
- **Pack list – QR of individual pieces**: a scanned piece (Beam 7R #7) is recorded ("scanned 7/16 pcs"); when all
  pieces are there, the item ticks itself off. A piece in a case that is whole in the pack list says "scan the case QR".
- Code tidy-up (lint without warnings).

### 4.7.2

- Tape labels are available via **QR labels → On tape** (buttons in equipment and case details removed).

### 4.7.1

- **Tape labels**: each label shows its **length in mm** (for setting up the printer / app); the "My DMX address" label
  can also show the **power draw (W / A)** – off by default.

### 4.7

- **You set the content of tape labels**: "Edit label contents" – for each kind switch individual details on / off (QR
  code, name, piece number, category, company name; line, address, mode, channels; W, A, kg; for a case category, rack
  in U, company). Category and company are off by default. Saved to the account (PC and mobile).
- **Tape colour**: white (black text) or black (white text) – the preview shows how the label will look.

### 4.6.1

- **The demo company** shows what's new since 4.0: DMX addresses for each light piece, power and weight (tape labels),
  sound and DMX patch lists at the festival, patch list templates, a civic association among companies and "Found…"
  switched on for QR. Existing demo companies are extended by themselves.
- **Notifications** (the full list): for merged equipment the piece count ("Beam 7R (16 pcs)").

### 4.6

- **QR without an account – "You found…"**: whoever scans a QR label with the camera and has no account sees the name of
  the item (also the piece number), the company name and contact (phone to tap, e-mail, web) – if the admin enables it
  in Settings → Company → Company details ("QR label without sign-in shows You found…"). Off by default; other data
  stays hidden. People from the company have "I'm from the company – sign in" on the same page and after signing in the
  item opens.

### 4.5

- **Tape labels** (e.g. 9 / 12 / 18 mm tape), for each piece separately – **QR + name** (Beam 7R #3), **my DMX
  address** (L1 · A017 · mode), the light's **DMX modes** and **power draw and weight** (W, A at 230 V, kg). Print from a
  PC through the driver (each label on its own "page" the size of the tape), or **PNG** for the printer's mobile app.
  Also for **cases and racks** (QR + name with number + category). The "Tape labels" button is in the equipment detail,
  the group overview, on a case, a case set and the QR labels.
- **Light power**: when you enter watts, the current at 230 V is shown (just write the watts from the light's plate).

### 4.4

- **DMX patch list on an event** (a new section in the event detail): line, address from–to, channel count, mode and the
  light from equipment. **From the event's lights** – filled from the lights on the event with their default line,
  address and mode (missing addresses filled consecutively); a check for overlapping addresses and exceeding 512;
  **print / PDF** by line with the number of used channels.
- **Patch list templates** for sound and DMX: on an event **Save as template** and **From template** with one click.
- **Patch lists** (a new tab): all templates in one place – create, edit rows (channels / lights), rename, delete.
- The backup also includes DMX patch lists and templates.

### 4.3.1

- **View of a single piece** (QR or clicking #1): instead of the piece count "Piece #1 · 2 pcs in this part in total",
  operating hours of just this piece and recording a reading straight for it.

### 4.3

- **Cases as equipment**: a set of identical cases has its own overview – click the row (the arrow on the right expands
  it in the list). For each case what is inside (also piece numbers) and the check; **Edit all at once**, **QR labels of
  all**, **All checked** and **Add another to the set**.
- **A piece of equipment**: the QR or clicking a piece (#1) shows just that piece, with a link to the whole part.
- **DMX for all at once** (light group overview): line, address and mode for each piece; **Calculate addresses** by the
  mode's channels (1, 17, 33…), a warning when exceeding 512.
- **Network permissions** (Settings → Permissions → Networks): see networks, see IP and MAC addresses, see Wi-Fi
  passwords (guarded by the database), network management (sign-in to routers).
- **Checks – permission** "See also things others are responsible for"; without it only mine.
- **Company Wi-Fi**: a network can belong to equipment or be a company network (headquarters, office, warehouse).
- **Legal form** for companies and contacts and in "Offer for": s.r.o., a.s., sole trader, civic association,
  foundation, municipality; based on it director / statutory body / chair… (the statutory body is also in the offer
  PDF).
- **Notifications**: equipment is counted in pieces ("Beam 7R (16 pcs)"); after **To tasks** the notification disappears
  while the task is open.
- **Price offers**: the hint about issuers is not shown once they are set.

### 4.2.1

- **Lights – DMX for each piece** (optional): with per-piece tracking, each piece gets a default line (universe), DMX
  address and mode (chosen from the light's DMX modes). In the detail for a piece "line A · addr. 017 · mode 16ch".

### 4.2

- **Checks** (a new tab): in one place cases and racks to check, equipment for reading operating hours and service. By
  default only what you are responsible for (Settings → responsibilities); after switching off "Only what I'm
  responsible for" also other people's things. Split equipment (e.g. 8× Beam in cases) is one row – a link to the
  overview where you read hours for all at once.
- **Bulk equipment editing**: Cancel and Save return to the group overview (not to a single part).
- **The full case name with its number** (Beam 7R Case #4) in the equipment detail, in the case choice in the form and
  in the warehouse.

### 4.1.2

- **Devices from your profile in another company**: when you have them recorded in another company, the red "Your
  devices are missing" is no longer shown, but "Your profile devices are not in this company yet" with an **Add here
  too** button.
- **"Fill in your details"** is no longer shown when your profile is filled in (the details are written to the card from
  the profile).

### 4.1.1

- **Read hours for all**: in the equipment group overview (e.g. Beam 7R in 8 cases) one date and the counter reading for
  each piece – saved at once, empty ones are skipped.
- The equipment list no longer has "Edit all at once" under the arrow (it is in the group overview).

### 4.1

- **QR code fix**: the QR led to an address without the app folder (…github.io/equipment/…), so the phone camera opened
  someone else's 404. New labels lead correctly – **QR labels need to be printed again**.
- **Notifications**: identical ones are merged ("Beam 7R (8×) – operating hours…", clicking opens the overview of all
  parts); each has **To tasks** – it creates my task with high (red) priority and a link.
- **My panel on mobile**: the Overview on mobile no longer has blocks below each other – there is a **My panel** button
  (a separate tab). PC and mobile have **their own layout** of blocks.
- **You set the Numbers block**: equipment pieces, in service, pieces outside a case, empty cases, events within 30
  days, loans, my tasks, overdue, to fill in.

### 4.0

A major version: equipment and cases by piece, tasks as a board, your own Overview. Together with 3.19–3.20:

- **Equipment group overview**: clicking a grouped row (e.g. Beam 7R or XLR) opens a page with all pieces #1…#16 – for
  each, which case it is in (link to the case), status, parts and lengths; from there **Edit all at once** and **QR
  labels of all**. The arrow on the right expands the parts right in the list.
- **A QR for each piece**: equipment tracked by piece has its own QR for each piece on the labels (Beam 7R #7). The QR
  finds the piece even if you move it to another case. Case labels also have a number (Beam 7R Case #4).
- **Printing without the browser's header and footer** (date, address, page number) – QR labels, offers, sheets, event.
- **Digital amplifier**: **amplifier ID** (e.g. HiQnet / network ID; for several pieces "#1: 101, #2: 102").
- **Outside a case** is counted in pieces ("37 pieces of equipment are not in any case") with what they are; equipment
  marked "Does not belong in a case" is not shown even in the "Outside cases" filter.
- **The demo company** shows what's new: a numbered case set, a 12U rack, lights by piece in cases, a digital amplifier
  with ID and presets, XLR in lengths, an empty case, tasks with priorities and a "Fill in" task (existing demo companies
  too).
- **Mobile**: a case's contents show the full equipment name (status and buttons below it).

### 3.20

- **Task kanban by anything**: columns by status, priority, category, person or due date. Moving a card changes the
  status, priority, category or assignee (the due date is changed in the task).
- **Task filter and sorting**: status (also done), priority, category, who, due date (overdue, today, within 7 days…),
  search; sort by importance, due date, priority, title or newest. It is remembered.
- **Fill in**: a button with the number of tasks from @todo / 31121800 – one click shows only what needs filling in.
- **Edit all at once** (equipment) shows a summary "16 pcs in 8 parts (#1–#16)" instead of one part's count and numbers.

### 3.19.7

- **Duplicate equipment**: a button in the equipment detail opens the new equipment form prefilled with the data (with a
  copy of the photo too) – change what you need and save. Serial and inventory numbers, MAC, IP, case and piece numbers
  are not copied.
- **Cables in one row**: all lengths of one type (e.g. XLR 1 m … 25 m) are under one row in the equipment list "XLR · 1,
  2, 3 … 25 m · 151 pcs"; expanded, the individual lengths from the shortest.

### 3.19.6

- **Edit all at once** – equipment: after expanding split equipment (e.g. Beam 7R in 8 cases) one form for all parts.
  Name, manufacturer, model, category, parameters, note, photo and other shared data are carried over to all; count,
  piece numbers, case, serial and inventory numbers and status stay with each part.
- **Edit all at once** – cases: for a set of identical cases the dimensions, weight, label category, case / rack (U),
  check priority, owner and note for all at once.

### 3.19.5

- **Add to case** by kind of equipment: equipment counted only by number has "10 / 10 pcs" and Add; equipment by piece
  offers the piece numbers directly (#13 #14 …, also "All") – without a count.
- **Equipment in one row** is sorted when expanded: first the pieces outside a case, then cases by piece numbers (Case
  #1, #2 … #8).

### 3.19.4

- **Add equipment to case** offers only equipment that is not in any case yet. Moving from another case is behind the
  checkbox "Also equipment already in another case"; equipment also shows piece numbers and the full case name (#).

### 3.19.3

- **Equipment in one row**: equipment split into cases (e.g. 12 pcs in the warehouse and 2 pcs in each case) is under
  one row in the equipment list – "16 pcs · 12 outside a case · 4 in 2 cases"; clicking expands which pieces are in
  which case.
- **Case contents** also show piece numbers ("Beam 7R · 2 pcs · #1, #2").

### 3.19.2

- **Duplicate case**: a button in the case detail creates another piece of the set with the next number (Case 3 → Case
  4) – the same dimensions, weight, category, case / rack (also U), location, owner, check priority, note and photo (also
  the label photo). **Equipment is not copied** – the new case is empty.
- **Empty case**: a warning in the detail (with an Add equipment button), an "empty" label in the list and an "Empty
  cases and racks" bar that filters them with one click.

### 3.19.1

- **Exact pieces into a case**: when adding equipment to a case, "Choose numbers" – pick e.g. #7 and #8 and exactly
  those go into the case; the rest keeps its numbers. Until now a split-off part got #1, #2 again.
- **Equipment**: split equipment shows the piece numbers and which case they are in ("#7, #8 · in Beam 7R Case #4").
- **A task from a number and date**: you cannot type "@" into a number field (kg, pcs…) – type **31121800**; in a date
  enter **31. 12. 1800**. A task "Fill in: …" is created as with @todo and the value is cleared.

### 3.19

- **@todo in any field**: type `@todo` (or `@addtodo`) e.g. into Weight and a task "Fill in: Weight – equipment name" is
  created with a link back to the form. Can be used several times, also for one item.
- **Tasks**: coloured priority (grey none, blue low, yellow medium, red high – change the colours in Settings →
  Account), filter by priority, person and text, and a **Kanban view** (moving between columns).
- **Overview**: the side column is always there – My tasks (even when you have none), a **month calendar**, **numbers**;
  "Edit this column" – switch blocks on, off and reorder them (saved to the account).
- **Case or rack**: a rack has its height in **U** (e.g. 12U), filter "racks only". Identical cases are under one row in
  the list ("4× case"); clicked, Case #1, #2… with which pieces are inside. In the detail "… #4".
- **Label**: a "From case name" button for custom label content.
- **Equipment that does not belong in a case** (ticked in the form) is no longer reported as "outside a case".
- **Statistics and the case list** count **pieces** (20 cables under one item = 20 pieces).
- **Operating hours and service notifications** are seen only by whoever is responsible for that equipment (if set).
- **VAT payer**: the VAT ID appears only after ticking "VAT payer" (company, partners, s.r.o. / sole trader, offer). The
  issuer's contact is in three fields – phone, e-mail, web (the web is in the PDF too).

### 3.18.1

- **Price offer PDF** in the layout of a usual company offer: "PRICE OFFER" with a number, the supplier on the right
  (company ID, tax ID, phone, e-mail), "Offer for:", issue date, event, venue and service date, parts "A. …" with a row
  "Price for part A", total price, SUMMARY and "Prepared by".

### 3.18

- **Price offer by link**: "Link for the client" creates an address where the client views the offer without signing
  in, prints it and **accepts or rejects** it (with a note too). The offer status changes by itself and you get a
  notification.
- **Event from an offer**: one click creates an event with the name, venue and client from the offer; equipment chosen
  from the warehouse in the prices is added to the event.
- **S.r.o. / sole trader for a company** (Settings → Company → Issuing offers): tick how the company issues and fill in
  the details; the offer has buttons only for what is enabled.
- **Offer**: "Prepared by" with one click me or the CEO; save the client to Companies and contacts; the list in a part
  can be clicked from your own equipment; **new PDF design** like a classic document (supplier / customer, table,
  signature).
- **Amplifier analogue / digital**; for digital the number of presets (suggested for known models) and a list of presets
  linked to a speaker – the speaker detail shows which amplifier has its preset.
- **Networks → MAC addresses**: members' devices are marked as Wi-Fi or LAN (ethernet) card.
- **Pinned companies** are remembered with the account – the same on every device.
- **Check for updates** in Settings → Account and in About.

### 3.17.1

- Technical maintenance: the equipment form is split into smaller parts (Light, Sound, Video separately), so further
  changes are faster and safer; the push notification function has automated tests.

### 3.17

- **Price offers** (a new module in the menu; also from the event detail with the "Price offer" button): header with
  number and date, event, venue and delivery date, **Offer for** (can be chosen from Companies and contacts) and **parts
  A, B, C…** with subparts **A1, A2** – description, list (bullets), "Price includes" and price.
- **Part price in three ways**: type an amount (or text, e.g. "on request"), build it **from warehouse equipment**
  (pieces × days × rental price) or from **custom items** (transport, technician…) – also combined.
- **Max budget**: the sum, how much is left and a bar are always visible at the top; when choosing equipment you see
  what is over budget.
- **Issuers**: one company can issue offers for several entities (e.g. s.r.o. and sole trader) – chosen in the offer; a
  non-VAT payer has prices without VAT. Prices with VAT, + VAT or without VAT.
- **Summary** and **total (discounted) price**, notes and "Prepared by"; **part templates** for repeated use; **Preview
  and print / PDF** on A4 with the company logo; offer status (draft, sent, accepted, rejected).
- **Permissions** in Settings → Permissions → Price offers: who sees them, who creates and edits them and who deletes
  (by default the warehouse worker sees and edits, only the admin deletes).
- The original offer from an event by price list stays as "Quick offer".

### 3.16

- **Pack list without signal**: ticking shows at once; without a network it is saved in the phone and sent by itself
  when there is signal ("Waiting to send: 3" at the top, "waiting to send" with the item). The last loaded pack list is
  remembered, so it can be opened offline too.
- **Settings → Developer** (only the app developer sees it): database status, the push notification setup guide and
  requests for a new company in one place.

### 3.15

- **Nivtec stage plan for an event**: in the stage calculator choose an event and "Save plan to event" – the whole input
  is saved (dimensions, height, stairs, skirt, railing, catwalk, risers). It is also saved with "Add parts to event".
- The **event detail** has a "Stage 8 × 5 m" card with a summary; "Open plan and print" opens the calculator with the
  plan loaded (drawing, deck order, legs, print). For another event the saved plan can be loaded with a button.
- Saving a plan works even when the parts are not assigned to equipment yet.

### 3.14

- **Creating new companies with approval**: a new company is created only by the app administrator (developer) or
  someone they allow. Others send a **request** (name and note) instead of "Create a new company" and see that it is
  waiting for approval. The administrator gets a notification and approves or rejects the request in Settings; the
  requester gets a notification and after approval creates the company themselves. The demo company and creating a
  company for a partner stay unchanged.
- You record the administrator (developer) in the SQL Editor in the `app_developers` table – while nobody is there,
  anyone can create companies.

### 3.13

- **Price offer history**: on the offer page "Save offer" saves an exact copy (rows, amounts, VAT) with a number within
  the year (e.g. 2026/012). The "Saved offers" list has the date, amount and status (draft, sent, accepted, rejected);
  "View" opens the saved version exactly as it was, and it can be printed.
- **Own equipment in several companies**: a change of the original item (name, count, parameters) is carried over to
  the copies in other companies by itself – the "Sync copies" button stayed just in case.

### 3.12

- **Monthly attendance report** (Attendance, for the admin): for the chosen month per person the hours at the company,
  at home and at events (from event time sheets), hourly rates and the proposed reward.
- **Hourly rates** at the company, at home and at events are entered right in the table; only the admin and that person
  see them.
- **Write to Rewards**: the reward is added with one click with a breakdown ("Attendance 10/2026 – company 8 h, …");
  an already written one shows "in Rewards".
- **Export to Excel** for the accountant: a Summary sheet (hours and rewards per person) and Records (each day
  separately).

### 3.11

- **My calendar** ("Choose a company" → My calendar): all events from all companies where you are in the crew, by month,
  in the company colour; overlapping events are red ("Overlaps with …"). Tapping opens the event.
- **Event crew**: whoever is in another company's crew at that time is in the "In another company" group (with the date)
  and in the choice "– in another company"; the company does not learn where.
- **Event equipment**: for your own equipment shared with another company, the pieces that are on that company's event
  at that time are subtracted, with a warning.

### 3.10

- **Notification bell** in the header: number of unread, a list of notifications from all companies (also without push
  enabled), tapping opens the event / task (for another company the company switches by itself), "Mark all read" and
  "Delete read".
- **New notifications**:
  - to the crew when an event's date or venue changes, or when it is cancelled,
  - to whoever created the event when someone from the crew declines (with the reason),
  - to the crew an hour before the meeting,
  - to whoever created a loan when it is overdue (once a week).
  Meetings and loans are checked by the `pg_cron` scheduler in Supabase (every 15 minutes).

### 3.9.1

- Companies and contacts: new hints in the Name and Legal name fields.

### 3.9

- **Responsible persons** (Settings → Permissions → Responsible persons, for the admin): e.g. "Lights" – all equipment
  of the kind light, "Sound" or "Case LED" – a specific case; who is responsible (several people too) and what to do:
  read operating hours every N days, check the case every N days.
- The responsible person sees "My responsibilities" on the **Overview** – what is overdue (e.g. read hours of 16
  lights), with a link to Equipment or Cases.
- **A mobile notification** arrives in the morning when something is overdue (at most once a week per task) – if the
  `pg_cron` scheduler is enabled in Supabase and push is set up.
- The **case** and **equipment** detail shows "Responsible: Jano (Lights)".

### 3.8

- **Push notifications – guide** (Settings → Account, for the admin): keys are generated in the browser, links lead
  straight to the right places in Supabase, the function code is copied with one button and one SQL command is enough
  instead of a Database Webhook. The "Check setup" button shows what is still missing.
- **Companies and contacts**:
  - for a company the **legal name** (official name if different from what you call the company), **VAT ID** and **CEO
    / director**,
  - the choice **RigTrack: They don't use it / They already have a company in RigTrack / Create a company for them**; it
    finds an existing company by company ID, name or legal name and offers linking by itself – creating a company that
    exists is no longer offered,
  - people at a company can be **edited** and also have a **date of birth**.
- **Company logo**: on upload, background removal can be switched off, and in settings you choose the display –
  automatic, original colours without a backing, with a white backing, always white or always black (with a preview on
  light and dark).
- **Choose a company**: pin a company with a pin – pinned ones are at the top.
- New cable: the first length also has the length in the name ("XLR 5 m", "XLR 10 m"), so "XLR" next to "XLR 1 m" is
  not created.

### 3.7.6

- Nivtec stage: the separate "I want edge trims" is removed – "I want a skirt" adds the skirt and the trims it hangs on
  to the chosen sides.

### 3.7.5

- **Who made the cables**: "All one person" (just the name, applies to all lengths and pieces) or "Different people" –
  for each length who made how many pieces (e.g. 5 m: Jano 2, Fero 8), with the number of pieces without a maker. More
  pieces than the length has cannot be saved. Before, with several lengths the same makers were copied to each.
- The Delay and LED calculators have the "In development" warning like Stage.

### 3.7.4

- New cable: lengths and piece counts are in one list (Length – Pieces); "Add length" adds another row and each length
  is saved as a separate item. The length is no longer twice in the form.

### 3.7.3

- **Skills in My profile** (e.g. Avolites, GrandMA, Crown, working at heights): entered as tags with suggestions while
  typing, and carried over to the employee cards in all companies. Shown as tags on the card and in the People list;
  search in People also finds by skill.

### 3.7.2

- Employee card: with "Take details from my personal profile" switched on, phone, e-mail, birthday, name day, driving
  licence and social networks are locked right away – they are changed in My profile. When switched off, they can be
  edited in that company.

### 3.7.1

- Fixed: details from My profile (phone, e-mail, birthday, name day, driving licence, social networks) are carried over
  to employee cards in all companies again; all cards are synced once when `0086` runs.

### 3.7

- **Wider and clearer on PC**: "Choose a company" with companies in a grid and tiles My profile, My equipment, My
  devices and My statistics; About and What's new are wider too (with a side list of versions). On the Overview on PC,
  My tasks are in the side column. The demo company is just a small link next to your own companies.
- **My profile – photo**: uploaded to your employee card in all companies at once (also for helpers).
- **My equipment**: add your own equipment and your own case / rack right from "Choose a company" – to one or all of
  your companies; "Edit" opens the item in the company.
- **My devices → "Also to equipment"**: a powerful laptop or tablet can be put on an event as your equipment.
- **My statistics**: filter by company, year and month; events and days at events, hours worked (events, company, home),
  rewards and average per event, drives and kilometres, a chart by month, what you did most often, most frequent
  clients and venues.
- **Networks**: a switch at the top Wi-Fi networks / IP table / MAC addresses (IP sorted by number). **Guest devices**
  (e.g. a visiting sound engineer): name and surname, contact, device, MAC, fixed IP (with a free one suggested) and
  until when it is valid – only those who edit equipment see them.
- **Cases**: several cases at once always work (also without a template) and equipment is split into them right away –
  e.g. 8 cases with 2 lights each out of 16. In the case detail, for equipment with more pieces you choose how many to
  put in (the rest stays). The case list shows the case photo, otherwise the photo of the label's main item or the
  equipment inside. The label got Truss and Stage categories.
- **Equipment by piece**: columns Serial number, Purchase date and the new **Bought from**; the inventory number of a
  piece is gone (a piece is identified by its number #1, #2…). The purchase date at the bottom is not shown with
  per-piece tracking.
- Filters in Equipment and Cases: sorting on the left, next to "More filters".
- Fixed: social networks from the profile are carried over to employee cards again.

### 3.6

- **My equipment in several companies** ("Choose a company" → My equipment): equipment you own can be added with one
  click to another of your companies too – it will be there as your own equipment (it can be put on an event). Each
  piece shows which companies it is in; "Update copies" carries over changes (name, count, parameters) and it can be
  removed from a company.

### 3.5

- **Push notifications on mobile** (Settings → Account → Mobile notifications): a notification arrives when someone adds
  you to an event crew or assigns you a task – even when the app is not open. It is switched on for each device
  separately; the "Send a test" button checks that they arrive. On iPhone only from the app added to the home screen.
- **My profile – social networks**: Instagram, Facebook, TikTok, LinkedIn, YouTube and web are entered once and carried
  over to the employee cards in all companies.
- **"Choose a company"**: companies are the main thing again; My profile, My devices and My statistics are small buttons
  next to the heading (with a link back to the companies).
- **Nivtec**: the build order goes by rows – first the whole back row, then the next ones towards the front.

### 3.4

- **Nivtec – stage plan**: in the drawing each deck has a number (build order from deck 1) and size, and blue dots show
  in which corners of which deck there is a leg – a corner without a dot rests on the neighbouring deck's leg. Can be
  switched off.
- **Print / PDF** for the stage: prints the drawing with the parts list (without menu and controls).
- **Cables – who made them**: a cable records who made it, also split (of 10 XLR, Jano made 8 and Fero 2). Statistics →
  People has a ranking of who made the most cables.
- **Statistics → Equipment**: how many metres of cable you have by connector (XLR, extension cords…).
- **Equipment owner**: the team manager can add a person without an account (e.g. a temp worker) right in the owner
  choice.

### 3.3

- **Invoice for equipment pieces**: in an order, for an item "I already have it in equipment – just link" choose the
  equipment and pieces (e.g. `1-4`). The piece count in equipment does not change, the purchase is only assigned.
- Linking also works **afterwards** for an older order ("Link with equipment I already have") and the link can be
  removed.
- **Equipment detail**: each piece shows "invoice (supplier, date)" or "no invoice"; purchases show which pieces they
  cover and whether there is an invoice.

### 3.2.1

- **"Choose a company" clearer**: buttons Companies, My profile, My devices and My statistics at the top – only the
  selected part is shown. With an unfilled profile a dot shines on the button.

### 3.2

- **Who drove** (event detail, below Transport): for each day the driver (member or external), car, direction (there,
  back, both) and kilometres are recorded – empty km are calculated from the distance from the warehouse. A driver from
  the crew can record themselves.
- **Employee card**: a new "Drove" section – where, when, which car and how many km in total.
- **Statistics → People**: a ranking of drivers by kilometres driven (with the number of drives) for the chosen year.

### 3.1

- **My statistics (all companies)** on the "Choose a company" screen: for each company how many events you had in the
  chosen year, how much you earned, how many hours you worked (events and company / home) and totals for all time and
  all companies.
- **About page**: what RigTrack can do, how to start and how it handles your data. The link is in the footer – at
  sign-in, company selection and in the app.

### 3.0

- **My profile for all companies** ("Choose a company" screen): name, phone, e-mail, birthday, name day, driving licence
  and home address are entered once. They are written to the employee card in every company by themselves – also in a
  new company right after joining. Until the profile is filled in (name and phone), the app reminds you.
- **Employee card – "Take details from my personal profile"**: on by default; when switched off, the card in that
  company is edited separately, when switched on again it syncs with the profile.
- **My devices for all companies**: a phone, laptop or tablet with a MAC address is recorded in all companies at once;
  a device shows in which company it is missing and you add it there with one click. Networks and IP addresses stay
  separate for each company.
- The home address from the profile is also carried over to attendance (working from home).

### 2.19

- **Clients and their history**: a company in "Companies and contacts" has its own page – number of events, first, last
  and next event, revenue from events (for those who see income), a list of all events (as organiser and partner) with a
  link to the offer, and loans (by company ID or name).
- Older events where the company is only written as the organiser are counted too.
- The company list shows the number of events for each and can be sorted by name, number of events or last event. In
  the event detail the company has a "History" link.
- Orders: Statistics is no longer there twice – the button next to "Add" stayed.

### 2.18

- **Attendance outside events too**: on the Overview "Start at the company" and "Start at home" – you can start on site
  (within 300 m of the warehouse or home address), then Break, Waiting and Finish as at an event.
- **Home address** (Settings → Account → Attendance): seen only by the person and whoever manages the team.
- **Attendance page** (in the menu): my times for 7 days, a month or 3 months with a total; whoever manages the team
  sees everyone, filters by person and can correct or delete times.
- **Statistics → Hours worked** counts events as well as work at the company and at home.

### 2.17

- **Groups of people in permissions** (Settings → Permissions): create groups (e.g. Drivers, Sound engineers), add
  members and each group has its own column in the table. A group member may do what their role allows plus everything
  the group has ticked. An exception for one member still takes priority.
- **A clearer equipment form**: with "Track each piece separately" the pieces (inventory and serial number, purchase
  date) are shown right below and the piece count is entered only once – custom piece numbers are hidden in "Pieces have
  other numbers?".
- Field groups (Sound, Light, Network…) can be collapsed by clicking the heading and the app remembers it. **Network**
  appears only after ticking "The device is on a network" and **Service** after ticking "Regular service".

### 2.16

- **Amplifiers**: power at 2 Ω, 4 Ω and 8 Ω per channel, bridge 4 Ω and 8 Ω, and country of manufacture.
- **Data by piece**: for equipment tracked by piece each piece has its own inventory and serial number and purchase date
  ("Data by piece" in the form, with Pieces in the detail). Search in Equipment finds these numbers too.
- **Operating hours by piece**: when reading, you choose the piece (e.g. each amplifier has its own counter), an overview
  of each piece's last reading and a chart for the chosen piece.
- **Warehouse – scanning**: "Scan" shows where the scanned case or equipment lies (marks the place on the plan). With a
  place selected, "Store here by scanning" stores cases one after another. Places (racks) have their own QR labels –
  scanning shows what lies on them.
- **Warehouse – search by number**: you find a case also by its label, the number on the label and **old numbers** (a
  new field on the case).
- **QR code as PNG**: on the QR labels you can download just the QR code without text (one or all).
- The in-app "What's new" no longer shows technical notes about the database.

### 2.15

- **Activities at events** (Settings → Reminders, admin only): your own list, e.g. loading, unloading, checking and
  storing truss, cabling check – defaults with one click, they can be added, reordered and switched off.
- **Who did what** (event detail): people are recorded for each activity – members and externals. A person from the
  crew can record themselves ("I did it").
- **Statistics → People**: hours worked per person (from time sheets and attendance) and for each activity a ranking of
  who did it most often – for the chosen year.

### 2.14

- **Meeting for an event** (event detail → Meeting and attendance): date, time and place – at the company (warehouse),
  at the venue, a hotel or another address (prefilled) and the radius within which arrival counts (300 m by default).
- **Attendance by location** (voluntary – everyone switches it on in Settings → Account → Attendance): around the
  meeting time the Overview shows a card with an **I'm here** button, which unlocks when you are on site. The arrival
  time is set by the server, the location is not stored anywhere.
- **Break and Waiting** (e.g. when waiting for someone): the time is not counted until you click Continue. **Finish**
  writes the attendance into the event's time sheet by itself (breaks and waiting are subtracted).
- **Overview for the leader**: who arrived when, whether arrival was verified by location, breaks, waiting and time
  worked. The leader can correct times and minutes – the time sheet is corrected with them.

### 2.13.2

- **Fix: My devices could not be added or edited** (error "Could not save") – the app sent the ethernet / LAN MAC under
  a wrong column name.
- **Equipment value without depreciation**: equipment has only the purchase price (per piece and total), Statistics the
  sum of purchase prices in total and by category.

### 2.13.1

- **Stage without duplicate fields**: the deck brand is now in "Manufacturer / brand" (with Nivtec, Bütec, Litec
  offered) and the general Category is not shown for stage – the type (decks, legs…) replaces it. A brand entered before
  moves to Manufacturer by itself when editing.

### 2.13

- **When I can't** (Calendar): everyone records when they cannot work (holiday, school…). The calendar has a new kind
  "Who can't", so you see who is missing when.
- **Crew availability on an event**: above the crew choice there is an overview of who can work at that time, who
  cannot (and why) and who is on another event. In the "Who" choice it is next to the name and a warning pops up when
  chosen.
- **Signing on mobile for a loan**: the loan detail has Signatures – on handover and return both the borrower and the
  company sign with a finger on the phone. The signatures are printed on the loan sheet (PDF).

### 2.12

- **QR labels**: the equipment and case details have a "QR label" button and Cases has "QR labels" (all at once, 3 in a
  row on A4). On the flight case label the QR code is at the top right and can be switched off. The QR is a plain link:
  the phone camera opens the detail even without the app.
- **Scanning**: the "Scan" button in Equipment and Cases opens the camera and the scanned label opens the detail. In the
  **pack list** a scanned case or equipment is ticked off straight away – just walk past the cases with your phone.
- **Equipment value**: you can enter the purchase price per piece and over how many years it depreciates (4 by
  default). The detail shows today's value (with per-piece tracking by each piece's purchase date), Statistics the total
  value and value by category. Prices are seen only by those who can edit equipment.
- **Piece history**: the equipment detail has "Change history and damage" – who changed what (move, status, count…) and
  recorded damage, together with events, loans, service and purchases that were already there.

### 2.11

- **Pack list** (event detail → Pack list): when loading and on return the crew ticks off cases and loose equipment; you
  see who ticked what and when, and what has not come back yet. Anyone in the event crew can tick.
- **Price offer** (event detail → Offer): equipment with rental prices × days, transport by km, staff, discount and VAT,
  with the company header – for print or PDF. The browser remembers the offer settings.
- **Schedule for the crew** (event detail → For the crew): a mobile overview – where to go (navigation), which days you
  are going, the programme by day, who is going with phone numbers, the organiser and links (rider, lightplot…).
- **What you may not do, you do not see**: the menu and overview show only modules you have permission for. A Helper
  additionally does not see calculators, networks, office or statistics.

### 2.10.1

- **Settings can be collapsed** – clicking a section heading collapses / expands it and the browser remembers it.
- **Permissions table on mobile**: the permission name stays visible when scrolling sideways and there is a hint that the
  table scrolls with a finger.

### 2.10

- **Check levels** (Settings → Reminders): none / small / medium / large and after how many days each is checked. Applies
  to **cases and racks** (level "none" = no check) and to operating hours.
- **Operating hours** (amplifiers, lights and other): tick "Track operating hours" and choose the check level; the
  equipment detail has a **chart** of how the hours grow and the average hours per month.
- **Lamp / halogen**: when it was last replaced and the counter reading at replacement – the detail shows how many hours
  it has run since.
- **Tasks after an event** can have assignees – e.g. the social media maker gets "Photos for social media" after every
  event.

### 2.9.3

- **Repair of value checks and functions**: `0072_repair_checks_functions.sql` sets all value checks (check
  constraints) and database functions to the current version – e.g. "violates check constraint
  event_payments_method_check" with the demo company. Generated from the resulting schema, does not change data, can be
  run several times (after 0071).

### 2.9.2

- **Repair of the whole database with one file**: `0071_repair_all_columns.sql` adds every missing column in all tables
  with permissions (e.g. "column vat of relation event_payments does not exist" with the demo company). It is generated
  from the resulting schema, does not change existing data and can be run several times.

### 2.9.1

- **Wi-Fi networks fix** ("Networks could not be loaded"): `0070` creates or completes the network tables if 0055 was not
  run or ran in an older version. Can be run several times. The message in Networks also shows the technical reason.
- The database check also detects older versions of 0055 and 0052.

### 2.9

- **Cameras**: full frame / APS-C sensor or action camera, and whether it has an HDMI output.
- **Stands** for speakers and microphones (Sound → Stands group).
- **Demo company fix** ("column networks of relation member_devices does not exist"): `0069` adds missing device and
  owner columns if 0052 / 0059 ran only partly. Can be run several times.

### 2.8

- **New kinds of equipment**: **IT** (phone, tablet / iPad, laptop, computer, router / network) and **Appliances**
  (coffee machine, fridge, kettle, heater – with power).
- **Video**: cameras, tripods, lenses and gimbals too.

### 2.7

- **DJ equipment**: year and country of manufacture, colour and condition (new / excellent / good / worn / damaged).
- **Cable without a "set"**: a new cable has an "Add another length" button – each length is saved as a separate item.
- **Events**: client and organiser are one (the organiser is entered); document upload removed (riders via links, old
  documents stay); the Stage button removed from the event; calendar only "Add to Google Calendar".
- **Notifications** are at the top of the app as a collapsible bar (not a separate page in the menu).
- **Missing migrations** are seen only by the developer (Overview, Settings → Database status); others see "contact the
  app developer" with the feature.
- **DMX dip switch**: also flipped switches (ON at the bottom).

### 2.6

- **Lights – type in groups**: moving (beam, wash, spot, hybrid), static (LED PAR, LED bar), effects (blinder, strobe,
  pixel line, laser, special effects), profile / theatre (profile, fresnel), machines (smoke, hazer, fazer) and
  **accessories** (hooks, clamps, barn doors, converters, lighting console, licence keys, fluids) – accessories without
  power, source and DMX.
- **Truss**: 1- / 2- / 3- / 4-point, ground support, accessories, stands / lifts; for 1–4-point the shape (straight,
  corner, T, cross, box, circle) and section length.
- **Stage**: decks (brand – e.g. Nivtec original – and size) or accessories.
- **Video**: the type is chosen from a list (LED panel, LED processor, TV, monitor, projector) instead of checkboxes.
- **Power (W)** is asked only where it makes sense (lights, active PA, amplifiers, processors) and is no longer shown in
  the equipment list – it is in the detail.

### 2.5

More detailed equipment:

- **Sound – PA group**: Line array (LA system), Live / portable PA (top), Monitor, Sub, Mixer, Amplifier, Processor /
  DSP and Stagebox. For PA (top, monitor, sub, LA) data from the spec sheet: active / passive, power continuous /
  program / peak, impedance, LF and HF driver, max SPL continuous and peak, sensitivity, frequency range and response,
  coverage, crossover, **bi-amp**, connectors and pole mount; for a sub the design (direct / horn / snail) and its own
  delay.
- **Mixer**: analogue / digital, channel count, for digital the card (Dante, MADI…). **Stagebox**: card / protocol.
- **Microphone**: wired / wireless, dynamic / condenser (a condenser switches on 48 V in the patch list by itself); for a
  wireless one the capsules that fit (also "New capsule"). **Wireless system and in-ear**: frequency range.
- **Cables**: type Cable / Adapter / **DI box** (active / passive) – the DI box is also offered in the patch list.
- **Weight (kg)** for every piece of equipment.
- **DMX dip switch**: 9 / 10 switches, ON at the top / OFF at the bottom, order (switch 1 on the left or right).

### 2.4

- **DMX dip switch** in Calculators: address → which switches to turn on (also with values 1 + 4 + 32…), clicking the
  switches back to an address, 9 or 10 switches; addresses for a row of lights (start, channels per light, count) also
  rolling over to the next universe, with the dip setting for each light.
- **New equipment**: "Kind" also has **Cable set** and **Microphone capsule** (they open their own form); "Add" in
  Equipment is one button again.

### 2.3

Tidying up the app:

- **Calculators** are one menu item – Nivtec stage, Sub delay and LED wall, with tabs between them.
- **Orders**: tabs Orders | Statistics | **Wantlist** (Wantlist is no longer separate in the menu; whoever has no orders
  opens the Wantlist directly from the menu).
- **Service**: tabs Records | **Service requests** | **Service technicians** (no longer separate in the menu; whoever has
  no service opens their requests from the menu).
- **Service requests for cars too** – a car has a "Report a fault" button, the form has a car choice.
- In an event, "Electricity – phases" lets you try another connection (e.g. 32 A instead of 16 A) without editing the
  event.

### 2.2

- **Phase balancing in an event** ("Electricity – phases" section): the event's equipment is split over L1–L3 (also 2
  phases or 1) as evenly as possible, taking other phase loads into account; shows kW and A per phase against the
  event's connection (CEE 16 / 32 / 63 / 125 A, socket) – an overloaded phase is red – and what goes on which phase.
  Equipment without power entered is listed so it can be filled in.
- **The annual report** is no longer in the menu: it shows at the top only on 31 Dec and 1 Jan (can be closed),
  otherwise it is in Statistics.
- **Office without prices**: only who bought what and how much is recorded; statistics in pieces and packs.

### 2.1

- **Sound patch list** for an event: channel, what goes on it, stagebox and input, source – a microphone from equipment,
  a wireless microphone with a capsule, a DI box or a port (XLR / socket or jack) – stand, phantom 48 V and note. The
  next channel is prefilled (channel +1, the same stagebox, the next input), the app marks duplicate channels, a patch
  can be loaded from another event. **Print / PDF** on A4 with a summary of what to prepare (microphones, capsules, DI,
  cables, stands).

### 2.0

A major version: RigTrack is no longer for just one company – companies can be linked and work together.

- **Linked companies** (Settings → Linked companies): linking with a company code, the other side confirms. Each company
  chooses what it shares:
  - **equipment** – shown at the partner in Equipment (More filters → Company: ours / ours and linked / partner only),
    without prices, serial numbers and notes;
  - **contacts** – in Companies and contacts tick "Share with linked companies" for a company; the partner sees them in
    the "From linked companies" section and can copy them;
  - **shared events** – in the event detail "Shared event with companies": you write what you supply, they what they
    supply (also equipment rental); the partner sees the event, date, venue and programme in Events.
- **New kinds of equipment**: **Video** (LED panel with pixel pitch – pixels are calculated, TV / monitor / projector
  screen with resolution and diagonal, LED processor with CH count, chip, USB / Ethernet control and HDMI / DVI / SDI /
  DisplayPort / VGA inputs) and **DJ equipment** (mixer, player, turntable, all-in-one console, PC controller).
- **LED calculator**: **phase balancing** (16 A circuits by column split over L1–L3, also 2 phases or 1, taking other
  phase loads into account), **pixel map (PNG)**, **Novastar settings** (outputs, start X / Y) and **slices for Resolume
  Arena** to download; panel P3.9 500×1000 per your data (12.5 kg, 275 W).
- **Equipment**: "Add" is a menu (equipment, cable set, capsules); Networks / IP only in the menu; on mobile "More
  filters" and sorting are the same size side by side.

### 1.19

- **Annual report** (menu → Annual report): events and days by month, who was at how many events, most frequent clients,
  bought equipment, services, damage and injuries, completed tasks; with permission also money (income, purchases,
  office, rewards, income − expenses). The admin sets in Permissions who sees it and who sees the money in it. It can
  be printed.
- **Import and export in Settings**: export everything (ZIP) or one module (Excel), **restore from backup** (adds missing
  records, does not change existing ones) and equipment import / export from Excel (moved from Equipment). The backup
  also includes capsules, service requests, office, damage and injuries, and post-event tasks.
- **Partner companies**: in Companies and contacts a "Create a company for them in RigTrack" button (company ID, tax ID
  and address are carried over, you are the admin and invite their people); when someone creates their own company, the
  app suggests the data that companies where they are recorded as a contact have about them.
- The LED calculator preselects the processor from your equipment.

### 1.18

- **Helper role** (a temp worker to help): sees only events where they are in the crew, only views equipment and cases,
  tasks, team and suggestions; sends service requests and sees only their own. The admin can allow case checks with the
  new permission "Check case contents" (applies to all roles).
- **LED calculator**:
  - **several walls at once** (Wall 1, 2, 3…, each a different size and panel) and a total for all;
  - **LED panels from the warehouse** – tick "LED panel" in equipment (size, pixels, weight, power); the calculator
    shows have / need and for missing ones you choose a **subcontractor** from Companies and contacts;
  - **truss by the sections in equipment** (truss with length) – how many sections of which length are needed and
    available;
  - **processor** (e.g. Novastar 4 / 6 / 8 / 16 outputs or yours from equipment – "LED processor"): port wiring by
    column, how many processors are needed and **the layout of walls into Full HD inputs** (several walls in one image,
    what does not fit goes to HDMI 2 as a second image);
  - **wall drawing** (panels, truss, towers, motors, dimensions) with download as an image.

### 1.17

- **LED calculator** (menu → LED calculator): from the wall size the number of panels (round to nearest / never larger /
  never smaller), the real size and m², resolution and aspect ratio, processor ports, weight, power, current and the
  number of 16 A circuits. By construction – hung on truss with motors, a ground-supported truss gate or stacked on the
  ground – it calculates the truss from the sections you have (3 / 2 / 1 / 0.5 m), joints with conical couplers, pins
  and R-clips, corner blocks and bases, hanging bars, slings, tops (2 endless loops), shackles, hanging points and the
  load per point with a warning when the motor's capacity is exceeded. Panels and material per bar / point / joint can
  be adjusted, the app remembers the settings.

### 1.16

- **Tasks** – several people per task, categories (web, social media…), filter by category; **post-event tasks**
  (templates that are created by themselves when an event ends) and a warning about tasks hanging for more than a month.
- **Office** – water, coffee, cups, sugar, milk, tea…: stock, who bought what (also the pack size, e.g. 1 kg of coffee)
  and statistics (who used how much, how much of what was bought).
- **Damage and injuries** – a record with the person, event, equipment, costs and who pays; statistics per person.
  Injuries are seen only by the admin, the person concerned and whoever recorded them.
- **Social networks** on the employee card; the name in the profile and on the card is synced.
- **A new company** takes over your personal details (phone, birth date, driving licence…) from the previous company.
- **Database status** in Settings (and a warning for the admin on the Overview) – which migrations are missing.
- A new version notice with a link to What's new; the company name on the Overview; the logo in What's new leads to the
  Overview; all equipment filters are under "More filters"; a demo company error shows the exact reason.

### 1.15

- **Big equipment filter** – kind, sound type, owner, manufacturer, warnings (service, restock, hours), Capture match,
  purchase year, with IP / MAC, with links; sorting (name, last edited, purchase date, piece count). The filter stays
  after returning from the detail.
- **Equipment** – purchase date of the whole item and per piece, links (manual, fixture, firmware…), for lights "copy
  of" and whether it matches Capture (yes / partly / no + why).
- **Microphone capsules** – their own list (Equipment → Capsules), on an event you choose which and how many go.
- **Cases and racks** – check priority (high 14 days / normal 60 / low 180), "To check", filter (check, priority,
  location, owner, category, contents) and sorting.
- **Orders** – who ordered, "not for us" (for whom), "add nothing to equipment", "without invoice"; filter, sorting
  (date, added, price) and **statistics** (by month, suppliers, who ordered).
- **Service requests** – anyone reports a fault (also from the equipment detail), service changes the status and
  replies; others see their own.
- **Contact from the phone** – for companies and the organiser "From phone" (Android) or from a .vcf file (iPhone: Share
  contact).

### 1.14.1

- **Database check** – `supabase/check-migrations.sql` lists which migrations the database has and which are missing
  (changes nothing). Missing older ones (`0020`–`0048`) are in `supabase/upgrade/`, newer in `supabase/migrations/`.
- Adding and editing equipment and cases also works on a database without migration `0052` (the owner is not saved
  then); an error shows the exact reason.

### 1.14

- **Multi-day events** – a programme by day (build, event, packing, travel, day off) with times and a note; for each day
  who from the crew goes (click the name).
- **Companies and contacts** – a new directory of organisers and partners: a group with company ID, tax ID and address,
  and people with phone numbers (each can be saved to contacts); on an event the organiser (several companies too) and
  cooperating companies, and whether they use RigTrack.
- **Rider, lightplot and links** – links with a tag on an event (rider, lightplot, stage plot, contract, photos…); we
  recommend a shared folder in Google Drive.
- **Transport and kilometres** – the event address, km from the warehouse **calculated from the map** (or by hand), the
  route in Google Maps; by day how many cars, how many trips, where people slept and extra km; total km for the event.
- **Personal time sheet** – on an event everyone records time from–to, breaks and expenses (fuel, food,
  accommodation…); only they and the admin / CEO see them.
- **Company details** in Settings – legal name, company ID, tax ID, VAT ID, registered office, CEO, contact and the
  **warehouse address**.
- **Devices** – a laptop etc. can also have a second MAC (ethernet / LAN); for a network you choose Wi-Fi or cable.
- **The organiser in the event form** is chosen from Companies and contacts or a new one is created (saved to the
  directory); an old text organiser can be saved to the directory with one click.
- Renamed: **Purchases → Wantlist**, **Cases → Cases and racks**.

### 1.13

- **Welcome questionnaire** – after signing in a new member fills in phone, e-mail, photo, position and birthday;
  everything is written to their card in Employees.
- **Employee card** – date of birth, name day and driving licence categories (clickable).
- **Birthdays and name days** – a notice at the top for colleagues (congratulations for the person celebrating) and in
  the Calendar.
- **Missing devices** – until a member records a phone, tablet / iPad and laptop with MAC, a red warning shines at the
  top; only the admin can grant an exception (e.g. no tablet) in their card.
- **Company news** – a new event and crew assignment are shown at the top to everyone, with a **Read** button.
- **Attendance confirmation** – a crew member clicks **I can / I can't** (and writes why); others see it.
- **E-mail for a new event** – the admin / CEO switches it on in Settings → Account (Edge Function `notify-new-event`).
- **App on the home screen** – a guide for iPhone, Android and computer, where an Install button is available too (in
  Settings → Account and on mobile on the Overview).
- **The demo company** has more: employees, devices, Wi-Fi networks, service technicians, service, rewards, income and an
  employee's own equipment.
- **Database in one file** – `supabase/baseline.sql` (state after `0058`) for a new installation.

### 1.12

- **Networks** – a new module: company Wi-Fi networks (e.g. a router for each mixer) with password, IP range, gateway,
  management IP, router model and **DHCP** range; a **QR code to connect** and reading a network from a QR code; the
  router management sign-in is seen only by those who may edit equipment.
- **All IP and MAC addresses** of equipment and members' devices in one table, by network, with prefix (/24), DHCP, a
  warning about duplicate IPs and a suggested free IP (outside the DHCP range).
- **Members' devices** (phone, laptop, iPad) are not equipment: each has Wi-Fi networks with IP and MAC, can be edited;
  the warehouse worker and admin record them for others too and see them in the employee card.
- **Who has an account** – the admin sees for members and invitations whether the person has an account, a confirmed
  e-mail and when they last signed in.
- **Invitation only** – only an invited e-mail can create an account (a hook in Supabase needs to be enabled).
- **CEO role** – the same rights as admin.
- **Employees' own equipment and cases / racks** – an owner for equipment and cases, "Belongs to: …" in the list and
  detail.
- **Employee card** – every member has one automatically; devices, own equipment, past events and for the admin /
  leader a yearly overview: how many events they were and were not at, days at events, roles and earnings.
- **Equipment by kind** – sound, light, stage, truss, cables…: DMX modes only for lights, cables and consumables without
  network and service, empty data is not shown in the detail; IP with prefix and an "IP from DHCP" option.
- **Delay calculator** – a sub's own delay (horn / snail) in equipment and in the calculator, for each sub separately
  and what to set in the processor; it is also counted when aligning with the tops.
- Clicking **RigTrack** leads to the Overview; in the bottom bar on mobile the **Overview is always first**.
- Fixed "your version" in What's new (1.1 vs 1.11); editing equipment shows the exact reason if it does not load.

### 1.11

- **Service technicians** – a directory of people and services for equipment and cars (company, phone, e-mail, address,
  what they do). Chosen for equipment service, a car record and as a car's **regular service**.
- **To contacts** – the event organiser, loan customer, service technician and employee can be saved to the phone with
  one click (.vcf).
- **To calendar** – an event and a loan are added to the phone / Outlook (.ics) or straight to Google Calendar; the
  Calendar exports all events and loans at once.
- **Collapsing sections** – equipment, crew, weather, photos, documents… on an event, loan, car, equipment and employee
  can be collapsed by clicking the heading; the browser remembers it.
- **Weather** – clicking a day shows the hourly forecast (rain, wind), links to Windy and Meteoblue.
- **Delay calculator** – aligning tops and subs, delay tower, **cardioid** (behind each other, side by side in a row,
  stack), **end-fire**, a straight row and **arc delay**; air temperature, choosing a sub from equipment with box
  dimensions, front / back estimate by frequency, a drawing from above.
- **Box dimensions** for speakers, subs and monitors.
- **My devices** – everyone records their phone, laptop or iPad with MAC address in Settings → Account; the admin and
  warehouse worker see them in the IP / MAC table.
- **Deleting a company** – the admin permanently deletes a company with all data and files in Settings (confirmed by the
  name).
- **What's new** – clicking "RigTrack v…" in the footer opens an overview of changes by version.

### 1.10.3

- The footer only has "Report a bug"; the "Bug reports" list is a button on the report page (and the admin also has it in
  Notifications).
- Deployment to GitHub Pages sees the Supabase variables also from the github-pages environment and stops with a clear
  error without them.

### 1.10.2

- The installed app looks for a new version by itself (when returning to the app and every hour) and offers "Update".

### 1.10.1

- "Bug reports" are no longer in the menu but in the footer next to "Report a bug".

### 1.10

- **Reporting a bug** – a "Something not working? Report a bug" link below every page: a description, an optional
  screenshot (also Ctrl+V); the page, version, company and browser are attached by themselves.
- **Bug reports** (link in the footer) – the author sees their own, the company admin their company's reports, the app
  developer all. The admin and developer change the status (new / in progress / resolved / won't fix) and write a reply
  to the author.
- New reports are in **Notifications** and arrive by **e-mail** to the developer and the company admin (Supabase Edge
  Function `notify-bug-report` + Resend).

### 1.9

- **Deployment to GitHub Pages** – with every push to `main` the app is tested, built and deployed to
  `https://<user>.github.io/RigTrack/`.
- The app can run in a subfolder (addresses, icons, PWA, links from e-mails); a directly opened subpage works.

### 1.8

- **Venue and electricity for an event:** indoor / outdoor / both, the power connection (230 V socket, CEE 16 / **32** /
  63 / 125 A five-pin, generator, no connection), the number of connections and a note. Until the connection is known,
  the event detail highlights it. It is also in the event print.
- **Weather for outdoor events:** a forecast from Open-Meteo for the event days (up to 16 days ahead) – temperatures,
  rain, wind gusts – and warnings for storms, rain, strong wind (truss, skirts) and frost. The place is searched by
  "Place for weather", otherwise by the venue.

### 1.7.1

- The stage calculator no longer shows a tips box; the deck to start building with is marked in the floor plan (1).
- The development server restarts by itself after the version in `package.json` changes, so the footer shows the
  current version.

### 1.7

- **Employees** – a new module: the team with photo, position, phone, e-mail, skills and a note, today's status (free /
  at an event / unavailable), **when they can't** (holiday, school…) and upcoming events. Members show up by themselves,
  temp workers without an account can be added by name. Everyone edits their own card and their own "when I can't";
  others are managed by whoever has the new permission Employees – manage.
- The event crew shows when someone is unavailable at that time.
- **Nivtec stage:** the floor plan marks the deck to start building with (1), and the tongue is drawn by the deck
  orientation (long side to the back: tongue back and right, start at the back left; long side to the front: tongue
  back and left, start at the back right). In the calculator you choose which smaller decks fill the rest (e.g. only 2
  × 0.5 m or only 1 × 0.5 m); the 2 × 0.5 m deck was added to the defaults.

### 1.6

- **Equipment packages** – in Settings → Packages, sets of whole cases and equipment with counts are put together (e.g.
  "Small sound package", "Large lighting package"), sorted by category.
- On an event and a loan a package is added with one click; counts are added to what is already selected, and equipment
  already in an added case is not added twice.
- Packages are also in the company backup.

### 1.5

- **Reminders for loans too** – the same rules are shown when creating and editing a loan.
- **How many are needed:** a rule can require at least one piece, or **a given number per piece** (e.g. 4 speakers = 4
  NL4 cables). The reminder says how many are missing and the **Add 3 pcs** button adds exactly that many (for equipment
  already selected it increases the count).

### 1.4

- **Event reminders** – in Settings → Reminders you set rules "when X is on the event, remind Y" (by equipment,
  category, case, kind, sound type or text in the name). E.g. amplifier → NL4 cabling, lights → case with hooks. When it
  is missing on the event, a reminder appears with the equipment with an **Add** button (or equipment choice) and **Not
  needed**.
- The rules are also in the company backup.

### 1.3

- **Statistics:** besides choosing what to see, you can **reorder** them – sections and individual statistics with up /
  down arrows; "Original order" restores them.
- **Nivtec stage** (in development):
  - **catwalk** – an extension from the stage (side, position, width, length) at the same height, with legs shared with
    the stage, an optional skirt and an opening in the stage's skirt, trims and railing;
  - **risers** – one or more (e.g. for drums), size, height, position on the stage, **fixed on legs or on wheels**, an
    optional skirt at the riser height;
  - the Nivtec settings have a leg with a wheel for mobile risers.

### 1.2

- **Statistics → Money** with a year choice:
  - for the company (whoever has the permission): income from events with and without VAT, rewards to members, what is
    left after rewards, income by month, a pie by payment method, by member and by role at the event;
  - for everyone: **my earnings**, a pie by role (lighting tech, sound engineer…), best months and earnings by year.
- Widgets a member has no permission for are not even offered in statistics.

### 1.1

- **Export to Excel** in the Bin (deleted records, also with a kind filter) and in Change history (who changed what and
  when – the whole history, not just the last 200 records, by the chosen filter).

### 1.0

The first complete version. Compared to the previous interim versions it adds:

- **Equipment:** DMX modes of lights, sound types (mixer, microphone, speaker…), kinds Truss and Stage, a colour bar
  by category, an **IP / MAC address** table with search and duplicate check.
- **Excel:** export and import of equipment and cases in one file – a sheet for each category, an empty template with
  explanations, a preview and error check before writing.
- **Events:** organiser, description and times, photos, **A4 / PDF print** with an equipment checklist, **event income**
  (cash / account / invoice through a company, with and without VAT), **equipment import from Capture** (Equipment
  Report in HTML or PDF), a warning about a case without a contents check.
- **Nivtec stage** (in development): a calculator of decks, legs, stairs, trims, skirts, railing, braces and
  accessories with a floor plan and adding to an event.
- **Orders:** purchases from second-hand sites (Bazoš, Kleinanzeigen, Willhaben, eBay…) and a purchase photo.
- **Photos** for cases and for "buy / want someday" items.
- **Demo company** for every user with a reset to the original state.
- **Backup of the whole company** as a ZIP with Excel files.
- Version number in the footer and in settings.
