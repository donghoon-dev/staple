# Changelog

User-facing release notes. The in-app copy lives in `src/data/changelog.ts` and must match this file and `package.json` (`npm test` checks it). Versioning rules: [ADR 0009](docs/adr/0009-versioning-and-roadmap.md).

## v0.9.2 (2026-12-01)

Replace photo, AI re-label, closet search & archive.

- Added Change photo on both garment detail and draft review screens so you can take or pick a replacement photo (with immediate crop & 90° rotate) without deleting the garment.
- Added Re-label with AI on saved garments — available in Edit mode and right after replacing a photo — filling fresh AI tags into the edit form for you to review before saving.
- Added season filters and free-text search (name, fabric, color, slot, note) to the Closet pieces tab, plus Archive / Restore for out-of-rotation pieces.
- Improved Looks usability: tap any card directly in Grid view to edit, customize AI look suggestions before saving, view saved looks containing a garment on its detail page, and automatically clean up outfit references when a garment is deleted.
- Refined AI error messages to distinguish rate limits (429), request errors (400), and busy/network errors (503), and fixed Gap & Guide cache refresh after adding a Buy or Pass item to Closet.

## v0.9.1 (2026-11-30)

Fix AI look suggestions & photo edit labels.

- Simplified the Gemini JSON schema for AI look suggestions so real closets with random garment UUIDs never hit Gemini's constrained-decoding state limit (HTTP 400), while keeping strict server-side closet UUID validation.
- Updated photo crop buttons across Closet detail, Review, and Add to reflect both cropping and 90° rotation (Crop & rotate / Edit).

## v0.9.0 (2026-11-30)

Saved looks & AI outfit suggestions.

- Added a Looks tab inside Closet so you can assemble and save go-to outfits from your existing pieces in a clean vertical flat-lay board (tops, bottoms, footwear, with outerwear and accessories neatly beside them).
- Added a quick 'Pick a look' selector for effortless mornings, Large / Grid views, and season & occasion filters (Daily, Work, Weekend, Smart).
- Added AI look suggestions tailored to your body profile and real closet — optionally anchored to any garment (including straight from a garment's detail screen) — with one-tap Save to looks.
- Refined Korean copy across the app to a calmer, more consistent editorial tone.

## v0.8.0 (2026-11-30)

In-app account deletion & offline shell.

- Added in-app account and data deletion under Profile → Delete account & data, permanently removing your account, profile, personal matrix, garments, photos, and Buy or Pass history.
- Added a minimal offline PWA shell (Service Worker) so opening Staple without a connection shows a clean Korean/English offline screen with a Retry button instead of a browser error.
- Updated the Privacy Policy (effective 2026-11-30) to document instant in-app account deletion.

## v0.7.4 (2026-11-30)

Speed & reliability polish.

- Pinned Vercel server functions to Seoul (icn1) to sit right next to Supabase and cut cross-region latency on every tab and action.
- Eliminated redundant background draft checks and double Closet refreshes on tab switches, added automatic recovery + failure notices for stalled AI labels, and uploaded up to 3 photos in parallel on Add.
- Fixed profile form fields snapping back after saving, kept all tabs fresh after garment/profile changes, optimized Buy or Pass image loading, and preserved the original photo when re-cropping on Buy or Pass.
- Improved mobile polish: cached rotated/cropped images (with iOS Safari CORS cache safety), cleaner Korean line wrapping (keep-all), larger language toggle tap targets, and proper back navigation on Privacy & What's new.

## v0.7.3 (2026-11-30)

Cleaner Gap & Guide layout.

- Split Gap & Guide into two focused tabs — Next buys and Checklist — to cut down scrolling and visual clutter.
- Recommendation cards now keep #1 expanded and #2–#4 collapsed into scannable 1-line summaries (tap any card for tailored specs, closet pairings, and Buy or Pass).
- Checklist items are now compact 1-line rows with Missing / Owned / All filters, owned garment thumbnails, and tap-to-expand details.

## v0.7.2 (2026-11-30)

Category-aware tags & 90° photo rotation.

- Footwear and accessories no longer show garment-only Fit and Weight fields across review, detail, edit, and Buy or Pass screens.
- Added a 90° rotate button inside the photo cropper so sideways or upside-down flat-lay photos can be fixed right inside Staple.

## v0.7.1 (2026-11-30)

Crop & review before AI labeling.

- Photos added on Add now stay in a local staging grid until you tap Start AI labeling, so nothing is uploaded or sent to AI by accident.
- Crop or remove any photo right from the staging grid (re-cropping always starts from the original uncropped photo), and retry failed uploads in one tap.

## v0.7.0 (2026-11-30)

Personal essentials matrix.

- Customize your essentials matrix directly from Gap & Guide: hide standard slots that don't fit your routine, promote Tier 2 staples to Tier 1 priority, or add up to 20 personal staples with your own colors, fabric, and seasons.
- Ask the AI matrix assistant in plain language (e.g. remote casual or formal office) for a structured diff proposal, then selectively check and apply only the changes you want.
- Custom and promoted slots flow automatically into Gap & Guide progress, personalized recommendations, AI photo labeling, and Buy or Pass — while saved garments always keep their original tags safe.

## v0.6.0 (2026-11-30)

Personalized recommendations.

- Gap & Guide now ranks your top missing essentials by season, foundation tier, category balance, lifestyle, and how well they pair with pieces you already own.
- Generate body- and closet-tailored fit, fabric, and color specs plus concrete outfit pairings with clickable items from your closet — cached automatically until your closet or profile changes.
- Jump straight from any recommendation card into Buy or Pass with the recommended spec pre-filled as your note.
- Added an expandable Tier 2 checklist on Gap & Guide so you can track seasonal and refined staples alongside Tier 1.

## v0.5.2 (2026-11-30)

Photo crop, price & purchase date.

- Crop photos right inside Staple with corner drag handles and quick Full / Upper / Lower / Shoes presets — works on Buy or Pass, Add (Crop & add 1 photo), draft review, and already-saved garments.
- Added optional Price (type an exact price or tap a quick range) and Purchase date (calendar picker) fields when reviewing or editing garments.
- Closet cards now show the category name alongside the staple slot so full-body photos stay easy to tell apart in the All view.

## v0.5.1 (2026-11-30)

Edit saved garments.

- Edit any saved garment from its detail page in Closet: update name, category, staple slot, primary & secondary colors, tone, material, weight, seasons, fit, role, and note.
- Added an optional secondary colors field to tag editing so multi-color pieces are easier to refine.

## v0.5.0 (2026-11-30)

Buy or Pass.

- Snap an item or upload a shop screenshot on Buy or Pass to get a Strong Buy, Conditional Buy, or Pass verdict against your saved closet and body profile.
- See close duplicates in your closet, 2–3 concrete outfit pairings with clickable pieces you already own, and fabric/fit advice in your chosen language.
- Recent checks are saved so you can revisit them, record whether you bought or skipped an item, add a bought item straight to your closet, or delete the record.

## v0.4.0 (2026-11-29)

Korean and English.

- Staple is now in Korean. Switch between 한국어 and English any time in Profile → Language, or on the sign-in screen.
- New garment names, types and materials are written in your language. Garments you already saved keep their names (you can edit them).
- Gap & Guide, tags and colors are shown in your language; the privacy policy and release notes are available in both.

## v0.3.0 (2026-11-29)

Add many, review later.

- Add several photos at once, or shoot one after another. Labeling runs in the background, so you can keep adding or leave the screen.
- Closet shows a Needs review row. Tap a labeled photo to check its tags, save it, re-label it with a note, or discard it.
- A notice pops up when labels are ready, with a shortcut to review them.
- Labeling is much faster (a few seconds instead of about 30).
- Privacy policy updated: photos are stored when uploaded, before you review them.

## v0.2.0 (2026-11-29)

Your closet, saved.

- Sign in with Google. Your closet and profile are private to your account.
- Profile: set your essentials matrix (Men's or Women's), height, weight, body traits, lifestyle and things to avoid.
- Add: labels now use your profile's matrix, and Save to closet stores the photo and tags.
- Closet: your saved garments in a photo grid with category filters. Tap one to see its tags or delete it.
- Gap & Guide now counts the staples you actually own.
- Privacy policy updated for saved data.

## v0.1.0 (2026-11-29)

First preview.

- Install Staple on your home screen and move between Closet, Buy or Pass, Add, Gap & Guide and Profile.
- Add: snap a garment and AI suggests its category, colors, fabric, fit and staple slot. You can edit every tag. Saving to your closet arrives in 0.2.
- Gap & Guide: see the Tier 1 staples for the Men's or Women's matrix, with in-season gaps first.
- Privacy policy and these release notes are now in Profile.
