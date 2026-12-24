# Tankful

**How much chlorine does your water tank need?** Tankful works it out from the bleach or tablets a family already has, in English and Urdu, on any phone.

Karachi homes are told to add one chlorine tablet per 1,000 gallons. The two common tablets differ about five times in strength, and nobody says what to do with only a bottle of bleach. Tankful answers that. Built for the Paani Alert track at CodeStorm Karachi Hack Day.

## What it does

1. **Tank, once.** Enter gallons or litres, or measure a round or box tank in feet. It is saved on the phone.
2. **New water.** Drag the water in the 3D tank to show how much came in. Only new water is dosed.
3. **Product.** Photograph the label, answer one question at a time, or tap "Same as last time". AI reads the label, the person types the strength, and the two must agree.
4. **Water check.** By smell, or with a chlorine **test strip**: match the free chlorine pad to the chart on your pack and pick the number.
5. **Dose.** The amount in millilitres or tablets, with the working shown.
6. **Wait and check again.** A 30-minute timer that survives a closed phone, then a second check by smell or strip.

It refuses scented, weak, old, unlabelled or non-drinking-water products, and says why. It never suggests a third dose. When five homes in an area report new water within 24 hours, everyone there sees an alert.

## Made for a phone

Three tabs (Home, Area alerts, Guide), a sheet that pulls up and down, its own number pad, a light tap you can feel on Android, and the phone's own back button. It can be added to the home screen, and works without internet after the first visit. Past doses stay on the phone and can be deleted in Guide.

## Run it

Needs Node 22.18 or newer.

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # the dose, strip and alert rules
npm run build && npm start
```

To turn on the label reader and Urdu voice, copy `.env.example` to `.env.local` and add a Gemini key. Everything else works without it. To deploy, import the repo in Vercel and set `GEMINI_API_KEY` there.

## Where AI is used, and where it is not

| Job | Done by |
| --- | --- |
| Reading a label photo | Gemini, through `app/api/read-label` |
| Speaking Urdu | Gemini, then the phone's own Urdu voice, then on-screen text |
| Every dose, limit, refusal and strip result | Plain code in `lib/dose.ts`, with tests |

The voice route accepts the name of a sentence, never free text. If the internet is off, type the strength in and the same dose appears.

**Strips:** the app does not judge colours from a photo, because every brand uses a different chart. The shades on screen are only examples.

## The rules

| Rule | Value |
| --- | --- |
| One dose | raises chlorine by about 1 mg/L, twice at most |
| Target after 30 minutes | at least 0.5 mg/L free chlorine |
| Limit | under 5 mg/L |
| Bleach | plain, 4% to 9% sodium hypochlorite, under a year old |
| Tablets | marked for drinking water, 500 mg of chlorine or more |
| Strip under 0.5 | dose |
| Strip 0.5 to under 5 | add nothing |
| Strip 5 or more | stop, let fresh water in, test again |

Sources: [WHO chlorination guide](https://iris.who.int/server/api/core/bitstreams/74a59934-fe26-440b-b2ec-2ca98dd3f7af/content), [US EPA](https://www.epa.gov/ground-water-and-drinking-water/emergency-disinfection-drinking-water), [CDC](https://www.cdc.gov/water-emergency/about/?pg=9), [Kersia (Aquatabs)](https://www.kersia-group.com/wp-content/uploads/2022/11/202211_Aquatabs-Pigs-brochure_EU_8-pages_low-res-1.pdf), [Dawn](https://www.dawn.com/news/1186335).

> These rules have not yet been checked by a water or health professional. Tankful guides the chlorine dose. It does not claim that water is safe. Still boil water for drinking, and use boiled and cooled water for rinsing the nose.

## What is sample data

The area reports are made-up examples, labelled in the app. A report you add stays on your own phone. The three sample labels are drawings, not real products.

## Built with

Next.js, React, three.js and React Three Fiber. Every 3D model is made in code (`components/scene`), so there are no model files to download. Fonts: Anybody, Readex Pro and Noto Nastaliq Urdu, under the SIL Open Font License. Claude was used for research, planning and code.

```
lib/dose.ts          every number and rule
lib/words.ts         all English and Urdu text
lib/store.ts         app state and moves between screens
components/screens   the screens
components/scene     the 3D world
app/api              label reader and voice
```
