# Build plan, day by day

December 10, 2026 to January 7, 2027. Tick each box as you go. `BUILD-GUIDE.md` has the details for every "step" number, and `PRINT-LIST.md` has the print settings.

**The four dates that matter**

| Date | What must be true |
|---|---|
| Sun Dec 13 | Everything is ordered |
| Sun Dec 20 | All parts are printed and the wood is cut |
| Thu Dec 31 | The dock works, or you freeze what works and film that |
| Wed Jan 6 | Submitted, one day early |

The official deadline is **Thursday, January 7 at 11:59 pm Central, which is 9:59 pm in California**. The $499 entry fee is due at the same time. It is separate from the parts budget.

**Jobs.** Give each one an owner: **Build** (printing and assembly), **Code** (firmware and app), **People** (interviews and the drone), **Story** (brief, website and video).

## Week 1: order, print and call people (school week)

**Thu Dec 10**
- [ ] Check what you already own against the order list: an old Ethernet patch cable, foam tape, screws and tools.
- [ ] People: ask the police drone unit for a visit, and for a parked Skydio X10 to test the fit. Ask for Dec 28 to 30 or Jan 2 to 3. This is the slowest item in the plan, so start today.

**Fri Dec 11**
- [ ] Order items 1 to 4 on the list tonight: lift motor, rods, turntable and load cell.
- [ ] People: email one drone pilot and one dispatcher for a 15-minute call next week.
- [ ] Story: read the 10 Innovation Brief questions and the official student guide. The whole brief has a 3,000-word limit. Split up the questions.

**Sat Dec 12**
- [ ] Order everything else in the "Order now" part. Pick sellers that deliver by Dec 18.
- [ ] Buy one 1 kg spool of PLA and one of PETG today, so printing can start this weekend.
- [ ] Buy the plywood, dowel, turntable and wood screws at a local store.
- [ ] Print the tolerance test piece in PETG, about 1 h 20 min. Follow `TOLERANCES.md` and set the slicer once. Then print 1 corner bracket and 1 module lid.
- [ ] If those fit, print the other 7 corner brackets in PETG, about 4.5 hours.

**Sun Dec 13**
- [ ] Finish any orders.
- [ ] Print the module parts: 2 tubs, 2 pouch frames, 1 latch arm and the second lid, about 6 hours.
- [ ] Story: write a first draft of the brief, even a rough one.

**Mon Dec 14**
- [ ] Print the carousel disc overnight, about 9.5 hours.
- [ ] People: follow up on the calls.

**Tue Dec 15**
- [ ] Print 5 cups and 5 charge posts, about 9 hours. Print the home-switch post too.
- [ ] Code: load the firmware on the ESP32 if it has arrived. Nothing else needs to be connected.

**Wed Dec 16**
- [ ] Print 4 corner guides, the electronics tray and the release servo post, about 9 hours.
- [ ] People: interview 1. Write down one quote you are allowed to use.

**Thu Dec 17**
- [ ] Print the drone mount (latch core, slide, 4 feet, X10 saddle, universal saddle) and the carousel index parts, about 9 hours.
- [ ] People: interview 2.

**Fri Dec 18**
- [ ] Print the rod clamps, end-stop posts, tag reader bracket, release finger, cable clips and, if you want panels, the panel parts, 7 to 9 hours.
- [ ] Check every delivery against the list. Buy missing items locally or reorder with fast shipping tonight.

**Sat Dec 19**
- [ ] **Measure the motor, bearing blocks, load cell and turntable with calipers.** Compare them with the table in `BUILD-GUIDE.md`. If one is different, stop and change the CAD first.
- [ ] Print the motor bracket, nut bracket, lift platform and lift carriage, about 9 hours.
- [ ] Cut the wood. Drill the pilot holes.

**Sun Dec 20**
- [ ] Print the carousel stand and hub, about 12 hours.
- [ ] Melt in all the brass inserts. Clean up the prints.

## Week 2: build (winter break)

**Mon Dec 21**
- [ ] Steps 1 and 2: base and posts.
- [ ] Step 3: lower half of the lift.

**Tue Dec 22**
- [ ] Step 4: lift carriage, with the load cell overload stop set using a 3 kg weight. It must slide freely by its own weight before any power goes on.
- [ ] Code: on the bench, set the 12 V to 5 V converter to 5.0 V with a meter. Then connect the ESP32.

**Wed Dec 23**
- [ ] Step 5: deck. Run the lift up and down by hand.
- [ ] Step 12: cut the 4 carbon legs (mask on, cut wet) and glue the mount. Let it cure overnight.

**Thu Dec 24** (half day)
- [ ] Steps 6 and 7: carousel stand, disc and cups.

**Fri Dec 25**
- [ ] Day off.

**Sat Dec 26**
- [ ] Step 8: electronics tray and wiring.
- [ ] Bench test 1: check for shorts with the meter, then first power-up. Motor driver at about 1 A, nothing on the lift.
- [ ] Bench test 2: the lift finds the bottom switch, then rises 209 mm. Both switches stop it.

**Sun Dec 27**
- [ ] Step 9: corner guides, release servo and finger.
- [ ] Step 11: build the second module first, because it has no electronics yet. Then start module 1, which gets them.
- [ ] Swap the charger board's small resistor to 3 k **before** the first battery charge. Charge in the LiPo bag with someone watching.

## Week 3: test, fix and fit a real drone (winter break)

**Mon Dec 28**
- [ ] Bench test 3: the lift raises the second module into the empty mount, with about 1 kg on the mount, and it latches.
- [ ] Bench test 4: pull down on the latched module by hand with about 1 kg. It must hold. Do it 10 times.
- [ ] Finish module 1. Set its servo booster to 5.0 V before you connect the servo.

**Tue Dec 29**
- [ ] Bench test 5: the dock reads the tag and weighs the module. Write down the scale error.
- [ ] Bench test 6: the dock refuses a module that is too heavy, expired, not seated, or sent with a forged or reused approval. If a too-heavy one passes, the load cell overload stop is touching too early.
- [ ] Weigh the mount and both modules. Replace the estimates on the website and in the brief.

**Wed Dec 30**
- [ ] Run 30 or more refusal cycles and log every one, including failures.
- [ ] Time 10 swaps with the dock and 10 by hand. This is your main number for the brief.
- [ ] First choice for the drone visit. See "The drone demo" below.

**Thu Dec 31**
- [ ] Fix the worst problem only.
- [ ] Add labels. Step 10, the back panel, is optional.
- [ ] **Freeze the build.** Film a clean run today, even if it is not perfect. That is your backup clip.

## Week 4: video and submission

**Fri Jan 1**
- [ ] Rest, or catch up one day.
- [ ] Story: finish the video script. It must run 3 to 5 minutes.

**Sat Jan 2**
- [ ] Film the dock demo: one good swap, the refusals, then a person approving the release. Film each step without cuts.
- [ ] Backup day for the drone visit.

**Sun Jan 3**
- [ ] Film the team, the problem and the interview quotes.
- [ ] Last day for the drone visit. After today, use the stand-in.
- [ ] Story: put the real test numbers in the brief.

**Mon Jan 4** (last day of winter break)
- [ ] Edit the video to under 5 minutes. Upload it to YouTube or Vimeo as unlisted or public. Also save it as an MP4 under 800 MB, because the portal wants the file too.
- [ ] Update the website with real photos and numbers.
- [ ] Make the list of references. You can also attach up to two extra files, such as the refusal log.

**Tue Jan 5**
- [ ] Have a teacher and one person who knows nothing about it read the brief and watch the video. Fix what confused them.
- [ ] Open the website and video links on a phone that is not signed in.

**Wed Jan 6**
- [ ] Pay the entry fee, if it is not paid yet. **Submit everything tonight.** Save a screenshot of the confirmation.

**Thu Jan 7**
- [ ] Spare day only. The portal closes at 9:59 pm California time.

## Watch the printer

- **First layer:** stay for it on every print. If a corner lifts, stop and clean the bed.
- **Every 1 to 2 hours:** look at it, or use the printer's app and camera. Do not leave it running in an empty house.
- **After each print:** weigh the part and type it into `weigh-in.csv`. If it is more than 10 % off the grams in `PRINT-LIST.md`, something went wrong.
- **After each new spool:** print the test piece again.

## The drone demo

1. **The plan is a parked drone.** Strap the mount to the belly, set the drone on the dock, and let the lift latch a module under it. This shows the whole swap with no flying.
2. **Before strapping anything on,** measure the belly. Check that the straps miss the sensors, vents and battery latch. The drone's owner must agree.
3. **Fly only if the drone's operator decides to.** The mount has never flown and is not cleared to fly. It must pass the pull test first. Use a dummy payload, the operator's own pilot, and no people underneath.
4. **If no X10 is free by Jan 3,** use a Holybro X500 from a school or club, or a flat board with the mount strapped to it. Say on camera that it is a stand-in.

## If you fall behind

Drop things in this order:

1. Panels and front window.
2. Module 1's servo and lights. Show the approval step on the bench instead.
3. The carousel. Load modules onto the lift by hand.

Never drop these: the lift latching a module, the weight and tag check, the refusal log, and the interviews. If the lift is not moving by Dec 29, turn the screw by hand on camera and say so.

## Not sure yet

- Delivery dates are the biggest risk. The plan has only two or three spare days.
- Winter break is listed as Dec 21 to Jan 4 on calendar websites. Check your own school's calendar.
- Print times come from the slicer. Nothing has been printed yet.
