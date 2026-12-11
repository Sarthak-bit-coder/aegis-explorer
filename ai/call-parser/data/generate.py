"""Synthetic 911 call generator for the Aegis call parser. Every call is made up. No real call data is used or needed.

python3 ai/call-parser/data/generate.py [N] [seed]   -> writes train.jsonl, dev.jsonl and keywords.json next to this file.

Each row: text, module (BLD bleeding kit, NAL naloxone, FLT flotation, COM radio relay, NONE), call_type, injuries, hazards,
location, people, keywords, and tags (clean | noisy | ambiguous | multi). The labels come from the template, so they are exact.
The quoted holdout set (tests/bench/holdout.json) was written separately and is never used here.
"""
import json, random, re, sys
from pathlib import Path

N = int(sys.argv[1]) if len(sys.argv) > 1 else 4000
rng = random.Random(int(sys.argv[2]) if len(sys.argv) > 2 else 7)
pick = rng.choice

WHO = ['my husband', 'my wife', 'my son', 'my daughter', 'a man', 'a woman', 'an old man', 'a teenager', 'my friend', 'my brother',
       'my sister', 'a kid', 'my dad', 'my mom', 'a guy', 'a lady', 'a coworker', 'my roommate', 'a stranger', 'my neighbor',
       'my grandpa', 'a hiker', 'a cyclist', 'a worker', 'my boyfriend', 'my girlfriend', 'a homeless man', 'a student']
PLACES = ['the corner of 5th and Main', '1420 Oak Street', 'the Walmart parking lot', 'Riverside Park', 'Highway 40 near mile marker 12',
          'the high school gym', 'apartment 3B on Elm', 'the bus station', 'Lincoln Elementary', 'the Shell station on Route 9',
          'the trailhead off Pine Ridge Road', '88 Maple Avenue', 'the downtown library', 'the county fairgrounds', 'Lake Harmon boat ramp',
          'the pier at Sunset Beach', 'the Old Mill bridge', 'Cedar Creek campground', 'the construction site on 3rd', 'the mall food court',
          'the back of the Kroger', 'Exit 22 on I-70', 'the rail yard', 'the quarry off Miller Road', 'the soccer fields on Grant',
          'the Motel 6 room 112', 'Hawk Mountain summit trail', 'the marina dock C', 'the subway platform at Central', 'the farm on County Road 7']
HAZ = {'fire': ['the house is on fire', 'smoke everywhere', 'flames coming out the window'],
       'weapon': ['he still has the knife', 'the shooter is still around', 'there is a gun'],
       'traffic': ['cars are flying by', 'it is in the middle of the road', 'traffic is not stopping'],
       'water': ['the current is really strong', 'the water is freezing', 'the waves are huge'],
       'weather': ['it is getting dark', 'a storm is coming in', 'it is snowing hard', 'there is lightning'],
       'gas': ['I smell gas', 'there is a gas leak'],
       'electrical': ['there are power lines down', 'a wire is sparking'],
       'dog': ['there is an aggressive dog', 'the dog will not let anyone near'],
       'terrain': ['it is a steep drop', 'the ground is unstable', 'loose rocks everywhere']}

# module -> list of (template, call_type, injuries, hazards, keywords). {w}=who, {p}=place, {h}=hazard phrase.
T = {
 'BLD': [
  ('{w} got stabbed, there is blood everywhere', 'assault/stabbing', ['stab wound', 'severe bleeding'], ['weapon'], ['stabbed', 'blood']),
  ('{w} has been shot in the leg at {p}', 'shooting', ['gunshot wound'], ['weapon'], ['shot']),
  ('{w} cut {x} arm with a chainsaw and it will not stop bleeding', 'industrial injury', ['laceration', 'severe bleeding'], [], ['chainsaw', 'bleeding']),
  ('car crash at {p}, {w} is bleeding really bad from the head', 'traffic collision', ['head wound', 'severe bleeding'], ['traffic'], ['crash', 'bleeding']),
  ('{w} fell on glass and sliced {x} leg open', 'fall/laceration', ['laceration'], [], ['sliced', 'glass']),
  ('there is a deep gash on {x} thigh and it is spurting', 'laceration', ['arterial bleed'], [], ['gash', 'spurting']),
  ('{w} lost a finger in the table saw', 'amputation', ['amputation', 'severe bleeding'], [], ['saw', 'lost a finger']),
  ('someone got hit by a train at {p}, the leg is mangled', 'train strike', ['crush injury', 'severe bleeding'], ['traffic'], ['mangled', 'train']),
  ('{w} was attacked by a dog and {x} arm is torn up', 'animal attack', ['bite wound', 'bleeding'], ['dog'], ['attacked by a dog', 'torn']),
  ('we need a tourniquet, {w} is losing so much blood', 'hemorrhage', ['severe bleeding'], [], ['tourniquet', 'losing blood']),
  ('shots fired at {p}, two people down and bleeding', 'shooting', ['gunshot wound', 'severe bleeding'], ['weapon'], ['shots fired', 'bleeding']),
  ('{w} got impaled on a fence post', 'impalement', ['penetrating wound'], [], ['impaled']),
  ('motorcycle wreck, {w} has a bone sticking out and blood pouring', 'traffic collision', ['open fracture', 'severe bleeding'], ['traffic'], ['bone sticking out', 'blood pouring']),
  ('{w} slipped with a box cutter and hit {x} wrist, blood is soaking through towels', 'laceration', ['laceration', 'severe bleeding'], [], ['box cutter', 'soaking']),
  ('{w} has a nosebleed that will not stop and takes blood thinners', 'hemorrhage', ['bleeding'], [], ['blood thinners', 'will not stop']),
 ],
 'NAL': [
  ('{w} overdosed and is not breathing', 'overdose', ['respiratory arrest', 'overdose'], [], ['overdosed', 'not breathing']),
  ('I think {w} took too many pills, {y} is passed out and lips are blue', 'overdose', ['unconscious', 'cyanosis'], [], ['pills', 'blue lips']),
  ('found {w} with a needle next to {z}, {y} will not wake up', 'overdose', ['unresponsive'], [], ['needle', 'will not wake up']),
  ('{w} snorted something at the party and is barely breathing', 'overdose', ['respiratory depression'], [], ['snorted', 'barely breathing']),
  ('possible fentanyl overdose at {p}', 'overdose', ['overdose'], [], ['fentanyl']),
  ('{w} is nodding out and making gurgling sounds, {y} uses heroin', 'overdose', ['respiratory depression'], [], ['heroin', 'gurgling']),
  ('{w} took {x} grandma\'s oxy and is unresponsive', 'overdose', ['unresponsive'], [], ['oxy', 'unresponsive']),
  ('someone is slumped in the bathroom at {p} with pinpoint pupils', 'overdose', ['unresponsive'], [], ['pinpoint pupils', 'slumped']),
  ('{w} smoked a pressed pill and collapsed', 'overdose', ['collapse'], [], ['pressed pill', 'collapsed']),
  ('{w} is turning gray and only breathing every few seconds after using', 'overdose', ['respiratory depression'], [], ['breathing every few seconds', 'using']),
  ('a guy in the car at {p} is passed out with foam on his mouth and a spoon on the seat', 'overdose', ['unresponsive'], [], ['foam', 'spoon']),
  ('we need narcan, {w} is overdosing', 'overdose', ['overdose'], [], ['narcan', 'overdosing']),
  ('{w} mixed pills and alcohol and I can not wake {z} up', 'overdose', ['unresponsive'], [], ['pills and alcohol', 'can not wake']),
 ],
 'FLT': [
  ('{w} is drowning in the lake at {p}', 'water rescue', ['drowning'], ['water'], ['drowning', 'lake']),
  ('a kid fell off the dock and went under', 'water rescue', ['submersion'], ['water'], ['fell off the dock', 'went under']),
  ('our boat flipped, {w} is in the water and can not swim', 'water rescue', ['in water'], ['water'], ['boat flipped', 'can not swim']),
  ('{w} got pulled out by a rip current', 'water rescue', ['in water'], ['water'], ['rip current']),
  ('{w} fell through the ice on the pond', 'ice rescue', ['in water', 'hypothermia'], ['water', 'weather'], ['fell through the ice']),
  ('car drove into the river at {p}, someone is on the roof', 'vehicle in water', ['in water'], ['water'], ['into the river']),
  ('kayaker capsized below the dam and is struggling', 'water rescue', ['in water'], ['water'], ['capsized', 'struggling']),
  ('{w} jumped off the bridge into the water at {p}', 'water rescue', ['in water'], ['water'], ['jumped off the bridge', 'water']),
  ('swimmer in trouble way out past the buoys', 'water rescue', ['in water'], ['water'], ['swimmer in trouble', 'buoys']),
  ('flood water swept {w} away, {y} is holding a tree', 'flood rescue', ['in water'], ['water'], ['flood', 'swept away']),
  ('{w} is going under in the deep end of the quarry', 'water rescue', ['drowning'], ['water'], ['going under', 'quarry']),
  ('a paddleboarder is face down in the bay', 'water rescue', ['submersion'], ['water'], ['face down', 'bay']),
  ('{w} slipped off the rocks into the surf', 'water rescue', ['in water'], ['water'], ['into the surf']),
 ],
 'COM': [
  ('we are lost on the mountain and my phone is about to die', 'lost person', [], ['terrain', 'weather'], ['lost', 'phone about to die']),
  ('{w} is stuck in a canyon with no signal, I walked out to call', 'stranded', [], ['terrain'], ['stuck', 'no signal']),
  ('our group is stranded on the ridge, the radio is dead', 'stranded', [], ['weather'], ['stranded', 'radio is dead']),
  ('{w} is trapped in a collapsed mine and we can not talk to {z}', 'entrapment', [], ['terrain'], ['trapped', 'can not talk']),
  ('hiker missing near {p}, last text was hours ago', 'missing person', [], ['terrain'], ['missing', 'last text']),
  ('we are cut off by the wildfire, cell towers are down', 'stranded', [], ['fire'], ['cut off', 'towers are down']),
  ('the call keeps dropping, we are on the back side of the peak and can not get out', 'stranded', [], ['terrain'], ['call keeps dropping', 'can not get out']),
  ('{w} is hurt on a ledge we can not reach and there is no reception', 'stranded', ['minor injury'], ['terrain'], ['can not reach', 'no reception']),
  ('flood cut off the road, a family is on their roof with no phone', 'stranded', [], ['water'], ['cut off', 'no phone']),
  ('we lost contact with the search team in the backcountry', 'lost contact', [], ['terrain'], ['lost contact']),
  ('I do not know where I am, the GPS will not work in this valley', 'lost person', [], ['terrain'], ['do not know where I am', 'gps']),
  ('{w} went into the cave and stopped answering', 'lost contact', [], ['terrain'], ['cave', 'stopped answering']),
  ('snowed in at the cabin with no power and no cell service', 'stranded', [], ['weather'], ['snowed in', 'no cell service']),
 ],
 'NONE': [
  ('someone broke into my car at {p}', 'property crime', [], [], []),
  ('there is a loud party next door at 2 am', 'noise complaint', [], [], []),
  ('{w} is having chest pain and sweating', 'cardiac', ['chest pain'], [], []),
  ('my house is on fire at {p}', 'structure fire', [], ['fire'], []),
  ('{w} fell and thinks {y} broke {x} hip', 'fall', ['possible fracture'], [], []),
  ('a car hit a pole at {p}, nobody looks hurt', 'traffic collision', [], ['traffic'], []),
  ('I smell gas in my kitchen', 'gas leak', [], ['gas'], []),
  ('{w} is having a seizure', 'seizure', ['seizure'], [], []),
  ('my wallet was stolen on the bus', 'theft', [], [], []),
  ('there is a suspicious person looking in windows on my street', 'suspicious person', [], [], []),
  ('{w} is having trouble breathing, {y} has asthma', 'breathing problem', ['asthma attack'], [], []),
  ('a tree fell across the road near {p}', 'road hazard', [], ['traffic'], []),
  ('{w} might be having a stroke, {x} face is drooping', 'stroke', ['stroke symptoms'], [], []),
  ('the power lines are down and sparking at {p}', 'utility hazard', [], ['electrical'], []),
  ('{w} has a high fever and is confused', 'sick person', ['fever'], [], []),
  ('somebody is shoplifting at {p}', 'theft', [], [], []),
  ('{w} is drunk and yelling in the street', 'disturbance', [], [], []),
  ('{w} cut {x} finger cooking, it is a small cut', 'minor injury', ['minor cut'], [], []),
  ('the swimming pool at {p} has a broken gate, kids keep getting in', 'safety complaint', [], [], []),
  ('{w} fainted, {y} is diabetic and awake now', 'diabetic', ['syncope'], [], []),
  ('I lost my dog near {p}', 'lost animal', [], [], []),
  ('my phone was stolen, I am calling from a friend\'s', 'theft', [], [], []),
  ('{w} took {x} medicine twice by mistake but feels fine', 'poison question', [], [], []),
  ('a fight broke out at {p}, nobody is bleeding yet', 'disturbance', [], [], []),
  ('{w} is having an allergic reaction to peanuts', 'allergic reaction', ['allergic reaction'], [], []),
  ('a drunk driver is swerving on Highway 40', 'traffic', [], ['traffic'], []),
  ('{w} is having a panic attack', 'medical', [], [], []),
  ('{w} has bad stomach pain and is throwing up', 'sick person', [], [], []),
  ('my car broke down on the highway and I am stuck at {p}', 'motorist assist', [], ['traffic'], []),
  ('I locked my keys in the car at {p}', 'lockout', [], [], []),
  ('{w} has a bloody nose from a basketball, {y} is fine', 'minor injury', ['minor bleeding'], [], []),
  ('{w} scraped {x} knee, just a little blood', 'minor injury', ['minor cut'], [], []),
  ('someone keeps calling and threatening me', 'harassment', [], [], []),
  ('a water main broke and the street is flooding at {p}', 'utility', [], ['water'], []),
  ('{w} got lost on the way home but is at a gas station now', 'welfare check', [], [], []),
  ('my elderly mom is not answering her phone, can someone check on her', 'welfare check', [], [], []),
  ('{w} got stung by a bee and is fine but scared', 'minor', [], [], []),
  ('somebody stole the outboard motor off my boat at {p}', 'theft', [], ['water'], []),
  ('{w} is out of breath after running and feels dizzy', 'medical', [], [], []),
  ('a dog is locked in a hot car at {p}', 'animal welfare', [], [], []),
  ('kids are swimming at {p} where it says no swimming, they are fine', 'complaint', [], ['water'], []),
  ('{w} is drunk and passed out on the couch but breathing fine', 'intoxication', [], [], []),
  ('{w} has a migraine and threw up', 'sick person', [], [], []),
  ('there is a car on fire on Highway 40, everyone got out', 'vehicle fire', [], ['fire', 'traffic'], []),
  ('{w} burned {x} hand on the stove', 'burn', ['burn'], [], []),
  ('I hear gunshots in the distance, I can not see anyone hurt', 'shots heard', [], ['weapon'], []),
  ('{w} is in labor and the baby is coming', 'childbirth', [], [], []),
  ('{w} is threatening to hurt {z}self with a knife', 'mental health', [], ['weapon'], []),
  ('{w} twisted {x} ankle on the hiking trail, we can walk out slowly', 'minor injury', ['sprain'], ['terrain'], []),
  ('{w} has been vomiting blood', 'gi bleed', ['internal bleeding'], [], []),
  ('the elevator is stuck between floors with people inside at {p}', 'entrapment', [], [], []),
  ('{w} is having a bad trip but is talking and breathing fine', 'intoxication', [], [], []),
  ('{w} has a small nosebleed that is slowing down', 'minor', [], [], []),
  ('{w} broke {x} arm falling off the swings', 'fracture', ['possible fracture'], [], []),
  ('water is leaking through my ceiling', 'property', [], [], []),
  ('{w} is stuck in an elevator but is fine and talking', 'entrapment', [], [], []),
  ('someone was robbed at gunpoint at {p}, nobody is hurt', 'robbery', [], ['weapon'], []),
  ('{w} swallowed a coin and is breathing fine', 'ingestion', [], [], []),
  ('there was a chemical leak at the plant and workers are coughing', 'hazmat', [], ['gas'], []),
  ('{w} slipped on the ice and hurt {x} back', 'fall', [], ['weather'], []),
  ('{w} has a very high fever and a rash', 'sick person', [], [], []),
  ('{w} is having contractions every two minutes', 'childbirth', [], [], []),
  ('the kids are throwing rocks at cars from the overpass', 'disturbance', [], ['traffic'], []),
 ],
 'NONE_END': [],
}
# Ambiguous on purpose: the honest answer is the module given, but the words point several ways.
AMBIG = [
 ('NONE', 'my phone is dying, someone hit my car at {p}', 'traffic collision', [], ['traffic']),
 ('NONE', '{w} is lost in the mall, {y} has dementia', 'missing person', [], []),
 ('NONE', 'there is blood on the sidewalk at {p} but nobody is around', 'suspicious', [], []),
 ('NONE', 'I found needles in the park at {p}', 'hazard report', [], []),
 ('NONE', 'my basement is flooding', 'property', [], ['water']),
 ('NONE', 'my radio got stolen out of my truck', 'theft', [], []),
 ('BLD', '{w} was in the river and hit a rock, now {y} is out on the bank bleeding a lot', 'trauma', ['severe bleeding'], ['water']),
 ('NAL', '{w} took something and fell in the bathtub, {y} is out of the water but not breathing right', 'overdose', ['respiratory depression'], []),
 ('FLT', 'there is blood in the water, {w} is still out there struggling to stay up', 'water rescue', ['in water', 'bleeding'], ['water']),
 ('COM', '{w} is overdue from fishing on the lake, no answer on the radio', 'lost contact', [], ['water']),
 ('BLD', 'lost in the woods and {w} cut {x} leg bad on a rock, blood will not stop', 'trauma', ['severe bleeding'], ['terrain']),
 ('NAL', 'found {w} by the lake, not breathing, there are pills in {x} pocket', 'overdose', ['unresponsive'], ['water']),
]


# Compositional calls: a cause, a body part and an outcome picked separately, so the model learns concepts, not sentences.
COMP = {
 'BLD': (['{w} got hit with a {tool}', '{w} was attacked with a {weap}', 'a {tool} slipped and caught {w}', '{w} crashed {x} {veh}',
          '{w} fell onto {sharp}', '{w} got caught in a {mach}', 'someone {assault} {w}', '{w} was mauled by a {animal}'],
         ['{x} {part} is {open}', 'there is a {deep} wound on {x} {part}', '{x} {part} is {open} and {bleedv}', 'blood is {bleedv2} from {x} {part}',
          'it is {bleedv} and will not stop', '{y} is {bleedv} badly', 'there is so much blood', 'it looks like an artery'],
         'trauma', ['severe bleeding']),
 'NAL': (['{w} {took} {drug}', '{w} was using {drug} in the {room}', 'I found {w} in the {room} after {y} {took} {drug}', '{w} has a history of {drug} use'],
         ['and is {unresp}', '{y} is {unresp}', '{x} lips are {color}', '{y} is {breath}', '{y} is {unresp} and {breath}', 'and {y} will not respond to {x} name'],
         'overdose', ['unresponsive']),
 'FLT': (['{w} {fellin} the {water}', 'our {boat} {flip} on the {water}', '{w} was {swept} in the {water}', '{w} was swimming in the {water}'],
         ['and {y} is {struggle}', '{y} is {struggle}', 'and went under', 'and we can not see {z} anymore', '{y} can not swim', 'and {y} is getting tired'],
         'water rescue', ['in water']),
 'COM': (['we are {lostv} {wild}', '{w} is {lostv} {wild}', 'our group got {lostv} {wild}', '{w} went {wild} and has not come back'],
         ['and {nocomm}', '{nocomm}', 'and {nocomm}, {y} is scared', 'we can not find the way out and {nocomm}', 'nobody can reach {z}'],
         'lost or stranded', []),
}
SLOT = {
 'tool': ['chainsaw', 'axe', 'nail gun', 'grinder', 'circular saw', 'machete', 'hatchet', 'meat cleaver', 'utility knife', 'propeller', 'lawnmower blade'],
 'weap': ['knife', 'broken bottle', 'machete', 'box cutter', 'screwdriver', 'gun', 'shotgun'],
 'veh': ['motorcycle', 'bike', 'ATV', 'car', 'scooter', 'dirt bike'],
 'sharp': ['broken glass', 'a metal spike', 'a fence', 'rebar', 'a broken window', 'sheet metal', 'barbed wire'],
 'mach': ['press', 'conveyor', 'wood chipper', 'auger', 'meat slicer', 'table saw'],
 'assault': ['stabbed', 'slashed', 'shot', 'cut', 'knifed', 'shot at and hit'],
 'animal': ['dog', 'bear', 'pit bull', 'shark', 'horse'],
 'part': ['arm', 'leg', 'thigh', 'neck', 'wrist', 'hand', 'groin', 'calf', 'scalp', 'stomach', 'chest', 'foot', 'face', 'shoulder'],
 'open': ['sliced open', 'torn open', 'cut to the bone', 'ripped up', 'split open', 'gushing', 'pumping blood', 'mangled', 'nearly cut off'],
 'deep': ['deep', 'huge', 'gaping', 'long', 'bad', 'big'],
 'bleedv': ['bleeding', 'bleeding a lot', 'hemorrhaging', 'gushing blood', 'spurting', 'pouring blood', 'soaking through the towel', 'losing a lot of blood'],
 'bleedv2': ['pouring', 'gushing', 'spurting', 'pumping', 'squirting', 'everywhere', 'pooling'],
 'took': ['took', 'swallowed', 'snorted', 'smoked', 'shot up', 'injected', 'popped', 'did'],
 'drug': ['heroin', 'fentanyl', 'pills', 'oxys', 'percocet', 'a bunch of pills', 'blues', 'some powder', 'opioids', 'methadone', 'dope', 'morphine', 'something off the street', 'a pressed pill'],
 'room': ['bathroom', 'car', 'bedroom', 'stairwell', 'alley', 'tent', 'basement'],
 'unresp': ['unresponsive', 'not waking up', 'passed out', 'limp', 'out cold', 'not moving', 'unconscious', 'nodding off and will not stay awake'],
 'color': ['blue', 'purple', 'gray', 'white'],
 'breath': ['not breathing', 'barely breathing', 'snoring weird', 'gurgling', 'breathing really slow', 'taking a breath every few seconds'],
 'fellin': ['fell into', 'slipped into', 'got pushed into', 'jumped into', 'dove into', 'fell off a boat into', 'waded into'],
 'water': ['lake', 'river', 'ocean', 'canal', 'pond', 'reservoir', 'harbor', 'creek', 'bay', 'pool', 'surf', 'rapids', 'flooded street'],
 'boat': ['canoe', 'kayak', 'boat', 'raft', 'jet ski', 'sailboat', 'tube'],
 'flip': ['flipped', 'capsized', 'sank', 'tipped over', 'rolled over'],
 'swept': ['swept away', 'pulled out', 'dragged under', 'carried downstream'],
 'struggle': ['struggling to stay up', 'going under', 'drowning', 'bobbing up and down', 'screaming for help in the water', 'face down', 'hanging onto a branch', 'too tired to swim'],
 'lostv': ['lost', 'stranded', 'stuck', 'trapped', 'turned around', 'cut off', 'separated from the group'],
 'wild': ['in the woods', 'on the mountain', 'in the desert', 'in a canyon', 'on the glacier', 'in a cave', 'on the trail', 'off the trail', 'in the backcountry', 'in the swamp', 'in the fog', 'on an island'],
 'nocomm': ['there is no signal', 'my phone is almost dead', 'the radio is not working', 'we have no reception', 'the call keeps cutting out', 'we have no way to call', 'there is no cell service', 'my battery is at 2 percent', 'the satellite messenger died'],
}
# Wider vocabulary from public sources: DEA drug slang and opioid names, EMS chief-complaint wording, water-rescue and
# search-and-rescue terms. Added as plain word lists, not copied from any test call.
SLOT['drug'] += ['oxycodone', 'hydrocodone', 'vicodin', 'dilaudid', 'hydromorphone', 'tramadol', 'codeine', 'suboxone', 'm30s', 'perc 30s',
  'china white', 'smack', 'black tar', 'tranq', 'xylazine dope', 'fent', 'h', 'boy', 'his pain medication', 'her pain pills', 'tablets',
  'patches', 'lean', 'a baggie of powder', 'opiates', 'opioids', 'something laced', 'carfentanil', 'nitazenes', 'kratom and pills']
SLOT['took'] += ['overdid', 'od\'d on', 'took too much', 'mixed', 'chewed', 'crushed and snorted', 'smoked foil with', 'did a bump of']
SLOT['unresp'] += ['unrousable', 'fading', 'going in and out', 'eyes rolled back', 'not reacting', 'out of it and limp', 'can not be woken']
SLOT['breath'] += ['taking shallow breaths', 'breathing weird', 'making a gurgling snore', 'breathing maybe twice a minute', 'turning blue']
SLOT['room'] += ['motel room', 'train station', 'club bathroom', 'parked car', 'shelter', 'stairway', 'public restroom', 'sidewalk']
SLOT['tool'] += ['razor', 'mandoline', 'snowblower', 'wood splitter', 'jigsaw', 'band saw', 'scythe', 'hedge trimmer', 'broken plate', 'can lid']
SLOT['weap'] += ['shank', 'razor blade', 'pistol', 'rifle', 'pocket knife', 'switchblade']
SLOT['open'] += ['spraying blood', 'dripping fast', 'pulsing', 'wide open', 'hanging by skin', 'cut deep', 'covered in blood']
SLOT['bleedv'] += ['bleeding through the bandage', 'bleeding out', 'dripping everywhere', 'bleeding from the mouth', 'leaving a pool of blood']
SLOT['water'] += ['whitewater', 'spillway', 'gravel pit', 'quarry', 'breakwater', 'marsh', 'bayou', 'inlet', 'lagoon', 'storm drain channel', 'surf zone', 'ice on the pond', 'swollen creek']
SLOT['struggle'] += ['panicking in the water', 'floating and waving weakly', 'holding onto a buoy', 'clinging to a rock', 'coughing up water', 'not wearing a life jacket', 'being carried downstream']
SLOT['fellin'] += ['got washed into', 'was knocked off the rocks into', 'crashed a jet ski in', 'got thrown into', 'went through the ice into']
SLOT['wild'] += ['in the dunes', 'in the cavern', 'in the gorge', 'at the top of a tower', 'on a stopped ski lift', 'in the storm drains', 'out on the snowmobile trail', 'in the wilderness', 'on the far side of the river', 'in the marsh', 'in a slot canyon']
SLOT['lostv'] += ['overdue', 'missing', 'separated', 'marooned', 'stuck', 'pinned in', 'wandering']
SLOT['nocomm'] += ['the phone goes straight to voicemail', 'the radio failed', 'we lost comms', 'texts are not going through', 'his beacon is going off but nobody answers', 'she sent an SOS and then nothing', 'the landline is dead', 'the walkie talkies died', 'there is no service down here', 'we have not heard from them in hours', 'nobody has a phone']
COMP['COM'][0].extend(['{w} has dementia and wandered off {wild}', 'the {team} {lostv} {wild}', '{w} never came back from {trip}'])
COMP['COM'][1].extend(['and {nocomm}', 'it is getting dark and {nocomm}'])
SLOT['team'] = ['search team', 'rafting group', 'scout troop', 'climbing party', 'rescue crew', 'hunting party', 'fire crew']
SLOT['trip'] = ['a hike', 'the backcountry', 'a fishing trip', 'exploring the caves', 'a snowmobile ride', 'a solo backpacking trip']
COMP['NAL'][0].extend(['{w} {took} {drug} and', 'possible overdose, {w}', 'found {w} in the {room} with {para}'])
SLOT['para'] = ['a needle', 'a burnt spoon', 'foil and a straw', 'a syringe', 'a baggie', 'drug paraphernalia', 'a pill bottle', 'a tourniquet on the arm']
COMP['BLD'][0].extend(['{w} was {assault} in the {room}', '{w} got hit by a {veh}', '{w} cut {x} {part} on a {tool}'])
COMP['FLT'][0].extend(['someone saw {w} fall into the {water}', '{w} got caught in the {water}'])

def comp(m):
    a, o, ct, inj = COMP[m]
    t = pick(a) + ' ' + pick(o) if rng.random() < 0.6 else pick(o)[0:0] + pick(a) + ', ' + pick(o).removeprefix('and ')
    for _ in range(3):
        t = re.sub(r'\{(' + '|'.join(SLOT) + r')\}', lambda mm: pick(SLOT[mm.group(1)]), t)
    hz = {'BLD': [], 'NAL': [], 'FLT': ['water'], 'COM': ['terrain']}[m]
    return t, ct, inj, hz

FILL = ['um', 'uh', 'like', 'please', 'oh god', 'hurry', 'I don\'t know', 'okay okay', 'hello?', 'can you hear me']
INTRO = ['', '', 'hi ', 'yes ', 'I need help ', 'please hurry ', '911? ', 'hello ', 'oh my god ', 'I need an ambulance ']
PRON = {'x': ['his', 'her', 'their'], 'y': ['he', 'she', 'they'], 'z': ['him', 'her', 'them']}

def typo(word):
    if len(word) < 4 or rng.random() > 0.5: return word
    i = rng.randrange(1, len(word) - 1)
    return pick([word[:i] + word[i + 1:], word[:i] + word[i + 1] + word[i] + word[i + 2:], word[:i] + word[i] + word[i:]])

def noisy(text):
    words = text.split()
    words = [typo(w) if rng.random() < 0.12 else w for w in words]
    for _ in range(rng.randint(1, 3)): words.insert(rng.randrange(len(words) + 1), pick(FILL) + ',')
    if rng.random() < 0.25: words = words[: max(4, int(len(words) * 0.75))] + ['--']        # call cut off
    if rng.random() < 0.15: words.insert(rng.randrange(len(words)), '[inaudible]')
    out = ' '.join(words)
    return out.upper() if rng.random() < 0.08 else out.lower() if rng.random() < 0.5 else out

def fill(t):
    p, pr = pick(PLACES), {k: pick(v) for k, v in PRON.items()}
    has_place = '{p}' in t
    s = t.replace('{w}', pick(WHO)).replace('{p}', p)
    for k, v in pr.items(): s = s.replace('{' + k + '}', v)
    return s, (p if has_place else None)

def row(module, t, ctype, inj, haz, kw, tags):
    text, loc = fill(t)
    haz = list(haz)
    if not loc and rng.random() < 0.45: loc = pick(PLACES); text += pick([f' at {loc}', f', we are at {loc}', f'. {loc}', f', I am near {loc}'])
    if rng.random() < 0.3:
        hk = pick(list(HAZ)); text += ', ' + pick(HAZ[hk]); haz = sorted(set(haz + [hk]))
    text = pick(INTRO) + text
    if 'noisy' in tags: text = noisy(text)
    else: text = text[0].upper() + text[1:] + pick(['.', '!', '', '...'])
    return {'text': text, 'module': module, 'call_type': ctype, 'injuries': inj, 'hazards': haz, 'location': loc,
            'keywords': kw, 'tags': tags}

rows = []
mods = ['BLD', 'NAL', 'FLT', 'COM', 'NONE']
weights = [0.18, 0.18, 0.18, 0.18, 0.28]
while len(rows) < N:
    r = rng.random()
    tags = ['noisy'] if rng.random() < 0.4 else ['clean']
    if r < 0.08:
        m, t, ct, inj, hz = pick(AMBIG); rows.append(row(m, t, ct, inj, hz, [], tags + ['ambiguous']))
    else:
        m = rng.choices(mods, weights)[0]
        if m != 'NONE' and rng.random() < 0.6:
            t, ct, inj, hz = comp(m); rows.append(row(m, t, ct, inj, hz, [], tags + ['compositional']))
        else:
            t, ct, inj, hz, kw = pick(T[m]); rows.append(row(m, t, ct, inj, hz, kw, tags))

# Same template text can appear in train and dev, so dev measures fit. Real generalisation is measured on holdout.json only.
rng.shuffle(rows)
cut = int(len(rows) * 0.9)
here = Path(__file__).parent
for name, part in [('train.jsonl', rows[:cut]), ('dev.jsonl', rows[cut:])]:
    (here / name).write_text(''.join(json.dumps(x) + '\n' for x in part))
kws = {m: sorted({k for (_, _, _, _, ks) in T[m] for k in ks}) for m in mods if m != 'NONE'}
(here / 'keywords.json').write_text(json.dumps(kws, indent=1) + '\n')
print(len(rows), 'rows;', {m: sum(x['module'] == m for x in rows) for m in mods})
